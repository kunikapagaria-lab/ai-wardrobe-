import { lookup } from "dns/promises";
import { isIP } from "net";

const MAX_IMAGE_BYTES = 12 * 1024 * 1024;

function isPrivateAddress(ip: string): boolean {
  if (ip.includes(":")) {
    const v6 = ip.toLowerCase();
    if (v6 === "::1" || v6 === "::" || v6.startsWith("fe80") || v6.startsWith("fc") || v6.startsWith("fd")) return true;
    const mapped = v6.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    return mapped ? isPrivateAddress(mapped[1]) : false;
  }
  const [a, b] = ip.split(".").map(Number);
  return (
    a === 10 || a === 127 || a === 0 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127) ||
    a >= 224
  );
}

// Built-in sample model photos used by the Try-On "Instant Demo Presets".
const TRUSTED_HOSTS = new Set(["images.unsplash.com"]);

function isOwnStorageUrl(u: URL): boolean {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return false;
  try {
    return u.protocol === "https:" && u.host === new URL(base).host && u.pathname.startsWith("/storage/v1/object/public/");
  } catch {
    return false;
  }
}

/**
 * Validates an image reference sent by a client before the server touches it.
 * - data: URLs must be images and under the size cap
 * - our own Supabase public storage is always allowed
 * - other https URLs are allowed only if `allowExternal` is set, and must not
 *   resolve to a private/internal address
 * Returns an error message, or null if the URL is fine.
 */
export async function checkImageUrl(raw: unknown, { allowExternal }: { allowExternal: boolean }): Promise<string | null> {
  if (typeof raw !== "string" || !raw) return "Invalid image URL";

  if (raw.startsWith("data:")) {
    if (!/^data:image\/(png|jpe?g|webp);base64,/i.test(raw)) return "Unsupported image data";
    return raw.length > MAX_IMAGE_BYTES * 1.4 ? "Image is too large" : null;
  }

  let u: URL;
  try { u = new URL(raw); } catch { return "Invalid image URL"; }
  if (u.protocol !== "https:") return "Only https image URLs are allowed";
  if (u.username || u.password) return "Invalid image URL";
  if (isOwnStorageUrl(u) || TRUSTED_HOSTS.has(u.hostname)) return null;
  if (!allowExternal) return "Image must be one uploaded to your wardrobe";

  const host = u.hostname.replace(/^\[|\]$/g, "");
  try {
    const addrs = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
    if (addrs.length === 0 || addrs.some((a) => isPrivateAddress(a.address))) return "That image URL isn't allowed";
  } catch {
    return "Couldn't reach that image URL";
  }
  return null;
}

/** Fetch an already-validated image URL: no redirects, timeout, size cap, image content-type only. */
export async function fetchImageBuffer(raw: string): Promise<Buffer> {
  if (raw.startsWith("data:")) return Buffer.from(raw.split(",")[1] ?? "", "base64");

  const res = await fetch(raw, { redirect: "error", signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error("Couldn't download the image");
  if (!(res.headers.get("content-type") ?? "").startsWith("image/")) throw new Error("URL is not an image");
  const len = Number(res.headers.get("content-length") ?? 0);
  if (len > MAX_IMAGE_BYTES) throw new Error("Image is too large");
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > MAX_IMAGE_BYTES) throw new Error("Image is too large");
  return buf;
}
