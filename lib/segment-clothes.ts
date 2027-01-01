// In-browser clothing segmentation: keeps just one garment from a photo of
// someone wearing it (no face, skin or background). The model (~29 MB) is
// downloaded from Hugging Face on first use, then cached. Browser-only.
import type { ClothingCategory } from "@/types";

const MODEL = "Xenova/segformer_b2_clothes";

const WHOLE_OUTFIT = ["Upper-clothes", "Skirt", "Pants", "Dress", "Belt", "Scarf"];

// Model labels that make up each of our categories. Categories that are not
// listed (jewellery, "other") have no matching label.
const LABELS: Partial<Record<ClothingCategory, string[]>> = {
  top: ["Upper-clothes"],
  outerwear: ["Upper-clothes"],
  bottom: ["Pants", "Skirt"],
  // The model often splits one dress into top and skirt.
  dress: ["Dress", "Upper-clothes", "Skirt", "Belt"],
  "co-ord": WHOLE_OUTFIT,
  jumpsuit: WHOLE_OUTFIT,
  traditional: WHOLE_OUTFIT,
  activewear: WHOLE_OUTFIT,
  shoes: ["Left-shoe", "Right-shoe"],
  bag: ["Bag"],
  accessory: ["Hat", "Belt", "Scarf", "Sunglasses"],
};

// Seeing any of these means someone is wearing the clothes.
const WORN = ["Hair", "Face", "Left-arm", "Right-arm", "Left-leg", "Right-leg", "Left-shoe", "Right-shoe"];

/** True when both categories would be cut from the same pixels. */
export function sharesLabels(a: ClothingCategory, b: ClothingCategory): boolean {
  return !!LABELS[a]?.some((l) => LABELS[b]?.includes(l));
}

type Segment = { label: string | null; mask: { data: Uint8Array | Uint8ClampedArray; width: number; height: number } };
type Segmenter = (canvas: HTMLCanvasElement) => Promise<Segment[]>;

let loading: Promise<Segmenter> | null = null;
// An outfit photo is cut several times, once per piece, so remember the last result.
let last: { src: Blob; segments: Segment[] } | null = null;

function load(): Promise<Segmenter> {
  loading ??= (async () => {
    const { pipeline, env, RawImage } = await import("@huggingface/transformers");
    // Run the model in a worker so the page stays responsive.
    if (env.backends.onnx.wasm) env.backends.onnx.wasm.proxy = true;
    const segment = await pipeline("image-segmentation", MODEL, { dtype: "q8", device: "wasm" });
    return async (canvas: HTMLCanvasElement) => (await segment(RawImage.fromCanvas(canvas))) as Segment[];
  })();
  loading.catch(() => { loading = null; }); // let the next photo try again
  return loading;
}

// Drop stray specks: keep only areas at least a tenth the size of the largest.
function removeSpecks(on: Uint8Array, width: number) {
  const seen = new Uint8Array(on.length);
  const areas: number[][] = [];
  for (let start = 0; start < on.length; start++) {
    if (!on[start] || seen[start]) continue;
    const area = [start];
    seen[start] = 1;
    for (let n = 0; n < area.length; n++) {
      const i = area[n], x = i % width;
      for (const j of [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1, i - width, i + width]) {
        if (j >= 0 && j < on.length && on[j] && !seen[j]) { seen[j] = 1; area.push(j); }
      }
    }
    areas.push(area);
  }
  const largest = areas.reduce((m, a) => Math.max(m, a.length), 0);
  for (const area of areas) if (area.length < largest * 0.1) for (const i of area) on[i] = 0;
}

/**
 * The garment alone on a transparent canvas the size of `photo`, or null when
 * segmentation doesn't apply: no matching label, nobody wearing the piece
 * (plain background removal does better there), or the piece wasn't found.
 */
export async function segmentGarment(src: Blob, photo: HTMLCanvasElement, category: ClothingCategory): Promise<HTMLCanvasElement | null> {
  const keep = LABELS[category];
  if (!keep) return null;

  const segment = await load();
  if (last?.src !== src) last = { src, segments: await segment(photo) };

  const { width, height } = photo;
  const on = new Uint8Array(width * height);
  let body = 0;
  for (const { label, mask } of last.segments) {
    if (!label || mask.width !== width || mask.height !== height) continue;
    const wanted = keep.includes(label);
    if (!wanted && !WORN.includes(label)) continue;
    for (let i = 0; i < on.length; i++) {
      if (mask.data[i] <= 127) continue;
      if (wanted) on[i] = 1;
      else body++;
    }
  }
  if (body < on.length * 0.005) return null;

  removeSpecks(on, width);
  let found = 0;
  for (let i = 0; i < on.length; i++) found += on[i];
  if (found < on.length * 0.003) return null;

  const mask = new ImageData(width, height);
  for (let i = 0; i < on.length; i++) mask.data[i * 4 + 3] = on[i] ? 255 : 0;
  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = width; maskCanvas.height = height;
  maskCanvas.getContext("2d")!.putImageData(mask, 0, 0);

  const out = document.createElement("canvas");
  out.width = width; out.height = height;
  const ctx = out.getContext("2d")!;
  ctx.drawImage(photo, 0, 0);
  ctx.globalCompositeOperation = "destination-in";
  ctx.filter = "blur(1px)"; // soften the jagged edge (ignored where unsupported)
  ctx.drawImage(maskCanvas, 0, 0);
  return out;
}
