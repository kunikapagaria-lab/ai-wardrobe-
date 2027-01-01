"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Upload, Loader2, Download, RefreshCw } from "lucide-react";
import { useWardrobeStore } from "@/store/wardrobe";
import { toast } from "@/lib/toast";
import type { ClothingItem } from "@/types";

// Plain-background, upper-body photos in the exact format the try-on model was trained on.
const MODELS = [1, 2, 3, 4, 5].map((n) => `/tryon/model-${n}.jpg`);

const GROUPS = [
  { key: "top", label: "Tops", cats: ["top", "outerwear", "activewear"] },
  { key: "bottom", label: "Bottoms", cats: ["bottom"] },
  { key: "dress", label: "Dresses", cats: ["dress", "co-ord", "jumpsuit", "traditional"] },
];

const STATUS = [
  [0, "Reading your photo"],
  [6, "Finding the garment’s shape"],
  [14, "Fitting it on"],
  [26, "Almost there — the free AI is a little slow"],
  [45, "Still working"],
] as const;

interface Result { url: string; simulated: boolean }

export function VirtualTryOnStudio() {
  const { bodyProfile, items, tryOnRenders, saveBodyPhoto, runVirtualTryOn } = useWardrobeStore();
  const photo = bodyProfile?.body_photo_url ?? null;

  const [changing, setChanging] = useState(false);
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [group, setGroup] = useState(GROUPS[0].key);
  const [picked, setPicked] = useState<ClothingItem | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [showOriginal, setShowOriginal] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, [busy]);

  const garments = useMemo(() => {
    const cats = GROUPS.find((g) => g.key === group)?.cats ?? [];
    return items.filter((i) => cats.includes(i.tags.category));
  }, [items, group]);

  const setPhoto = async (file: File) => {
    setSavingPhoto(true);
    try {
      await saveBodyPhoto(file);
      setResult(null);
      setChanging(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save that photo");
    } finally {
      setSavingPhoto(false);
    }
  };

  const chooseModel = async (src: string) => {
    const blob = await fetch(src).then((r) => r.blob());
    await setPhoto(new File([blob], "model.jpg", { type: "image/jpeg" }));
  };

  const run = async () => {
    if (!photo || !picked) return;
    setBusy(true);
    setElapsed(0);
    setResult(null);
    try {
      const render = await runVirtualTryOn(picked.thumbnail_url || picked.photo_url, picked.tags.category, picked.id);
      if (render) setResult({ url: render.result_photo_url, simulated: !!render.simulated });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Try-on failed — please try again");
    } finally {
      setBusy(false);
    }
  };

  const status = [...STATUS].reverse().find(([s]) => elapsed >= s)?.[1] ?? STATUS[0][1];
  const shown = result && !showOriginal ? result.url : photo;
  const pickingPhoto = !photo || changing;

  return (
    <div className="grid lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] gap-10 items-start">
      {/* Stage */}
      <div className="lg:sticky lg:top-24">
        <div className="relative border bg-[#EFEDE7] aspect-[3/4] overflow-hidden flex items-center justify-center" style={{ borderColor: "var(--border)" }}>
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shown} alt={result && !showOriginal ? "Try-on result" : "Your photo"} className={`w-full h-full object-cover transition-opacity duration-300 ${busy ? "opacity-40" : ""}`}
              onError={() => { if (result && !showOriginal) { setResult(null); toast.error("That result has expired — please try it on again."); } }} />
          ) : (
            <p className="text-sm px-10 text-center" style={{ color: "var(--text-muted)" }}>Choose a photo to begin.</p>
          )}
          {busy && (
            <div className="absolute inset-0 flex items-center justify-center px-6"><div className="flex flex-col items-center gap-3 text-center bg-white/90 border px-6 py-5" style={{ borderColor: "var(--border)" }}>
              {picked && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={picked.thumbnail_url || picked.photo_url} alt="" className="w-20 h-24 object-contain bg-white/80 p-2 border" style={{ borderColor: "var(--border)" }} />
              )}
              <Loader2 className="w-5 h-5 animate-spin" />
              <p className="text-sm" style={{ color: "var(--text)" }}>{status}…</p>
              <p className="text-[11px] tracking-[0.12em] uppercase" style={{ color: "var(--text-muted)" }}>{elapsed}s · usually 15–40s</p>
            </div></div>
          )}
        </div>

        {result && !busy && (
          <div className="mt-3 space-y-3">
            {result.simulated && (
              <p className="text-xs border p-3 bg-white" style={{ borderColor: "var(--border)", color: "var(--text-secondary)" }}>
                The free AI engine is busy right now, so this is only a quick overlay — not a true fit. Try the AI again in a minute.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                className="closet-action"
                onPointerDown={() => setShowOriginal(true)}
                onPointerUp={() => setShowOriginal(false)}
                onPointerLeave={() => setShowOriginal(false)}
              >
                Hold to compare
              </button>
              {result.simulated ? (
                <button className="closet-action closet-action-primary" onClick={run}><RefreshCw className="w-3.5 h-3.5" /> Try AI again</button>
              ) : (
                <a className="closet-action" href={result.url} download="try-on.jpg" target="_blank" rel="noreferrer"><Download className="w-3.5 h-3.5" /> Download</a>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Steps */}
      <div className="space-y-10">
        <section>
          <h2 className="closet-sign mb-1">1 · Your photo</h2>
          {!pickingPhoto ? (
            <div className="flex items-center gap-4 mt-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo!} alt="" className="w-14 h-[72px] object-cover border" style={{ borderColor: "var(--border)" }} />
              <button className="closet-action" onClick={() => setChanging(true)}>Change photo</button>
            </div>
          ) : (
            <div className="mt-3 space-y-4">
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>Pick a sample model, or upload your own — standing straight, facing the camera, plain background.</p>
              <div className="grid grid-cols-5 gap-2">
                {MODELS.map((m) => (
                  <button key={m} disabled={savingPhoto} onClick={() => chooseModel(m)} className="border bg-white aspect-[3/4] overflow-hidden disabled:opacity-50 hover:border-[var(--text)] transition-colors" style={{ borderColor: "var(--border)" }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={m} alt="Sample model" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-3">
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) setPhoto(f); e.target.value = ""; }} />
                <button className="closet-action" disabled={savingPhoto} onClick={() => fileRef.current?.click()}>
                  {savingPhoto ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />} Upload your photo
                </button>
                {changing && photo && <button className="text-xs underline" style={{ color: "var(--text-muted)" }} onClick={() => setChanging(false)}>Cancel</button>}
              </div>
            </div>
          )}
        </section>

        <section>
          <h2 className="closet-sign mb-3">2 · Pick a piece</h2>
          <div className="flex gap-6 border-b mb-4" style={{ borderColor: "var(--border)" }}>
            {GROUPS.map((g) => (
              <button
                key={g.key}
                onClick={() => setGroup(g.key)}
                className={`py-2 -mb-px text-xs uppercase tracking-[0.18em] border-b transition-colors ${group === g.key ? "border-[var(--text)] text-[var(--text)]" : "border-transparent text-[var(--text-muted)] hover:text-[var(--text)]"}`}
              >
                {g.label}
              </button>
            ))}
          </div>
          {garments.length === 0 ? (
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>Nothing here yet — add some pieces to your closet first.</p>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
              {garments.map((g) => (
                <button
                  key={g.id}
                  onClick={() => setPicked(g)}
                  className={`border bg-white aspect-square p-2 transition-colors ${picked?.id === g.id ? "border-[var(--text)] outline outline-1 outline-[var(--text)]" : "hover:border-[var(--text-muted)]"}`}
                  style={picked?.id === g.id ? undefined : { borderColor: "var(--border)" }}
                  aria-pressed={picked?.id === g.id}
                  title={g.name ?? g.tags.category}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={g.thumbnail_url || g.photo_url} alt={g.name ?? g.tags.category} className="w-full h-full object-contain" />
                </button>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="closet-sign mb-3">3 · Try it on</h2>
          <button className="closet-action closet-action-primary" disabled={!photo || !picked || busy || pickingPhoto} onClick={run}>
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null} {busy ? "Fitting…" : "Try it on"}
          </button>
          <p className="text-xs mt-3" style={{ color: "var(--text-muted)" }}>
            Free AI try-on. Shoes and jewellery aren’t supported, and results work best with a plain-background photo.
          </p>
        </section>

        {tryOnRenders.length > 0 && (
          <section>
            <h2 className="closet-sign mb-3">Recent</h2>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {tryOnRenders.slice(0, 10).map((r) => (
                <button key={r.id} onClick={() => { setResult({ url: r.result_photo_url, simulated: false }); setShowOriginal(false); }} className="shrink-0 w-16 aspect-[3/4] border overflow-hidden hover:border-[var(--text)]" style={{ borderColor: "var(--border)" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={r.result_photo_url} alt="Earlier try-on" className="w-full h-full object-cover" onError={(e) => { (e.currentTarget.parentElement as HTMLElement).style.display = "none"; }} />
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
