import { ClosetRoom } from "@/components/closet/ClosetRoom";

export const metadata = { title: "Your closet — WardrobeAI" };

export default async function ClosetPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const { color } = await searchParams;
  return <ClosetRoom initialColor={typeof color === "string" ? color : null} />;
}
