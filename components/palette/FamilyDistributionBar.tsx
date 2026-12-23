import { FAMILY_LABELS, FAMILY_SWATCH, type ColorFamily } from "@/lib/colors";

interface Props {
  familyCounts: Record<ColorFamily, number>;
  total: number;
}

const ORDER: ColorFamily[] = ["neutral", "warm", "cool", "bright", "pastel"];

// Rounding each share on its own can sum to 99 or 101 — hand the leftover
// points to the largest remainders so the labels always add up to 100.
function wholePercents(counts: Record<ColorFamily, number>, total: number): Record<ColorFamily, number> {
  const raw = ORDER.map((f) => ({ f, exact: (counts[f] / total) * 100 }));
  const out = Object.fromEntries(raw.map((r) => [r.f, Math.floor(r.exact)])) as Record<ColorFamily, number>;
  let left = 100 - Object.values(out).reduce((a, b) => a + b, 0);
  raw.sort((a, b) => (b.exact - Math.floor(b.exact)) - (a.exact - Math.floor(a.exact)));
  for (const r of raw) { if (left <= 0) break; if (counts[r.f] > 0) { out[r.f]++; left--; } }
  return out;
}

export function FamilyDistributionBar({ familyCounts, total }: Props) {
  if (total === 0) return null;
  const pcts = wholePercents(familyCounts, total);

  return (
    <div>
      <div className="h-3 rounded-full overflow-hidden flex" style={{ background: "var(--border)" }}>
        {ORDER.map((family) => {
          const pct = (familyCounts[family] / total) * 100;
          if (pct === 0) return null;
          return (
            <div
              key={family}
              style={{ width: `${pct}%`, background: FAMILY_SWATCH[family] }}
              title={`${FAMILY_LABELS[family]} · ${pcts[family]}%`}
            />
          );
        })}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-3">
        {ORDER.filter((f) => familyCounts[f] > 0).map((family) => (
          <div key={family} className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: FAMILY_SWATCH[family] }} />
            <span className="text-xs" style={{ color: "var(--text-secondary)" }}>
              {FAMILY_LABELS[family]} · {pcts[family]}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
