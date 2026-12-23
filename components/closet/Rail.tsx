"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Garment, GhostHanger, GARMENT_W } from "./Garment";
import type { ClothingItem } from "@/types";

interface Props {
  title: string;
  items: ClothingItem[];
  selectedIds: Set<string>;
  onToggle: (item: ClothingItem) => void;
  emptyLabel: string;
  side: "left" | "right" | "back";
  flat: boolean;
  isDimmed?: (item: ClothingItem) => boolean;
}

export function Rail({ title, items, selectedIds, onToggle, emptyLabel, side, flat, isDimmed }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [moving, setMoving] = useState(false);
  const raf = useRef(0);
  const stopTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Which garment is nearest the middle of the rail — it scales up and lifts.
  const updateActive = useCallback(() => {
    const el = scrollRef.current;
    if (!el || el.children.length === 0) return;
    const mid = el.scrollLeft + el.clientWidth / 2;
    let best = 0, bestDist = Infinity;
    Array.from(el.children).forEach((child, i) => {
      const c = child as HTMLElement;
      const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid);
      if (d < bestDist) { bestDist = d; best = i; }
    });
    setActive(best);
  }, []);

  const onScroll = () => {
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(updateActive);
    setMoving(true);
    clearTimeout(stopTimer.current);
    stopTimer.current = setTimeout(() => setMoving(false), 220);
  };

  useEffect(() => () => { cancelAnimationFrame(raf.current); clearTimeout(stopTimer.current); }, []);

  const nudge = (dir: -1 | 1) => scrollRef.current?.scrollBy({ left: dir * (GARMENT_W + 12) * 2, behavior: "smooth" });

  return (
    <section className={`closet-wall closet-wall-${side}`} aria-label={`${title} rail`}>
      <div className="flex items-center justify-between mb-2">
        <h2 className="closet-sign">{title} <span className="closet-sign-count">{items.length}</span></h2>
        {!flat && items.length > 2 && (
          <div className="flex gap-1">
            <button type="button" onClick={() => nudge(-1)} aria-label={`Scroll ${title} left`} className="closet-arrow"><ChevronLeft className="w-4 h-4" /></button>
            <button type="button" onClick={() => nudge(1)} aria-label={`Scroll ${title} right`} className="closet-arrow"><ChevronRight className="w-4 h-4" /></button>
          </div>
        )}
      </div>

      <div className="closet-rail-line" aria-hidden="true" />
      <div
        ref={scrollRef}
        onScroll={flat ? undefined : onScroll}
        role="group"
        aria-label={`${title}: ${items.length} pieces`}
        className={`closet-rail ${flat ? "closet-rail-flat" : "closet-rail-scroll"} ${moving ? "closet-moving" : ""}`}
      >
        {items.length === 0
          ? [0, 1, 2].map((i) => <GhostHanger key={i} label={emptyLabel} href="/wardrobe" />)
          : items.map((item, i) => (
              <Garment key={item.id} item={item} index={i} active={!flat && i === active} selected={selectedIds.has(item.id)} dimmed={isDimmed?.(item)} onToggle={onToggle} />
            ))}
      </div>
    </section>
  );
}
