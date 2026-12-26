import { notFound } from "next/navigation";
import Game from "@/components/Game/Game";
import { isModeId } from "@/config/modes";
import { formatDateKeyToDisplay } from "@/components/modals/LegacyModal/legacyDateUtils";

export default async function LegacyGamePage({
  params,
  searchParams,
}: {
  params: Promise<{ mode: string }>;
  searchParams: Promise<{ date?: string }>;
}) {
  const { mode } = await params;
  if (!isModeId(mode)) notFound();
  const { date } = await searchParams;

  return (
    <Game
      modeId={mode}
      isLegacyMode={true}
      legacyDate={formatDateKeyToDisplay(date)}
    />
  );
}
