"use client";
import Image from "next/image";
import Link from "next/link";
import { CATEGORY_LABELS } from "@/lib/utils";
import type { ClothingItem } from "@/types";

export interface ShelfSection {
  key: string;
  label: string;
  items: ClothingItem[];
}

interface Props {
  sections: ShelfSection[];
  selectedIds: Set<string>;
  onToggle: (item: ClothingItem) => void;
  isDimmed?: (item: ClothingItem) => boolean;
}

/** Shoes, bags and jewellery don't hang — they sit on lit shelves under the rails. Empty sections are hidden. */
export function Shelf({ sections, selectedIds, onToggle, isDimmed }: Props) {
  const filled = sections.filter((s) => s.items.length > 0);

  return (
    <section className="closet-shelf" aria-label="Accessories shelves">
      <h2 className="closet-sign mb-3">Shelves <span className="closet-sign-count">{filled.reduce((n, s) => n + s.items.length, 0)}</span></h2>

      {filled.length === 0 ? (
        <Link href="/wardrobe" className="closet-shelf-empty">
          + Add shoes, bags or jewellery and they&apos;ll appear here
        </Link>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filled.map((section) => (
            <div key={section.key} className="closet-shelf-unit">
              <p className="closet-shelf-label">{section.label}</p>
              <div className="closet-shelf-row" role="group" aria-label={`${section.label}: ${section.items.length} pieces`}>
                {section.items.map((item) => {
                  const label = item.name || CATEGORY_LABELS[item.tags.category] || item.tags.category;
                  const selected = selectedIds.has(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onToggle(item)}
                      aria-pressed={selected}
                      aria-label={`${label}${selected ? " — on the podium, tap to remove" : " — tap to place on the podium"}`}
                      className={`closet-tile ${selected ? "closet-tile-selected" : ""} ${isDimmed?.(item) ? "closet-dim" : ""}`}
                    >
                      <span className="closet-tile-img">
                        <Image src={item.thumbnail_url ?? item.photo_url} alt="" fill sizes="88px" loading="lazy" className="object-contain" />
                      </span>
                      <span className="closet-tile-caption">{label}</span>
                      {selected && <span className="closet-onpodium closet-onpodium-tile">On podium</span>}
                    </button>
                  );
                })}
              </div>
              <div className="closet-shelf-board" aria-hidden="true" />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
