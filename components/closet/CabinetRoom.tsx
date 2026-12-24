"use client";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { Plus } from "lucide-react";
import { OutfitStage } from "./OutfitStage";
import { CATEGORY_LABELS } from "@/lib/utils";
import { cabinetOf, type Cabinet } from "@/lib/closet";
import type { ClothingItem } from "@/types";

// Design size of the scene; it is scaled down to fit the page, never up.
const DESIGN_W = 1190;
const DESIGN_H = 660;
const GAP = 18;
const ROW = 98;     // height of one row of garments in a card
const HEAD = 70;    // title + rail

interface Spec {
  key: Cabinet;
  title: string;
  empty: string;
  x: number;       // centre, relative to the podium
  ry: number;      // how far it turns toward the podium
  z: number;
  /** vertical placement: stacked with the other cabinets of its column, nudged up/down */
  column: "L-inner" | "L-outer" | "R-inner" | "R-outer";
  shift: number;
  cap: number;     // tallest the closed card may be
}

// Two columns each side: the inner one beside the podium, the outer one staggered up/down.
const SPECS: Spec[] = [
  { key: "dress",     title: "Dresses",          empty: "Add a dress",     x: -262, ry:  9, z: -30, column: "L-inner", shift: 0,   cap: 270 },
  { key: "top",       title: "Tops",             empty: "Add a top",       x: -262, ry:  9, z: -30, column: "L-inner", shift: 0,   cap: 310 },
  { key: "outerwear", title: "Outerwear",        empty: "Add a coat",      x: -474, ry: 14, z:   0, column: "L-outer", shift: -40, cap: 360 },
  { key: "bottom",    title: "Bottoms",          empty: "Add a bottom",    x:  262, ry: -9, z: -30, column: "R-inner", shift: 0,   cap: 370 },
  { key: "shoes",     title: "Shoes",            empty: "Add shoes",       x:  474, ry:-14, z:   0, column: "R-outer", shift: 28,  cap: 270 },
  { key: "acc",       title: "Bags & Jewellery", empty: "Add a bag",       x:  474, ry:-14, z:   0, column: "R-outer", shift: 28,  cap: 310 },
];

const cardHeight = (n: number, cap: number) => Math.min(cap, HEAD + Math.max(1, Math.ceil(n / 2)) * ROW);
const OPEN_H = 420;
const OPEN_SCALE = 1.25;

interface Props {
  items: ClothingItem[];
  selectedIds: Set<string>;
  onToggle: (item: ClothingItem) => void;
  /** The pieces standing on the podium, for the centre of the scene. */
  pieces: ClothingItem[];
  isDimmed?: (item: ClothingItem) => boolean;
  onAdd: () => void;
}

