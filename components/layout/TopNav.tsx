"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Home, Shirt, Sparkles, CalendarDays, User, Palette, ShoppingBag, Layers, LogIn, ChevronDown, DoorOpen, ChartNoAxesColumn } from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/ui/Logo";
import { createClient } from "@/lib/supabase/client";
import { useWardrobeStore } from "@/store/wardrobe";
import { toast } from "@/lib/toast";
import { PENDING_LOOK_KEY, type CanvasItem } from "@/components/shop/CanvasWorkspace";

type NavItem = { href: string; label: string; icon: typeof Home; secondary?: boolean };

const HOME_NAV: NavItem = { href: "/", label: "Home", icon: Home };

const LOGGED_OUT_NAV: NavItem[] = [HOME_NAV, { href: "/login", label: "Live demo", icon: LogIn }];

// Exported so the page-slide transition can derive its left-to-right order
// from the same source instead of duplicating this list.
// `secondary` items tuck into a "More" menu on wider screens (9 top-level links
// was too many); on mobile the row scrolls, so they stay inline there.
export const LOGGED_IN_NAV: NavItem[] = [
  HOME_NAV,
  { href: "/closet", label: "Closet", icon: DoorOpen },
  { href: "/wardrobe", label: "All items", icon: Shirt, secondary: true },
  { href: "/try-on", label: "Try-On", icon: Sparkles, secondary: true },
  { href: "/outfits", label: "Style AI", icon: Sparkles },
  { href: "/insights", label: "Insights", icon: ChartNoAxesColumn, secondary: true },
  { href: "/palette", label: "Palette", icon: Palette, secondary: true },
  { href: "/shop", label: "Shop", icon: ShoppingBag },
  { href: "/canvas", label: "Canvas", icon: Layers },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/profile", label: "Profile", icon: User, secondary: true },
];

// Guards against the effect below running twice at once (React dev double-mount,
// fast remounts) and both runs saving the same stored look.
let pendingLookInFlight = false;

function usePendingLookAutoSave() {
  const saveCanvasLook = useWardrobeStore((s) => s.saveCanvasLook);

  useEffect(() => {
    const raw = localStorage.getItem(PENDING_LOOK_KEY);
    if (!raw || pendingLookInFlight) return;

    let items: CanvasItem[];
    try {
      items = JSON.parse(raw);
      if (!Array.isArray(items) || items.length === 0) {
        localStorage.removeItem(PENDING_LOOK_KEY);
        return;
      }
    } catch {
      localStorage.removeItem(PENDING_LOOK_KEY);
      return;
    }

    pendingLookInFlight = true;
    (async () => {
      try {
      // A look saved while signed out waits here until a session actually
      // exists — only then do we consume it, so it survives the brief window
      // between the save click and the auto-login redirect completing. A
      // network failure here must not become an unhandled rejection — this
      // runs unattended on every mount, with nothing else to catch it.
      const supabase = createClient();
      let user: Awaited<ReturnType<typeof supabase.auth.getUser>>["data"]["user"];
      try {
        user = (await supabase.auth.getUser()).data.user;
      } catch {
        return; // leave the pending look in place — retry on a later mount
      }
      if (!user) return;

      localStorage.removeItem(PENDING_LOOK_KEY);
      try {
        await saveCanvasLook(items);
        toast.success("Your canvas look was saved");
      } catch {
        toast.error("Couldn't save your canvas look");
      }
      } finally {
        pendingLookInFlight = false;
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

export function TopNav({ isLoggedIn }: { isLoggedIn: boolean }) {
  const pathname = usePathname();
  usePendingLookAutoSave();
  const NAV = isLoggedIn ? LOGGED_IN_NAV : LOGGED_OUT_NAV;
  const moreItems = NAV.filter((n) => n.secondary);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const moreActive = moreItems.some((n) => pathname.startsWith(n.href));

  // Close the menu on outside click or Escape (and on link click, below).
  useEffect(() => {
    if (!moreOpen) return;
    const onDown = (e: MouseEvent) => { if (!moreRef.current?.contains(e.target as Node)) setMoreOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMoreOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [moreOpen]);

  return (
    <header className="sticky top-0 z-20 wardrobe-theme-nav">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center gap-6 h-16">
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <Logo size={26} />
          <span className="font-display text-lg tracking-tight hidden sm:inline" style={{ color: "var(--text)" }}>
            WardrobeAI
          </span>
        </Link>

        <nav className="flex items-center gap-1 overflow-x-auto md:overflow-visible flex-1 min-w-0">
          {NAV.map(({ href, label, icon: Icon, secondary }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-colors shrink-0",
                  secondary && "md:hidden",
                  active
                    ? "text-[var(--primary-dark)] bg-[var(--primary-light)]"
                    : "text-[var(--text-secondary)] hover:bg-black/5 hover:text-[var(--text)]"
                )}
              >
                <Icon className="w-4 h-4" />
                {label}
              </Link>
            );
          })}
          {moreItems.length > 0 && (
            <div ref={moreRef} className="relative hidden md:block shrink-0">
              <button
                type="button"
                onClick={() => setMoreOpen((o) => !o)}
                aria-expanded={moreOpen}
                aria-haspopup="menu"
                className={cn(
                  "flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-colors",
                  moreActive || moreOpen
                    ? "text-[var(--primary-dark)] bg-[var(--primary-light)]"
                    : "text-[var(--text-secondary)] hover:bg-black/5 hover:text-[var(--text)]"
                )}
              >
                More
                <ChevronDown className={cn("w-3.5 h-3.5 transition-transform", moreOpen && "rotate-180")} />
              </button>
              {moreOpen && (
                <div role="menu" className="absolute right-0 top-full mt-2 w-44 rounded-xl border bg-white shadow-lg p-1 z-30" style={{ borderColor: "var(--border)" }}>
                  {moreItems.map(({ href, label, icon: Icon }) => (
                    <Link
                      key={href}
                      href={href}
                      role="menuitem"
                      onClick={() => setMoreOpen(false)}
                      className={cn(
                        "flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                        pathname.startsWith(href)
                          ? "text-[var(--primary-dark)] bg-[var(--primary-light)]"
                          : "text-[var(--text-secondary)] hover:bg-black/5 hover:text-[var(--text)]"
                      )}
                    >
                      <Icon className="w-4 h-4" />
                      {label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
