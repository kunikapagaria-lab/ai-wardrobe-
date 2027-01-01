"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Home, Shirt, Sparkles, CalendarDays, User, ShoppingBag, ChevronDown, DoorOpen, ChartNoAxesColumn } from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { toast } from "@/lib/toast";

type NavItem = { href: string; label: string; icon: typeof Home; secondary?: boolean };

const HOME_NAV: NavItem = { href: "/", label: "Home", icon: Home };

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
  { href: "/shop", label: "Shop", icon: ShoppingBag },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/profile", label: "Profile", icon: User, secondary: true },
];

export function TopNav({ isLoggedIn }: { isLoggedIn: boolean }) {
  const pathname = usePathname();
  const NAV = isLoggedIn ? LOGGED_IN_NAV : [];
  const moreItems = NAV.filter((n) => n.secondary);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const moreActive = moreItems.some((n) => pathname.startsWith(n.href));
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the menu on outside click or Escape (and on link click, below).
  useEffect(() => {
    if (!moreOpen) return;
    const onDown = (e: MouseEvent) => { if (!moreRef.current?.contains(e.target as Node)) setMoreOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMoreOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [moreOpen]);

  // The wordmark is home, so Home isn't repeated as a link.
  const links = NAV.filter((n) => n.href !== "/");
  const primary = links.filter((n) => !n.secondary);
  const isActive = (href: string) => pathname.startsWith(href);
  const linkCls = (active: boolean) => cn("atelier-link", active && "atelier-link-on");
  // On the signed-in home page the floor colour runs up behind the header.
  const floating = isLoggedIn && pathname === "/" && !scrolled;

  const signOut = async () => {
    const { error } = await createClient().auth.signOut();
    if (error) return toast.error(error.message);
    // A full page load, so nothing from this account stays cached for the next one.
    window.location.assign("/");
  };

  return (
    <header className={cn("sticky top-0 z-20", !floating && "wardrobe-theme-nav")}>
      <div className="px-4 sm:px-8 lg:px-10 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="atelier-wordmark shrink-0" aria-label="WardrobeAI home">Wardrobe</Link>

        {!isLoggedIn ? (
          <nav aria-label="Account" className="flex items-center gap-4 sm:gap-6">
            <Link href="/login" className="atelier-link">Log in</Link>
            <Link href="/login?mode=signup" className="closet-action closet-action-primary" style={{ padding: "8px 14px" }}>Sign up</Link>
          </nav>
        ) : (
          <>
            {/* Phones: every link in one quiet scrolling row. Wider screens: the main ones plus a More menu. */}
            <nav aria-label="Sections" className="flex md:hidden items-center gap-6 overflow-x-auto min-w-0 scrollbar-none">
              {links.map(({ href, label }) => (
                <Link key={href} href={href} className={cn(linkCls(isActive(href)), "shrink-0")}>{label}</Link>
              ))}
              <button type="button" onClick={signOut} className="atelier-link shrink-0">Sign out</button>
            </nav>
            <nav aria-label="Primary" className="hidden md:flex items-center gap-7">
              {primary.map(({ href, label }) => (
                <Link key={href} href={href} className={linkCls(isActive(href))}>{label}</Link>
              ))}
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
                        className={cn("block px-3 py-2.5 text-[11px] uppercase tracking-[0.18em] transition-colors hover:bg-[var(--primary-light)]", isActive(href) ? "text-[var(--text)] font-medium" : "text-[var(--text-secondary)]")}
                      >
                        {label}
                      </Link>
                    ))}
                    <button type="button" role="menuitem" onClick={signOut} className="block w-full text-left px-3 py-2.5 text-[11px] uppercase tracking-[0.18em] border-t text-[var(--text-secondary)] hover:bg-[var(--primary-light)]" style={{ borderColor: "var(--border)" }}>
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            </nav>
          </>
        )}
      </div>
    </header>
  );
}