export function CabinetRoom({ items, selectedIds, onToggle, pieces, isDimmed, onAdd }: Props) {
  const reduce = useReducedMotion();
  const wrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [width, setWidth] = useState(DESIGN_W);
  const [focus, setFocus] = useState<Cabinet | null>(null);

  // Fit the fixed-size scene to whatever width the page gives us.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => { const w = el.clientWidth; setWidth(w); setScale(Math.min(1, w / DESIGN_W)); };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!focus) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setFocus(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focus]);

  const groups = useMemo(() => {
    const m = new Map<Cabinet, ClothingItem[]>();
    SPECS.forEach((s) => m.set(s.key, []));
    items.forEach((i) => m.get(cabinetOf(i))?.push(i));
    return m;
  }, [items]);

  // Closed-card geometry: heights follow how much each cabinet holds; columns are stacked and centred.
  const layout = useMemo(() => {
    const out = new Map<Cabinet, { h: number; y: number }>();
    const columns = new Map<Spec["column"], Spec[]>();
    SPECS.forEach((s) => columns.set(s.column, [...(columns.get(s.column) ?? []), s]));
    columns.forEach((specs) => {
      const hs = specs.map((s) => cardHeight(groups.get(s.key)!.length, s.cap));
      const total = hs.reduce((a, b) => a + b, 0) + GAP * (specs.length - 1);
      let top = -total / 2 - 30 + specs[0].shift;
      specs.forEach((s, i) => { out.set(s.key, { h: hs[i], y: top + hs[i] / 2 }); top += hs[i] + GAP; });
    });
    return out;
  }, [groups]);

  // A gentle look-around with the mouse (skipped for reduced motion and while a cabinet is open).
  const onMove = useCallback((e: React.MouseEvent) => {
    const stage = stageRef.current;
    if (!stage || reduce || focus) return;
    const r = e.currentTarget.getBoundingClientRect();
    const mx = (e.clientX - r.left) / r.width - 0.5;
    const my = (e.clientY - r.top) / r.height - 0.5;
    stage.style.transform = `rotateX(${my * -3 + 0.5}deg) rotateY(${mx * 8}deg)`;
  }, [reduce, focus]);
  const onLeave = () => { if (stageRef.current) stageRef.current.style.transform = ""; };

  return (
    <section
      ref={wrapRef}
      className="cab-wrap"
      style={{ height: DESIGN_H * scale }}
      aria-label="Your wardrobe cabinets around the podium"
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      onClick={(e) => { if (focus && !(e.target as HTMLElement).closest(".cab-panel")) setFocus(null); }}
    >
      <div className="cab-scene" style={{ width: DESIGN_W, height: DESIGN_H, transform: `scale(${scale})`, left: (width - DESIGN_W * scale) / 2 }}>
        <div className="cab-persp">
          <div className="cab-camera">
            <div className="cab-stage" ref={stageRef} style={reduce ? { transition: "none" } : undefined}>
              <div className="cab-podium" aria-live="polite">
                <div className="cab-cone" aria-hidden="true" />
                <div className="cab-glow" aria-hidden="true" />
                <div className="cab-disc" aria-hidden="true" />
                <div className="cab-outfit"><OutfitStage pieces={pieces} animate={!reduce} /></div>
                {pieces.length === 0 && <p className="cab-empty">Open a cabinet and tap a piece to dress the podium.</p>}
              </div>

              {SPECS.map((s) => {
                const list = groups.get(s.key)!;
                const { h, y } = layout.get(s.key)!;
                const open = focus === s.key;
                const side = Math.sign(s.x);
                const style = {
                  ["--x" as string]: `${open ? side * 340 : s.x}px`,
                  ["--y" as string]: `${open ? -30 : y}px`,
                  ["--z" as string]: `${open ? 240 : s.z}px`,
                  ["--ry" as string]: `${open ? -side * 4 : s.ry}deg`,
                  ["--s" as string]: open ? OPEN_SCALE : 1,
                  ["--h" as string]: `${open ? Math.max(h, OPEN_H) : h}px`,
                  zIndex: open ? 5 : undefined,
                };
                const shown = open ? list : list.slice(0, 2 * Math.floor((h - HEAD) / ROW));
                const hidden = list.length - shown.length;
                return (
                  <div key={s.key} className={`cab-panel ${open ? "cab-open" : ""} ${focus && !open ? "cab-away" : ""}`} style={style} role="group" aria-label={`${s.title} cabinet, ${list.length} pieces`}>
                    <div className="cab-wall" aria-hidden="true" />
                    <button type="button" className="cab-title" onClick={() => setFocus(open ? null : s.key)} aria-expanded={open} aria-label={`${open ? "Close" : "Open"} the ${s.title} cabinet`}>
                      {s.title}<small>{list.length} piece{list.length === 1 ? "" : "s"}</small>
                    </button>
                    <div className="cab-rail" aria-hidden="true" />
                    {list.length === 0 ? (
                      <button type="button" className="cab-add" onClick={onAdd}><Plus className="w-4 h-4" /> {s.empty}</button>
                    ) : (
                      <div className="cab-inside" onClick={() => { if (!open) setFocus(s.key); }}>
                        {shown.map((item) => {
                          const label = item.name || CATEGORY_LABELS[item.tags.category] || item.tags.category;
                          const sel = selectedIds.has(item.id);
                          const cutout = !!item.thumbnail_url;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              className={`cab-tile ${sel ? "cab-sel" : ""} ${isDimmed?.(item) ? "closet-dim" : ""}`}
                              tabIndex={open ? 0 : -1}
                              onClick={(e) => { if (open) { e.stopPropagation(); onToggle(item); } }}
                              aria-pressed={sel}
                              aria-label={`${label}${sel ? " — on the podium, tap to remove" : " — tap to place on the podium"}`}
                            >
                              <span className={`cab-tile-img ${cutout ? "" : "cab-photo"}`}>
                                <Image src={item.thumbnail_url ?? item.photo_url} alt="" fill sizes="110px" loading="lazy" className={cutout ? "object-contain" : "object-cover"} />
                              </span>
                              <span className="cab-tile-name">{label}</span>
                              {sel && <span className="cab-badge">On podium</span>}
                            </button>
                          );
                        })}
                        {hidden > 0 && <button type="button" className="cab-more" onClick={() => setFocus(s.key)}>+{hidden} more</button>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      <button type="button" className={`closet-action cab-back ${focus ? "cab-back-on" : ""}`} onClick={() => setFocus(null)} tabIndex={focus ? 0 : -1}>← Back to the room</button>
    </section>
  );
}
