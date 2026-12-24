"use client";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Plus, ShoppingBag } from "lucide-react";
import { OutfitStage } from "./OutfitStage";
import { CATEGORY_LABELS } from "@/lib/utils";
import { cabinetOf, type Cabinet } from "@/lib/closet";
import type { ClothingItem } from "@/types";

// A close-up of the podium. All the cabinets sit in ONE strip with the podium fixed in the
// middle of it: two cabinets show each side (the nearer at full size, the farther peeking from
// the screen edge). Swiping, dragging or the arrows move the whole strip, and cabinets pass
// behind the podium to reach the other side. Nothing is shrunk to fit.

const SCENE_H = 720;
const HEAD = 84;     // title + rail
const ROW = 150;     // one row of garments
const MAX_H = 520;   // tallest a closed card gets; longer ones scroll when opened
const OPEN_MIN = 340;
const OPEN_MAX = 560;

export const CABINET_TITLES: Record<Cabinet, { title: string; empty: string }> = {
  top: { title: "Tops", empty: "Add a top" },
  dress: { title: "Dresses", empty: "Add a dress" },
  outerwear: { title: "Outerwear", empty: "Add a coat" },
  bottom: { title: "Bottoms", empty: "Add a bottom" },
  shoes: { title: "Shoes", empty: "Add shoes" },
  acc: { title: "Bags & Jewellery", empty: "Add a bag" },
};
// The strip, left to right. The podium sits between index pos+1 and pos+2.
export const CABINET_ORDER: Cabinet[] = ["outerwear", "dress", "top", "bottom", "shoes", "acc"];
const N = CABINET_ORDER.length;
const wrap = (i: number) => ((i % N) + N) % N; // the strip is a loop
const START_POS = 1;          // Dresses, Tops | Bottoms, Shoes
const SWIPE_PX = 60;

const cardHeight = (n: number) => Math.min(MAX_H, HEAD + Math.max(1, Math.ceil(n / 2)) * ROW);

interface Slot { x: number; y: number; z: number; ry: number; s: number; visible: boolean; near: boolean; side: -1 | 1 }
/** Where a cabinet stands, given its place in the strip window (0,1 = left side; 2,3 = right side). */
function slotFor(rel: number): Slot {
  if (rel === 1) return { x: -410, y: -10, z: 0, ry: 8, s: 1, visible: true, near: true, side: -1 };
  if (rel === 2) return { x: 410, y: -10, z: 0, ry: -8, s: 1, visible: true, near: true, side: 1 };
  if (rel === 0) return { x: -700, y: 20, z: -170, ry: 16, s: 0.9, visible: true, near: false, side: -1 };
  if (rel === 3) return { x: 700, y: 20, z: -170, ry: -16, s: 0.9, visible: true, near: false, side: 1 };
  if (rel < 0) return { x: -1000, y: 20, z: -250, ry: 16, s: 0.85, visible: false, near: false, side: -1 };
  return { x: 1000, y: 20, z: -250, ry: -16, s: 0.85, visible: false, near: false, side: 1 };
}

interface Props {
  items: ClothingItem[];
  selectedIds: Set<string>;
  onToggle: (item: ClothingItem) => void;
  pieces: ClothingItem[];
  isDimmed?: (item: ClothingItem) => boolean;
  onAdd: () => void;
  onFind?: (cabinet: Cabinet) => void;
}

