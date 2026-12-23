"use client";
import type { SwatchAgg } from "@/lib/palette";

interface Props {
  swatches: SwatchAgg[];
  active: string | null;
  onChange: (label: string | null) => void;
}

/** The dresser: fabric swatches of every colour in the closet. Tap one to dim everything that isn't that colour. */
export function SwatchBar({ swatches, active, onChange }: Props) {
  if (swatches.length === 0) return null;
  return (
    <section className="closet-dresser" aria-label="Filter the closet by colour">
      <p className="closet-shelf-label" style={{ marginBottom: 6 }}>
        The dresser{active ? ` · showing ${active}` : " · tap a colour to find it"}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {swatches.slice(0, 14).map((s) => {
          const on = active === s.label;
          return (
            <button
              key={s.label}
              type="button"
              onClick={() => onChange(on ? null : s.label)}
              aria-pressed={on}
              aria-label={`${s.label}, ${s.count} piece${s.count !== 1 ? "s" : ""}`}
              title={`${s.label} · ${s.count}`}
              className={`closet-swatch ${on ? "closet-swatch-on" : ""}`}
              style={{ background: s.hex }}
            >
              <span className="closet-swatch-count">{s.count}</span>
            </button>
          );
        })}
        {active && (
          <button type="button" onClick={() => onChange(null)} className="closet-action" style={{ padding: "4px 10px", fontSize: 12 }}>
            Show all
          </button>
        )}
      </div>
    </section>
  );
}
