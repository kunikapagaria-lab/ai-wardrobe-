"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import { Bookmark, Check, RotateCw, Sparkles, Upload } from "lucide-react";
import { useWardrobeStore } from "@/store/wardrobe";
import { OCCASIONS } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { normalizeOutfit, quickLooks, slotOf } from "@/lib/closet";
import type { ClothingItem } from "@/types";

interface RunwayOutfit {
  id: string;
  title: string;
  reasoning: string;
  occasion: string;
  pieces: ClothingItem[];
}

interface Props {
  items: ClothingItem[];
  onBring: (pieces: ClothingItem[]) => void;
}

const MIX = "mix";

function miniHeight(item: ClothingItem, count: number): number {
  const small = ["shoes", "bag", "jewelry", "accessory"].includes(slotOf(item));
  const base = count <= 2 ? 84 : count === 3 ? 70 : 58;
  return small ? Math.min(base * 0.55, 40) : base;
}

/** Style AI as a runway: one mini podium per suggested outfit. Tap one to bring it to the main podium. */
export function Runway({ items, onBring }: Props) {
  const { saveOutfit } = useWardrobeStore();
  const [mode, setMode] = useState<string | null>(null);
  const [outfits, setOutfits] = useState<RunwayOutfit[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const requestRef = useRef(0);

  const canStyle = items.length >= 2;

  const run = async (next: string) => {
    if (!canStyle) return toast.error("Add at least 2 pieces to your wardrobe first.");
    const requestId = ++requestRef.current;
    setMode(next);
    setLoading(true);
    setFailed(false);
    try {
      const isMix = next === MIX;
      const res = await fetch(isMix ? "/api/mix-match" : "/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isMix ? { wardrobe: items, count: 4 } : { wardrobe: items, occasion: next, count: 4 }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) throw new Error("AI unavailable");

      type Raw = { id: string; items: ClothingItem[]; reasoning: string; headline?: string; occasion?: string };
      const raw: Raw[] = isMix ? data.suggestions ?? [] : data.outfits ?? [];
      const clean = raw
        .map((o) => ({
          id: o.id,
          title: o.headline || `${OCCASIONS.find((x) => x.key === next)?.label ?? next} look`,
          reasoning: o.reasoning,
          occasion: isMix ? "casual" : next,
          pieces: normalizeOutfit(o.items),
        }))
        .filter((o) => o.pieces.length >= 2);
      if (clean.length === 0) throw new Error("No usable outfits");
      if (requestId === requestRef.current) setOutfits(clean);
    } catch {
      if (requestId !== requestRef.current) return;
      // The AI stylist is down or returned nothing usable: show rule-based looks so the runway is never empty.
      setFailed(true);
      setOutfits(
        quickLooks(items, 3).map((pieces, i) => ({
          id: `quick-${i}`,
          title: `Quick look ${i + 1}`,
          reasoning: "Built from what's in your closet — the AI stylist is busy right now.",
          occasion: "casual",
          pieces,
        }))
      );
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  };

  const save = async (o: RunwayOutfit) => {
    try {
      await saveOutfit({ item_ids: o.pieces.map((p) => p.id), occasion: o.occasion, reasoning: o.reasoning });
      setSavedIds((s) => new Set(s).add(o.id));
      toast.success("Outfit saved — it's on the Looks wall");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save the outfit");
    }
  };

  return (
    <section className="closet-runway" aria-label="Style AI runway">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h2 className="closet-sign flex items-center gap-2"><Sparkles className="w-4 h-4" /> Runway <span className="closet-sign-count">Style AI</span></h2>
        {mode && (
          <button type="button" onClick={() => run(mode)} disabled={loading} className="closet-action" style={{ padding: "5px 10px", fontSize: 12 }}>
            <RotateCw className="w-3.5 h-3.5" /> Regenerate
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5 mb-4" role="group" aria-label="Pick an occasion">
        {OCCASIONS.map((o) => (
          <button key={o.key} type="button" onClick={() => run(o.key)} disabled={loading} aria-pressed={mode === o.key} className={`closet-chip ${mode === o.key ? "closet-chip-on" : ""}`}>
            {o.label}
          </button>
        ))}
        <button type="button" onClick={() => run(MIX)} disabled={loading} aria-pressed={mode === MIX} className={`closet-chip ${mode === MIX ? "closet-chip-on" : ""}`}>
          Mix &amp; match
        </button>
      </div>

      {!mode && !loading && (
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>
          {canStyle ? "Pick an occasion and the stylist sends a few outfits down the runway." : "Add at least two pieces and the stylist can build outfits for you."}
        </p>
      )}

      {failed && !loading && (
        <div className="closet-banner" role="status">
          <span>The AI stylist couldn&apos;t answer just now, so these are quick looks from your closet.</span>
          <button type="button" onClick={() => mode && run(mode)} className="closet-action" style={{ padding: "4px 10px", fontSize: 12 }}>
            <RotateCw className="w-3.5 h-3.5" /> Retry the AI
          </button>
        </div>
      )}

      {loading ? (
        <div className="closet-runway-row" aria-busy="true">
          {[0, 1, 2].map((i) => <div key={i} className="closet-mini closet-mini-skeleton skeleton" />)}
        </div>
      ) : outfits.length > 0 ? (
        <div className="closet-runway-row">
          {outfits.map((o) => (
            <article key={o.id} className="closet-mini">
              <div className="closet-mini-stage">
                <div className="closet-mini-pieces">
                  {o.pieces.map((p) => (
                    <span key={p.id} className="closet-mini-piece" style={{ height: miniHeight(p, o.pieces.length) }}>
                      <Image src={p.thumbnail_url ?? p.photo_url} alt="" fill sizes="96px" loading="lazy" className="object-contain" />
                    </span>
                  ))}
                </div>
                <div className="closet-mini-disc" aria-hidden="true" />
              </div>
              <h3 className="text-xs font-bold mt-2 capitalize truncate" style={{ color: "var(--text)" }}>{o.title}</h3>
              <p className="closet-mini-why">{o.reasoning}</p>
              <div className="flex gap-1.5 mt-2">
                <button type="button" onClick={() => onBring(o.pieces)} className="closet-action closet-action-primary" style={{ padding: "5px 9px", fontSize: 11, flex: 1, justifyContent: "center" }}>
                  <Upload className="w-3 h-3" /> To podium
                </button>
                <button type="button" onClick={() => save(o)} disabled={savedIds.has(o.id)} aria-label={savedIds.has(o.id) ? "Saved" : "Save this outfit"} className="closet-action" style={{ padding: "5px 9px", fontSize: 11 }}>
                  {savedIds.has(o.id) ? <Check className="w-3 h-3" /> : <Bookmark className="w-3 h-3" />}
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : mode && !loading ? (
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>
          Not enough pieces to style yet — add a top and a bottom, then try again.
        </p>
      ) : null}
    </section>
  );
}
