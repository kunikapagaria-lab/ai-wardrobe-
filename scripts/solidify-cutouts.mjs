// Makes cutouts solid: fills transparent holes inside a garment and firms up
// semi-transparent fabric (white shirts were see-through on a cream wall).
// usage: node scripts/solidify-cutouts.mjs <inDir> <outDir>
import sharp from "sharp";
import { readdirSync } from "node:fs";
import { join } from "node:path";
const [inDir, outDir] = process.argv.slice(2);
for (const f of readdirSync(inDir).filter((n) => n.endsWith(".png"))) {
  const { data, info } = await sharp(join(inDir, f)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const T = 30;
  const bg = new Uint8Array(w * h); // true background: low alpha AND connected to the border
  const stack = [];
  const push = (x, y) => { const i = y * w + x; if (!bg[i] && data[i * 4 + 3] <= T) { bg[i] = 1; stack.push(i); } };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  while (stack.length) {
    const i = stack.pop(), x = i % w, y = (i / w) | 0;
    if (x > 0) push(x - 1, y); if (x < w - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1); if (y < h - 1) push(x, y + 1);
  }
  let changed = 0;
  for (let i = 0; i < w * h; i++) {
    const a = data[i * 4 + 3];
    if (bg[i]) continue;
    const na = a <= T ? 255 : Math.min(255, a * 8); // interior holes -> solid, soft fabric -> firm
    if (na !== a) changed++;
    data[i * 4 + 3] = na;
  }
  await sharp(data, { raw: { width: w, height: h, channels: 4 } }).png().toFile(join(outDir, f));
  console.log(f, "px changed:", Math.round((changed / (w * h)) * 100) + "%");
}
