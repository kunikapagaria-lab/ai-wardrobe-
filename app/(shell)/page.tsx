import { getCurrentUser } from "@/lib/supabase/server";
import { HomeContent } from "@/components/home/HomeContent";
import { WardrobeDoorsIntro } from "@/components/home/WardrobeDoorsIntro";

export default async function Home() {
  const user = await getCurrentUser();
  return (
    <WardrobeDoorsIntro>
      <HomeContent isLoggedIn={!!user} />
    </WardrobeDoorsIntro>
  );
}
