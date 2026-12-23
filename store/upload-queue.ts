"use client";
import { create } from "zustand";
import { createClient } from "@/lib/supabase/client";
import { uploadPhoto, uploadBase64, deletePhoto } from "@/lib/supabase/storage";
import { useWardrobeStore, callApi, defaultItemName } from "@/store/wardrobe";
import type { ClothingItem, ClothingTags } from "@/types";

// A global queue so uploads keep running while the user moves around the app.
// Free-tier AI APIs rate-limit hard, so work is paced: two photos at a time,
// one outfit photo at a time, retries with back-off, and background removal is
// switched off for the rest of a batch once its monthly quota runs out.

export type JobStatus = "queued" | "uploading" | "cutout" | "tagging" | "saving" | "done" | "review" | "failed";
export type JobMode = "item" | "outfit";

export interface UploadJob {
  id: string;
  file: File;
  previewUrl: string;
  mode: JobMode;
  status: JobStatus;
  error?: string;
  // Progress is kept on the job so Retry resumes where it stopped instead of re-uploading.
  photoUrl?: string;
  thumbnailUrl?: string;
  tags?: ClothingTags;
  item?: ClothingItem;
  importedCount?: number;
}

const CONCURRENCY = 2;
const MAX_FILES_PER_ADD = 30;
const MAX_BYTES = 10 * 1024 * 1024;
const LOW_CONFIDENCE = 0.6;
const ACTIVE: JobStatus[] = ["uploading", "cutout", "tagging", "saving"];
export const isActive = (s: JobStatus) => ACTIVE.includes(s);

interface QueueState {
  jobs: UploadJob[];
  panelOpen: boolean;
  /** Job ids shown in the review dialog (null = closed) and where it opened. */
  reviewIds: string[] | null;
  reviewStart: number;
  cutoutsOff: boolean;
  enqueue: (files: File[], mode: JobMode) => { added: number; skipped: string[] };
  retry: (id: string) => void;
  remove: (id: string) => void;
  clearFinished: () => void;
  saveReview: (id: string, updates: { name: string; tags: ClothingTags }) => Promise<void>;
  openReview: (startId?: string) => void;
  closeReview: () => void;
  dropFromReview: (id: string) => void;
  openPanel: () => void;
  closePanel: () => void;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function friendly(err: unknown): string {
  const msg = err instanceof Error ? err.message : "";
  if (!msg || msg.length > 140 || /[{}<]/.test(msg)) return "Something went wrong — please retry.";
  return msg;
}

async function withRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (err) {
      const retryable = /busy|try again|rate|429|unreadable|timeout|problem/i.test(err instanceof Error ? err.message : "");
      if (!retryable || i >= attempts) throw err;
      await sleep(3000 * i);
    }
  }
}

