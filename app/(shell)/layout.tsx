import { getCurrentUser } from "@/lib/supabase/server";
import { TopNav } from "@/components/layout/TopNav";
import { Footer } from "@/components/layout/Footer";
import { MobileTabBar } from "@/components/layout/MobileTabBar";
import { UploadHost } from "@/components/upload/UploadHost";

export default async function ShellLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen" style={{ background: "var(--background)" }}>
      <TopNav isLoggedIn={!!user} />
      {/* Logged-in phones get a bottom tab bar, so leave room for it. */}
      <main className={user ? "pb-20 md:pb-0" : undefined}>{children}</main>
      <Footer isLoggedIn={!!user} />
      {user && <MobileTabBar />}
      {user && <UploadHost />}
    </div>
  );
}
