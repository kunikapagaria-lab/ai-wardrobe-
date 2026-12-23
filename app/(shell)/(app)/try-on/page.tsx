"use client";
import { useEffect } from "react";
import { Sparkles } from "lucide-react";
import { useWardrobeStore } from "@/store/wardrobe";
import { VirtualTryOnStudio } from "@/components/tryon/VirtualTryOnStudio";
import { Skeleton } from "@/components/ui/Skeleton";

export default function TryOnPage() {
  const { fetchAll, loading } = useWardrobeStore();

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-1">
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800">
            AI Studio
          </span>
        </div>
        <h1 className="text-2xl font-bold flex items-center gap-2" style={{ color: "var(--text)" }}>
          <Sparkles className="w-6 h-6 text-primary" /> Virtual Try-On Studio
        </h1>
        <p className="text-sm mt-0.5" style={{ color: "var(--text-muted)" }}>
          Upload your full-body photo or body scan and try on any outfit from your wardrobe seamlessly
        </p>
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full rounded-2xl" />
          <div className="grid lg:grid-cols-12 gap-6">
            <Skeleton className="lg:col-span-5 h-[450px] w-full rounded-3xl" />
            <Skeleton className="lg:col-span-7 h-[450px] w-full rounded-3xl" />
          </div>
        </div>
      ) : (
        <VirtualTryOnStudio />
      )}
    </div>
  );
}
