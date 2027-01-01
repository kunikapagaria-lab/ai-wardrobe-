"use client";
import Image from "next/image";
import { Fragment, useEffect, useRef, useState } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { useWardrobeStore } from "@/store/wardrobe";
import { useUploadQueue } from "@/store/upload-queue";
import { ItemDetail } from "@/components/wardrobe/ItemDetail";
import { OutfitBoard, useOutfitBoard } from "./OutfitBoard";
import { FilterPanel, type FilterOption } from "./FilterPanel";
import { resolveColor } from "@/lib/colors";
import { matchesColor, slotOf, type Slot } from "@/lib/closet";
import { CATEGORY_LABELS } from "@/lib/utils";
import { confirm } from "@/lib/confirm";
import { toast } from "@/lib/toast";
import type { ClothingItem } from "@/types";

// How tall each kind of piece stands, relative to the floor space, so shoes don't tower like coats.
const HEIGHT: Record<Slot, number> = { fullbody: 100, bottom: 86, outerwear: 80, top: 68, bag: 46, shoes: 34, accessory: 34, jewelry: 32 };

const srcOf = (item: ClothingItem) => item.thumbnail_url ?? item.photo_url;
const labelOf = (item: ClothingItem) => item.name || CATEGORY_LABELS[item.tags.category] || item.tags.category;
const tintOf = (item?: ClothingItem) =>
  `color-mix(in srgb, ${resolveColor(item?.tags.colors[0] ?? "").hex} 24%, #F1F0EE)`;

// Each value with how many pieces have it, most common first.
function tally(values: string[]): FilterOption[] {
  const counts = new Map<string, number>();
  values.forEach((v) => counts.set(v, (counts.get(v) ?? 0) + 1));
  return [...counts].map(([value, count]) => ({ value, count })).sort((a, b) => b.count - a.count);
}

