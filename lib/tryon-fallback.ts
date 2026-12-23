import sharp from "sharp";

export type TryOnCategory = "upper_body" | "lower_body" | "dresses";

// Where the garment sits on the body photo, as fractions of its size.
const ZONES: Record<TryOnCategory, { w: number; h: number; top: number }> = {
  upper_body: { w: 0.58, h: 0.44, top: 0.22 },
  lower_body: { w: 0.54, h: 0.5, top: 0.45 },
  dresses: { w: 0.7, h: 0.7, top: 0.18 },
};

const MAX_GARMENT_PX = 700; // keeps the flood fill below fast

/**
 * Makes a flat-background product photo transparent. Flood-fills inwards from
 * the image border over pixels close to the border colour, so a white shirt on
 * a white background keeps its (enclosed) white pixels instead of vanishing.
 * Images that already have transparency are left alone.
 */
async function cutOutBackground(input: Buffer): Promise<Buffer> {
  const { data, info } = await sharp(input)
    .rotate()
    .resize(MAX_GARMENT_PX, MAX_GARMENT_PX, { fit: "inside", withoutEnlargement: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;

  // Already cut out? (any meaningfully transparent corner)
  const corners = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + w - 1) * 4];
  if (corners.some((i) => data[i + 3] < 200)) return sharp(data, { raw: info }).png().toBuffer();

  // Average border colour = assumed background.
  let r = 0, g = 0, b = 0, n = 0;
  const sample = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
  };
  for (let x = 0; x < w; x++) { sample(x, 0); sample(x, h - 1); }
  for (let y = 1; y < h - 1; y++) { sample(0, y); sample(w - 1, y); }
  r /= n; g /= n; b /= n;

  const TOL = 60; // max summed RGB distance still treated as background
  const isBg = (p: number) => {
    const i = p * 4;
    return Math.abs(data[i] - r) + Math.abs(data[i + 1] - g) + Math.abs(data[i + 2] - b) < TOL;
  };

  const seen = new Uint8Array(w * h);
  const stack: number[] = [];
  const push = (p: number) => { if (!seen[p] && isBg(p)) { seen[p] = 1; stack.push(p); } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (stack.length) {
    const p = stack.pop()!;
    const x = p % w;
    if (x > 0) push(p - 1);
    if (x < w - 1) push(p + 1);
    if (p >= w) push(p - w);
    if (p < w * (h - 1)) push(p + w);
  }

  // If nearly everything was "background" the photo has no flat backdrop —
  // pasting a blank shape would be worse than pasting the photo as is.
  let cleared = 0;
  for (let p = 0; p < w * h; p++) if (seen[p]) cleared++;
  if (cleared > w * h * 0.92) return sharp(data, { raw: info }).png().toBuffer();

  for (let p = 0; p < w * h; p++) if (seen[p]) data[p * 4 + 3] = 0;
  return sharp(data, { raw: info }).png().toBuffer();
}

/**
 * Simple, honest fallback used when the neural try-on is unavailable: the
 * garment is cut out and placed on the body photo in a category-based zone.
 * It does not warp the garment to the body or remove existing clothing.
 */
export async function overlayGarment(bodyInput: Buffer, garmentInput: Buffer, category: TryOnCategory): Promise<Buffer> {
  // rotate() applies the EXIF orientation so phone photos aren't sideways and
  // the dimensions we measure match the pixels we composite onto.
  const body = await sharp(bodyInput).rotate().toBuffer();
  const { width: BW = 800, height: BH = 1200 } = await sharp(body).metadata();

  const zone = ZONES[category];
  const boxW = Math.round(BW * zone.w);
  const boxH = Math.round(BH * zone.h);

  const cutout = await cutOutBackground(garmentInput);
  const trimmed = await sharp(cutout).trim().toBuffer().catch(() => cutout); // crop empty margins
  const garment = await sharp(trimmed)
    .resize(boxW, boxH, { fit: "inside", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

  const gm = await sharp(garment).metadata();
  const left = Math.max(0, Math.round((BW - (gm.width ?? boxW)) / 2));
  const top = Math.max(0, Math.round(BH * zone.top));

  return sharp(body)
    .composite([{ input: garment, left, top, blend: "over" }])
    .jpeg({ quality: 92 })
    .toBuffer();
}
