"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Home, Shirt, Sparkles, CalendarDays, User, Palette, ShoppingBag, LogIn, ChevronDown, DoorOpen, ChartNoAxesColumn } from "lucide-react";
import { cn } from "@/lib/utils";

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
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/profile", label: "Profile", icon: User, secondary: true },
];

export function TopNav({ isLoggedIn }: { isLoggedIn: boolean }) {
  const pathname = usePathname();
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

  // The wordmark is home, so Home isn't repeated as a link. Links split around it.
  const links = NAV.filter((n) => n.href !== "/");
  const primary = links.filter((n) => !n.secondary);
  const half = Math.ceil(primary.length / 2);
  const left = primary.slice(0, half);
  const right = primary.slice(half);
  const isActive = (href: string) => pathname.startsWith(href);
  const linkCls = (active: boolean) => cn("atelier-link", active && "atelier-link-on");

  return (
    <header className="sticky top-0 z-20 wardrobe-theme-nav">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 grid grid-cols-[auto_1fr] md:grid-cols-[1fr_auto_1fr] items-center gap-4">
        <nav aria-label="Primary" className="hidden md:flex items-center gap-7">
          {left.map(({ href, label }) => (
            <Link key={href} href={href} className={linkCls(isActive(href))}>{label}</Link>
          ))}
        </nav>

        <Link href="/" className="atelier-wordmark" aria-label="WardrobeAI home">Wardrobe</Link>

        {/* Phones: every link in one quiet scrolling row. Wider screens: the right half plus a More menu. */}
        <nav aria-label="Sections" className="flex md:hidden items-center gap-6 overflow-x-auto min-w-0 justify-start pl-4 scrollbar-none">
          {links.map(({ href, label }) => (
            <Link key={href} href={href} className={cn(linkCls(isActive(href)), "shrink-0")}>{label}</Link>
          ))}
        </nav>
        <nav aria-label="More sections" className="hidden md:flex items-center justify-end gap-7">
          {right.map(({ href, label }) => (
            <Link key={href} href={href} className={linkCls(isActive(href))}>{label}</Link>
          ))}
          {moreItems.length > 0 && (
            <div ref={moreRef} className="relative">
              <button
                type="button"
                onClick={() => setMoreOpen((o) => !o)}
                aria-expanded={moreOpen}
                aria-haspopup="menu"
                className={cn(linkCls(moreActive || moreOpen), "inline-flex items-center gap-1.5")}
              >
                More
                <ChevronDown className={cn("w-3 h-3 transition-transform", moreOpen && "rotate-180")} />
              </button>
              {moreOpen && (
                <div role="menu" className="absolute right-0 top-full mt-3 w-48 border bg-white p-1 z-30" style={{ borderColor: "var(--border)" }}>
                  {moreItems.map(({ href, label }) => (
                    <Link
                      key={href}
                      href={href}
                      role="menuitem"
                      onClick={() => setMoreOpen(false)}
                      className={cn("block px-3 py-2.5 text-[11px] uppercase tracking-[0.18em] transition-colors hover:bg-[var(--primary-light)]", pathname.startsWith(href) ? "text-[var(--text)] font-medium" : "text-[var(--text-secondary)]")}
                    >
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
