"use client";
import { useState } from "react";
import { Sparkles, Shirt, User, Check, Loader2, Image as ImageIcon } from "lucide-react";
import { useWardrobeStore } from "@/store/wardrobe";
import { CATEGORY_LABELS } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { BodyScanUploader } from "./BodyScanUploader";
import type { ClothingItem } from "@/types";

export function VirtualTryOnStudio() {
  const { bodyProfile, items, tryOnRenders, runVirtualTryOn, uploading } = useWardrobeStore();

  const [selectedGarment, setSelectedGarment] = useState<ClothingItem | null>(null);
  const [customGarmentUrl, setCustomGarmentUrl] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"wardrobe" | "custom">("wardrobe");
  const [latestRenderUrl, setLatestRenderUrl] = useState<string | null>(null);
  const [sliderPosition, setSliderPosition] = useState<number>(50);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [showBodyUploader, setShowBodyUploader] = useState<boolean>(!bodyProfile?.body_photo_url);

  const activeBodyPhoto = bodyProfile?.body_photo_url;

  const handleRunTryOn = async () => {
    const targetUrl = selectedGarment?.photo_url || customGarmentUrl;
    if (!targetUrl) {
      toast.error("Please select a garment or enter an image URL");
      return;
    }
    if (!activeBodyPhoto) {
      setShowBodyUploader(true);
      toast.error("Please upload or select a body photo first!");
      return;
    }

    setIsProcessing(true);
    try {
      const category = selectedGarment?.tags?.category || "top";
      const render = await runVirtualTryOn(targetUrl, category, selectedGarment?.id);
      if (render) {
        setLatestRenderUrl(render.result_photo_url);
        toast.success("Virtual Try-On generated successfully!");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to generate try-on");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Body Scan Profile Banner / Modal Toggle */}
      {showBodyUploader || !activeBodyPhoto ? (
        <BodyScanUploader onCompleted={() => setShowBodyUploader(false)} />
      ) : (
        <div className="card bg-white rounded-2xl border p-4 flex items-center justify-between" style={{ borderColor: "var(--border)" }}>
          <div className="flex items-center gap-3">
            <div className="w-12 h-16 rounded-xl overflow-hidden border bg-gray-100 flex-shrink-0" style={{ borderColor: "var(--border)" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={activeBodyPhoto} alt="Body scan" className="w-full h-full object-cover" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text)] flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> Body Scan Loaded
              </p>
              <h3 className="font-bold text-sm" style={{ color: "var(--text)" }}>Ready for Virtual Try-On</h3>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowBodyUploader(true)}
            className="px-3 py-1.5 rounded-xl border text-xs font-semibold hover:bg-gray-50 transition"
            style={{ borderColor: "var(--border)", color: "var(--text)" }}
          >
            Change Photo
          </button>
        </div>
      )}

      {/* Main Studio Workbench */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left Column: Garment Selector */}
        <div className="lg:col-span-5 space-y-4">
          <div className="card bg-white rounded-3xl border p-5" style={{ borderColor: "var(--border)" }}>
            <h2 className="font-bold text-base mb-3 flex items-center gap-2" style={{ color: "var(--text)" }}>
              <Shirt className="w-4 h-4 text-primary" /> Select Garment
            </h2>

            <div className="flex border-b mb-4" style={{ borderColor: "var(--border)" }}>
              <button
                type="button"
                onClick={() => setActiveTab("wardrobe")}
                className={`py-2 px-4 text-xs font-semibold border-b-2 transition ${
                  activeTab === "wardrobe" ? "border-primary text-primary" : "border-transparent text-gray-500"
                }`}
              >
                My Wardrobe ({items.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("custom")}
                className={`py-2 px-4 text-xs font-semibold border-b-2 transition ${
                  activeTab === "custom" ? "border-primary text-primary" : "border-transparent text-gray-500"
                }`}
              >
                Custom URL
              </button>
            </div>

            {activeTab === "wardrobe" ? (
              <div className="grid grid-cols-3 gap-2.5 max-h-96 overflow-y-auto pr-1">
                {items.length === 0 ? (
                  <div className="col-span-3 py-8 text-center text-xs text-gray-400">
                    No clothing items in your wardrobe yet.
                  </div>
                ) : (
                  items.map((item) => {
                    const isSelected = selectedGarment?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedGarment(item)}
                        className={`relative rounded-xl overflow-hidden border aspect-square hover:opacity-90 transition group ${
                          isSelected ? "ring-2 ring-primary border-primary" : ""
                        }`}
                        style={{ borderColor: isSelected ? "var(--primary)" : "var(--border)" }}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.thumbnail_url || item.photo_url}
                          alt={item.name || item.tags.category}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-black/60 p-1 text-[10px] text-white font-medium truncate capitalize">
                          {CATEGORY_LABELS[item.tags.category] || item.tags.category}
                        </div>
                        {isSelected && (
                          <div className="absolute top-1 right-1 w-4 h-4 bg-primary text-white rounded-full flex items-center justify-center">
                            <Check className="w-3 h-3" />
                          </div>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <label className="text-xs font-medium text-gray-600 block">Garment Image URL</label>
                <input
                  type="url"
                  placeholder="https://example.com/jacket.jpg"
                  value={customGarmentUrl}
                  onChange={(e) => {
                    setCustomGarmentUrl(e.target.value);
                    setSelectedGarment(null);
                  }}
                  className="w-full px-3 py-2 border rounded-xl text-xs outline-none focus:ring-2 ring-primary"
                  style={{ borderColor: "var(--border)" }}
                />
                {customGarmentUrl && (
                  <div className="h-40 rounded-xl overflow-hidden border bg-gray-50 flex items-center justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={customGarmentUrl} alt="Garment preview" className="h-full object-contain" />
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={handleRunTryOn}
              disabled={isProcessing || uploading || (!selectedGarment && !customGarmentUrl)}
              className="w-full mt-5 py-3 px-4 rounded-xl font-bold text-xs text-white transition flex items-center justify-center gap-2 shadow-md disabled:opacity-50"
              style={{ background: "var(--primary)" }}
            >
              {isProcessing || uploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Synthesizing Virtual Try-On…
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" /> Generate Try-On Look
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Column: Try-On Interactive Preview Canvas */}
        <div className="lg:col-span-7">
          <div className="card bg-white rounded-3xl border p-5 h-full flex flex-col justify-between" style={{ borderColor: "var(--border)" }}>
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-base flex items-center gap-2" style={{ color: "var(--text)" }}>
                  <Sparkles className="w-4 h-4" /> Interactive Try-On Canvas
                </h2>
                {latestRenderUrl && (
                  <span className="text-[10px] font-semibold uppercase tracking-wider bg-white text-[var(--text)] px-2.5 py-1 border">
                    Live Render
                  </span>
                )}
              </div>

              {/* Render Window / Before-After Slider */}
              <div className="relative rounded-2xl overflow-hidden border bg-[#EFEDE7] h-[480px] flex items-center justify-center select-none" style={{ borderColor: "var(--border)" }}>
                {isProcessing ? (
                  <div className="text-center text-[var(--text)] space-y-3 p-6">
                    <Loader2 className="w-10 h-10 animate-spin mx-auto text-primary" />
                    <p className="font-semibold text-sm">Generating AI Neural Virtual Try-On…</p>
                    <p className="text-xs text-[var(--text-secondary)] max-w-xs mx-auto">
                      Running IDM-VTON Diffusion model: Isolating garment background and photorealistically draping fabric onto body scan posture (~15–30s).
                    </p>
                  </div>
                ) : latestRenderUrl && activeBodyPhoto ? (
                  <div className="relative w-full h-full">
                    {/* After Image (Full background) */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={latestRenderUrl} alt="Try-on Result" className="w-full h-full object-contain" />

                    {/* Before Image (Clipped by Slider) */}
                    <div
                      className="absolute inset-y-0 left-0 overflow-hidden"
                      style={{ width: `${sliderPosition}%` }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={activeBodyPhoto} alt="Original Body Scan" className="w-full h-full object-contain max-w-none" />
                    </div>

                    {/* Slider Divider Line */}
                    <div
                      className="absolute inset-y-0 w-1 bg-white cursor-ew-resize shadow-lg flex items-center justify-center"
                      style={{ left: `${sliderPosition}%` }}
                    >
                      <div className="w-6 h-6 rounded-full bg-white text-black text-[10px] font-bold flex items-center justify-center shadow-md">
                        ↔
                      </div>
                    </div>

                    {/* Range Input for dragging */}
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={sliderPosition}
                      onChange={(e) => setSliderPosition(Number(e.target.value))}
                      className="absolute inset-0 opacity-0 cursor-ew-resize w-full h-full"
                    />

                    {/* Overlay Badges */}
                    <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-md text-white text-[10px] font-semibold px-2.5 py-1 rounded-lg">
                      Original Body Scan ({sliderPosition}%)
                    </div>
                    <div className="absolute top-3 right-3 bg-primary/80 backdrop-blur-md text-white text-[10px] font-semibold px-2.5 py-1 rounded-lg">
                      Virtual Try-On
                    </div>
                  </div>
                ) : activeBodyPhoto ? (
                  <div className="text-center text-[var(--text-muted)] space-y-2 p-6">
                    <ImageIcon className="w-12 h-12 mx-auto text-[var(--text-muted)]" />
                    <p className="font-semibold text-sm text-[var(--text)]">Select a garment & click Generate Try-On</p>
                    <p className="text-xs text-[var(--text-muted)] max-w-xs mx-auto">
                      Your full-body scan is ready. Pick any piece from your wardrobe to see it styled on you.
                    </p>
                  </div>
                ) : (
                  <div className="text-center text-[var(--text-muted)] space-y-2 p-6">
                    <User className="w-12 h-12 mx-auto text-[var(--text-muted)]" />
                    <p className="font-semibold text-sm text-[var(--text)]">Upload your Body Scan first</p>
                    <p className="text-xs text-[var(--text-muted)] max-w-xs mx-auto">
                      Upload a full-length photo above to unlock real-time virtual try-ons.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Try-On History Gallery */}
            {tryOnRenders.length > 0 && (
              <div className="mt-4 pt-4 border-t" style={{ borderColor: "var(--border)" }}>
                <h3 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--text-secondary)" }}>
                  Recent Try-On Looks
                </h3>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {tryOnRenders.slice(0, 6).map((render) => (
                    <button
                      key={render.id}
                      type="button"
                      onClick={() => setLatestRenderUrl(render.result_photo_url)}
                      className="w-16 h-20 rounded-xl overflow-hidden border flex-shrink-0 hover:ring-2 ring-primary transition"
                      style={{ borderColor: "var(--border)" }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={render.result_photo_url} alt="Past try-on render" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
