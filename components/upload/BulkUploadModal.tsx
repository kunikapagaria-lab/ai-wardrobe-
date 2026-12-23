"use client";
import { useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X, Upload, Shirt, ImagePlus, Camera, Loader2, Check, AlertTriangle, RotateCw, Trash2, Lightbulb } from "lucide-react";
import { useUploadQueue, isActive, type JobMode, type JobStatus, type UploadJob } from "@/store/upload-queue";
import { CATEGORY_LABELS } from "@/lib/utils";
import { toast } from "@/lib/toast";
import type { ClothingCategory } from "@/types";

const STATUS_LABEL: Record<JobStatus, string> = {
  queued: "Waiting",
  uploading: "Uploading",
  cutout: "Removing background",
  tagging: "Reading the details",
  saving: "Adding to your closet",
  done: "Added",
  review: "Check this one",
  failed: "Couldn't add",
};

function ReviewForm({ job }: { job: UploadJob }) {
  const confirmReview = useUploadQueue((s) => s.confirmReview);
  const [name, setName] = useState(job.item?.name ?? "");
  const [category, setCategory] = useState<ClothingCategory>(job.tags?.category ?? "top");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try { await confirmReview(job.id, { name, category }); }
    catch (err) { toast.error(err instanceof Error ? err.message : "Couldn't save changes"); setSaving(false); }
  };

  return (
    <div className="mt-2 grid grid-cols-[1fr_auto] gap-2 items-end">
      <div className="grid grid-cols-2 gap-2">
        <label className="text-[10px] font-medium" style={{ color: "var(--text-muted)" }}>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} className="mt-0.5 w-full px-2 py-1.5 text-xs rounded-lg border outline-none focus:border-[var(--primary)]" style={{ borderColor: "var(--border)", color: "var(--text)" }} />
        </label>
        <label className="text-[10px] font-medium" style={{ color: "var(--text-muted)" }}>
          Category
          <select value={category} onChange={(e) => setCategory(e.target.value as ClothingCategory)} className="mt-0.5 w-full px-2 py-1.5 text-xs rounded-lg border outline-none bg-white focus:border-[var(--primary)]" style={{ borderColor: "var(--border)", color: "var(--text)" }}>
            {Object.entries(CATEGORY_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </label>
      </div>
      <button type="button" onClick={save} disabled={saving} className="closet-action closet-action-primary" style={{ padding: "6px 12px", fontSize: 12 }}>
        {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />} Looks right
      </button>
    </div>
  );
}

