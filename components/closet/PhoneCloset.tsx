"use client";
import Image from "next/image";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "framer-motion";
import { ShoppingBag, Plus } from "lucide-react";
import { OutfitStage } from "./OutfitStage";
import { CABINET_ORDER, CABINET_TITLES } from "./CabinetRoom";
import { CATEGORY_LABELS } from "@/lib/utils";
import { cabinetOf, type Cabinet } from "@/lib/closet";
import type { ClothingItem } from "@/types";

interface Props {
  items: ClothingItem[];
  selectedIds: Set<string>;
  onToggle: (item: ClothingItem) => void;
  pieces: ClothingItem[];
  isDimmed?: (item: ClothingItem) => boolean;
  onAdd: () => void;
  onFind?: (cabinet: Cabinet) => void;
  /** Chips and actions for the outfit, shown right under the podium. */
  controls: ReactNode;
}

const N = CABINET_ORDER.length;
const wrap = (i: number) => ((i % N) + N) % N;

/**
 * The closet on a phone: the podium stays pinned at the top so every tap shows its result,
 * and the cabinets are tabs below it. Swipe the pieces sideways to flip to the next cabinet (it loops).
 */
export function PhoneCloset({ items, selectedIds, onToggle, pieces, isDimmed, onAdd, onFind, controls }: Props) {
  const reduce = useReducedMotion();
  const [tab, setTab] = useState(2); // Tops
  const touch = useRef<{ x: number; y: number } | null>(null);
  const tabsRef = useRef<HTMLDivElement>(null);

  const groups = useMemo(() => {
    const m = new Map<Cabinet, ClothingItem[]>();
    CABINET_ORDER.forEach((k) => m.set(k, []));
    items.forEach((i) => m.get(cabinetOf(i))?.push(i));
    return m;
  }, [items]);

  const go = (i: number) => {
    const n = wrap(i);
    setTab(n);
    tabsRef.current?.querySelectorAll<HTMLElement>("[role=tab]")[n]?.scrollIntoView({ inline: "center", block: "nearest", behavior: reduce ? "auto" : "smooth" });
  };

  const key = CABINET_ORDER[tab];
  const list = groups.get(key) ?? [];
  const { title, empty } = CABINET_TITLES[key];

  return (
    <div className="ph-closet">
      <div className="ph-stage" aria-label="The podium">
        <div className="ph-stage-inner">
          <div className="closet-stage-box">
            <div className="closet-spotlight" aria-hidden="true" />
            <div className="closet-podium-disc" aria-hidden="true" />
            <div className="closet-podium-shadow" aria-hidden="true" />
            <div className="closet-display" aria-live="polite">
              <OutfitStage pieces={pieces} animate={!reduce} draggable />
            </div>
          </div>
        </div>
        {pieces.length === 0 && <p className="ph-hint">Tap a piece below to dress the podium</p>}
      </div>

      {controls}

      <div className="ph-tabs" role="tablist" aria-label="Cabinets" ref={tabsRef}>
        {CABINET_ORDER.map((k, i) => (
          <button key={k} type="button" role="tab" aria-selected={tab === i} className={`ph-tab ${tab === i ? "ph-tab-on" : ""}`} onClick={() => go(i)}>
            {CABINET_TITLES[k].title} <span>{groups.get(k)?.length ?? 0}</span>
          </button>
        ))}
      </div>

      <section
        className="ph-cabinet"
        aria-label={`${title} cabinet`}
        onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
        onTouchEnd={(e) => {
          const t = touch.current; touch.current = null;
          if (!t) return;
          const dx = e.changedTouches[0].clientX - t.x, dy = e.changedTouches[0].clientY - t.y;
          if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(tab + (dx < 0 ? 1 : -1));
        }}
      >
        {list.length === 0 ? (
          <div className="ph-empty">
            <p>No {title.toLowerCase()} yet.</p>
            <button type="button" className="closet-action" onClick={onAdd}><Plus className="w-4 h-4" /> {empty}</button>
          </div>
        ) : (
          <ul className="ph-grid">
            {list.map((item) => {
              const label = item.name || CATEGORY_LABELS[item.tags.category] || item.tags.category;
              const sel = selectedIds.has(item.id);
              const cutout = !!item.thumbnail_url;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`ph-tile ${sel ? "ph-tile-on" : ""} ${isDimmed?.(item) ? "closet-dim" : ""}`}
                    onClick={() => onToggle(item)}
                    aria-pressed={sel}
                    aria-label={`${label}${sel ? " — on the podium, tap to remove" : " — tap to place on the podium"}`}
                  >
                    <span className={`ph-tile-img ${cutout ? "" : "cab-photo"}`}>
                      <Image src={item.thumbnail_url ?? item.photo_url} alt="" fill sizes="33vw" loading="lazy" className={cutout ? "object-contain" : "object-cover"} />
                    </span>
                    <span className="ph-tile-name">{label}</span>
                    {sel && <span className="ph-tile-badge">On podium</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {onFind && list.length <= 2 && (
          <button type="button" className="ph-find" onClick={() => onFind(key)}>
            <ShoppingBag className="w-4 h-4" /> {list.length === 0 ? "Find one to buy" : "Find more to buy"}
          </button>
        )}
      </section>
    </div>
  );
}
