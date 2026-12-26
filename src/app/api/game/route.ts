import { NextRequest } from "next/server";
import { MODES } from "@/config/modes";
import { getGame } from "@/app/api/common/getGame";

export async function GET(req: NextRequest) {
  return await getGame(MODES.classic, req);
}
