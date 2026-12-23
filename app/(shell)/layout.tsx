import { getCurrentUser } from "@/lib/supabase/server";
import { TopNav } from "@/components/layout/TopNav";

export default async function ShellLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen" style={{ background: "var(--background)" }}>
      <TopNav isLoggedIn={!!user} />
      <main>{children}</main>
    </div>
  );
}
