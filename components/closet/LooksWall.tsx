"use client";
import Image from "next/image";
import type { ClothingItem, SavedOutfit } from "@/types";

interface Props {
  outfits: SavedOutfit[];
  items: ClothingItem[];
  onPlace: (items: ClothingItem[]) => void;
}

/** Saved outfits hang as framed pictures; tap one to put that look back on the podium. */
export function LooksWall({ outfits, items, onPlace }: Props) {
  const byId = new Map(items.map((i) => [i.id, i]));
  const frames = outfits
    .map((o) => ({ outfit: o, pieces: o.item_ids.map((id) => byId.get(id)).filter(Boolean) as ClothingItem[] }))
    .filter((f) => f.pieces.length > 0);

  if (frames.length === 0) return null;

  return (
    <section className="closet-looks" aria-label="Saved outfits wall">
      <h2 className="closet-sign mb-3">Looks wall <span className="closet-sign-count">{frames.length}</span></h2>
      <div className="closet-looks-row">
        {frames.map(({ outfit, pieces }) => (
          <button
            key={outfit.id}
            type="button"
            onClick={() => onPlace(pieces)}
            aria-label={`Put this ${outfit.occasion} outfit (${pieces.length} pieces) on the podium`}
            className="closet-frame"
          >
            <span className="closet-frame-mat">
              {pieces.slice(0, 4).map((p) => (
                <span key={p.id} className="closet-frame-cell">
                  <Image src={p.thumbnail_url ?? p.photo_url} alt="" fill sizes="64px" loading="lazy" className="object-contain" />
                </span>
              ))}
            </span>
            <span className="closet-frame-caption">{outfit.occasion}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
