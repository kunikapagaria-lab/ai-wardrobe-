import { getCurrentUser } from "@/lib/supabase/server";
import { CanvasView } from "@/components/canvas/CanvasView";

export default async function CanvasPage() {
  const user = await getCurrentUser();
  return <CanvasView isLoggedIn={!!user} />;
}
