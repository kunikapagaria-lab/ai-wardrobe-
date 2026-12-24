"use client";
import Link from "next/link";
import { useReducedMotion } from "framer-motion";
import { useState } from "react";
import { Bookmark, Shirt, X, Loader2, Wand2, CalendarPlus, Layers } from "lucide-react";
import { CATEGORY_LABELS } from "@/lib/utils";
import { OutfitStage } from "./OutfitStage";
import type { ClothingItem } from "@/types";

export interface StyleNote {
  headline: string;
  reasoning: string;
  fallback: boolean;
}

interface Props {
  pieces: ClothingItem[];
  saving: boolean;
  styling: boolean;
  note: StyleNote | null;
  onStyle: () => void;
  onWear: (date: string) => Promise<void>;
  onDismissNote: () => void;
  onRemove: (item: ClothingItem) => void;
  onClear: () => void;
  onCanvas: () => void;
  onSave: () => void;
  /** The 3D cabinet scene already draws the podium; render only chips, actions and notes. */
  controlsOnly?: boolean;
}

const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export function Podium({ pieces, saving, styling, note, onStyle, onWear, onDismissNote, onRemove, onClear, onCanvas, onSave, controlsOnly }: Props) {
  const reduce = useReducedMotion();
  const [wearOpen, setWearOpen] = useState(false);
  const [wearDate, setWearDate] = useState(todayISO);
  const [planning, setPlanning] = useState(false);

  const planIt = async () => {
    setPlanning(true);
    try {
      await onWear(wearDate);
      setWearOpen(false);
    } catch {
      // the parent already showed a toast; keep the picker open so they can retry
    } finally {
      setPlanning(false);
    }
  };

  return (
    <section className="closet-podium-wrap" aria-label="Center podium">
      {!controlsOnly && <div className="closet-sign text-center mb-2">The podium</div>}

      {!controlsOnly && <div className="closet-stage-box">
        <div className="closet-spotlight" aria-hidden="true" />
        <div className="closet-podium-disc" aria-hidden="true" />
        <div className="closet-podium-shadow" aria-hidden="true" />

        <div className="closet-display" aria-live="polite">
          <OutfitStage pieces={pieces} animate={!reduce} />
          {pieces.length === 0 && (
            <p className="closet-empty">Tap any garment on the rails to place it here.</p>
          )}
        </div>
      </div>}

      {pieces.length > 0 && (
        <ul className="closet-chips" aria-label="Pieces on the podium">
          {pieces.map((item) => {
            const label = item.name || CATEGORY_LABELS[item.tags.category] || item.tags.category;
            return (
              <li key={item.id}>
                <button type="button" onClick={() => onRemove(item)} aria-label={`Remove ${label} from the podium`} className="closet-chip-piece">
                  <span className="truncate">{label}</span> <X className="w-3 h-3 shrink-0" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
        <button
          type="button"
          onClick={onStyle}
          disabled={pieces.length === 0 || styling}
          className="closet-action closet-action-accent"
        >
          {styling ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
          {styling ? "Styling…" : "Style around these"}
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={pieces.length < 2 || saving}
          className="closet-action closet-action-primary"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bookmark className="w-4 h-4" />}
          Save outfit
        </button>
        <Link href="/try-on" className="closet-action">
          <Shirt className="w-4 h-4" /> Try on
        </Link>
        <button type="button" onClick={() => setWearOpen((o) => !o)} disabled={pieces.length === 0} aria-expanded={wearOpen} className="closet-action">
          <CalendarPlus className="w-4 h-4" /> Wear on…
        </button>
        <button type="button" onClick={onCanvas} disabled={pieces.length === 0} className="closet-action">
          <Layers className="w-4 h-4" /> Open in Canvas
        </button>
        <button type="button" onClick={onClear} disabled={pieces.length === 0} className="closet-action">
          Clear
        </button>
      </div>
      {wearOpen && pieces.length > 0 && (
        <div className="closet-note" role="group" aria-label="Plan this outfit on a date">
          <label className="text-xs font-semibold block mb-1.5" style={{ color: "var(--text-secondary)" }} htmlFor="closet-wear-date">Wear this outfit on</label>
          <div className="flex items-center gap-2">
            <input
              id="closet-wear-date"
              type="date"
              value={wearDate}
              onChange={(e) => setWearDate(e.target.value)}
              className="flex-1 px-2 py-1.5 text-xs rounded-lg border outline-none focus:border-[var(--primary)]"
              style={{ borderColor: "var(--border)", color: "var(--text)" }}
            />
            <button type="button" onClick={planIt} disabled={!wearDate || planning} className="closet-action closet-action-primary" style={{ padding: "6px 12px" }}>
              {planning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Plan it"}
            </button>
          </div>
        </div>
      )}
      {note && (
        <div className="closet-note" role="status">
          <button type="button" onClick={onDismissNote} aria-label="Dismiss styling note" className="closet-note-x"><X className="w-3.5 h-3.5" /></button>
          {note.headline && <p className="text-xs font-bold" style={{ color: "var(--primary-dark)" }}>{note.headline}</p>}
          <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>{note.reasoning}</p>
          {note.fallback && <p className="text-[10px] mt-1" style={{ color: "var(--text-muted)" }}>Tap “Style around these” again to retry the AI stylist.</p>}
        </div>
      )}
      {pieces.length === 1 && !note && (
        <p className="text-center text-xs mt-2" style={{ color: "var(--text-muted)" }}>Add one more piece to save an outfit.</p>
      )}
    </section>
  );
}
