"use client";
import { useMemo } from "react";
import { X } from "lucide-react";
import { OutfitStage } from "./OutfitStage";
import type { ClothingItem, PlannedOutfit } from "@/types";

interface Props {
  planned: PlannedOutfit[];
  items: ClothingItem[];
  /** Pieces currently on the podium; an empty day can take them. */
  podiumCount: number;
  onPlace: (items: ClothingItem[]) => void;
  onPlanDay: (date: string) => void;
  onRemove: (plan: PlannedOutfit) => void;
}

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** The next 7 days as a wall calendar: planned outfits stand on each day's page. */
export function PlannerWall({ planned, items, podiumCount, onPlace, onPlanDay, onRemove }: Props) {
  const days = useMemo(() => {
    const start = new Date();
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      return { date: iso(d), weekday: i === 0 ? "Today" : d.toLocaleDateString("en", { weekday: "short" }), day: d.getDate(), month: d.toLocaleDateString("en", { month: "short" }) };
    });
  }, []);
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  return (
    <section className="closet-looks" aria-label="This week's planned outfits">
      <h2 className="closet-sign mb-3">This week <span className="closet-sign-count">{planned.filter((p) => days.some((d) => d.date === p.planned_date)).length} planned</span></h2>
      <div className="closet-looks-row">
        {days.map((d) => {
          const plan = planned.find((p) => p.planned_date === d.date);
          const pieces = plan ? (plan.item_ids.map((id) => byId.get(id)).filter(Boolean) as ClothingItem[]) : [];
          const has = pieces.length > 0;
          return (
            <div key={d.date} className="closet-day">
              <div className="closet-day-head"><span>{d.weekday}</span><strong>{d.day}</strong><span>{d.month}</span></div>
              <button
                type="button"
                className="closet-day-body"
                onClick={() => (has ? onPlace(pieces) : onPlanDay(d.date))}
                disabled={!has && podiumCount === 0}
                aria-label={has ? `Put the outfit planned for ${d.weekday} ${d.day} on the podium` : podiumCount ? `Plan the podium outfit for ${d.weekday} ${d.day}` : `Nothing planned for ${d.weekday} ${d.day}`}
              >
                {has ? <OutfitStage pieces={pieces} scale={0.4} /> : <span className="closet-day-empty">{podiumCount ? "Plan podium look here" : "Free"}</span>}
              </button>
              {has && plan && (
                <button type="button" className="closet-day-x" onClick={() => onRemove(plan)} aria-label={`Clear the plan for ${d.weekday} ${d.day}`}><X className="w-3 h-3" /></button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
