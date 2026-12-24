"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Shirt, Sparkles, CalendarDays, ChartNoAxesColumn } from "lucide-react";
import { cn } from "@/lib/utils";

// Room-based navigation for phones: the four places you actually go. Each tab
// also claims the pages that belong to it, so the right one stays lit.
const TABS = [
  { href: "/closet", label: "Closet", icon: Shirt, also: ["/wardrobe", "/shop", "/try-on"] },
  { href: "/outfits", label: "Style", icon: Sparkles, also: [] as string[] },
  { href: "/calendar", label: "Calendar", icon: CalendarDays, also: [] as string[] },
  { href: "/insights", label: "Insights", icon: ChartNoAxesColumn, also: ["/palette", "/profile"] },
];

export function MobileTabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t bg-[var(--background)]/95 backdrop-blur"
      style={{ borderColor: "var(--border)", paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="grid grid-cols-4">
        {TABS.map(({ href, label, icon: Icon, also }) => {
          const active = [href, ...also].some((p) => pathname === p || pathname.startsWith(p + "/"));
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-1 pt-2.5 pb-2 text-[10px] uppercase tracking-[0.18em] transition-colors border-t -mt-px",
                  active ? "text-[var(--text)] border-[var(--text)]" : "text-[var(--text-muted)] border-transparent"
                )}
              >
                <Icon className="w-[18px] h-[18px]" strokeWidth={1.4} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
