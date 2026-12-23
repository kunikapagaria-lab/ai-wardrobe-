export async function removeBackground(imageUrl: string): Promise<string> {
  const apiKey = process.env.REMOVE_BG_API_KEY;
  if (!apiKey) throw new Error("REMOVE_BG_API_KEY not set");

  const params = new URLSearchParams({
    image_url: imageUrl,
    size: "auto",
    // No bg_color: return a transparent PNG so cutouts sit cleanly on any surface
    // (the closet walls, canvas, white cards) instead of carrying a white box.
    format: "png",
  });

  const res = await fetch("https://api.remove.bg/v1.0/removebg", {
    method: "POST",
    headers: { "X-Api-Key": apiKey, "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Remove.bg error ${res.status}: ${err}`);
  }

  const buffer = await res.arrayBuffer();
  return Buffer.from(buffer).toString("base64");
}
