"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { X } from "lucide-react";
import { CabinetRoom } from "@/components/closet/CabinetRoom";
import { PhoneCloset } from "@/components/closet/PhoneCloset";
import { useWide } from "@/components/closet/useWide";
import { applySelection, podiumRank } from "@/lib/closet";
import { HOME_PIECES, piece, toItem } from "./home-pieces";
import type { ClothingItem } from "@/types";

const START = ["black-blazer", "emerald-blouse", "black-trousers", "white-sneakers"];
const noop = () => {};

/** The real closet, filled with demo garments: swipe the cabinets, tap pieces onto the podium. */
export function HomeCloset({ isLoggedIn }: { isLoggedIn: boolean }) {
  const wide = useWide();
  const items = useMemo(() => HOME_PIECES.map(toItem), []);
  const [selected, setSelected] = useState<ClothingItem[]>(() => START.map(piece));
  const selectedIds = useMemo(() => new Set(selected.map((s) => s.id)), [selected]);
  const pieces = useMemo(() => [...selected].sort((a, b) => podiumRank(a) - podiumRank(b)), [selected]);
  const toggle = (item: ClothingItem) => setSelected((prev) => applySelection(prev, item));

  const controls = (
    <div className="text-center">
      {pieces.length > 0 && (
        <ul className="closet-chips" aria-label="Pieces on the podium">
          {pieces.map((p) => (
            <li key={p.id}>
              <button type="button" className="closet-chip-piece" onClick={() => toggle(p)} aria-label={`Remove ${p.name} from the podium`}>
                {p.name} <X className="w-3 h-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center justify-center gap-3 mt-4">
        <button type="button" className="closet-action" onClick={() => setSelected([])} disabled={pieces.length === 0}>Clear</button>
        <Link href={isLoggedIn ? "/closet" : "/login"} className="closet-action closet-action-primary">{isLoggedIn ? "Open your closet" : "Open the full demo"}</Link>
      </div>
    </div>
  );

  return (
    <div>
      {wide ? (
        <>
          <div className="cab-demo">
            <CabinetRoom items={items} selectedIds={selectedIds} onToggle={toggle} pieces={pieces} onAdd={noop} />
          </div>
          <div className="max-w-xl mx-auto px-4 pt-2 pb-4">{controls}</div>
        </>
      ) : (
        <div className="max-w-md mx-auto px-4">
          <PhoneCloset items={items} selectedIds={selectedIds} onToggle={toggle} pieces={pieces} onAdd={noop} controls={controls} />
        </div>
      )}
    </div>
  );
}
