import type { ClothingCategory, ClothingItem } from "@/types";

// The demo garments shipped in /public/home, shared by every preview on the homepage.
interface HomePiece { file: string; name: string; category: ClothingCategory; hex: string; colorName: string }

export const HOME_PIECES: HomePiece[] = [
  { file: "black-blazer", name: "Black Blazer", category: "outerwear", hex: "#2C2C2A", colorName: "Black" },
  { file: "black-trousers", name: "Black Trousers", category: "bottom", hex: "#2C2C2A", colorName: "Black" },
  { file: "black-ankle-boots", name: "Black Ankle Boots", category: "shoes", hex: "#2C2C2A", colorName: "Black" },
  { file: "emerald-blouse", name: "Emerald Blouse", category: "top", hex: "#2F6B4F", colorName: "Emerald" },
  { file: "white-sneakers", name: "White Sneakers", category: "shoes", hex: "#E9E5DB", colorName: "White" },
  { file: "gold-necklace", name: "Gold Necklace", category: "necklace", hex: "#C9A24B", colorName: "Gold" },
  { file: "striped-tshirt", name: "Striped T-Shirt", category: "top", hex: "#33476B", colorName: "Navy" },
  { file: "blue-jeans", name: "Blue Jeans", category: "bottom", hex: "#4A6FA5", colorName: "Blue" },
  { file: "denim-jacket", name: "Denim Jacket", category: "outerwear", hex: "#4A6FA5", colorName: "Blue" },
  { file: "brown-handbag", name: "Brown Handbag", category: "bag", hex: "#7A4B2A", colorName: "Brown" },
  { file: "pink-knit-top", name: "Pink Knit Top", category: "top", hex: "#E59AAE", colorName: "Pink" },
  { file: "beige-pleated-skirt", name: "Beige Pleated Skirt", category: "bottom", hex: "#D9C7A5", colorName: "Beige" },
  { file: "beige-trench-coat", name: "Beige Trench", category: "outerwear", hex: "#D9C7A5", colorName: "Beige" },
  { file: "red-midi-dress", name: "Red Midi Dress", category: "dress", hex: "#B8352E", colorName: "Red" },
  { file: "cream-wide-leg-pants", name: "Cream Wide-Leg Pants", category: "bottom", hex: "#EDE4D0", colorName: "Cream" },
];

/** A garment as the podium expects it. */
export const toItem = (p: HomePiece): ClothingItem => ({
  id: p.file, user_id: "", photo_url: `/home/${p.file}.png`, thumbnail_url: `/home/${p.file}.png`, name: p.name,
  tags: { category: p.category, colors: [p.colorName], style: [], occasion: [], season: [], confidence: 1 },
  is_favorite: false, wear_count: 0, created_at: "", updated_at: "",
});

export const piece = (file: string): ClothingItem => {
  const p = HOME_PIECES.find((x) => x.file === file);
  if (!p) throw new Error(`Unknown home piece: ${file}`);
  return toItem(p);
};