export const useUploadQueue = create<QueueState>((set, get) => {
  const patch = (id: string, p: Partial<UploadJob>) =>
    set((s) => ({ jobs: s.jobs.map((j) => (j.id === id ? { ...j, ...p } : j)) }));

  const pump = () => {
    // Re-read state every pass: starting a job changes its status synchronously.
    for (;;) {
      const { jobs } = get();
      const running = jobs.filter((j) => isActive(j.status)).length;
      if (running >= CONCURRENCY) return;
      const next = jobs.find(
        (j) => j.status === "queued" && !(j.mode === "outfit" && jobs.some((o) => o.mode === "outfit" && isActive(o.status)))
      );
      if (!next) return;
      void run(next.id);
    }
  };

  const run = async (id: string) => {
    const job = get().jobs.find((j) => j.id === id);
    if (!job) return;
    patch(id, { status: job.mode === "outfit" ? "tagging" : "uploading", error: undefined });

    try {
      if (job.mode === "outfit") {
        const result = await useWardrobeStore.getState().addOutfitPhoto(job.file);
        patch(id, { status: "done", importedCount: result?.importedCount ?? 0 });
        return;
      }

      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Please sign in again to upload.");

      let photoUrl = job.photoUrl;
      if (!photoUrl) {
        photoUrl = await uploadPhoto(job.file, user.id);
        patch(id, { photoUrl });
      }

      let thumbnailUrl = job.thumbnailUrl;
      if (!thumbnailUrl && !get().cutoutsOff) {
        patch(id, { status: "cutout" });
        try {
          const { base64 } = await callApi<{ base64: string }>("/api/remove-bg", { photoUrl });
          thumbnailUrl = await uploadBase64(base64, user.id);
          patch(id, { thumbnailUrl });
        } catch (err) {
          // Out of monthly credits / no key: stop spending calls on the rest of this batch.
          if (/402|credit|quota|limit|not set/i.test(err instanceof Error ? err.message : "")) set({ cutoutsOff: true });
          // otherwise just carry on without a cutout — the item is still worth saving
        }
      }

      let tags = job.tags;
      if (!tags) {
        patch(id, { status: "tagging" });
        tags = (await withRetry(() => callApi<{ tags: ClothingTags }>("/api/analyze", { photoUrl }))).tags;
        patch(id, { tags });
        await sleep(400); // gentle pacing between AI calls
      }

      patch(id, { status: "saving" });
      const { data, error } = await supabase
        .from("clothing_items")
        .insert({ user_id: user.id, photo_url: photoUrl, thumbnail_url: thumbnailUrl ?? null, tags, name: defaultItemName(tags) })
        .select()
        .single();
      if (error) throw new Error(error.message);

      const item = data as ClothingItem;
      useWardrobeStore.setState((s) => ({ items: [item, ...s.items] }));
      const unsure = (tags.confidence ?? 1) < LOW_CONFIDENCE || tags.category === "other";
      patch(id, { status: unsure ? "review" : "done", item });
    } catch (err) {
      patch(id, { status: "failed", error: friendly(err) });
    } finally {
      pump();
    }
  };

  return {
    jobs: [],
    panelOpen: false,
    reviewIds: null,
    reviewStart: 0,
    cutoutsOff: false,

    enqueue: (files, mode) => {
      const skipped: string[] = [];
      const existing = get().jobs;
      const fresh: UploadJob[] = [];
      for (const file of files.slice(0, MAX_FILES_PER_ADD)) {
        if (!file.type.startsWith("image/")) { skipped.push(`${file.name} isn't an image`); continue; }
        if (file.size > MAX_BYTES) { skipped.push(`${file.name} is over 10 MB`); continue; }
        const dupe = [...existing, ...fresh].some((j) => j.file.name === file.name && j.file.size === file.size && j.file.lastModified === file.lastModified);
        if (dupe) { skipped.push(`${file.name} is already in the queue`); continue; }
        fresh.push({ id: crypto.randomUUID(), file, previewUrl: URL.createObjectURL(file), mode, status: "queued" });
      }
      if (files.length > MAX_FILES_PER_ADD) skipped.push(`Only the first ${MAX_FILES_PER_ADD} photos were added`);
      if (fresh.length) {
        if (!existing.some((j) => isActive(j.status) || j.status === "queued")) set({ cutoutsOff: false });
        set((s) => ({ jobs: [...s.jobs, ...fresh] }));
        pump();
      }
      return { added: fresh.length, skipped };
    },

    retry: (id) => {
      patch(id, { status: "queued", error: undefined });
      pump();
    },

    remove: (id) => {
      const job = get().jobs.find((j) => j.id === id);
      if (!job || isActive(job.status)) return;
      URL.revokeObjectURL(job.previewUrl);
      // A failed upload may have left files in storage that no item points to.
      if (job.status === "failed" && !job.item) {
        if (job.photoUrl) void deletePhoto(job.photoUrl).catch(() => {});
        if (job.thumbnailUrl) void deletePhoto(job.thumbnailUrl).catch(() => {});
      }
      set((s) => ({ jobs: s.jobs.filter((j) => j.id !== id) }));
    },

    clearFinished: () => {
      get().jobs.filter((j) => j.status === "done").forEach((j) => URL.revokeObjectURL(j.previewUrl));
      set((s) => ({ jobs: s.jobs.filter((j) => j.status !== "done") }));
    },

    saveReview: async (id, { name, tags }) => {
      const job = get().jobs.find((j) => j.id === id);
      if (!job?.item) return;
      await useWardrobeStore.getState().updateItem(job.item.id, { name: name.trim() || undefined, tags });
      patch(id, { status: "done", tags });
    },

    // Pieces the AI was unsure about come first, then everything else added this session.
    openReview: (startId) => {
      const withItem = get().jobs.filter((j) => j.mode === "item" && j.item && (j.status === "review" || j.status === "done"));
      const ids = [...withItem.filter((j) => j.status === "review"), ...withItem.filter((j) => j.status === "done")].map((j) => j.id);
      if (ids.length === 0) return;
      set({ reviewIds: ids, reviewStart: Math.max(0, startId ? ids.indexOf(startId) : 0), panelOpen: false });
    },
    closeReview: () => set({ reviewIds: null }),
    dropFromReview: (id) => set((s) => ({ reviewIds: s.reviewIds ? s.reviewIds.filter((x) => x !== id) : null })),

    openPanel: () => set({ panelOpen: true }),
    closePanel: () => set({ panelOpen: false }),
  };
});
