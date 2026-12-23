"use client";
import Image from "next/image";
import { useState } from "react";
import { CATEGORY_LABELS } from "@/lib/utils";
import type { ClothingItem } from "@/types";

export const GARMENT_W = 132;
const IMG_H = 168;

function Hanger() {
  return (
    <svg viewBox="0 0 64 30" width="56" height="26" aria-hidden="true" className="closet-hanger">
      <path d="M32 2c-3 0-5 2-5 4.5 0 2 1.6 3.2 3.2 4L32 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M32 12 5 24c-2 1-1.4 4 1 4h52c2.4 0 3-3 1-4L32 12Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

interface Props {
  item: ClothingItem;
  selected: boolean;
  active: boolean;
  index: number;
  dimmed?: boolean;
  onToggle: (item: ClothingItem) => void;
}

/**
 * One hanging piece. Real cutouts hang straight on a hanger; items without a
 * clean cutout fall back to a polaroid clipped to the line, so a rail never
 * shows a wrinkled photo pretending to be a cutout.
 */
export function Garment({ item, selected, active, index, dimmed, onToggle }: Props) {
  const label = item.name || CATEGORY_LABELS[item.tags.category] || item.tags.category;
  const hasCutout = !!item.thumbnail_url;
  const src = item.thumbnail_url ?? item.photo_url;
  const neverWorn = !item.last_worn_at;
  // Added in the last minute (e.g. just uploaded): drop it onto its hanger once.
  const [fresh] = useState(() => Date.now() - new Date(item.created_at).getTime() < 60_000);

  return (
    <div
      className={`closet-garment ${hasCutout ? "closet-garment-cutout" : ""} ${active ? "closet-garment-active" : ""} ${selected ? "closet-garment-selected" : ""} ${dimmed ? "closet-dim" : ""} ${fresh ? "closet-garment-new" : ""}`}
      style={{ width: GARMENT_W, ["--sway-delay" as string]: `${(index % 7) * -0.6}s` }}
    >
      <button
        type="button"
        onClick={() => onToggle(item)}
        aria-pressed={selected}
        aria-label={`${label}${selected ? " — on the podium, tap to remove" : " — tap to place on the podium"}`}
        className="closet-garment-btn"
      >
        <span className="closet-swing">
          {hasCutout ? <Hanger /> : <span className="closet-clip" aria-hidden="true" />}
          <span className={hasCutout ? "closet-cutout" : "closet-polaroid"} style={{ height: IMG_H }}>
            <Image
              src={src}
              alt=""
              fill
              sizes="132px"
              loading="lazy"
              className={hasCutout ? "object-contain" : "object-cover"}
              style={hasCutout ? { padding: 4 } : undefined}
            />
          </span>
        </span>
        <span className="closet-caption">{label}</span>
        {neverWorn && <span className="closet-tag">Never worn</span>}
        {selected && <span className="closet-onpodium">On podium</span>}
      </button>
    </div>
  );
}

export function GhostHanger({ label, href }: { label: string; href: string }) {
  return (
    <a href={href} className="closet-garment closet-ghost" style={{ width: GARMENT_W }} aria-label={`${label} — add to your wardrobe`}>
      <span className="closet-swing">
        <Hanger />
        <span className="closet-ghost-box" style={{ height: IMG_H }}>
          <span className="text-2xl leading-none">+</span>
          <span className="text-[11px] font-medium mt-1">{label}</span>
        </span>
      </span>
    </a>
  );
}
