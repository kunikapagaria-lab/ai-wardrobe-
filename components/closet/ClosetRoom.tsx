"use client";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { LayoutGrid, Rows3, Plus, DoorOpen } from "lucide-react";
import { useWardrobeStore } from "@/store/wardrobe";
import { toast } from "@/lib/toast";
import { cabinetOf, applySelection, matchesColor, podiumRank, zoneOf } from "@/lib/closet";
import { computePaletteInsights } from "@/lib/palette";
import { confirm } from "@/lib/confirm";
import { Skeleton } from "@/components/ui/Skeleton";
import { Rail } from "./Rail";
import { Podium, type StyleNote } from "./Podium";
import { Shelf, type ShelfSection } from "./Shelf";
import { SwatchBar } from "./SwatchBar";
import { LooksWall } from "./LooksWall";
import { PlannerWall } from "./PlannerWall";
import { CabinetRoom } from "./CabinetRoom";
import { PhoneCloset } from "./PhoneCloset";
import { FindToBuyPanel } from "./FindToBuyPanel";
import { TRY_PREFIX, isTryOn } from "./OutfitStage";
import type { ProductMatch } from "@/lib/serpapi";
import { Runway } from "./Runway";
import { useUploadQueue } from "@/store/upload-queue";
import type { ClothingCategory, ClothingItem, PlannedOutfit } from "@/types";
import type { Cabinet } from "@/lib/closet";

const SHELF_GROUPS: { key: string; label: string; categories: string[] }[] = [
  { key: "shoes", label: "Shoes", categories: ["shoes"] },
  { key: "bags", label: "Bags", categories: ["bag"] },
  { key: "jewelry", label: "Jewellery", categories: ["necklace", "ring", "bracelet", "bangle"] },
  { key: "accessories", label: "Accessories", categories: ["accessory", "other"] },
];

// The cabinet scene needs room to breathe; phones and small tablets keep the rails.
const WIDE_QUERY = "(min-width: 1024px)";
const subscribeWide = (cb: () => void) => { const m = window.matchMedia(WIDE_QUERY); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); };
const useWide = () => useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE_QUERY).matches, () => false);

// What to search for, per cabinet, and the category a bought piece would be treated as.
const FIND: Record<Cabinet, { title: string; term: string; category: ClothingCategory }> = {
  top: { title: "Tops", term: "top", category: "top" },
  dress: { title: "Dresses", term: "dress", category: "dress" },
  outerwear: { title: "Outerwear", term: "jacket", category: "outerwear" },
  bottom: { title: "Bottoms", term: "trousers", category: "bottom" },
  shoes: { title: "Shoes", term: "shoes", category: "shoes" },
  acc: { title: "Bags & Jewellery", term: "handbag", category: "bag" },
};

