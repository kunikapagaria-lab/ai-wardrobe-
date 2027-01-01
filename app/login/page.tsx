import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/supabase/server";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata = { title: "Log in — WardrobeAI" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  if (await getCurrentUser()) redirect("/");
  const { mode, notice } = await searchParams;
  return <AuthForm key={String(mode)} initialMode={mode === "signup" ? "signup" : "login"} confirmNotice={notice === "confirm"} />;
}
