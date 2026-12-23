import { getCurrentUser } from "@/lib/supabase/server";
import { TopNav } from "@/components/layout/TopNav";
import { Footer } from "@/components/layout/Footer";

export default async function ShellLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen" style={{ background: "var(--background)" }}>
      <TopNav isLoggedIn={!!user} />
      <main>{children}</main>
      <Footer />
    </div>
  );
}
