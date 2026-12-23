"use client";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Bookmark, Shirt, X, Loader2 } from "lucide-react";
import { CATEGORY_LABELS } from "@/lib/utils";
import type { ClothingItem } from "@/types";

interface Props {
  pieces: ClothingItem[];
  saving: boolean;
  onRemove: (item: ClothingItem) => void;
  onClear: () => void;
  onSave: () => void;
}

export function Podium({ pieces, saving, onRemove, onClear, onSave }: Props) {
  const reduce = useReducedMotion();

  return (
    <section className="closet-podium-wrap" aria-label="Center podium">
      <div className="closet-sign text-center mb-2">The podium</div>

      <div className="closet-stage-box">
        <div className="closet-spotlight" aria-hidden="true" />
        <div className="closet-podium-disc" aria-hidden="true" />
        <div className="closet-podium-shadow" aria-hidden="true" />

        <div className="closet-display" aria-live="polite">
          <AnimatePresence initial={false}>
            {pieces.map((item) => {
              const label = item.name || CATEGORY_LABELS[item.tags.category] || item.tags.category;
              return (
                <motion.div
                  key={item.id}
                  layout={!reduce}
                  initial={reduce ? false : { opacity: 0, y: 40, scale: 0.8 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, y: -20, scale: 0.85 }}
                  transition={{ type: "spring", stiffness: 260, damping: 24 }}
                  className="closet-piece"
                >
                  <Image src={item.thumbnail_url ?? item.photo_url} alt={label} fill sizes="200px" className="object-contain" />
                  <button type="button" onClick={() => onRemove(item)} aria-label={`Remove ${label} from the podium`} className="closet-piece-x">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {pieces.length === 0 && (
            <p className="closet-empty">Tap any garment on the rails to place it here.</p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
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
        <button type="button" onClick={onClear} disabled={pieces.length === 0} className="closet-action">
          Clear
        </button>
      </div>
      {pieces.length === 1 && (
        <p className="text-center text-xs mt-2" style={{ color: "var(--text-muted)" }}>Add one more piece to save an outfit.</p>
      )}
    </section>
  );
}
