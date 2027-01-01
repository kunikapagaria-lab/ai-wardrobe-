// AI virtual try-on through free Hugging Face Spaces.
//
// Leffa has separate upper, lower and dress modes, but asks for more GPU time than
// anonymous users get, so it needs HF_TOKEN. IDM-VTON is only a backup for tops:
// its public Space always masks the upper body, whatever it is given.
import { Client } from "@gradio/client";
import sharp from "sharp";
import type { TryOnCategory } from "./tryon-fallback";

const WIDTH = 768, HEIGHT = 1024; // what both models work at
const WHITE = { r: 255, g: 255, b: 255 };

/** Fits an image onto a white 3:4 canvas, and reports where the picture sits on it. */
async function onWhite(input: Buffer) {
  const { data, info } = await sharp(input)
    .rotate()
    .flatten({ background: WHITE }) // cutouts are transparent; models expect a plain backdrop
    .resize(WIDTH, HEIGHT, { fit: "inside" })
    .toBuffer({ resolveWithObject: true });
  const left = Math.floor((WIDTH - info.width) / 2);
  const top = Math.floor((HEIGHT - info.height) / 2);
  const png = await sharp(data)
    .extend({ left, right: WIDTH - info.width - left, top, bottom: HEIGHT - info.height - top, background: WHITE })
    .png()
    .toBuffer();
  return {
    file: new Blob([new Uint8Array(png)], { type: "image/png" }),
    area: { left, top, width: info.width, height: info.height },
  };
}

function within<T>(ms: number, what: string, job: Promise<T>): Promise<T> {
  return Promise.race([job, new Promise<never>((_, reject) => setTimeout(() => reject(new Error(`${what} timeout`)), ms))]);
}

async function predict(space: string, endpoint: string, inputs: unknown[]): Promise<string> {
  // A free Hugging Face token (optional) gets a bigger daily GPU allowance.
  const token = process.env.HF_TOKEN as `hf_${string}` | undefined;
  const client = await within(15_000, `${space} connection`, Client.connect(space, token ? { token } : undefined));
  const prediction = await within(60_000, `${space} inference`, client.predict(endpoint, inputs));
  const output = (prediction.data as { url?: string }[])[0];
  if (!output?.url) throw new Error(`${space} returned no image`);
  return output.url;
}

export interface TryOnResult { image: Buffer; engine: string }

/** The body photo wearing the garment, as a JPEG. Throws when no AI engine could do it. */
export async function aiTryOn(body: Buffer, garment: Buffer, category: TryOnCategory, description: string): Promise<TryOnResult> {
  const [person, piece] = await Promise.all([onWhite(body), onWhite(garment)]);

  const engines: [string, () => Promise<string>][] = [
    ["Leffa", () => predict("franciszzj/Leffa", "/leffa_predict_vt", [
      person.file,
      piece.file,
      false, // accelerate reference
      30,    // steps
      2.5,   // guidance scale
      42,    // seed
      category === "upper_body" ? "viton_hd" : "dress_code", // only DressCode knows lower body and dresses
      category,
      false, // repaint
    ])],
  ];
  if (category === "upper_body") {
    engines.push(["IDM-VTON", () => predict("yisol/IDM-VTON", "/tryon", [
      { background: person.file, layers: [], composite: null },
      piece.file,
      description,
      true,  // auto-masking
      false, // crop (the photo is already 3:4)
      30,    // steps
      42,    // seed
    ])]);
  }

  let url = "";
  let engine = "";
  let failure: unknown;
  for (const [name, run] of engines) {
    try {
      url = await run();
      engine = name;
      break;
    } catch (err) {
      failure = err;
      console.warn(`${name} unavailable:`, (err as { message?: string }).message ?? err);
    }
  }
  if (!url) throw failure;

  const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error("Couldn't download the try-on result");
  // Cut off the white padding so the result has the shape of the original photo.
  const full = await sharp(Buffer.from(await res.arrayBuffer())).resize(WIDTH, HEIGHT, { fit: "fill" }).toBuffer();
  const image = await sharp(full).extract(person.area).jpeg({ quality: 92 }).toBuffer();
  return { image, engine: `${engine} (${category})` };
}
