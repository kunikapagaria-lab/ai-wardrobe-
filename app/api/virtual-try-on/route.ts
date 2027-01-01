import { NextResponse } from "next/server";
import { overlayGarment, type TryOnCategory } from "@/lib/tryon-fallback";
import { aiTryOn } from "@/lib/tryon-ai";
import { requireUser } from "@/lib/require-auth";
import { checkImageUrl, fetchImageBuffer } from "@/lib/safe-url";
import { createClient } from "@/lib/supabase/server";

// Keep the result in our own storage so the link is permanent.
async function keepResult(image: Buffer, userId: string): Promise<string> {
  const path = `${userId}/tryon/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.jpg`;
  const supabase = await createClient();
  const { error } = await supabase.storage.from("clothing-photos").upload(path, image, { contentType: "image/jpeg", upsert: false });
  if (error) return `data:image/jpeg;base64,${image.toString("base64")}`;
  return supabase.storage.from("clothing-photos").getPublicUrl(path).data.publicUrl;
}

export const maxDuration = 120; // AI generation on a free queue can take a while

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

    // Determine the try-on mode (upper_body, lower_body, or dresses)
    const catLower = (category || "").toLowerCase();
    // These would be painted on as a top, so refuse them instead.
    if (["shoes", "bag", "accessory", "necklace", "ring", "bracelet", "bangle", "other"].includes(catLower)) {
      return NextResponse.json({ error: "Try-on only works for clothing, not shoes, bags or accessories." }, { status: 400 });
    }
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

    const bodyBuffer = await fetchImageBuffer(body_photo_url);
    const garmentBuffer = await fetchImageBuffer(garment_photo_url);

    // -------------------------------------------------------------
    // STEP 1: TRY REAL AI VIRTUAL TRY-ON (Hugging Face)
    // -------------------------------------------------------------
    try {
      const { image, engine } = await aiTryOn(bodyBuffer, garmentBuffer, vtoCategory, catLower);
      return NextResponse.json({
        success: true,
        result_photo_url: await keepResult(image, user!.id),
        is_simulated: false,
        engine,
      });
    } catch (aiErr) {
      console.warn("AI try-on failed:", (aiErr as { message?: string }).message ?? aiErr);
      // A flat paste over existing clothes looks wrong for anything but a top.
      if (vtoCategory !== "upper_body") {
        const help = process.env.HF_TOKEN
          ? "The free AI is busy or out of today's allowance — please try again later."
          : "It needs a free Hugging Face token (HF_TOKEN) to be set up.";
        return NextResponse.json({ error: `Try-on for dresses and bottoms isn't available. ${help}` }, { status: 503 });
      }
    }

    // -------------------------------------------------------------
    // STEP 2: FALLBACK — cut out the garment and place it on the body photo
    // -------------------------------------------------------------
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
