"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Shirt, Sparkles, CalendarDays, ChartNoAxesColumn } from "lucide-react";
import { cn } from "@/lib/utils";

// Room-based navigation for phones: the four places you actually go. Each tab
// also claims the pages that belong to it, so the right one stays lit.
const TABS = [
  { href: "/closet", label: "Closet", icon: Shirt, also: ["/wardrobe", "/shop", "/canvas", "/try-on"] },
  { href: "/outfits", label: "Style", icon: Sparkles, also: [] as string[] },
  { href: "/calendar", label: "Calendar", icon: CalendarDays, also: [] as string[] },
  { href: "/insights", label: "Insights", icon: ChartNoAxesColumn, also: ["/palette", "/profile"] },
];

export function MobileTabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t bg-white/95 backdrop-blur"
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
                  "flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold transition-colors",
                  active ? "text-[var(--primary-dark)]" : "text-[var(--text-secondary)]"
                )}
              >
                <span className={cn("px-4 py-1 rounded-full transition-colors", active && "bg-[var(--primary-light)]")}>
                  <Icon className="w-5 h-5" />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