function JobRow({ job }: { job: UploadJob }) {
  const { retry, remove } = useUploadQueue();
  const active = isActive(job.status);
  const label = job.mode === "outfit" && active ? "Finding the pieces" : STATUS_LABEL[job.status];

  return (
    <li className="rounded-xl border p-2.5" style={{ borderColor: job.status === "review" ? "var(--primary)" : "var(--border)", background: job.status === "review" ? "var(--primary-light)" : "#fff" }}>
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
        <img src={job.previewUrl} alt="" className="w-12 h-12 rounded-lg object-cover shrink-0 bg-gray-100" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold truncate" style={{ color: "var(--text)" }}>
            {job.item?.name ?? job.file.name}
            {job.mode === "outfit" && <span className="ml-1.5 text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-white border" style={{ borderColor: "var(--border)", color: "var(--text-secondary)" }}>outfit</span>}
          </p>
          <p className="text-[11px] flex items-center gap-1.5 mt-0.5" style={{ color: job.status === "failed" ? "var(--danger)" : "var(--text-secondary)" }} role="status">
            {active && <Loader2 className="w-3 h-3 animate-spin" />}
            {job.status === "done" && <Check className="w-3 h-3 text-emerald-600" />}
            {(job.status === "failed" || job.status === "review") && <AlertTriangle className="w-3 h-3" />}
            {job.status === "failed" ? job.error : label}
            {job.status === "done" && job.mode === "outfit" && ` — ${job.importedCount ?? 0} piece${job.importedCount === 1 ? "" : "s"} found`}
            {job.status === "done" && job.mode === "item" && !job.thumbnailUrl && " · no cutout yet"}
          </p>
        </div>
        {job.status === "failed" && (
          <button type="button" onClick={() => retry(job.id)} aria-label={`Retry ${job.file.name}`} className="closet-action" style={{ padding: "5px 9px", fontSize: 11 }}>
            <RotateCw className="w-3 h-3" /> Retry
          </button>
        )}
        {!active && job.status !== "review" && (
          <button type="button" onClick={() => remove(job.id)} aria-label={`Remove ${job.file.name} from the list`} className="p-1.5 rounded-lg hover:bg-black/5" style={{ color: "var(--text-muted)" }}>
            {job.status === "done" ? <X className="w-3.5 h-3.5" /> : <Trash2 className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>
      {job.status === "review" && (
        <>
          <p className="text-[11px] mt-2" style={{ color: "var(--primary-dark)" }}>The AI wasn&apos;t sure about this one. It&apos;s already saved — just confirm or fix the details.</p>
          <ReviewForm job={job} />
        </>
      )}
    </li>
  );
}

export function BulkUploadModal() {
  const { jobs, panelOpen, closePanel, enqueue, clearFinished, cutoutsOff } = useUploadQueue();
  const [mode, setMode] = useState<JobMode>("item");
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  const add = (list: FileList | File[] | null) => {
    const files = Array.from(list ?? []);
    if (files.length === 0) return;
    const { added, skipped } = enqueue(files, mode);
    if (skipped.length) toast.error(skipped.length === 1 ? skipped[0] : `${skipped.length} photos skipped — ${skipped[0]}`);
    if (added > 0) toast.success(`${added} photo${added === 1 ? "" : "s"} added to the queue`);
  };

  const counts = {
    done: jobs.filter((j) => j.status === "done").length,
    review: jobs.filter((j) => j.status === "review").length,
    failed: jobs.filter((j) => j.status === "failed").length,
    working: jobs.filter((j) => isActive(j.status) || j.status === "queued").length,
  };
  const ordered = [...jobs].sort((a, b) => Number(b.status === "review") - Number(a.status === "review"));

  return (
    <Dialog.Root open={panelOpen} onOpenChange={(o) => { if (!o) closePanel(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50" />
        <Dialog.Content className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 bg-white rounded-2xl w-[calc(100%-2rem)] max-w-lg shadow-xl max-h-[90vh] flex flex-col">
          <div className="flex items-center justify-between px-5 py-4 border-b shrink-0" style={{ borderColor: "var(--border)" }}>
            <Dialog.Title className="font-semibold" style={{ color: "var(--text)" }}>Add to your closet</Dialog.Title>
            <Dialog.Description className="sr-only">Upload several photos at once. They are processed in a queue and added to your wardrobe.</Dialog.Description>
            <Dialog.Close asChild>
              <button aria-label="Close" className="p-1.5 rounded-lg hover:bg-gray-100"><X className="w-4 h-4" style={{ color: "var(--text-muted)" }} /></button>
            </Dialog.Close>
          </div>

          <div className="overflow-y-auto p-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {([
                { key: "item", label: "Single pieces", desc: "One item per photo", icon: Shirt },
                { key: "outfit", label: "Full outfits", desc: "AI finds every piece", icon: ImagePlus },
              ] as const).map(({ key, label, desc, icon: Icon }) => (
                <button key={key} type="button" onClick={() => setMode(key)} aria-pressed={mode === key}
                  className={`p-3 rounded-xl border-2 text-left transition-colors ${mode === key ? "border-[var(--primary)] bg-[var(--primary-light)]" : "border-[var(--border)]"}`}>
                  <Icon className={`w-5 h-5 mb-1.5 ${mode === key ? "text-[var(--primary)]" : "text-[var(--text-muted)]"}`} />
                  <p className="text-sm font-semibold" style={{ color: mode === key ? "var(--primary-dark)" : "var(--text)" }}>{label}</p>
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>{desc}</p>
                </button>
              ))}
            </div>

            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => { e.preventDefault(); setDragOver(false); add(e.dataTransfer.files); }}
              className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors ${dragOver ? "border-[var(--primary)] bg-[var(--primary-light)]" : "border-[var(--border)]"}`}
            >
              <Upload className="w-7 h-7 mx-auto mb-2" style={{ color: "var(--text-muted)" }} />
              <p className="text-sm font-medium" style={{ color: "var(--text)" }}>Drop photos here — as many as you like</p>
              <p className="text-xs mt-0.5 mb-3" style={{ color: "var(--text-muted)" }}>JPG, PNG or WEBP, up to 10 MB each, 30 at a time</p>
              <div className="flex flex-wrap justify-center gap-2">
                <button type="button" onClick={() => inputRef.current?.click()} className="closet-action closet-action-primary"><Upload className="w-4 h-4" /> Choose photos</button>
                <button type="button" onClick={() => cameraRef.current?.click()} className="closet-action"><Camera className="w-4 h-4" /> Take a photo</button>
              </div>
              <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
              <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
            </div>

            <div className="flex gap-2 text-xs rounded-xl p-3" style={{ background: "var(--background)", color: "var(--text-secondary)" }}>
              <Lightbulb className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "var(--primary)" }} />
              <span>
                {mode === "item"
                  ? "For the cleanest cutouts: lay the piece flat (or hang it) on a plain background, in good light, with the whole item in frame."
                  : "Stand straight in good light with your whole outfit visible. The AI will split it into separate pieces."}
              </span>
            </div>

            {cutoutsOff && (
              <p className="text-xs rounded-xl p-3 border" style={{ borderColor: "var(--border)", color: "var(--text-secondary)" }}>
                Background removal is unavailable right now (monthly limit reached), so new pieces are added without cutouts.
              </p>
            )}

            {jobs.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold" style={{ color: "var(--text-secondary)" }} aria-live="polite">
                    {counts.working > 0 ? `Processing — ${counts.done + counts.review} of ${jobs.length} done` : `${counts.done + counts.review} added${counts.failed ? `, ${counts.failed} failed` : ""}`}
                  </p>
                  {counts.done > 0 && <button type="button" onClick={clearFinished} className="text-xs font-semibold underline" style={{ color: "var(--primary-dark)" }}>Clear finished</button>}
                </div>
                <ul className="space-y-2">{ordered.map((j) => <JobRow key={j.id} job={j} />)}</ul>
              </div>
            )}
          </div>

          <div className="px-5 py-3 border-t flex items-center justify-between gap-3 shrink-0" style={{ borderColor: "var(--border)" }}>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              {counts.working > 0 ? "You can close this — uploads keep going in the background." : "Everything is in your wardrobe."}
            </p>
            <Dialog.Close asChild><button className="closet-action closet-action-primary">Done</button></Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
