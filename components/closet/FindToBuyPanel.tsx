"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X, Search, Loader2, Shirt, Heart, ExternalLink, RefreshCw } from "lucide-react";
import { Skeleton } from "@/components/ui/Skeleton";
import { toast } from "@/lib/toast";
import { useWardrobeStore } from "@/store/wardrobe";
import type { ProductMatch } from "@/lib/serpapi";
import type { ClothingCategory } from "@/types";

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;            // e.g. "Tops"
  category: ClothingCategory;
  initialQuery: string;     // built from the user's own colours / style
  colors: string[];
  onTry: (product: ProductMatch, category: ClothingCategory) => void;
}

/** A panel of real products matched to the user's taste, opened from a sparse or empty cabinet. */
export function FindToBuyPanel({ open, onClose, title, category, initialQuery, colors, onTry }: Props) {
  const saveToWishlist = useWardrobeStore((s) => s.saveToWishlist);
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<ProductMatch[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const ranFor = useRef<string | null>(null);

  const search = useCallback(async (q: string) => {
    if (!q.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/shop-search", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query: q.trim() }) });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error ?? "Search failed");
      setResults(data.results ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed");
    } finally {
      setLoading(false);
      setSearched(true);
    }
  }, []);

  // Search once each time the panel opens for a new cabinet.
  useEffect(() => {
    if (!open) { ranFor.current = null; return; }
    if (ranFor.current === initialQuery) return;
    ranFor.current = initialQuery;
    setQuery(initialQuery);
    setResults([]);
    search(initialQuery);
  }, [open, initialQuery, search]);

  const wish = async (p: ProductMatch) => {
    try {
      const ok = await saveToWishlist({
        id: p.shopUrl,
        item_name: p.title ?? query,
        category,
        colors,
        style: [],
        reasoning: "Found from your closet",
        pairs_with: [],
        image: p.image,
        shop_url: p.shopUrl,
      });
      setSaved((s) => new Set(s).add(p.shopUrl));
      toast.success(ok ? "Added to your wishlist" : "Already in your wishlist");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save that");
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[60] bg-white rounded-2xl w-[calc(100%-2rem)] max-w-3xl shadow-xl max-h-[88vh] overflow-y-auto">
          <div className="flex items-center justify-between px-5 py-4 border-b sticky top-0 bg-white z-10" style={{ borderColor: "var(--border)" }}>
            <div>
              <Dialog.Title className="font-semibold" style={{ color: "var(--text)" }}>Find {title.toLowerCase()} to buy</Dialog.Title>
              <Dialog.Description className="text-xs" style={{ color: "var(--text-muted)" }}>Matched to the colours and style already in your closet. Try one on the podium before you buy.</Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button aria-label="Close" className="p-2 rounded-lg hover:bg-gray-100"><X className="w-4 h-4" style={{ color: "var(--text-muted)" }} /></button>
            </Dialog.Close>
          </div>

          <div className="p-5">
            <div className="flex gap-2 mb-4">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") search(query); }}
                aria-label="Search for products"
                className="flex-1 px-3 py-2.5 text-sm rounded-xl border outline-none focus:border-[var(--primary)]"
                style={{ borderColor: "var(--border)", color: "var(--text)" }}
              />
              <button onClick={() => search(query)} disabled={loading || !query.trim()} className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-50" style={{ background: "var(--primary)" }}>
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />} Search
              </button>
            </div>

            {loading && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="w-full" style={{ aspectRatio: "1/1.25" }} />)}
              </div>
            )}

            {!loading && results.length > 0 && (
              <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {results.map((r) => (
                  <li key={r.shopUrl} className="rounded-xl border overflow-hidden flex flex-col bg-white" style={{ borderColor: "var(--border)" }}>
                    <div className="relative" style={{ aspectRatio: "1/1", background: "var(--background)" }}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- external retailer CDN, arbitrary hosts */}
                      <img src={r.image} alt={r.title ?? query} className="w-full h-full object-contain" />
                    </div>
                    <div className="p-2 flex-1 flex flex-col gap-1.5">
                      <p className="text-[11px] leading-tight line-clamp-2" style={{ color: "var(--text-secondary)" }}>{r.title}</p>
                      {r.price && <p className="text-xs font-semibold" style={{ color: "var(--text)" }}>{r.price}{r.source ? <span className="font-normal" style={{ color: "var(--text-muted)" }}> · {r.source}</span> : null}</p>}
                      <div className="mt-auto flex flex-wrap gap-1.5">
                        <button onClick={() => { onTry(r, category); onClose(); }} className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-white" style={{ background: "var(--primary)" }}>
                          <Shirt className="w-3 h-3" /> Try on podium
                        </button>
                        <button onClick={() => wish(r)} disabled={saved.has(r.shopUrl)} aria-label="Save to wishlist" className="p-1.5 rounded-lg border disabled:opacity-60" style={{ borderColor: "var(--border)", color: "var(--primary)" }}>
                          <Heart className="w-3 h-3" fill={saved.has(r.shopUrl) ? "currentColor" : "none"} />
                        </button>
                        <a href={r.shopUrl} target="_blank" rel="noopener noreferrer" aria-label="Open in the shop" className="p-1.5 rounded-lg border" style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {!loading && error && (
              <div className="text-center py-12">
                <p className="font-semibold" style={{ color: "var(--text)" }}>Search didn&apos;t finish</p>
                <p className="text-sm mt-1 mb-4" style={{ color: "var(--text-muted)" }}>{error}</p>
                <button onClick={() => search(query)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium border" style={{ borderColor: "var(--primary)", color: "var(--primary)" }}>
                  <RefreshCw className="w-3.5 h-3.5" /> Try again
                </button>
              </div>
            )}
            {!loading && !error && results.length === 0 && searched && <p className="text-sm text-center py-10" style={{ color: "var(--text-muted)" }}>No matches — try different words.</p>}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
