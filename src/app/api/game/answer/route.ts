import { NextRequest, NextResponse } from "next/server";
import { MODES } from "@/config/modes";
import { ICheckAnswerResult, IGetAnswerResult } from "@/interfaces/interfaces";
import { checkGameAnswer, getGameAnswer } from "@/app/api/common/answer/answerAPI";

export async function PATCH(req: NextRequest): Promise<NextResponse<ICheckAnswerResult>> {
  return await checkGameAnswer(req, MODES.classic);
}

export async function GET(req: NextRequest): Promise<NextResponse<IGetAnswerResult>> {
  return await getGameAnswer(req, MODES.classic);
}
