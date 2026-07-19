"use client";

import { useSearchParams } from "next/navigation";
import CallRoom from "@/components/CallRoom";

export default function RoomPage({
  params,
}: {
  params: { roomId: string };
}) {
  const search = useSearchParams();
  const name = search.get("name") || "Guest";
  const lang = search.get("lang") || "en";

  return (
    <CallRoom roomId={params.roomId.toUpperCase()} name={name} lang={lang} />
  );
}
