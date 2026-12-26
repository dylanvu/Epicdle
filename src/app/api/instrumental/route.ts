import { FIREBASE_DATABASE_COLLECTION_NAME_INSTRUMENTAL_MODE, INSTRUMENTAL_SEED_SALT } from "@/constants";
import { getGame } from "@/app/api/common/getGame";
import { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  return await getGame(FIREBASE_DATABASE_COLLECTION_NAME_INSTRUMENTAL_MODE, req, INSTRUMENTAL_SEED_SALT);
}
