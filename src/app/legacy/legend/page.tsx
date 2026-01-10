import Game from "@/components/Game/Game";
import { INSTRUMENTAL_GAME_API_BASE_ENDPOINT } from "@/constants";
import { formatDateKeyToDisplay } from "@/components/modals/LegacyModal/legacyDateUtils";

export default async function GamePage({
  searchParams
}: {
  searchParams: Promise<{ date?: string }>
}) {
  const params = await searchParams;
  const legacyDate = formatDateKeyToDisplay(params.date);
  
  return (
    <Game 
      base_endpoint={INSTRUMENTAL_GAME_API_BASE_ENDPOINT} 
      isLegacyMode={true}
      legacyDate={legacyDate}
    />
  );
}
