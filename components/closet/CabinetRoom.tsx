"use client";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { OutfitStage } from "./OutfitStage";
import { CATEGORY_LABELS } from "@/lib/utils";
import { cabinetOf, type Cabinet } from "@/lib/closet";
import type { ClothingItem } from "@/types";

// A close-up of the podium: the nearest cabinet each side is shown at full size,
// the next one peeks in from the screen edge, and arrows slide the rest round.
// Nothing is shrunk to fit — what doesn't fit is simply out of frame until you slide to it.

const SCENE_H = 720;
const HEAD = 84;     // title + rail
const ROW = 150;     // one row of garments
const MAX_H = 520;   // tallest a closed card gets; longer ones scroll when opened
const OPEN_MIN = 340;
const OPEN_MAX = 560;

const TITLES: Record<Cabinet, { title: string; empty: string }> = {
  top: { title: "Tops", empty: "Add a top" },
  dress: { title: "Dresses", empty: "Add a dress" },
  outerwear: { title: "Outerwear", empty: "Add a coat" },
  bottom: { title: "Bottoms", empty: "Add a bottom" },
  shoes: { title: "Shoes", empty: "Add shoes" },
  acc: { title: "Bags & Jewellery", empty: "Add a bag" },
};
// Nearest the podium first.
const LEFT: Cabinet[] = ["top", "dress", "outerwear"];
const RIGHT: Cabinet[] = ["bottom", "shoes", "acc"];

const cardHeight = (n: number) => Math.min(MAX_H, HEAD + Math.max(1, Math.ceil(n / 2)) * ROW);

interface Slot { x: number; y: number; z: number; ry: number; s: number; visible: boolean; near: boolean }
/** Where a cabinet stands, given how far it is from the front of its side's queue. */
function slotFor(side: -1 | 1, rel: number): Slot {
  if (rel === 0) return { x: side * 410, y: -10, z: 0, ry: -side * 8, s: 1, visible: true, near: true };
  if (rel === 1) return { x: side * 700, y: 20, z: -170, ry: -side * 16, s: 0.9, visible: true, near: false };
  if (rel < 0) return { x: side * 130, y: -10, z: -520, ry: 0, s: 0.6, visible: false, near: false }; // slid behind the podium
  return { x: side * 1000, y: 20, z: -250, ry: -side * 16, s: 0.85, visible: false, near: false };      // waiting off to the side
}

interface Props {
  items: ClothingItem[];
  selectedIds: Set<string>;
  onToggle: (item: ClothingItem) => void;
  pieces: ClothingItem[];
  isDimmed?: (item: ClothingItem) => boolean;
  onAdd: () => void;
}

