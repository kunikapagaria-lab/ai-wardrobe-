"use client";
import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X, Check, ChevronLeft, ChevronRight, Trash2, Loader2, AlertTriangle, Plus } from "lucide-react";
import { useUploadQueue } from "@/store/upload-queue";
import { useWardrobeStore } from "@/store/wardrobe";
import { CATEGORY_LABELS, OCCASIONS } from "@/lib/utils";
import { confirm } from "@/lib/confirm";
import { toast } from "@/lib/toast";
import type { ClothingCategory, ClothingStyle, ClothingTags, Occasion, Season } from "@/types";

const STYLES: ClothingStyle[] = ["casual", "smart-casual", "formal", "business", "streetwear", "athleisure", "bohemian", "minimalist", "vintage", "ethnic", "party"];
const SEASONS: Season[] = ["spring", "summer", "autumn", "winter", "all-season"];

function toggle<T>(list: T[], v: T): T[] {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}

function Chips<T extends string>({ label, options, value, onChange }: { label: string; options: { key: T; label: string }[]; value: T[]; onChange: (v: T[]) => void }) {
  return (
    <fieldset>
      <legend className="text-[11px] font-semibold mb-1.5" style={{ color: "var(--text-secondary)" }}>{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => {
          const on = value.includes(o.key);
          return (
            <button key={o.key} type="button" aria-pressed={on} onClick={() => onChange(toggle(value, o.key))} className={`closet-chip ${on ? "closet-chip-on" : ""}`}>
              {o.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** One piece's editable details. Keyed by job id so state resets when you move to the next piece. */
function PieceForm({ jobId, position, total, onPrev, onNext }: { jobId: string; position: number; total: number; onPrev: () => void; onNext: () => void }) {
  const job = useUploadQueue((s) => s.jobs.find((j) => j.id === jobId));
  const { saveReview, remove, dropFromReview } = useUploadQueue();
  const liveItem = useWardrobeStore((s) => s.items.find((i) => i.id === job?.item?.id));
  const item = liveItem ?? job?.item;
  const [name, setName] = useState(item?.name ?? "");
  const [tags, setTags] = useState<ClothingTags | null>(item?.tags ?? null);
  const [colorInput, setColorInput] = useState("");
  const [busy, setBusy] = useState(false);

  if (!job || !item || !tags) return null;
  const unsure = job.status === "review";
  const set = (patch: Partial<ClothingTags>) => setTags((t) => (t ? { ...t, ...patch } : t));

  const addColor = () => {
    const c = colorInput.trim().toLowerCase();
    if (c && !tags.colors.includes(c) && tags.colors.length < 5) set({ colors: [...tags.colors, c] });
    setColorInput("");
  };

  const save = async () => {
    setBusy(true);
    try {
      await saveReview(jobId, { name, tags });
      if (position < total - 1) onNext(); else useUploadQueue.getState().closeReview();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save changes");
    } finally { setBusy(false); }
  };

  const discard = async () => {
    const ok = await confirm({ title: "Remove this piece?", description: "It will be deleted from your closet along with its photo.", confirmLabel: "Remove", danger: true });
    if (!ok) return;
    setBusy(true);
    try {
      await useWardrobeStore.getState().deleteItem(item.id);
      remove(jobId);
      dropFromReview(jobId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't remove it");
    } finally { setBusy(false); }
  };

  return (
    <div className="flex flex-col min-h-0 flex-1">
    <div className="overflow-y-auto p-5 space-y-4">
      {unsure && (
        <p className="flex items-center gap-2 text-xs rounded-xl p-2.5" style={{ background: "var(--primary-light)", color: "var(--primary-dark)" }}>
          <AlertTriangle className="w-4 h-4 shrink-0" /> The AI wasn&apos;t sure about this one — please check the details.
        </p>
      )}
      <div className="grid sm:grid-cols-[170px_1fr] gap-4">
        <div className="relative h-40 sm:h-auto sm:aspect-[4/5] rounded-xl overflow-hidden border" style={{ borderColor: "var(--border)", background: "linear-gradient(to bottom, #F7EEDD, #EBDCC0)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- already-optimised storage URL, shown large once */}
          <img src={item.thumbnail_url ?? item.photo_url} alt={name || "New piece"} className="absolute inset-0 w-full h-full object-contain p-2" style={{ filter: "drop-shadow(0 6px 5px rgba(60,35,10,0.25))" }} />
        </div>
        <div className="space-y-3">
          <label className="block text-[11px] font-semibold" style={{ color: "var(--text-secondary)" }}>
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className="mt-1 w-full px-3 py-2 text-sm rounded-lg border outline-none focus:border-[var(--primary)]" style={{ borderColor: "var(--border)", color: "var(--text)" }} />
          </label>
          <label className="block text-[11px] font-semibold" style={{ color: "var(--text-secondary)" }}>
            Category
            <select value={tags.category} onChange={(e) => set({ category: e.target.value as ClothingCategory })} className="mt-1 w-full px-3 py-2 text-sm rounded-lg border outline-none bg-white focus:border-[var(--primary)]" style={{ borderColor: "var(--border)", color: "var(--text)" }}>
              {Object.entries(CATEGORY_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </label>
          <fieldset>
            <legend className="text-[11px] font-semibold mb-1.5" style={{ color: "var(--text-secondary)" }}>Colours</legend>
            <div className="flex flex-wrap items-center gap-1.5">
              {tags.colors.map((c) => (
                <button key={c} type="button" onClick={() => set({ colors: tags.colors.filter((x) => x !== c) })} aria-label={`Remove colour ${c}`} className="closet-chip closet-chip-on">
                  {c} <X className="w-3 h-3" />
                </button>
              ))}
              <span className="inline-flex items-center gap-1">
                <input value={colorInput} onChange={(e) => setColorInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addColor(); } }} placeholder="add colour" aria-label="Add a colour" maxLength={20} className="w-24 px-2 py-1 text-xs rounded-full border outline-none focus:border-[var(--primary)]" style={{ borderColor: "var(--border)" }} />
                <button type="button" onClick={addColor} aria-label="Add colour" className="p-1 rounded-full border" style={{ borderColor: "var(--border)", color: "var(--text-secondary)" }}><Plus className="w-3 h-3" /></button>
              </span>
            </div>
          </fieldset>
        </div>
      </div>
      <Chips label="Style" options={STYLES.map((s) => ({ key: s, label: s }))} value={tags.style} onChange={(v) => set({ style: v })} />
      <Chips label="Good for" options={OCCASIONS.map((o) => ({ key: o.key as Occasion, label: o.label }))} value={tags.occasion} onChange={(v) => set({ occasion: v })} />
      <Chips label="Season" options={SEASONS.map((s) => ({ key: s, label: s }))} value={tags.season} onChange={(v) => set({ season: v })} />

    </div>
      <div className="shrink-0 px-5 py-3 border-t flex flex-wrap items-center justify-between gap-2" style={{ borderColor: "var(--border)" }}>
        <button type="button" onClick={discard} disabled={busy} className="closet-action" style={{ color: "var(--danger)" }}><Trash2 className="w-4 h-4" /> Remove</button>
        <div className="flex items-center gap-2">
          <button type="button" onClick={onPrev} disabled={position === 0 || busy} aria-label="Previous piece" className="closet-action" style={{ padding: "8px 10px" }}><ChevronLeft className="w-4 h-4" /></button>
          <button type="button" onClick={onNext} disabled={position >= total - 1 || busy} aria-label="Next piece" className="closet-action" style={{ padding: "8px 10px" }}><ChevronRight className="w-4 h-4" /></button>
          <button type="button" onClick={save} disabled={busy} className="closet-action closet-action-primary">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} {position < total - 1 ? "Looks right · next" : "Looks right · finish"}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Step through the pieces you just added and fix anything the AI got wrong. */
export function ReviewDialog() {
  const { reviewIds, reviewStart, closeReview } = useUploadQueue();
  const [moved, setMoved] = useState<{ from: number; to: number } | null>(null);
  const ids = reviewIds ?? [];
  // `moved` only counts when it belongs to this opening of the dialog.
  const index = Math.min(moved && moved.from === reviewStart ? moved.to : reviewStart, Math.max(0, ids.length - 1));
  const go = (to: number) => setMoved({ from: reviewStart, to: Math.max(0, Math.min(ids.length - 1, to)) });
  const current = ids[index];

  return (
    <Dialog.Root open={reviewIds !== null && ids.length > 0} onOpenChange={(o) => { if (!o) closeReview(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50" />
        <Dialog.Content className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 bg-white rounded-2xl w-[calc(100%-2rem)] max-w-xl shadow-xl max-h-[92vh] flex flex-col">
          <div className="flex items-center justify-between px-5 py-4 border-b shrink-0" style={{ borderColor: "var(--border)" }}>
            <Dialog.Title className="font-semibold" style={{ color: "var(--text)" }}>Review new pieces <span className="text-xs font-normal" style={{ color: "var(--text-muted)" }}>{index + 1} of {ids.length}</span></Dialog.Title>
            <Dialog.Description className="sr-only">Check and correct the details the AI filled in for each piece you added.</Dialog.Description>
            <Dialog.Close asChild><button aria-label="Close" className="p-1.5 rounded-lg hover:bg-gray-100"><X className="w-4 h-4" style={{ color: "var(--text-muted)" }} /></button></Dialog.Close>
          </div>
          {current && <PieceForm key={current} jobId={current} position={index} total={ids.length} onPrev={() => go(index - 1)} onNext={() => go(index + 1)} />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
