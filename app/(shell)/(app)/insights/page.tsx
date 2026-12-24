"use client";
import { useEffect, useMemo } from "react";
import Link from "next/link";
import { Shirt, Images, Bookmark, Moon, Heart, ArrowRight } from "lucide-react";
import { useWardrobeStore } from "@/store/wardrobe";
import { computePaletteInsights } from "@/lib/palette";
import { CATEGORY_LABELS } from "@/lib/utils";
import { FamilyDistributionBar } from "@/components/palette/FamilyDistributionBar";
import { CategoryColorGrid } from "@/components/palette/CategoryColorGrid";
import { GapInsights } from "@/components/palette/GapInsights";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";

export default function InsightsPage() {
  const { items, outfitPhotos, savedOutfits, wishlistItems, loading, fetchAll } = useWardrobeStore();
  useEffect(() => { fetchAll(); }, [fetchAll]);

  const insights = useMemo(() => computePaletteInsights(items), [items]);

  const categories = useMemo(() => {
    const counts: Record<string, number> = {};
    items.forEach((i) => { counts[i.tags.category] = (counts[i.tags.category] ?? 0) + 1; });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [items]);

  const neverWorn = items.filter((i) => !i.last_worn_at).length;
  const mostWorn = items.reduce<(typeof items)[number] | null>(
    (best, i) => ((i.wear_count ?? 0) > (best?.wear_count ?? 0) ? i : best),
    null
  );

  const stats = [
    { label: "Pieces", value: items.length, icon: Shirt },
    { label: "Outfit photos", value: outfitPhotos.length, icon: Images },
    { label: "Saved outfits", value: savedOutfits.length, icon: Bookmark },
    { label: "Wishlist", value: wishlistItems.length, icon: Heart },
    { label: "Never worn", value: neverWorn, icon: Moon },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
        <div>
          <h1 className="font-display text-3xl tracking-tight" style={{ color: "var(--text)" }}>Insights</h1>
          <p className="text-sm mt-0.5" style={{ color: "var(--text-muted)" }}>The story your closet tells — colours, balance and gaps.</p>
        </div>
        <Link href="/profile" className="closet-action">Account &amp; settings</Link>
      </div>

      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}
          </div>
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : items.length === 0 ? (
        <EmptyState icon={Shirt} title="Nothing to read yet" description="Add a few pieces to your wardrobe and your insights appear here" />
      ) : (
        <div className="space-y-5">
          {/* Framed stat cards */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {stats.map((s) => (
              <div key={s.label} className="card bg-white rounded-2xl border p-4 text-center" style={{ borderColor: "var(--border)" }}>
                <s.icon className="w-5 h-5 mx-auto mb-2" style={{ color: "var(--primary)" }} />
                <p className="text-2xl font-bold" style={{ color: "var(--primary)" }}>{s.value}</p>
                <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>{s.label}</p>
              </div>
            ))}
          </div>

          {/* Dresser: swatches that open the closet filtered to that colour */}
          <section className="card bg-white rounded-2xl border p-5" style={{ borderColor: "var(--border)" }}>
            <div className="flex items-center justify-between mb-1">
              <h2 className="font-semibold" style={{ color: "var(--text)" }}>The dresser</h2>
            </div>
            <p className="text-xs mb-4" style={{ color: "var(--text-muted)" }}>Tap a colour to see only those pieces in your closet.</p>
            <div className="flex flex-wrap gap-x-4 gap-y-3">
              {insights.swatches.slice(0, 16).map((s) => (
                <Link
                  key={s.label}
                  href={`/closet?color=${encodeURIComponent(s.label)}`}
                  className="flex flex-col items-center w-14 group"
                  aria-label={`${s.label}, ${s.count} piece${s.count !== 1 ? "s" : ""} — show in closet`}
                >
                  <span className="w-10 h-10 rounded-full border-2 border-white shadow transition-transform group-hover:scale-110" style={{ background: s.hex, boxShadow: "0 0 0 1px var(--border), 0 2px 4px rgba(60,35,10,0.18)" }} />
                  <span className="text-[10px] font-medium mt-1.5 truncate w-full text-center" style={{ color: "var(--text-secondary)" }}>{s.label}</span>
                  <span className="text-[9px]" style={{ color: "var(--text-muted)" }}>{s.count}×</span>
                </Link>
              ))}
            </div>
          </section>

          <section className="card bg-white rounded-2xl border p-5" style={{ borderColor: "var(--border)" }}>
            <h2 className="font-semibold mb-4" style={{ color: "var(--text)" }}>Palette balance</h2>
            <FamilyDistributionBar familyCounts={insights.familyCounts} total={insights.totalMentions} />
          </section>

          <section className="card bg-white rounded-2xl border p-5" style={{ borderColor: "var(--border)" }}>
            <h2 className="font-semibold mb-1" style={{ color: "var(--text)" }}>Coverage by category</h2>
            <p className="text-xs mb-4" style={{ color: "var(--text-muted)" }}>Which colour families you own in each kind of piece.</p>
            <CategoryColorGrid categories={insights.categories} matrix={insights.categoryMatrix} />
          </section>

          <div className="grid sm:grid-cols-2 gap-5">
            <section className="card bg-white rounded-2xl border p-5" style={{ borderColor: "var(--border)" }}>
              <h2 className="font-semibold mb-4" style={{ color: "var(--text)" }}>By category</h2>
              <div className="space-y-2.5">
                {categories.map(([cat, count]) => (
                  <div key={cat}>
                    <div className="flex justify-between text-xs mb-1">
                      <span style={{ color: "var(--text-secondary)" }}>{CATEGORY_LABELS[cat] ?? cat}</span>
                      <span className="font-medium" style={{ color: "var(--text)" }}>{count}</span>
                    </div>
                    <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "var(--border)" }}>
                      <div className="h-full rounded-full" style={{ width: `${(count / items.length) * 100}%`, background: "var(--primary)" }} />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="card bg-white rounded-2xl border p-5" style={{ borderColor: "var(--border)" }}>
              <h2 className="font-semibold mb-4" style={{ color: "var(--text)" }}>Wear</h2>
              <p className="text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Most worn</p>
              <p className="text-sm font-semibold capitalize mb-4" style={{ color: "var(--text)" }}>
                {mostWorn && (mostWorn.wear_count ?? 0) > 0
                  ? `${mostWorn.name ?? CATEGORY_LABELS[mostWorn.tags.category]} · ${mostWorn.wear_count}×`
                  : "Nothing logged yet"}
              </p>
              <p className="text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>Never worn</p>
              <p className="text-sm font-semibold" style={{ color: "var(--text)" }}>
                {neverWorn} of {items.length} pieces
              </p>
              <Link href="/closet" className="text-xs font-semibold inline-flex items-center gap-1 mt-4" style={{ color: "var(--primary-dark)" }}>
                Spot them in your closet <ArrowRight className="w-3 h-3" />
              </Link>
            </section>
          </div>

          <section className="card bg-white rounded-2xl border p-5" style={{ borderColor: "var(--border)" }}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold" style={{ color: "var(--text)" }}>Gaps &amp; suggestions</h2>
              <Link href="/shop" className="text-xs font-semibold inline-flex items-center gap-1" style={{ color: "var(--primary-dark)" }}>
                Shop the gaps <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <GapInsights gaps={insights.gaps} />
          </section>
        </div>
      )}
    </div>
  );
}
