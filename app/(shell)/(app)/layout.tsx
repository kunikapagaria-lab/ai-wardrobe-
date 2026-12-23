import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/supabase/server";
import { PageSlideTransition } from "@/components/layout/PageSlideTransition";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return <PageSlideTransition>{children}</PageSlideTransition>;
}
