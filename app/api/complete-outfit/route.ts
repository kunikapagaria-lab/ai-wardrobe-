import { NextRequest, NextResponse } from "next/server";
import { completeOutfit } from "@/lib/groq";
import { applySelection, heuristicComplete } from "@/lib/closet";
import { requireUser } from "@/lib/require-auth";
import type { ClothingItem } from "@/types";

export async function POST(req: NextRequest) {
  const { unauthorized } = await requireUser();
  if (unauthorized) return unauthorized;

  try {
    const { wardrobe, anchor_ids } = (await req.json()) as { wardrobe?: ClothingItem[]; anchor_ids?: string[] };
    if (!Array.isArray(wardrobe) || !Array.isArray(anchor_ids) || anchor_ids.length === 0) {
      return NextResponse.json({ error: "Pick at least one piece first" }, { status: 400 });
    }

    const byId = new Map(wardrobe.map((i) => [i.id, i]));
    const anchors = anchor_ids.map((id) => byId.get(id)).filter(Boolean) as ClothingItem[];
    if (anchors.length === 0) return NextResponse.json({ error: "Pick at least one piece first" }, { status: 400 });

    let headline = "";
    let reasoning = "";
    let suggestedIds: string[] = [];
    let fallback = false;

    try {
      const ai = await completeOutfit(wardrobe, anchors.map((a) => a.id));
      headline = ai.headline;
      reasoning = ai.reasoning;
      suggestedIds = ai.item_ids;
    } catch {
      // Never surface a raw AI error here: fall back to a rule-based pairing.
      const h = heuristicComplete(wardrobe, anchors);
      suggestedIds = h.ids;
      reasoning = h.reasoning;
      headline = "Quick pairing";
      fallback = true;
    }

    // Trust nothing from the model: keep only real, new ids, and enforce the same slot rules as the UI.
    let outfit = anchors;
    for (const id of suggestedIds) {
      const item = byId.get(id);
      if (item && !outfit.some((o) => o.id === id)) outfit = applySelection(outfit, item);
    }
    const added = outfit.filter((o) => !anchors.some((a) => a.id === o.id)).map((o) => o.id);

    return NextResponse.json({ item_ids: added, headline, reasoning, fallback });
  } catch {
    return NextResponse.json({ error: "Couldn't style this outfit — please try again." }, { status: 500 });
  }
}
