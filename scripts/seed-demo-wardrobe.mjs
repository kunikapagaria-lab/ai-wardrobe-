// Adds the 18 sample cutouts in seed/demo-wardrobe/ to the demo account's wardrobe.
// Safe to re-run: pieces that are already there are skipped. Never deletes anything.
//   node --env-file=.env.local scripts/seed-demo-wardrobe.mjs
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "seed", "demo-wardrobe");

// slug -> [name, category, colors, style, occasion, season, material, fit]
const PIECES = {
  "beige-pleated-skirt":   ["Beige Pleated Skirt", "bottom", ["beige"], ["minimalist", "smart-casual"], ["work", "brunch", "date"], ["spring", "autumn"], "chiffon", "flowy"],
  "beige-trench-coat":     ["Beige Trench Coat", "outerwear", ["beige"], ["smart-casual", "minimalist"], ["work", "travel", "casual"], ["autumn", "spring"], "cotton", "regular"],
  "black-ankle-boots":     ["Black Ankle Boots", "shoes", ["black"], ["smart-casual", "streetwear"], ["work", "party", "casual"], ["autumn", "winter"], "leather", "regular"],
  "black-blazer":          ["Black Blazer", "outerwear", ["black"], ["formal", "business"], ["work", "formal", "party"], ["all-season"], "wool blend", "tailored"],
  "black-trousers":        ["Black Trousers", "bottom", ["black"], ["business", "formal"], ["work", "formal", "college"], ["all-season"], "polyester", "straight"],
  "blue-jeans":            ["Blue Jeans", "bottom", ["blue"], ["casual", "streetwear"], ["casual", "college", "travel"], ["all-season"], "denim", "straight"],
  "brown-handbag":         ["Brown Handbag", "bag", ["brown"], ["smart-casual", "minimalist"], ["work", "date", "casual"], ["all-season"], "leather", "structured"],
  "cream-wide-leg-pants":  ["Cream Wide-Leg Pants", "bottom", ["cream"], ["minimalist", "smart-casual"], ["work", "brunch", "travel"], ["spring", "summer"], "linen blend", "wide-leg"],
  "denim-jacket":          ["Denim Jacket", "outerwear", ["blue"], ["casual", "streetwear"], ["casual", "college", "travel"], ["spring", "autumn"], "denim", "regular"],
  "denim-shorts":          ["Denim Shorts", "bottom", ["blue"], ["casual"], ["casual", "beach", "college"], ["summer"], "denim", "relaxed"],
  "emerald-blouse":        ["Emerald Blouse", "top", ["green"], ["smart-casual", "party"], ["work", "date", "party"], ["all-season"], "satin", "relaxed"],
  "gold-necklace":         ["Gold Necklace", "necklace", ["gold"], ["minimalist", "party"], ["date", "party", "formal"], ["all-season"], "metal", "one-size"],
  "pink-knit-top":         ["Pink Knit Top", "top", ["pink"], ["casual", "minimalist"], ["casual", "date", "college"], ["autumn", "winter"], "knit", "regular"],
  "red-midi-dress":        ["Red Midi Dress", "dress", ["red"], ["party", "vintage"], ["date", "party", "formal"], ["spring", "autumn"], "crepe", "fitted"],
  "striped-tshirt":        ["Striped T-Shirt", "top", ["white", "navy"], ["casual", "minimalist"], ["casual", "college", "travel"], ["spring", "summer"], "cotton", "regular"],
  "white-shirt":           ["White Shirt", "top", ["white"], ["business", "smart-casual"], ["work", "formal", "college"], ["all-season"], "cotton", "regular"],
  "white-sneakers":        ["White Sneakers", "shoes", ["white"], ["casual", "streetwear"], ["casual", "college", "travel"], ["all-season"], "leather", "regular"],
  "yellow-summer-dress":   ["Yellow Summer Dress", "dress", ["yellow"], ["casual", "bohemian"], ["brunch", "beach", "date"], ["summer", "spring"], "cotton", "flowy"],
};

const s = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
const { data: auth, error: authErr } = await s.auth.signInWithPassword({ email: process.env.WARDROBE_DEMO_EMAIL, password: process.env.WARDROBE_DEMO_PASSWORD });
if (authErr) { console.error("Login failed:", authErr.message); process.exit(1); }
const uid = auth.user.id;

const { data: existing } = await s.from("clothing_items").select("photo_url").eq("user_id", uid);
const have = (slug) => (existing ?? []).some((r) => r.photo_url.includes(`/demo/${slug}.png`));

let added = 0, skipped = 0;
for (const [slug, [name, category, colors, style, occasion, season, material, fit]] of Object.entries(PIECES)) {
  if (have(slug)) { skipped++; continue; }
  const path = `${uid}/demo/${slug}.png`;
  const { error: upErr } = await s.storage.from("clothing-photos").upload(path, readFileSync(join(dir, `${slug}.png`)), { contentType: "image/png", upsert: false });
  if (upErr && !/exists|duplicate/i.test(upErr.message)) { console.error(slug, "upload failed:", upErr.message); continue; }
  const url = s.storage.from("clothing-photos").getPublicUrl(path).data.publicUrl;
  const { error } = await s.from("clothing_items").insert({
    user_id: uid, name, photo_url: url, thumbnail_url: url,
    tags: { category, colors, style, occasion, season, pattern: colors.length > 1 ? "striped" : "solid", material, fit, confidence: 1 },
  });
  if (error) { console.error(slug, "insert failed:", error.message); continue; }
  added++; console.log("added", name);
}
console.log(`done — ${added} added, ${skipped} already there`);
