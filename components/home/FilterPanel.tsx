"use client";
import { useEffect, useRef, useState } from "react";
import { SlidersHorizontal } from "lucide-react";

export interface FilterOption { value: string; count: number; swatch?: string }

export interface FilterGroup {
  label: string;
  selected: string[];
  options: FilterOption[];
  names?: Record<string, string>;
  onChange: (selected: string[]) => void;
}

/** One filter button that opens every filter group. Pick as many as you like; tap one again to drop it. */
export function FilterPanel({ groups }: { groups: FilterGroup[] }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const used = groups.reduce((n, g) => n + g.selected.length, 0);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={used ? `Filters, ${used} on` : "Filters"} title="Filters" className={`closet-action look-filter-btn ${used ? "closet-action-primary" : ""}`}>
        <SlidersHorizontal className="w-3.5 h-3.5" />
        {used > 0 && <span className="text-[10px]">{used}</span>}
      </button>
      {open && (
        <div role="group" aria-label="Filters" className="look-panel">
          {groups.map((g) => (
            <div key={g.label}>
              <p className="look-panel-title">{g.label}</p>
              <div className="flex flex-wrap gap-1.5">
                {g.options.map((o) => (
                  <button key={o.value} type="button" aria-pressed={g.selected.includes(o.value)} onClick={() => g.onChange(g.selected.includes(o.value) ? g.selected.filter((v) => v !== o.value) : [...g.selected, o.value])} className="look-option">
                    {o.swatch && <span className="look-swatch" style={{ background: o.swatch }} />}
                    {g.names?.[o.value] ?? o.value}
                    <span className="opacity-60">{o.count}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
          {used > 0 && (
            <button type="button" onClick={() => groups.forEach((g) => g.onChange([]))} className="board-link self-end">Clear all</button>
          )}
        </div>
      )}
    </div>
  );
}
