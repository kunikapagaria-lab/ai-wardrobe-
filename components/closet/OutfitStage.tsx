"use client";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { slotOf, type Slot } from "@/lib/closet";
import type { ClothingItem } from "@/types";

// Design space (px). Everything is laid out at scale 1 and multiplied by `scale`,
// so the main podium and the runway's mini podiums share one composition.
export const STAGE_W = 210;
export const STAGE_H = 310;
const FLOOR = 296; // where feet / hems meet the podium surface

interface Placed { item: ClothingItem; top: number; h: number; w: number; x: number; z: number }

/**
 * Lays an outfit out like it's being worn rather than stacked in a column:
 * outerwear overlays the top or dress, the top overlaps the waistband of the
 * bottoms, shoes stand at the feet, bags and jewellery sit at their usual places.
 */
export function layoutOutfit(pieces: ClothingItem[]): Placed[] {
  const by = (slot: Slot) => pieces.filter((p) => slotOf(p) === slot);
  const [outer] = by("outerwear");
  const [top] = by("top");
  const [full] = by("fullbody");
  const [bottom] = by("bottom");
  const [shoes] = by("shoes");
  const [bag] = by("bag");
  const jewels = by("jewelry");
  const accessories = by("accessory");

  // Outerwear next to a top or dress would hide it, so it hangs to the side at a distance
  // and the worn pieces move over and shrink a little to make room. Alone, it stays centred.
  const apart = !!outer && !!(top || full);
  const bx = apart ? 38 : 0; // body block offset
  const k = apart ? 0.76 : 1; // body block scale

  // Body block first (relative tops), then shift it as a whole so it stands on the floor / centres.
  const body: Placed[] = [];
  if (full) body.push({ item: full, top: 0, h: 236 * k, w: 170 * k, x: bx, z: 10 });
  if (top) body.push({ item: top, top: 0, h: 118 * k, w: 150 * k, x: bx, z: 12 });
  if (bottom) body.push({ item: bottom, top: top ? 104 * k : 0, h: 156 * k, w: 120 * k, x: bx, z: 11 });
  if (outer && !apart) body.push({ item: outer, top: -4, h: 150, w: 188, x: 0, z: 30 });

  const bodyTop = body.length ? Math.min(...body.map((b) => b.top)) : 0;
  const bodyBottom = body.length ? Math.max(...body.map((b) => b.top + b.h)) : 0;
  const blockH = bodyBottom - bodyTop;
  const target = shoes ? FLOOR - 36 : FLOOR;
  // With shoes the body always stands on them; without, a small block (a lone top) centres in the light cone.
  const shift = !shoes && blockH < 200 ? (target + 14 - blockH) / 2 - bodyTop : target - bodyBottom;
  body.forEach((b) => { b.top += shift; });

  const out: Placed[] = [...body];
  if (outer && apart) out.push({ item: outer, top: body.length ? Math.min(...body.map((b) => b.top)) + 4 : 60, h: 128, w: 104, x: -72, z: 20 });
  if (shoes) out.push({ item: shoes, top: FLOOR - 42, h: 42, w: 120 * k, x: bx, z: 14 });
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
}

export function OutfitStage({ pieces, scale = 1, animate = false }: Props) {
  const placed = layoutOutfit(pieces);

  return (
    <div className="closet-outfit" style={{ width: STAGE_W * scale, height: STAGE_H * scale }}>
      <AnimatePresence initial={false}>
        {placed.map(({ item, top, h, w, x, z }) => {
          const style = { left: (STAGE_W / 2 + x - w / 2) * scale, top: top * scale, width: w * scale, height: h * scale, zIndex: z };
          const img = (
            <Image src={item.thumbnail_url ?? item.photo_url} alt={item.name ?? item.tags.category} fill sizes="200px" className="object-contain" />
          );
          return animate ? (
            <motion.div
              key={item.id}
              className="closet-op"
              style={style}
              initial={{ opacity: 0, y: 30, scale: 0.85 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -16, scale: 0.9 }}
              transition={{ type: "spring", stiffness: 260, damping: 24 }}
            >
              {img}
            </motion.div>
          ) : (
            <div key={item.id} className="closet-op" style={style}>{img}</div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
