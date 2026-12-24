import { NextResponse } from "next/server";
import { overlayGarment, type TryOnCategory } from "@/lib/tryon-fallback";
import { Client } from "@gradio/client";
import { requireUser } from "@/lib/require-auth";
import { checkImageUrl, fetchImageBuffer } from "@/lib/safe-url";
import { createClient } from "@/lib/supabase/server";

// The AI space hands back a temporary file link that can expire or refuse
// hot-linking. Copy the picture into our own storage so the link is permanent.
async function keepResult(url: string, userId: string): Promise<string> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) return url;
    const type = res.headers.get("content-type") ?? "image/png";
    if (!type.startsWith("image/")) return url;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > 12 * 1024 * 1024) return url;
    const ext = type.includes("webp") ? "webp" : type.includes("jpeg") ? "jpg" : "png";
    const path = `${userId}/tryon/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const supabase = await createClient();
    const { error } = await supabase.storage.from("clothing-photos").upload(path, buf, { contentType: type, upsert: false });
    if (error) return url;
    return supabase.storage.from("clothing-photos").getPublicUrl(path).data.publicUrl;
  } catch {
    return url;
  }
}

export const maxDuration = 60; // 60s timeout for AI generation

export async function POST(req: Request) {
  const { user, unauthorized } = await requireUser();
  if (unauthorized) return unauthorized;

  try {
    const body = await req.json();
    const { body_photo_url, garment_photo_url, category = "top" } = body;

    if (!body_photo_url || !garment_photo_url) {
      return NextResponse.json(
        { error: "Both body_photo_url and garment_photo_url are required" },
        { status: 400 }
      );
    }

    // The body photo must be one of ours (or an inline upload); the garment may
    // also be a public https image, but never an internal/private address.
    const urlError =
      (await checkImageUrl(body_photo_url, { allowExternal: false })) ??
      (await checkImageUrl(garment_photo_url, { allowExternal: true }));
    if (urlError) return NextResponse.json({ error: urlError }, { status: 400 });

    // Determine normalized IDM-VTON category (upper_body, lower_body, or dresses)
    const catLower = (category || "").toLowerCase();
    let vtoCategory: TryOnCategory = "upper_body";
    if (
      catLower.includes("dress") ||
      catLower.includes("gown") ||
      catLower.includes("traditional") ||
      catLower.includes("jumpsuit") ||
      catLower.includes("co-ord") ||
      catLower.includes("overall") ||
      catLower.includes("suit")
    ) {
      vtoCategory = "dresses";
    } else if (
      catLower.includes("bottom") ||
      catLower.includes("pants") ||
      catLower.includes("skirt") ||
      catLower.includes("shorts") ||
      catLower.includes("jeans") ||
      catLower.includes("trouser")
    ) {
      vtoCategory = "lower_body";
    }

    // -------------------------------------------------------------
    // STEP 1: TRY REAL AI VIRTUAL TRY-ON (IDM-VTON via Hugging Face)
    // -------------------------------------------------------------
    try {
      console.log(`Connecting to IDM-VTON model (Category: ${vtoCategory})...`);
      const hfClient = await Promise.race([
        Client.connect("yisol/IDM-VTON"),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error("HF Connection timeout")), 15000))
      ]);

      const prediction = await Promise.race([
        hfClient.predict("/tryon", [
          {
            background: { path: body_photo_url },
            layers: [],
            composite: null,
          },
          { path: garment_photo_url },
          vtoCategory, // "dresses", "upper_body", or "lower_body"
          true,  // auto-masking
          true,  // crop
          30,    // denoise steps
          42     // seed
        ]),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error("IDM-VTON inference timeout")), 45000))
      ]);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const data = prediction?.data as any;
      const outputImg = data?.[0];
      const resultUrl = outputImg?.url || outputImg?.path;

      if (resultUrl) {
        console.log("IDM-VTON AI Try-On success:", resultUrl);
        return NextResponse.json({
          success: true,
          result_photo_url: await keepResult(resultUrl, user!.id),
          is_simulated: false,
          engine: `IDM-VTON Neural AI (${vtoCategory})`,
        });
      }
    } catch (aiErr) {
      console.warn("AI IDM-VTON model unavailable or timed out, switching to high-precision organic draper:", aiErr);
    }

    // -------------------------------------------------------------
    // STEP 2: FALLBACK — cut out the garment and place it on the body photo
    // -------------------------------------------------------------
    const bodyBuffer = await fetchImageBuffer(body_photo_url);
    const garmentBuffer = await fetchImageBuffer(garment_photo_url);
    const finalResult = await overlayGarment(bodyBuffer, garmentBuffer, vtoCategory);

    const resultBase64 = `data:image/jpeg;base64,${finalResult.toString("base64")}`;

    return NextResponse.json({
      success: true,
      result_photo_url: resultBase64,
      is_simulated: true,
      engine: `Simple overlay (${vtoCategory})`,
      message: "AI try-on was unavailable, so the garment was placed on your photo as a simple overlay.",
    });
  } catch (error) {
    console.error("Virtual Try-On error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to generate try-on" },
      { status: 500 }
    );
  }
}
