// Free, in-browser cutouts (no server, no API key, no quota). A worn piece is
// separated from the person by lib/segment-clothes.ts; anything else goes
// through background removal.
// The first cutout downloads the model (~80 MB) from the library's CDN; the
// browser caches it, so later ones start straight away. Browser-only.

import { segmentGarment } from "@/lib/segment-clothes";
import type { ClothingCategory } from "@/types";

const MAX_SIDE = 1024;
let chain: Promise<unknown> = Promise.resolve();

async function shrink(src: Blob): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(src);
  const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * k));
  const h = Math.max(1, Math.round(bmp.height * k));
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  c.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  return c;
}

function toBlob(c: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Could not read image"))), type, quality));
}

// Crop away the transparent margin so the piece fills its tile in the closet.
async function trim(png: Blob): Promise<Blob> {
  const bmp = await createImageBitmap(png);
  const c = document.createElement("canvas");
  c.width = bmp.width; c.height = bmp.height;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(bmp, 0, 0);
  const { data, width, height } = ctx.getImageData(0, 0, c.width, c.height);
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 24) {
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
  }
  bmp.close();
  if (x1 < 0) throw new Error("Nothing was found in the photo");
  const pad = Math.round(Math.max(x1 - x0, y1 - y0) * 0.03);
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad);
  x1 = Math.min(width - 1, x1 + pad); y1 = Math.min(height - 1, y1 + pad);
  const out = document.createElement("canvas");
  out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
  out.getContext("2d")!.drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  return new Promise((res, rej) => out.toBlob((b) => (b ? res(b) : rej(new Error("Could not save cutout"))), "image/png"));
}

function toBase64(blob: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(",")[1] ?? "");
    r.onerror = () => rej(new Error("Could not read cutout"));
    r.readAsDataURL(blob);
  });
}

function queued<T>(work: () => Promise<T>): Promise<T> {
  const job = chain.then(work);
  chain = job.catch(() => undefined);
  return job;
}

async function garmentOnly(src: Blob, photo: HTMLCanvasElement, category: ClothingCategory): Promise<string | null> {
  try {
    const piece = await segmentGarment(src, photo, category);
    return piece ? await toBase64(await trim(await toBlob(piece, "image/png"))) : null;
  } catch (err) {
    console.warn("Clothing segmentation failed", err);
    return null;
  }
}

/** Just the worn garment as a base64 PNG, or null if it can't be separated. One at a time. */
export function garmentBase64(src: Blob, category: ClothingCategory): Promise<string | null> {
  return queued(async () => garmentOnly(src, await shrink(src), category));
}

/**
 * Transparent-background PNG of the photo, as base64 (no data: prefix). With a
 * category, a worn piece is separated from the person. One at a time.
 */
export function cutoutBase64(src: Blob, category?: ClothingCategory): Promise<string> {
  return queued(async () => {
    const small = await shrink(src);
    const piece = category && (await garmentOnly(src, small, category));
    if (piece) return piece;
    const { removeBackground } = await import("@imgly/background-removal");
    // CPU with several threads (see the isolation headers in next.config.ts): ~3 s per photo once loaded.
    const png = await removeBackground(await toBlob(small, "image/jpeg", 0.92), { model: "isnet_fp16", device: "cpu", output: { format: "image/png" } });
    return toBase64(await trim(png));
  });
}

export async function cutoutFromUrl(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Could not load the photo");
  return cutoutBase64(await res.blob());
}

export function cutoutFromBase64(b64: string, category?: ClothingCategory, mime = "image/jpeg"): Promise<string> {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return cutoutBase64(new Blob([bytes], { type: mime }), category);
}
