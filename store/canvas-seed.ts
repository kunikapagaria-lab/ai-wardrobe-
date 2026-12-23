import { create } from "zustand";
import type { CanvasItem } from "@/components/shop/CanvasWorkspace";
import type { ClothingItem } from "@/types";

const ITEM_SIZE = 130;
const COLUMNS = 3;

interface CanvasSeed {
  items: CanvasItem[];
  /** Park closet pieces here, then navigate to /canvas. */
  stage: (pieces: ClothingItem[]) => void;
  /** Hand the parked pieces to the Canvas once, then forget them. */
  take: () => CanvasItem[];
}

export const useCanvasSeed = create<CanvasSeed>((set, get) => ({
  items: [],
  stage: (pieces) =>
    set({
      items: pieces.map((p, i) => ({
        id: crypto.randomUUID(),
        x: 16 + (i % COLUMNS) * (ITEM_SIZE + 16),
        y: 16 + Math.floor(i / COLUMNS) * (ITEM_SIZE + 16),
        image: p.photo_url,
        // Own pieces have no shop page; the photo URL keeps look de-duplication working.
        shopUrl: p.photo_url,
        title: p.name ?? p.tags.category,
        source: "My closet",
      })),
    }),
  take: () => {
    const items = get().items;
    if (items.length) set({ items: [] });
    return items;
  },
}));
