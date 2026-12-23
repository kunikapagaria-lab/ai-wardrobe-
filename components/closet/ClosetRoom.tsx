"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { LayoutGrid, Rows3 } from "lucide-react";
import { useWardrobeStore } from "@/store/wardrobe";
import { toast } from "@/lib/toast";
import { Skeleton } from "@/components/ui/Skeleton";
import { Rail } from "./Rail";
import { Podium } from "./Podium";
import type { ClothingItem } from "@/types";

const ORDER: Record<string, number> = { top: 0, bottom: 2 };

export function ClosetRoom() {
  const { items, loading, fetchAll, saveOutfit } = useWardrobeStore();
  const [selected, setSelected] = useState<ClothingItem[]>([]);
  const [flat, setFlat] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const tops = useMemo(() => items.filter((i) => i.tags.category === "top"), [items]);
  const bottoms = useMemo(() => items.filter((i) => i.tags.category === "bottom"), [items]);
  const otherCount = items.length - tops.length - bottoms.length;
  const selectedIds = useMemo(() => new Set(selected.map((s) => s.id)), [selected]);

  // Tops above bottoms on the display, whatever order they were tapped in.
  const pieces = useMemo(
    () => [...selected].sort((a, b) => (ORDER[a.tags.category] ?? 1) - (ORDER[b.tags.category] ?? 1)),
    [selected]
  );

  const toggle = (item: ClothingItem) =>
    setSelected((prev) => (prev.some((p) => p.id === item.id) ? prev.filter((p) => p.id !== item.id) : [...prev, item]));

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveOutfit({ item_ids: pieces.map((p) => p.id), occasion: "casual" });
      toast.success("Outfit saved — find it under Style AI → Saved outfits");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save the outfit");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider" style={{ background: "var(--primary-light)", color: "var(--primary-dark)" }}>
            Preview
          </span>
          <h1 className="font-display text-3xl tracking-tight mt-1" style={{ color: "var(--text)" }}>Your closet</h1>
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>Walk the rails, tap pieces onto the podium to build an outfit.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFlat((f) => !f)}
            aria-pressed={flat}
            className="closet-action"
          >
            {flat ? <Rows3 className="w-4 h-4" /> : <LayoutGrid className="w-4 h-4" />}
            {flat ? "Hanging view" : "Flat view"}
          </button>
          <Link href="/wardrobe" className="closet-action">Classic wardrobe</Link>
        </div>
      </div>

      {loading ? (
        <div className="grid lg:grid-cols-[1fr_320px_1fr] gap-5">
          <Skeleton className="h-72 w-full rounded-3xl" />
          <Skeleton className="h-72 w-full rounded-3xl" />
          <Skeleton className="h-72 w-full rounded-3xl" />
        </div>
      ) : (
        <>
          <div className={`closet-room ${flat ? "closet-room-flat" : ""}`}>
            <Rail title="Tops" items={tops} selectedIds={selectedIds} onToggle={toggle} emptyLabel="Add a top" side="left" flat={flat} />
            <Podium
              pieces={pieces}
              saving={saving}
              onRemove={toggle}
              onClear={() => setSelected([])}
              onSave={handleSave}
            />
            <Rail title="Bottoms" items={bottoms} selectedIds={selectedIds} onToggle={toggle} emptyLabel="Add a bottom" side="right" flat={flat} />
          </div>
          {otherCount > 0 && (
            <p className="text-xs mt-4 text-center" style={{ color: "var(--text-muted)" }}>
              {otherCount} other piece{otherCount !== 1 ? "s" : ""} (dresses, outerwear, shoes, accessories) will get their own racks and shelves soon — see them in the{" "}
              <Link href="/wardrobe" className="underline">classic wardrobe</Link>.
            </p>
          )}
        </>
      )}
    </div>
  );
}