export function ClosetRoom({ initialColor = null }: { initialColor?: string | null }) {
  const { items, loading, fetchAll, saveOutfit, planOutfit, removePlannedOutfit, plannedOutfits, savedOutfits } = useWardrobeStore();
  const [selected, setSelected] = useState<ClothingItem[]>([]);
  const [flat, setFlat] = useState(false);
  const [railsView, setRailsView] = useState(false);
  const wide = useWide();
  const cabinets = wide && !railsView;
  const [saving, setSaving] = useState(false);
  const [styling, setStyling] = useState(false);
  const [note, setNote] = useState<StyleNote | null>(null);
  const openUpload = useUploadQueue((s) => s.openPanel);
  const [findFor, setFindFor] = useState<Cabinet | null>(null);
  const [colorFilter, setColorFilter] = useState<string | null>(initialColor);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const tops = useMemo(() => items.filter((i) => zoneOf(i) === "tops"), [items]);
  const bottoms = useMemo(() => items.filter((i) => zoneOf(i) === "bottoms"), [items]);
  const back = useMemo(() => items.filter((i) => zoneOf(i) === "back"), [items]);
  const shelfSections: ShelfSection[] = useMemo(
    () =>
      SHELF_GROUPS.map((g) => ({
        key: g.key,
        label: g.label,
        items: items.filter((i) => zoneOf(i) === "shelf" && g.categories.includes(i.tags.category)),
      })),
    [items]
  );
  const swatches = useMemo(() => computePaletteInsights(items).swatches, [items]);
  const isDimmed = colorFilter ? (item: ClothingItem) => !matchesColor(item, colorFilter) : undefined;
  const selectedIds = useMemo(() => new Set(selected.map((s) => s.id)), [selected]);

  // Outerwear/top/bottom/shoes… in head-to-toe order, whatever order they were tapped in.
  const pieces = useMemo(() => [...selected].sort((a, b) => podiumRank(a) - podiumRank(b)), [selected]);

  const toggle = (item: ClothingItem) => {
    setNote(null);
    setSelected((prev) => applySelection(prev, item));
  };

  // A shop product put on the podium to see how it pairs. It looks like a piece but isn't owned.
  const tryOn = (p: ProductMatch, category: ClothingCategory) => {
    const now = new Date().toISOString();
    const ghost: ClothingItem = {
      id: `${TRY_PREFIX}${p.shopUrl}`,
      user_id: "",
      photo_url: p.image,
      name: p.title?.slice(0, 40) ?? "To buy",
      tags: { category, colors: [], style: [], occasion: [], season: [], confidence: 1 },
      is_favorite: false,
      wear_count: 0,
      created_at: now,
      updated_at: now,
    };
    setNote(null);
    setSelected((prev) => applySelection(prev.filter((x) => !(isTryOn(x) && cabinetOf(x) === cabinetOf(ghost))), ghost));
    toast.success("On the podium — drag it around to see how it sits");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const ownedIds = () => pieces.filter((p) => !isTryOn(p)).map((p) => p.id);
  const warnGhost = () => { if (pieces.some(isTryOn)) toast.show("The piece you're trying on isn't in your closet, so it isn't saved — add it to your wishlist instead."); };

  const findQuery = (k: Cabinet) => {
    const mine = items;
    const color = swatches[0]?.label;
    const styles = new Map<string, number>();
    mine.forEach((i) => i.tags.style.forEach((s) => styles.set(s, (styles.get(s) ?? 0) + 1)));
    const style = [...styles.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    return ["women's", color, style, FIND[k].term].filter(Boolean).join(" ");
  };

  const handleSave = async () => {
    warnGhost();
    setSaving(true);
    try {
      await saveOutfit({ item_ids: ownedIds(), occasion: "casual" });
      toast.success("Outfit saved — find it under Style AI → Saved outfits");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save the outfit");
    } finally {
      setSaving(false);
    }
  };

  const handleWear = async (date: string) => {
    const existing = plannedOutfits.find((p) => p.planned_date === date);
    if (existing) {
      const ok = await confirm({
        title: "Replace the planned outfit?",
        description: "That day already has an outfit planned. Planning this one replaces it.",
        confirmLabel: "Replace",
        danger: false,
      });
      if (!ok) return;
    }
    try {
      await planOutfit(date, ownedIds(), "casual");
      toast.success(`Planned for ${new Date(date + "T00:00").toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric" })} — see Calendar`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't plan the outfit");
      throw err;
    }
  };

  const handleRemovePlan = async (plan: PlannedOutfit) => {
    try {
      await removePlannedOutfit(plan.id);
      toast.success("Plan cleared");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't clear that plan");
    }
  };

  const handleStyle = async () => {
    if (pieces.length === 0) return;
    setStyling(true);
    try {
      const res = await fetch("/api/complete-outfit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wardrobe: items, anchor_ids: ownedIds() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) throw new Error(data?.error ?? "Couldn't style this outfit — please try again.");

      const byId = new Map(items.map((i) => [i.id, i]));
      setSelected((prev) => (data.item_ids as string[]).reduce((acc, id) => {
        const item = byId.get(id);
        return item && !acc.some((a) => a.id === id) ? applySelection(acc, item) : acc;
      }, prev));
      setNote({ headline: data.headline, reasoning: data.reasoning, fallback: !!data.fallback });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't style this outfit — please try again.");
    } finally {
      setStyling(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <h1 className="font-display text-3xl tracking-tight" style={{ color: "var(--text)" }}>Your closet</h1>
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>{cabinets ? "Open a cabinet, tap pieces onto the podium to build an outfit." : !wide ? "Tap pieces onto the podium to build an outfit." : "Walk the rails, tap pieces onto the podium to build an outfit."}</p>
        </div>
        <div className="flex items-center gap-2">
          {wide && (
            <button type="button" onClick={() => setRailsView((v) => !v)} aria-pressed={railsView} className="closet-action">
              {railsView ? <DoorOpen className="w-4 h-4" /> : <Rows3 className="w-4 h-4" />}
              {railsView ? "Cabinet view" : "Rails view"}
            </button>
          )}
          {wide && !cabinets && (
            <button type="button" onClick={() => setFlat((f) => !f)} aria-pressed={flat} className="closet-action">
              {flat ? <Rows3 className="w-4 h-4" /> : <LayoutGrid className="w-4 h-4" />}
              {flat ? "Hanging view" : "Flat view"}
            </button>
          )}
          <button type="button" onClick={openUpload} className="closet-action closet-action-primary"><Plus className="w-4 h-4" /> Add pieces</button>
          <Link href="/wardrobe" className="closet-action">All items</Link>
        </div>
      </div>

      {loading ? (
        <div className="grid lg:grid-cols-[1fr_320px_1fr] gap-5">
          <Skeleton className="h-72 w-full rounded-3xl" />
          <Skeleton className="h-72 w-full rounded-3xl" />
          <Skeleton className="h-72 w-full rounded-3xl" />
        </div>
      ) : (
        <div className={`closet-room ${flat ? "closet-room-flat" : ""}`}>
          <SwatchBar swatches={swatches} active={colorFilter} onChange={setColorFilter} />
          {cabinets ? (
            <>
              <CabinetRoom items={items} selectedIds={selectedIds} onToggle={toggle} pieces={pieces} isDimmed={isDimmed} onAdd={openUpload} onFind={setFindFor} />
              <div className="closet-podium-row">
                <Podium
                  pieces={pieces}
                  saving={saving}
                  styling={styling}
                  note={note}
                  onStyle={handleStyle}
                  onWear={handleWear}
                  onDismissNote={() => setNote(null)}
                  onRemove={toggle}
                  onClear={() => { setSelected([]); setNote(null); }}
                  onSave={handleSave}
                  controlsOnly
                />
              </div>
            </>
          ) : !wide ? (
            <PhoneCloset
              items={items}
              selectedIds={selectedIds}
              onToggle={toggle}
              pieces={pieces}
              isDimmed={isDimmed}
              onAdd={openUpload}
              onFind={setFindFor}
              controls={
                <Podium
                  pieces={pieces}
                  saving={saving}
                  styling={styling}
                  note={note}
                  onStyle={handleStyle}
                  onWear={handleWear}
                  onDismissNote={() => setNote(null)}
                  onRemove={toggle}
                  onClear={() => { setSelected([]); setNote(null); }}
                  onSave={handleSave}
                  controlsOnly
                />
              }
            />
          ) : (
            <>
              <Rail title="Dresses & Outerwear" items={back} selectedIds={selectedIds} onToggle={toggle} emptyLabel="Add a dress or coat" side="back" flat={flat} isDimmed={isDimmed} />
              <Rail title="Tops" items={tops} selectedIds={selectedIds} onToggle={toggle} emptyLabel="Add a top" side="left" flat={flat} isDimmed={isDimmed} />
              <Podium
                pieces={pieces}
                saving={saving}
                styling={styling}
                note={note}
                onStyle={handleStyle}
                onWear={handleWear}
                onDismissNote={() => setNote(null)}
                onRemove={toggle}
                onClear={() => { setSelected([]); setNote(null); }}
                onSave={handleSave}
              />
              <Rail title="Bottoms" items={bottoms} selectedIds={selectedIds} onToggle={toggle} emptyLabel="Add a bottom" side="right" flat={flat} isDimmed={isDimmed} />
              <Shelf sections={shelfSections} selectedIds={selectedIds} onToggle={toggle} isDimmed={isDimmed} />
            </>
          )}
          <Runway items={items} onBring={(pcs) => { setNote(null); setSelected(pcs); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
          <PlannerWall
            planned={plannedOutfits}
            items={items}
            podiumCount={pieces.length}
            onPlace={(pcs) => { setNote(null); setSelected(pcs); window.scrollTo({ top: 0, behavior: "smooth" }); }}
            onPlanDay={(date) => { handleWear(date).catch(() => {}); }}
            onRemove={handleRemovePlan}
          />
          <LooksWall outfits={savedOutfits} items={items} onPlace={(pcs) => { setNote(null); setSelected(pcs); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
        </div>
      )}
      <FindToBuyPanel
        open={findFor !== null}
        onClose={() => setFindFor(null)}
        title={FIND[findFor ?? "top"].title}
        category={FIND[findFor ?? "top"].category}
        initialQuery={findQuery(findFor ?? "top")}
        colors={swatches.slice(0, 2).map((x) => x.label)}
        onTry={tryOn}
      />
    </div>
  );
}
