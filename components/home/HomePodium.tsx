"use client";
import { useMemo, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { Hand } from "lucide-react";
import { OutfitStage } from "@/components/closet/OutfitStage";
import { podiumRank } from "@/lib/closet";
import type { ClothingCategory, ClothingItem } from "@/types";

// A live taste of the closet's podium, using a few demo garments shipped with the site.
const piece = (file: string, name: string, category: ClothingCategory): ClothingItem => ({
  id: file, user_id: "", photo_url: `/home/${file}.png`, thumbnail_url: `/home/${file}.png`, name,
  tags: { category, colors: [], style: [], occasion: [], season: [], confidence: 1 },
  is_favorite: false, wear_count: 0, created_at: "", updated_at: "",
});

const P = {
  blazer: piece("black-blazer", "Black Blazer", "outerwear"),
  trousers: piece("black-trousers", "Black Trousers", "bottom"),
  blouse: piece("emerald-blouse", "Emerald Blouse", "top"),
  sneakers: piece("white-sneakers", "White Sneakers", "shoes"),
  necklace: piece("gold-necklace", "Gold Necklace", "necklace"),
  tee: piece("striped-tshirt", "Striped T-Shirt", "top"),
  jeans: piece("blue-jeans", "Blue Jeans", "bottom"),
  jacket: piece("denim-jacket", "Denim Jacket", "outerwear"),
  bag: piece("brown-handbag", "Brown Handbag", "bag"),
  knit: piece("pink-knit-top", "Pink Knit Top", "top"),
  skirt: piece("beige-pleated-skirt", "Beige Pleated Skirt", "bottom"),
  trench: piece("beige-trench-coat", "Beige Trench", "outerwear"),
  boots: piece("black-ankle-boots", "Black Ankle Boots", "shoes"),
  dress: piece("red-midi-dress", "Red Midi Dress", "dress"),
};

const LOOKS = [
  { id: "office", label: "Office", pieces: [P.blazer, P.blouse, P.trousers, P.sneakers, P.necklace] },
  { id: "weekend", label: "Weekend", pieces: [P.jacket, P.tee, P.jeans, P.sneakers, P.bag] },
  { id: "brunch", label: "Brunch", pieces: [P.trench, P.knit, P.skirt, P.boots] },
  { id: "evening", label: "Evening", pieces: [P.dress, P.boots, P.necklace] },
];

export function HomePodium() {
  const reduce = useReducedMotion();
  const [look, setLook] = useState(LOOKS[0]);
  const pieces = useMemo(() => [...look.pieces].sort((a, b) => podiumRank(a) - podiumRank(b)), [look]);

  return (
    <div className="home-podium">
      <div className="closet-stage-box">
        <div className="closet-spotlight" aria-hidden="true" />
        <div className="closet-podium-disc" aria-hidden="true" />
        <div className="closet-podium-shadow" aria-hidden="true" />
        <div className="closet-display" aria-live="polite">
          <OutfitStage pieces={pieces} animate={!reduce} draggable />
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-2 mt-3" role="group" aria-label="Try a look">
        {LOOKS.map((l) => (
          <button
            key={l.id}
            type="button"
            onClick={() => setLook(l)}
            aria-pressed={look.id === l.id}
            className="px-4 py-1.5 rounded-full text-xs font-semibold border transition-colors"
            style={look.id === l.id ? { background: "var(--w-primary)", color: "var(--w-primary-text)", borderColor: "var(--w-primary)" } : { background: "transparent", color: "var(--w-text-muted)", borderColor: "var(--w-border)" }}
          >
            {l.label}
          </button>
        ))}
      </div>
      <p className="flex items-center justify-center gap-1.5 text-[11px] mt-2" style={{ color: "var(--w-text-muted)" }}>
        <Hand className="w-3 h-3" /> Try it — swap a look, or drag any piece around
      </p>
    </div>
  );
}