export function CabinetRoom({ items, selectedIds, onToggle, pieces, isDimmed, onAdd, onFind }: Props) {
  const reduce = useReducedMotion();
  const wrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [unit, setUnit] = useState(1);
  const [width, setWidth] = useState(1300);
  const [focus, setFocus] = useState<Cabinet | null>(null);
  const [pos, setPos] = useState(START_POS);
  const [jumper, setJumper] = useState<number | null>(null);
  const jumpTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  // A gentle size adjustment for the screen — never shrinking things to fit more in.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    // Also fit the screen height, so the whole podium disc stays visible on short laptop screens.
    const measure = () => {
      const w = el.clientWidth;
      setWidth(w);
      const byWidth = Math.min(1.12, Math.max(0.82, w / 1320));
      const top = el.getBoundingClientRect().top + window.scrollY;
      const byHeight = (window.innerHeight - top - 8) / SCENE_H;
      setUnit(Math.max(0.6, Math.min(byWidth, byHeight)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => { ro.disconnect(); window.removeEventListener("resize", measure); };
  }, []);

  useEffect(() => {
    if (!focus) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setFocus(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focus]);

  const groups = useMemo(() => {
    const m = new Map<Cabinet, ClothingItem[]>();
    CABINET_ORDER.forEach((k) => m.set(k, []));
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

  const slide = (dir: -1 | 1) => {
    setFocus(null);
    setJumper(wrap(dir > 0 ? pos - 1 : pos + 4)); // the one cabinet that goes round the back
    setPos((p) => wrap(p + dir));
    if (jumpTimer.current) clearTimeout(jumpTimer.current);
    jumpTimer.current = setTimeout(() => setJumper(null), 80);
  };

  // A cabinet peeking from the edge slides in towards the middle.
  const bring = (dir: -1 | 1) => slide(dir);

  // Swipe / drag the strip sideways. Vertical movement is left to the page (touch-action: pan-y).
  const onPointerDown = (e: React.PointerEvent) => {
    if (focus || (e.pointerType === "mouse" && e.button !== 0)) return;
    drag.current = { x: e.clientX, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (d && Math.abs(e.clientX - d.x) > 10) d.moved = true;
  };
  const onPointerEnd = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) >= SWIPE_PX) {
      slide(dx < 0 ? 1 : -1);
      suppressClick.current = true;
      setTimeout(() => { suppressClick.current = false; }, 0);
    }
  };
  // Two-finger trackpad swipes arrive as a stream of small deltaX wheel events. Add them up,
  // slide once the total is big enough, then ignore the tail of the same swipe. A native,
  // non-passive listener lets us stop the browser treating the swipe as "go back a page".
  const latest = useRef({ slide, focus });
  useEffect(() => { latest.current = { slide, focus }; });
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    let acc = 0, lastAt = 0, lastMag = 0, lockedAt = 0, locked = false;
    const onWheelNative = (e: WheelEvent) => {
      const dx = e.shiftKey && e.deltaX === 0 ? e.deltaY : e.deltaX;
      // Mostly-sideways movement counts (a finger swipe is never perfectly level); clearly vertical scrolling stays with the page.
      if (latest.current.focus || (!e.shiftKey && Math.abs(dx) < Math.abs(e.deltaY) * 0.6)) return;
      if (Math.abs(dx) < 1) return;
      e.preventDefault();
      const now = performance.now();
      const mag = Math.abs(dx);
      if (now - lastAt > 90) { locked = false; acc = 0; } // a pause means a new swipe
      lastAt = now;
      if (locked) {
        // The tail of the last swipe keeps decaying; a fresh push (rising speed) or a long lock ends it.
        if (mag > lastMag * 1.5 + 6 || now - lockedAt > 700) { locked = false; acc = 0; }
        else { lastMag = mag; return; }
      }
      lastMag = mag;
      if (acc !== 0 && Math.sign(dx) !== Math.sign(acc)) acc = 0;
      acc += dx;
      if (Math.abs(acc) > 40) {
        latest.current.slide(acc > 0 ? 1 : -1);
        acc = 0; locked = true; lockedAt = now;
      }
    };
    el.addEventListener("wheel", onWheelNative, { passive: false });
    return () => el.removeEventListener("wheel", onWheelNative);
  }, []);
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (focus || (e.target as HTMLElement).closest("input,select,textarea")) return;
    if (e.key === "ArrowRight") { e.preventDefault(); slide(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); slide(-1); }
  };

  const renderCabinet = (key: Cabinet, idx: number) => {
    const list = groups.get(key)!;
    const rel = wrap(idx - pos + 1) - 1; // -1 (just off the left) … 4 (just off the right)
    const slot = slotFor(rel);
    const side = slot.side;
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
      ...(jumper === idx ? { transition: "none" } : null),
      visibility: slot.visible ? "visible" : "hidden",
      zIndex: open ? 5 : slot.near ? 2 : 1,
    } as React.CSSProperties;
    const { title, empty } = CABINET_TITLES[key];
    return (
      <div
        key={key}
        className={`cab-panel ${open ? "cab-open" : ""} ${focus && !open ? "cab-away" : ""} ${slot.near || open ? "" : "cab-peek"}`}
        style={style}
        role="group"
        aria-label={`${title} cabinet, ${list.length} pieces`}
        aria-hidden={!slot.visible}
        onClick={() => { if (!open && !slot.near && slot.visible) bring(side === -1 ? -1 : 1); }}
      >
        <div className="cab-wall" aria-hidden="true" />
        <button type="button" className="cab-title" tabIndex={slot.visible ? 0 : -1} onClick={(e) => { e.stopPropagation(); if (!slot.near && !open) bring(side === -1 ? -1 : 1); else setFocus(open ? null : key); }} aria-expanded={open} aria-label={slot.near || open ? `${open ? "Close" : "Open"} the ${title} cabinet` : `Bring the ${title} cabinet forward`}>
          {title}<small>{list.length} piece{list.length === 1 ? "" : "s"}</small>
        </button>
        <div className="cab-rail" aria-hidden="true" />
        {onFind && list.length <= 2 && (
          <button type="button" className="cab-find" tabIndex={slot.near || open ? 0 : -1} onClick={(e) => { e.stopPropagation(); onFind(key); }}>
            <ShoppingBag className="w-3.5 h-3.5" /> {list.length === 0 ? "Find one to buy" : "Find more to buy"}
          </button>
        )}
        {list.length === 0 ? (
          <button type="button" className="cab-add" onClick={(e) => { e.stopPropagation(); onAdd(); }}><Plus className="w-4 h-4" /> {empty}</button>
        ) : (
          <div className={`cab-inside ${onFind && list.length <= 2 ? "cab-has-find" : ""}`} onClick={() => { if (slot.near && !open) setFocus(key); }}>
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
  const hereLeft = CABINET_TITLES[CABINET_ORDER[wrap(pos - 1)]].title;
  const hereRight = CABINET_TITLES[CABINET_ORDER[wrap(pos + 4)]].title;

  return (
    <section
      ref={wrapRef}
      className="cab-wrap"
      style={{ height: SCENE_H * unit }}
      aria-label="Your wardrobe cabinets around the podium"
      tabIndex={0}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={() => { drag.current = null; }}
      onKeyDown={onKeyDown}
      onClickCapture={(e) => { if (suppressClick.current) { e.stopPropagation(); e.preventDefault(); } }}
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
                <div className="cab-outfit"><OutfitStage pieces={pieces} animate={!reduce} draggable /></div>
                {pieces.length === 0 && <p className="cab-empty">Open a cabinet and tap a piece to dress the podium.</p>}
              </div>
              {CABINET_ORDER.map((k, i) => renderCabinet(k, i))}
            </div>
          </div>
        </div>
      </div>

      {/* one strip: swipe, drag or use these to bring more cabinets round */}
      <button type="button" onClick={() => slide(-1)} aria-label={`Slide the cabinets right${hereLeft ? `: ${hereLeft} comes into view` : ""}`} className="cab-arrow cab-arrow-l"><ChevronLeft className="w-5 h-5" /></button>
      <button type="button" onClick={() => slide(1)} aria-label={`Slide the cabinets left${hereRight ? `: ${hereRight} comes into view` : ""}`} className="cab-arrow cab-arrow-r"><ChevronRight className="w-5 h-5" /></button>
      <button type="button" className={`closet-action cab-back ${focus ? "cab-back-on" : ""}`} onClick={() => setFocus(null)} tabIndex={focus ? 0 : -1}>← Back to the room</button>
    </section>
  );
}
