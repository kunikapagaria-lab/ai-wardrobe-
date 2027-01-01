"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { slotOf, type Slot } from "@/lib/closet";
import type { ClothingItem } from "@/types";

// Design space (px). Everything is laid out at scale 1 and multiplied by `scale`,
// so the main podium and the runway's mini podiums share one composition.
export const STAGE_W = 210;
export const STAGE_H = 310;
const FLOOR = 296; // where feet / hems meet the podium surface
const SNAP = 22; // let go this close to its place and a moved piece clicks back in

interface Placed { item: ClothingItem; top: number; h: number; w: number; x: number; z: number }

/**
 * Lays an outfit out like it's being worn rather than stacked in a column:
 * outerwear overlays the top or dress, the top overlaps the waistband of the
 * bottoms, shoes stand at the feet, bags and jewellery sit at their usual places.
 */
export function layoutOutfit(pieces: ClothingItem[], ratios: Record<string, number> = {}): Placed[] {
  // Shrink a box to the picture drawn inside it, so pieces meet edge to edge instead of floating apart.
  const fit = (item: ClothingItem, w: number, h: number) => {
    const r = ratios[item.id];
    return !r ? { w, h } : w / h > r ? { w: h * r, h } : { w, h: w / r };
  };
  const by = (slot: Slot) => pieces.filter((p) => slotOf(p) === slot);
  const [outer] = by("outerwear");
  const [top] = by("top");
  const [full] = by("fullbody");
  const [bottom] = by("bottom");
  const [shoes] = by("shoes");
  const [bag] = by("bag");
  const jewels = by("jewelry");
  const accessories = by("accessory");

  // Outerwear over a top, dress or trousers would hide them, so it hangs to the side at a distance
  // and the worn pieces move over and shrink a little to make room. Alone, it stays centred.
  const apart = !!outer && !!(top || full || bottom);
  const bx = apart ? 38 : 0; // body block offset
  const k = apart ? 0.76 : 1; // body block scale

  // Body block first (relative tops), then shift it as a whole so it stands on the floor / centres.
  const body: Placed[] = [];
  if (full) body.push({ item: full, top: 0, ...fit(full, 170 * k, 236 * k), x: bx, z: 10 });
  const upper = top ? fit(top, 150 * k, 118 * k) : null;
  if (top && upper) body.push({ item: top, top: 0, ...upper, x: bx, z: 12 });
  if (bottom) body.push({ item: bottom, top: upper ? upper.h - 14 * k : 0, ...fit(bottom, 120 * k, 156 * k), x: bx, z: 11 });
  if (outer && !apart) body.push({ item: outer, top: -4, ...fit(outer, 188, 150), x: 0, z: 30 });

  const bodyTop = body.length ? Math.min(...body.map((b) => b.top)) : 0;
  const bodyBottom = body.length ? Math.max(...body.map((b) => b.top + b.h)) : 0;
  const blockH = bodyBottom - bodyTop;
  const feet = shoes ? fit(shoes, 120 * k, 42) : null;
  const target = feet ? FLOOR - feet.h + 6 : FLOOR;
  // With shoes the body always stands on them; without, a small block (a lone top) centres in the light cone.
  const shift = !shoes && blockH < 200 ? (target + 14 - blockH) / 2 - bodyTop : target - bodyBottom;
  body.forEach((b) => { b.top += shift; });

  const out: Placed[] = [...body];
  if (outer && apart) out.push({ item: outer, top: body.length ? Math.min(...body.map((b) => b.top)) + 4 : 60, h: 128, w: 104, x: -72, z: 20 });
  if (shoes && feet) out.push({ item: shoes, top: FLOOR - feet.h, ...feet, x: bx, z: 14 });
  const torsoTop = body.length ? Math.min(...body.map((b) => b.top)) : 90;
  if (bag) out.push({ item: bag, top: FLOOR - 120, h: 64, w: 70, x: apart ? 74 : 66, z: 20 });
  accessories.forEach((a, i) => out.push({ item: a, top: FLOOR - 120 + (apart ? 56 : 0) + i * 30, h: 46, w: 60, x: apart ? 74 : -68, z: 20 }));
  jewels.forEach((j, i) => out.push({ item: j, top: torsoTop + 8 + i * 14, h: 46, w: 56, x: bx, z: 40 + i }));
  return out;
}

