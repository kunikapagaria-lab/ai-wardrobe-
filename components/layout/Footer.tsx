"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function Footer({ isLoggedIn }: { isLoggedIn: boolean }) {
  // The signed-in home page is a single full-screen floor.
  if (usePathname() === "/" && isLoggedIn) return null;

  return (
    <footer className="mt-16 border-t" style={{ borderColor: "var(--border)" }}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="atelier-wordmark" style={{ fontSize: 17, paddingLeft: 0 }}>Wardrobe</p>
          <p className="text-[11px] tracking-[0.04em] mt-1" style={{ color: "var(--text-muted)" }}>Your closet, digitized &amp; styled.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-1 text-[11px] uppercase tracking-[0.18em]" style={{ color: "var(--text-secondary)" }}>
          <Link href="/" className="hover:underline">Home</Link>
          <Link href="/privacy" className="hover:underline">Privacy</Link>
        </nav>
      </div>
      <p className="max-w-6xl mx-auto px-4 sm:px-6 pb-6 text-[11px]" style={{ color: "var(--text-muted)" }}>
        This is a demo project. The live demo uses a shared account, so anything you add is visible to other visitors.
      </p>
    </footer>
  );
}