export function CabinetRoom({ items, selectedIds, onToggle, pieces, isDimmed, onAdd }: Props) {
  const reduce = useReducedMotion();
  const wrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [unit, setUnit] = useState(1);
  const [width, setWidth] = useState(1300);
  const [focus, setFocus] = useState<Cabinet | null>(null);
  const [offs, setOffs] = useState<{ l: number; r: number }>({ l: 0, r: 0 });

  // A gentle size adjustment for the screen — never shrinking things to fit more in.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => { const w = el.clientWidth; setWidth(w); setUnit(Math.min(1.12, Math.max(0.82, w / 1320))); };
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
    [...LEFT, ...RIGHT].forEach((k) => m.set(k, []));
    items.forEach((i) => m.get(cabinetOf(i))?.push(i));
    return m;
  }, [items]);

  const onMove = useCallback((e: React.MouseEvent) => {
    const stage = stageRef.current;
    if (!stage || reduce || focus) return;
    const r = e.currentTarget.getBoundingClientRect();
    const mx = (e.clientX - r.left) / r.width - 0.5;
    const my = (e.clientY - r.top) / r.height - 0.5;
    stage.style.transform = `rotateX(${my * -2 + 0.4}deg) rotateY(${mx * 4}deg)`;
  }, [reduce, focus]);
  const onLeave = () => { if (stageRef.current) stageRef.current.style.transform = ""; };

  const slide = (side: "l" | "r", dir: -1 | 1) => {
    setFocus(null);
    setOffs((o) => ({ ...o, [side]: Math.max(0, Math.min(1, o[side] + dir)) }));
  };

  const renderCabinet = (key: Cabinet, side: -1 | 1, idx: number) => {
    const list = groups.get(key)!;
    const off = side === -1 ? offs.l : offs.r;
    const rel = idx - off;
    const slot = slotFor(side, rel);
    const open = focus === key;
    const h = cardHeight(list.length);
    const shown = open ? list : list.slice(0, 2 * Math.floor((h - HEAD) / ROW));
    const hidden = list.length - shown.length;
    const style = {
      ["--x" as string]: `${open ? side * 440 : slot.x}px`,
      ["--y" as string]: `${open ? -20 : slot.y}px`,
      ["--z" as string]: `${open ? 150 : slot.z}px`,
      ["--ry" as string]: `${open ? 0 : slot.ry}deg`,
      ["--s" as string]: open ? 1.04 : slot.s,
      ["--h" as string]: `${open ? Math.min(OPEN_MAX, Math.max(OPEN_MIN, HEAD + Math.ceil(list.length / 2) * ROW)) : h}px`,
      opacity: slot.visible ? undefined : 0,
      visibility: slot.visible ? "visible" : "hidden",
      zIndex: open ? 5 : slot.near ? 2 : 1,
    } as React.CSSProperties;
    const { title, empty } = TITLES[key];
    return (
      <div
        key={key}
        className={`cab-panel ${open ? "cab-open" : ""} ${focus && !open ? "cab-away" : ""} ${slot.near || open ? "" : "cab-peek"}`}
        style={style}
        role="group"
        aria-label={`${title} cabinet, ${list.length} pieces`}
        aria-hidden={!slot.visible}
        onClick={() => { if (!open && !slot.near && slot.visible) slide(side === -1 ? "l" : "r", 1); }}
      >
        <div className="cab-wall" aria-hidden="true" />
        <button type="button" className="cab-title" tabIndex={slot.visible ? 0 : -1} onClick={(e) => { e.stopPropagation(); if (!slot.near && !open) slide(side === -1 ? "l" : "r", 1); else setFocus(open ? null : key); }} aria-expanded={open} aria-label={slot.near || open ? `${open ? "Close" : "Open"} the ${title} cabinet` : `Bring the ${title} cabinet forward`}>
          {title}<small>{list.length} piece{list.length === 1 ? "" : "s"}</small>
        </button>
        <div className="cab-rail" aria-hidden="true" />
        {list.length === 0 ? (
          <button type="button" className="cab-add" onClick={(e) => { e.stopPropagation(); onAdd(); }}><Plus className="w-4 h-4" /> {empty}</button>
        ) : (
          <div className="cab-inside" onClick={() => { if (slot.near && !open) setFocus(key); }}>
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
                    <Image src={item.thumbnail_url ?? item.photo_url} alt="" fill sizes="140px" loading="lazy" className={cutout ? "object-contain" : "object-cover"} />
                  </span>
                  <span className="cab-tile-name">{label}</span>
                  {sel && <span className="cab-badge">On podium</span>}
                </button>
              );
            })}
            {hidden > 0 && <button type="button" className="cab-more" onClick={(e) => { e.stopPropagation(); if (slot.near) setFocus(key); }}>+{hidden} more — open to see all</button>}
          </div>
        )}
      </div>
    );
  };

  const sceneW = width / unit;
  const nextName = (arr: Cabinet[], off: number) => (arr[off + 2] ? TITLES[arr[off + 2]].title : "");

  return (
    <section
      ref={wrapRef}
      className="cab-wrap"
      style={{ height: SCENE_H * unit }}
      aria-label="Your wardrobe cabinets around the podium"
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      onClick={(e) => { if (focus && !(e.target as HTMLElement).closest(".cab-panel")) setFocus(null); }}
    >
      <div className="cab-scene" style={{ width: sceneW, height: SCENE_H, transform: `scale(${unit})` }}>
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
              {LEFT.map((k, i) => renderCabinet(k, -1, i))}
              {RIGHT.map((k, i) => renderCabinet(k, 1, i))}
            </div>
          </div>
        </div>
      </div>

      {/* sliding more cabinets into view, each side */}
      <div className="cab-nav cab-nav-l">
        <button type="button" onClick={() => slide("l", 1)} disabled={offs.l >= 1} aria-label={`Slide in more cabinets on the left${nextName(LEFT, offs.l) ? `: ${nextName(LEFT, offs.l)}` : ""}`} className="cab-arrow"><ChevronLeft className="w-5 h-5" /></button>
        <button type="button" onClick={() => slide("l", -1)} disabled={offs.l <= 0} aria-label="Slide the left cabinets back" className="cab-arrow"><ChevronRight className="w-5 h-5" /></button>
      </div>
      <div className="cab-nav cab-nav-r">
        <button type="button" onClick={() => slide("r", 1)} disabled={offs.r >= 1} aria-label={`Slide in more cabinets on the right${nextName(RIGHT, offs.r) ? `: ${nextName(RIGHT, offs.r)}` : ""}`} className="cab-arrow"><ChevronRight className="w-5 h-5" /></button>
        <button type="button" onClick={() => slide("r", -1)} disabled={offs.r <= 0} aria-label="Slide the right cabinets back" className="cab-arrow"><ChevronLeft className="w-5 h-5" /></button>
      </div>
      <button type="button" className={`closet-action cab-back ${focus ? "cab-back-on" : ""}`} onClick={() => setFocus(null)} tabIndex={focus ? 0 : -1}>← Back to the room</button>
    </section>
  );
}
