import type { ClothingItem } from "@/types";
import { resolveColor } from "@/lib/colors";

// Rules for the 2.5D closet: which rail/shelf a piece lives on, and which pieces
// can share the podium. Shared by the client (tap to select) and the server
// (validating what the AI suggests), so both always agree.

export type Slot = "outerwear" | "top" | "fullbody" | "bottom" | "shoes" | "bag" | "jewelry" | "accessory";
export type Zone = "tops" | "bottoms" | "back" | "shelf";

const SLOT_BY_CATEGORY: Record<string, Slot> = {
  top: "top",
  bottom: "bottom",
  outerwear: "outerwear",
  dress: "fullbody", "co-ord": "fullbody", jumpsuit: "fullbody", traditional: "fullbody", activewear: "fullbody",
  shoes: "shoes",
  bag: "bag",
  necklace: "jewelry", ring: "jewelry", bracelet: "jewelry", bangle: "jewelry",
  accessory: "accessory", other: "accessory",
};

export const slotOf = (item: ClothingItem): Slot => SLOT_BY_CATEGORY[item.tags.category] ?? "accessory";

export function zoneOf(item: ClothingItem): Zone {
  const slot = slotOf(item);
  if (slot === "top") return "tops";
  if (slot === "bottom") return "bottoms";
  if (slot === "fullbody" || slot === "outerwear") return "back";
  return "shelf";
}

/** Does this piece have the given palette swatch (by resolved colour label)? */
export const matchesColor = (item: ClothingItem, label: string) =>
  item.tags.colors.some((c) => resolveColor(c).label === label);

// Top-to-bottom order on the podium.
const RANK: Record<Slot, number> = { outerwear: 0, top: 1, fullbody: 1, bottom: 2, shoes: 3, bag: 4, jewelry: 5, accessory: 6 };
export const podiumRank = (item: ClothingItem) => RANK[slotOf(item)];

// Jewellery and small accessories can stack up to a point; everything else is one per outfit.
const MAX_PER_SLOT: Partial<Record<Slot, number>> = { jewelry: 3, accessory: 2 };

/** Toggle `item` in/out of the outfit, swapping same-slot pieces and resolving dress-vs-separates clashes. */
export function applySelection(prev: ClothingItem[], item: ClothingItem): ClothingItem[] {
  if (prev.some((p) => p.id === item.id)) return prev.filter((p) => p.id !== item.id);

  const slot = slotOf(item);
  let next = prev;
  if (slot === "fullbody") next = next.filter((p) => !["top", "bottom", "fullbody"].includes(slotOf(p)));
  else if (slot === "top" || slot === "bottom") next = next.filter((p) => slotOf(p) !== "fullbody" && slotOf(p) !== slot);
  else if (!(slot in MAX_PER_SLOT)) next = next.filter((p) => slotOf(p) !== slot);
  else {
    const same = next.filter((p) => slotOf(p) === slot);
    if (same.length >= (MAX_PER_SLOT[slot] ?? 1)) next = next.filter((p) => p.id !== same[0].id); // drop the oldest
  }
  return [...next, item];
}

/** Rule-based completion used when the AI is unavailable: fill whichever core slots are empty. */
export function heuristicComplete(wardrobe: ClothingItem[], selected: ClothingItem[]): { ids: string[]; reasoning: string } {
  const have = new Set(selected.map(slotOf));
  const used = new Set(selected.map((s) => s.id));
  const pick = (slot: Slot) =>
    wardrobe.filter((i) => slotOf(i) === slot && !used.has(i.id)).sort((a, b) => Number(!!b.is_favorite) - Number(!!a.is_favorite))[0];

  const wanted: Slot[] = [];
  if (!have.has("fullbody")) {
    if (!have.has("top")) wanted.push("top");
    if (!have.has("bottom")) wanted.push("bottom");
  }
  if (!have.has("shoes")) wanted.push("shoes");

  const added = wanted.map(pick).filter(Boolean) as ClothingItem[];
  return {
    ids: added.map((a) => a.id),
    reasoning: added.length
      ? "The AI stylist is busy, so this is a quick pairing that fills in what was missing from your outfit."
      : "Your outfit already has all the basics — try swapping a piece or adding an accessory.",
  };
}
