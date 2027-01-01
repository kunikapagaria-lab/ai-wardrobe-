"use client";
import { useEffect, useRef, useState } from "react";
import { Bookmark, Check, ChevronDown, Loader2, RotateCw, Sparkles, X } from "lucide-react";
import { useWardrobeStore } from "@/store/wardrobe";
import { OutfitStage, STAGE_H } from "@/components/closet/OutfitStage";
import { applySelection, normalizeOutfit, quickLooks } from "@/lib/closet";
import { CATEGORY_LABELS, OCCASIONS } from "@/lib/utils";
import { toast } from "@/lib/toast";
import type { ClothingItem } from "@/types";

interface Look { pieces: ClothingItem[]; reasoning: string }
interface Styled { occasion: string; label: string; looks: Look[]; at: number; fallback: boolean }

const nameOf = (item: ClothingItem) => item.name || CATEGORY_LABELS[item.tags.category] || item.tags.category;

/** What is on the podium, whether it got there by hand or from the AI stylist. */
export function useOutfitBoard(items: ClothingItem[]) {
  const [ids, setIds] = useState<string[]>([]);
  const [styled, setStyled] = useState<Styled | null>(null);
  const [loading, setLoading] = useState<string | null>(null);
  const request = useRef(0);

  // Ids, not copies, so edits and deletions show up here too.
  const pieces = ids.map((id) => items.find((i) => i.id === id)).filter((i): i is ClothingItem => !!i);

  // Changing the outfit by hand drops the AI's note and any answer still on its way.
  const byHand = (next: ClothingItem[]) => {
    request.current++;
    setLoading(null);
    setStyled(null);
    setIds(next.map((p) => p.id));
  };
  const add = (item: ClothingItem) => { if (!ids.includes(item.id)) byHand(applySelection(pieces, item)); };
  const remove = (item: ClothingItem) => byHand(pieces.filter((p) => p.id !== item.id));
  const clear = () => byHand([]);

  const show = (next: Styled) => { setStyled(next); setIds(next.looks[next.at].pieces.map((p) => p.id)); };
  const another = () => { if (styled) show({ ...styled, at: (styled.at + 1) % styled.looks.length }); };

  const style = async (occasion: string, label: string) => {
    if (items.length < 2) return toast.error("Add at least 2 pieces to your wardrobe first.");
    const mine = ++request.current;
    setLoading(label);
    let looks: Look[] = [];
    let fallback = false;
    try {
      const res = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wardrobe: items, occasion, count: 3 }),
      });
      if (!res.ok) throw new Error("AI unavailable");
      const data: { outfits?: { items: ClothingItem[]; reasoning: string }[] } = await res.json();
      looks = (data.outfits ?? [])
        .map((o) => ({ pieces: normalizeOutfit(o.items), reasoning: o.reasoning }))
        .filter((l) => l.pieces.length >= 2);
      if (!looks.length) throw new Error("No usable outfits");
    } catch {
      fallback = true;
      looks = quickLooks(items, 3).map((p) => ({ pieces: p, reasoning: "A quick pairing from your closet, not picked for this occasion." }));
    }
    if (mine !== request.current) return;
    setLoading(null);
    if (!looks.length) return toast.error("Not enough to make an outfit yet. Add a top and a bottom.");
    show({ occasion, label, looks, at: 0, fallback });
  };

  return { pieces, styled, loading, add, remove, clear, style, another };
}

export function OutfitBoard({ board, dragging }: { board: ReturnType<typeof useOutfitBoard>; dragging: boolean }) {
  const { pieces, styled, loading, remove, clear, style, another } = board;
  const saveOutfit = useWardrobeStore((s) => s.saveOutfit);
  const [menuOpen, setMenuOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedKey, setSavedKey] = useState("");
  const [scale, setScale] = useState(1);
  const menu = useRef<HTMLDivElement>(null);
  const floor = useRef<HTMLDivElement>(null);
  const key = pieces.map((p) => p.id).sort().join("|");
  const saved = !!key && savedKey === key;

  // The podium layout has a fixed design size; grow or shrink it to fill the space.
  useEffect(() => {
    const el = floor.current;
    if (!el) return;
    const watch = new ResizeObserver(() => setScale(Math.max(0.7, Math.min(2, (el.clientHeight - 24) / STAGE_H))));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => { if (!menu.current?.contains(e.target as Node)) setMenuOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenuOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [menuOpen]);

  const save = async () => {
    setSaving(true);
    try {
      await saveOutfit({ item_ids: pieces.map((p) => p.id), occasion: styled?.occasion ?? "casual", reasoning: styled?.looks[styled.at].reasoning });
      setSavedKey(key);
      toast.success("Outfit saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save the outfit");
    }
    setSaving(false);
  };

  return (
    <section className="board" data-drop aria-label="Your outfit">
      <div ref={floor} className={`board-floor ${dragging ? "board-floor-ready" : ""}`} aria-live="polite" aria-busy={!!loading}>
        <div className="board-stage">
          <span className="board-plinth" aria-hidden="true" />
          <OutfitStage pieces={pieces} scale={scale} animate draggable />
        </div>
        {pieces.length === 0 && !loading && <p className="board-empty">{dragging ? "Drop it here" : "Drag a piece here"}</p>}
        {loading && (
          <p className="board-loading"><Loader2 className="w-4 h-4 animate-spin" /> Styling a {loading.toLowerCase()} look…</p>
        )}
      </div>

      {pieces.length > 0 && (
        <div className="board-picked">
          <ul className="board-chips" aria-label="Pieces in this outfit">
            {pieces.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => remove(p)} aria-label={`Remove ${nameOf(p)}`} className="closet-chip-piece">
                  <span className="truncate">{nameOf(p)}</span> <X className="w-3 h-3 shrink-0" />
                </button>
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <button type="button" onClick={save} disabled={pieces.length < 2 || saving || saved} className="closet-action closet-action-primary">
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : saved ? <Check className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
              {saved ? "Saved" : "Save outfit"}
            </button>
            <button type="button" onClick={clear} className="closet-action">Clear</button>
          </div>
        </div>
      )}

      <div className="board-ai">
        {styled && (
          <div className="board-note" role="status">
            <p className="board-note-title">{styled.label} {styled.at + 1}/{styled.looks.length}</p>
            <p className="board-note-text" title={styled.looks[styled.at].reasoning}>
              {styled.fallback ? "The AI couldn't answer, so this is a quick pairing." : styled.looks[styled.at].reasoning}
            </p>
            <div className="flex gap-3 justify-end">
              {styled.looks.length > 1 && <button type="button" onClick={another} className="board-link">Show another</button>}
              {styled.fallback && (
                <button type="button" onClick={() => style(styled.occasion, styled.label)} className="board-link"><RotateCw className="w-3 h-3" /> Retry AI</button>
              )}
            </div>
          </div>
        )}

        <div ref={menu} className="relative">
          <button type="button" onClick={() => setMenuOpen((o) => !o)} disabled={!!loading} aria-haspopup="menu" aria-expanded={menuOpen} className="closet-action closet-action-primary">
            <Sparkles className="w-3.5 h-3.5" /> Style with AI <ChevronDown className={`w-3.5 h-3.5 transition-transform ${menuOpen ? "" : "rotate-180"}`} />
          </button>
          {menuOpen && (
            <div role="menu" aria-label="Pick an occasion" className="board-menu">
              {OCCASIONS.map(({ key: k, label, icon: Icon }) => (
                <button key={k} type="button" role="menuitem" onClick={() => { setMenuOpen(false); style(k, label); }}>
                  <Icon className="w-3.5 h-3.5" strokeWidth={1.5} /> {label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
