"use client";
import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { useWardrobeStore } from "@/store/wardrobe";
import { toast } from "@/lib/toast";
import { useCanvasSeed } from "@/store/canvas-seed";
import { CanvasWorkspace, type CanvasItem } from "@/components/shop/CanvasWorkspace";

export function CanvasView({ isLoggedIn }: { isLoggedIn: boolean }) {
  const [canvasItems, setCanvasItems] = useState<CanvasItem[]>(() => useCanvasSeed.getState().take());
  const { canvasLooks, fetchAll, removeCanvasLook } = useWardrobeStore();

  useEffect(() => {
    if (isLoggedIn) fetchAll();
  }, [isLoggedIn, fetchAll]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ color: "var(--text)" }}>Canvas</h1>
        <p className="text-sm mt-0.5" style={{ color: "var(--text-muted)" }}>
          Search real product photos and drag them onto the canvas to see how everything looks together — or bring an outfit over from your closet
          {!isLoggedIn && " — no sign-in required to try it"}
        </p>
      </div>

      <CanvasWorkspace items={canvasItems} onItemsChange={setCanvasItems} height={480} isLoggedIn={isLoggedIn} />

      {isLoggedIn && (
        <section className="mt-10">
          <h2 className="text-lg font-bold mb-3" style={{ color: "var(--text)" }}>
            Saved canvases ({canvasLooks.length})
          </h2>
          {canvasLooks.length === 0 ? (
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>
              Arrange some products on the canvas and tap &ldquo;Save look&rdquo; — it&apos;ll show up here as a saved canvas.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {canvasLooks.map((look) => (
                <div key={look.id} className="rounded-2xl border bg-white p-2" style={{ borderColor: "var(--border)" }}>
                  <button
                    type="button"
                    onClick={() => {
                      setCanvasItems(look.items.map((i) => ({ ...i, id: crypto.randomUUID() })));
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="grid grid-cols-3 gap-1 w-full"
                    aria-label="Open this look on the canvas"
                  >
                    {look.items.slice(0, 6).map((i) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={i.id} src={i.image} alt={i.title ?? "Item"} className="aspect-square w-full object-contain rounded bg-gray-50" />
                    ))}
                  </button>
                  <div className="flex items-center justify-between mt-2 px-1">
                    <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                      {look.items.length} item{look.items.length !== 1 ? "s" : ""} · {new Date(look.created_at).toLocaleDateString()}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeCanvasLook(look.id).catch((e) => toast.error(e instanceof Error ? e.message : "Couldn't delete"))}
                      aria-label="Delete this look"
                      style={{ color: "var(--danger)" }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
