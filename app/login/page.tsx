"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ArrowRight } from "lucide-react";
import { Logo } from "@/components/ui/Logo";

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Deliberately user-initiated: this used to sign in silently on page load,
  // which looked like a broken page and hid that everyone shares one demo account.
  const startDemo = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auto-login", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Couldn't start the demo.");
      router.push("/wardrobe");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't start the demo.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--background)" }}>
      <div className="w-full max-w-sm text-center px-4">
        <div className="mb-5 flex justify-center">
          <Logo size={64} className="shadow-sm transition-transform hover:scale-105" />
        </div>

        <h1 className="font-display text-3xl tracking-tight mb-2" style={{ color: "var(--text)" }}>WardrobeAI</h1>
        <p className="text-sm mb-6" style={{ color: "var(--text-muted)" }}>
          Explore a live demo closet — no sign-up needed.
        </p>

        <button
          type="button"
          onClick={startDemo}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 w-full px-6 py-3.5 rounded-xl text-sm font-semibold shadow-md transition-transform hover:scale-[1.02] disabled:opacity-70 disabled:hover:scale-100"
          style={{ background: "var(--primary)", color: "#fff" }}
        >
          {loading ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Opening the demo…</>
          ) : (
            <>View live demo <ArrowRight className="w-4 h-4" /></>
          )}
        </button>

        <p className="text-xs mt-4" style={{ color: "var(--text-muted)" }}>
          This is a shared demo account — anything you add is visible to other visitors.
        </p>

        {error && (
          <div className="mt-5 bg-red-50 text-red-600 p-4 rounded-2xl text-sm border border-red-100 shadow-sm">
            <p className="font-semibold mb-1">Couldn&apos;t start the demo</p>
            <p className="text-xs opacity-90">{error}</p>
          </div>
        )}
      </div>
    </div>
  );
}
