import { getCurrentUser } from "@/lib/supabase/server";
import { HomeContent } from "@/components/home/HomeContent";
import { LookCarousel } from "@/components/home/LookCarousel";
import { WardrobeDoorsIntro } from "@/components/home/WardrobeDoorsIntro";

export default async function Home() {
  // Signed in, the main page is your own clothes. Signed out, it's the landing page.
  if (await getCurrentUser()) return <LookCarousel />;
  return (
    <WardrobeDoorsIntro>
      <HomeContent />
    </WardrobeDoorsIntro>
  );
}