/** The signed-in home page: every uploaded piece standing on one floor, each on its own colour. */
export function LookCarousel() {
  const { items, hasLoaded, loading, fetchAll, updateItem, deleteItem, logWear, toggleFavorite } = useWardrobeStore();
  const openUpload = useUploadQueue((s) => s.openPanel);
  useEffect(() => { fetchAll(); }, [fetchAll]);

  const [activeId, setActiveId] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  // Set once a press turns into a swipe or drag, so it isn't also treated as a tap.
  const moved = useRef(false);
  const [drag, setDrag] = useState<{ item: ClothingItem; x: number; y: number } | null>(null);
  const board = useOutfitBoard(items);
  // Width ÷ height of each picture, so the delete icon can sit right above what is actually drawn.
  const [ratios, setRatios] = useState<Record<string, number>>({});

  const [pickedCategories, setPickedCategories] = useState<string[]>([]);
  const [pickedColors, setPickedColors] = useState<string[]>([]);
  // Any of the chosen categories, in any of the chosen colours.
  const inCategory = (i: ClothingItem) => !pickedCategories.length || pickedCategories.includes(i.tags.category);
  const inColor = (i: ClothingItem) => !pickedColors.length || pickedColors.some((c) => matchesColor(i, c));
  const shown = items.filter((i) => inCategory(i) && inColor(i));
  // Both lists cover the whole wardrobe, so choosing in one never changes the other.
  const categories = tally(items.map((i) => i.tags.category));
  const colors = tally(items.flatMap((i) => [...new Set(i.tags.colors.map((c) => resolveColor(c).label))]))
    .map((o) => ({ ...o, swatch: resolveColor(o.value).hex }));

  const found = shown.findIndex((i) => i.id === activeId);
  // Start in the middle so there are pieces on both sides.
  const index = found >= 0 ? found : Math.floor((shown.length - 1) / 2);
  const active = shown[index];
  const detail = items.find((i) => i.id === detailId);

  // Moves by whole pieces, so the carousel always comes to rest with one in the middle.
  const go = (step: number) => {
    setActiveId((current) => {
      const at = shown.findIndex((i) => i.id === current);
      const from = at >= 0 ? at : Math.floor((shown.length - 1) / 2);
      return shown[Math.min(shown.length - 1, Math.max(0, from + step))]?.id ?? null;
    });
  };

  // Sideways scrolling (trackpad, or Shift + wheel) runs the carousel. A plain wheel does too,
  // unless the page itself has somewhere to scroll.
  const floor = useRef<HTMLDivElement>(null);
  const rolled = useRef(0);
  useEffect(() => {
    const el = floor.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return; // pinch zoom
      const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (!sideways && !e.shiftKey && document.documentElement.scrollHeight > window.innerHeight + 2) return;
      e.preventDefault();
      rolled.current += (sideways ? e.deltaX : e.deltaY) * (e.deltaMode === 1 ? 40 : 1);
      const steps = Math.trunc(rolled.current / 90);
      if (steps) { rolled.current -= steps * 90; go(steps); }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  });

  const remove = async (item: ClothingItem) => {
    const ok = await confirm({ title: `Delete ${labelOf(item)}?`, description: "This removes it from your wardrobe permanently.", confirmLabel: "Delete", danger: true });
    if (!ok) return;
    // Keep the carousel where it is: move to the neighbour before this one disappears.
    if (item.id === active?.id) setActiveId((shown[index + 1] ?? shown[index - 1])?.id ?? null);
    try {
      await deleteItem(item.id);
      toast.success("Deleted");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't delete it");
    }
  };

  // One press can be a tap, a sideways swipe, or a drag down onto the podium.
  const press = (e: React.PointerEvent, item: ClothingItem | null, swipes = true) => {
    e.stopPropagation();
    if (e.button !== 0) return;
    moved.current = false;
    const { clientX: startX, clientY: startY, pointerId } = e;
    let mode: "drag" | "swipe" | null = null;
    let passed = 0; // pieces already scrolled past during this swipe
    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      const dx = ev.clientX - startX, dy = ev.clientY - startY;
      if (!mode && Math.hypot(dx, dy) > 8) {
        mode = item && dy > Math.abs(dx) * 0.6 ? "drag" : "swipe";
        moved.current = true;
      }
      if (mode === "drag" && item) setDrag({ item, x: ev.clientX, y: ev.clientY });
      if (mode === "swipe" && swipes) {
        const reached = Math.round(-dx / Math.max(90, window.innerWidth * 0.12));
        if (reached !== passed) { go(reached - passed); passed = reached; }
      }
    };
    const end = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      setDrag(null);
      if (ev.type === "pointercancel") return;
      const dx = ev.clientX - startX;
      if (mode === "drag" && item && document.elementFromPoint(ev.clientX, ev.clientY)?.closest("[data-drop]")) board.add(item);
      // A short flick still moves one.
      if (mode === "swipe" && swipes && passed === 0 && Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (detailId || (e.target as HTMLElement).closest("input, textarea, select, [role=dialog]")) return;
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const worn = !!active && board.pieces.some((p) => p.id === active.id);
  const empty = hasLoaded && items.length === 0;

  return (
    <div className="look-page" style={{ backgroundColor: tintOf(active) }}>
    <section
      className="look-room"
      aria-roledescription="carousel"
      aria-label="Your wardrobe"
    >
      <div
        ref={floor}
        className="look-floor"
        onPointerDown={(e) => press(e, null)}
      >
        {!hasLoaded && loading && <div className="look-loading skeleton" aria-label="Loading your pieces" />}

        {empty && (
          <div className="look-empty">
            <h2 className="font-display text-4xl sm:text-5xl">Your floor is empty.</h2>
            <p className="text-sm" style={{ color: "var(--text-secondary)" }}>Upload a photo of a piece and it will stand here.</p>
            <button type="button" onClick={openUpload} className="closet-action closet-action-primary">
              <Plus className="w-3.5 h-3.5" /> Add your first piece
            </button>
          </div>
        )}

        {hasLoaded && !empty && shown.length === 0 && (
          <div className="look-empty">
            <p className="text-sm">Nothing matches those filters.</p>
            <button type="button" onClick={() => { setPickedCategories([]); setPickedColors([]); }} className="closet-action">Show everything</button>
          </div>
        )}

        {shown.map((item, i) => {
          const off = i - index;
          const far = Math.abs(off);
          if (far > 4) return null;
          const box = `(100% - 84px - var(--lift)) * ${HEIGHT[slotOf(item)] / 100}`;
          const scale = 1 - far * 0.09;
          return (
            <Fragment key={item.id}>
            <button
              type="button"
              tabIndex={far > 3 ? -1 : 0}
              aria-label={off === 0 ? `Open ${labelOf(item)}` : `Show ${labelOf(item)}`}
              aria-current={off === 0 || undefined}
              onPointerDown={(e) => press(e, item)}
              onClick={() => {
                if (moved.current) return;
                if (off === 0) setDetailId(item.id); else setActiveId(item.id);
              }}
              className="look-piece"
              style={{
                ["--off" as string]: off,
                height: `calc(${box})`,
                transform: `translateX(-50%) rotate(${off * 2.5}deg) scale(${scale})`,
                opacity: far > 3 ? 0 : 1,
                pointerEvents: far > 3 ? "none" : undefined,
                zIndex: 10 - far,
              }}
            >
              <span className="look-shadow" aria-hidden="true" />
              <Image
                src={srcOf(item)}
                alt=""
                fill
                draggable={false}
                sizes="(max-width: 767px) 55vw, 300px"
                priority={far < 2}
                onLoad={(e) => {
                  const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
                  if (w && h) setRatios((r) => (r[item.id] ? r : { ...r, [item.id]: w / h }));
                }}
                className={item.thumbnail_url ? "look-cutout" : "look-photo"}
              />
            </button>
            {far <= 2 && (
              // Tilts about the same point as its piece, so the icon stays centred over a leaning one.
              <div
                className="look-delete-arm"
                style={{
                  ["--off" as string]: off,
                  bottom: `calc(50px + var(--lift) * ${1 - (off * off) / 4})`,
                  height: `calc(min(${box}, var(--w) / ${ratios[item.id] ?? 0.6}) * ${scale} + 46px)`,
                  transform: `translateX(-50%) rotate(${off * 2.5}deg)`,
                }}
              >
                {/* A hover area reaching down to the piece, so the icon stays while the pointer travels. */}
                <div className={`look-delete ${off === 0 ? "look-delete-centre" : ""}`} onPointerDown={(e) => press(e, item)}>
                  <button type="button" onPointerDown={(e) => e.stopPropagation()} onClick={() => remove(item)} aria-label={`Delete ${labelOf(item)}`} title="Delete" className="look-delete-btn">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
            </Fragment>
          );
        })}

        {active && (
          <div className="look-label" onPointerDown={(e) => e.stopPropagation()}>
            <h2 aria-live="polite">{labelOf(active)}</h2>
            <button type="button" onClick={() => board.add(active)} disabled={worn} aria-label={worn ? "In your outfit" : "Add to outfit"} title={worn ? "In your outfit" : "Add to outfit"} className="look-round">
              {worn ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            </button>
          </div>
        )}
      </div>

      {!empty && hasLoaded && (
        <div className="look-tools">
          <FilterPanel
            groups={[
              { label: "Category", selected: pickedCategories, options: categories, names: CATEGORY_LABELS, onChange: setPickedCategories },
              { label: "Colour", selected: pickedColors, options: colors, onChange: setPickedColors },
            ]}
          />
          <button type="button" onClick={openUpload} className="closet-action">
            <Plus className="w-3.5 h-3.5" /> Add pieces
          </button>
        </div>
      )}

      {detail && (
        <ItemDetail
          key={detail.id}
          item={detail}
          onClose={() => setDetailId(null)}
          onUpdate={updateItem}
          onDelete={async (id) => { await deleteItem(id); setDetailId(null); }}
          onLogWear={logWear}
          onToggleFavorite={toggleFavorite}
        />
      )}
    </section>

    {!empty && hasLoaded && <OutfitBoard board={board} dragging={!!drag} />}

    {drag && (
      // eslint-disable-next-line @next/next/no-img-element -- a throwaway copy that follows the pointer
      <img src={srcOf(drag.item)} alt="" className="look-ghost" style={{ left: drag.x, top: drag.y }} />
    )}
    </div>
  );
}
