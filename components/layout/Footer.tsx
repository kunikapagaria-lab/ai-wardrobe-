import Link from "next/link";
import { Logo } from "@/components/ui/Logo";

export function Footer() {
  return (
    <footer className="mt-16 border-t" style={{ borderColor: "var(--border)" }}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Logo size={22} />
          <div>
            <p className="text-sm font-semibold" style={{ color: "var(--text)" }}>WardrobeAI</p>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>Your closet, digitized &amp; styled.</p>
          </div>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-1 text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
          <Link href="/" className="hover:underline">Home</Link>
          <Link href="/canvas" className="hover:underline">Canvas</Link>
          <Link href="/privacy" className="hover:underline">Privacy</Link>
        </nav>
      </div>
      <p className="max-w-6xl mx-auto px-4 sm:px-6 pb-6 text-[11px]" style={{ color: "var(--text-muted)" }}>
        This is a demo project. The live demo uses a shared account, so anything you add is visible to other visitors.
      </p>
    </footer>
  );
}
