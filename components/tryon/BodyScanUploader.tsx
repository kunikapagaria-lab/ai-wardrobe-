"use client";
import { useState, useRef } from "react";
import { Upload, User, CheckCircle2, Loader2 } from "lucide-react";
import { useWardrobeStore } from "@/store/wardrobe";
import { toast } from "@/lib/toast";

// Sample neutral mannequin/model photos for instant local testing
const DEMO_MODELS = [
  {
    id: "demo-1",
    label: "Model A (Casual Stance)",
    url: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&auto=format&fit=crop&q=80",
  },
  {
    id: "demo-2",
    label: "Model B (Neutral Stance)",
    url: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=800&auto=format&fit=crop&q=80",
  },
  {
    id: "demo-3",
    label: "Model C (Minimalist Stance)",
    url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&auto=format&fit=crop&q=80",
  },
];

export function BodyScanUploader({ onCompleted }: { onCompleted?: () => void }) {
  const { bodyProfile, saveBodyPhoto, uploading } = useWardrobeStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(bodyProfile?.body_photo_url || null);
  const [heightCm, setHeightCm] = useState<string>(bodyProfile?.height_cm?.toString() || "");
  const [bodyShape, setBodyShape] = useState<string>(bodyProfile?.body_shape || "athletic");
  const [fitPref, setFitPref] = useState<string>(bodyProfile?.fit_preference || "regular");

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const localUrl = URL.createObjectURL(file);
      setPreviewUrl(localUrl);
      await saveBodyPhoto(file, {
        height_cm: heightCm ? parseInt(heightCm, 10) : undefined,
        body_shape: bodyShape,
        fit_preference: fitPref,
      });
      toast.success("Body scan photo saved!");
      if (onCompleted) onCompleted();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload photo");
    }
  };

  const handleSelectDemoModel = async (url: string) => {
    try {
      setPreviewUrl(url);
      await saveBodyPhoto(url, {
        height_cm: heightCm ? parseInt(heightCm, 10) : 175,
        body_shape: bodyShape,
        fit_preference: fitPref,
      });
      toast.success("Demo model photo selected!");
      if (onCompleted) onCompleted();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to set model photo");
    }
  };

  return (
    <div className="card bg-white rounded-3xl border p-6 shadow-sm" style={{ borderColor: "var(--border)" }}>
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-2xl flex items-center justify-center" style={{ background: "var(--primary-light)" }}>
          <User className="w-5 h-5" style={{ color: "var(--primary)" }} />
        </div>
        <div>
          <h2 className="font-bold text-lg" style={{ color: "var(--text)" }}>Body Scan / Full Photo</h2>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Upload your full-body photo or select a sample model for virtual try-ons
          </p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Photo Upload / Preview Zone */}
        <div>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/*"
            className="hidden"
          />

          {previewUrl ? (
            <div className="relative rounded-2xl overflow-hidden border bg-gray-50 h-80 flex items-center justify-center group" style={{ borderColor: "var(--border)" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt="Full body scan preview"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/40 opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="px-4 py-2 bg-white text-black text-xs font-semibold rounded-xl shadow hover:bg-gray-100 transition flex items-center gap-1.5"
                >
                  <Upload className="w-4 h-4" /> Change Photo
                </button>
              </div>
            </div>
          ) : (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed rounded-2xl h-80 flex flex-col items-center justify-center p-6 text-center cursor-pointer hover:border-primary/50 transition bg-gray-50/50"
              style={{ borderColor: "var(--border)" }}
            >
              {uploading ? (
                <Loader2 className="w-10 h-10 animate-spin text-primary mb-3" />
              ) : (
                <Upload className="w-10 h-10 text-gray-400 mb-3" />
              )}
              <p className="font-semibold text-sm mb-1" style={{ color: "var(--text)" }}>
                Click or drag full-body photo here
              </p>
              <p className="text-xs max-w-xs" style={{ color: "var(--text-muted)" }}>
                Best results: Stand straight, front view, plain background, good lighting
              </p>
            </div>
          )}
        </div>

        {/* Guidelines & Controls */}
        <div className="flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--text-secondary)" }}>
              Instant Demo Presets
            </h3>
            <div className="grid grid-cols-3 gap-2 mb-4">
              {DEMO_MODELS.map((model) => (
                <button
                  key={model.id}
                  type="button"
                  onClick={() => handleSelectDemoModel(model.url)}
                  disabled={uploading}
                  className="relative rounded-xl overflow-hidden border h-24 hover:ring-2 ring-primary transition text-left group"
                  style={{ borderColor: "var(--border)" }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={model.url} alt={model.label} className="w-full h-full object-cover" />
                  <div className="absolute inset-x-0 bottom-0 bg-black/60 p-1 text-[10px] text-white font-medium truncate">
                    {model.label.split(" ")[0]}
                  </div>
                </button>
              ))}
            </div>

            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--text-secondary)" }}>
              Your Details (optional)
            </h3>
            <div className="grid grid-cols-3 gap-2 mb-4">
              <label className="text-[10px] font-medium" style={{ color: "var(--text-muted)" }}>
                Height (cm)
                <input
                  type="number" min={100} max={230} inputMode="numeric"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  placeholder="170"
                  className="mt-1 w-full px-2 py-1.5 text-xs rounded-lg border outline-none focus:border-[var(--primary)]"
                  style={{ borderColor: "var(--border)", color: "var(--text)" }}
                />
              </label>
              <label className="text-[10px] font-medium" style={{ color: "var(--text-muted)" }}>
                Body shape
                <select
                  value={bodyShape}
                  onChange={(e) => setBodyShape(e.target.value)}
                  className="mt-1 w-full px-2 py-1.5 text-xs rounded-lg border outline-none bg-white focus:border-[var(--primary)]"
                  style={{ borderColor: "var(--border)", color: "var(--text)" }}
                >
                  {["athletic", "slim", "average", "curvy", "broad"].map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </label>
              <label className="text-[10px] font-medium" style={{ color: "var(--text-muted)" }}>
                Fit
                <select
                  value={fitPref}
                  onChange={(e) => setFitPref(e.target.value)}
                  className="mt-1 w-full px-2 py-1.5 text-xs rounded-lg border outline-none bg-white focus:border-[var(--primary)]"
                  style={{ borderColor: "var(--border)", color: "var(--text)" }}
                >
                  {["fitted", "regular", "relaxed", "oversized"].map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </label>
            </div>

            <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--text-secondary)" }}>
              Photo Stance Guidelines
            </h3>
            <ul className="space-y-2 text-xs" style={{ color: "var(--text-muted)" }}>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[var(--text)] flex-shrink-0" /> Full height head-to-toe or waist-up visible
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[var(--text)] flex-shrink-0" /> Neutral posture with arms slightly apart
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[var(--text)] flex-shrink-0" /> Well lit, clear contrast against background
              </li>
            </ul>
          </div>

          <div className="pt-4 border-t flex gap-3" style={{ borderColor: "var(--border)" }}>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="flex-1 py-2.5 px-4 rounded-xl font-semibold text-xs text-white transition flex items-center justify-center gap-2"
              style={{ background: "var(--primary)" }}
            >
              {uploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Uploading…
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" /> Upload Body Photo
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