interface Props {
  pieces: ClothingItem[];
  scale?: number;
  animate?: boolean;
  priority?: boolean;
  /** Let each piece be dragged to a new spot. They start where layoutOutfit puts them. */
  draggable?: boolean;
}

/** Pieces that are shop products being tried on (not owned) carry an id starting with this. */
export const TRY_PREFIX = "try:";
export const isTryOn = (item: ClothingItem) => item.id.startsWith(TRY_PREFIX);

export function OutfitStage({ pieces, scale = 1, animate = false, draggable = false }: Props) {
  const [ratios, setRatios] = useState<Record<string, number>>({});
  const placed = layoutOutfit(pieces, ratios);
  const measure = (id: string) => (e: React.SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
    if (w && h) setRatios((r) => (r[id] ? r : { ...r, [id]: w / h }));
  };
  // A piece moved by hand stays where it was put while others come and go; taking it off forgets that.
  const [offs, setOffs] = useState<Record<string, { x: number; y: number }>>({});
  const gone = Object.keys(offs).filter((id) => !pieces.some((p) => p.id === id));
  if (gone.length) setOffs(Object.fromEntries(Object.entries(offs).filter(([id]) => !gone.includes(id))));
  const drag = useRef<{ id: string; sx: number; sy: number; ox: number; oy: number; k: number } | null>(null);
  const [lifted, setLifted] = useState<string | null>(null);

  const down = (e: React.PointerEvent<HTMLElement>, id: string, w: number) => {
    if (!draggable) return;
    e.preventDefault();
    e.stopPropagation(); // dragging a piece must not slide the cabinet strip
    e.currentTarget.setPointerCapture(e.pointerId);
    const real = e.currentTarget.getBoundingClientRect().width; // true on-screen size, whatever 3D scaling is applied
    const o = offs[id] ?? { x: 0, y: 0 };
    drag.current = { id, sx: e.clientX, sy: e.clientY, ox: o.x, oy: o.y, k: real > 0 ? real / (w * scale) : 1 };
    setLifted(id);
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const x = d.ox + (e.clientX - d.sx) / d.k;
    const y = d.oy + (e.clientY - d.sy) / d.k;
    setOffs((o) => ({ ...o, [d.id]: { x, y } }));
  };
  const up = () => {
    const id = drag.current?.id;
    if (id) setOffs((o) => (o[id] && Math.hypot(o[id].x, o[id].y) < SNAP ? { ...o, [id]: { x: 0, y: 0 } } : o));
    drag.current = null;
    setLifted(null);
  };

  return (
    <div className="closet-outfit" style={{ width: STAGE_W * scale, height: STAGE_H * scale }}>
      <AnimatePresence initial={false}>
        {placed.map(({ item, top, h, w, x, z }) => {
          const o = offs[item.id] ?? { x: 0, y: 0 };
          const ghost = isTryOn(item);
          const style = { left: (STAGE_W / 2 + x - w / 2 + o.x) * scale, top: (top + o.y) * scale, width: w * scale, height: h * scale, zIndex: lifted === item.id ? 90 : z };
          const cls = `closet-op${draggable ? " closet-op-drag" : ""}${ghost ? " closet-op-ghost" : ""}${lifted === item.id ? " is-lifted" : ""}`;
          const src = item.thumbnail_url ?? item.photo_url;
          const img = (
            // eslint-disable-next-line @next/next/no-img-element -- shop products come from arbitrary retailer CDNs
            ghost ? <img src={src} alt={item.name ?? item.tags.category} draggable={false} onLoad={measure(item.id)} className="w-full h-full object-contain" /> :
            <Image src={src} alt={item.name ?? item.tags.category} fill sizes="200px" draggable={false} onLoad={measure(item.id)} className="object-contain" />
          );
          const handlers = draggable ? { onPointerDown: (e: React.PointerEvent<HTMLElement>) => down(e, item.id, w), onPointerMove: move, onPointerUp: up, onPointerCancel: up } : {};
          return animate ? (
            <motion.div
              key={item.id}
              className={cls}
              style={style}
              {...handlers}
              initial={{ opacity: 0, y: 30, scale: 0.85 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -16, scale: 0.9 }}
              transition={{ type: "spring", stiffness: 260, damping: 24 }}
            >
              {img}
            </motion.div>
          ) : (
            <div key={item.id} className={cls} style={style} {...handlers}>{img}</div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
