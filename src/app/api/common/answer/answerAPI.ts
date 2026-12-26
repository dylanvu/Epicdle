import { ICheckAnswerResult, IGetAnswerResult } from "@/interfaces/interfaces";
import { getDailyKey, getYearMonthDay } from "@/util/time";
import { NextRequest, NextResponse } from "next/server";
import { firestore } from "@/app/api/firebase";
import { LEGACY_DATE_REJECTED_MESSAGE, parseLegacyDate } from "../legacyDate";
import { GameMode } from "@/config/modes";

async function getGameAnswerDataFromDatabase(database_collection_name: string, answerKey: string) {
  console.log("Getting answer for ", answerKey);
  const answerDocRef = firestore
    .collection(database_collection_name)
    .doc("answers")
    .collection("answers")
    .doc(answerKey);

  const answerDocData = (await answerDocRef.get()).data();

  console.log("Answer doc data:", answerDocData);
  return answerDocData
}

export async function getGameAnswer(
  req: NextRequest,
  mode: GameMode
): Promise<NextResponse<IGetAnswerResult>> {
  const database_collection_name = mode.collection;
  const dateParam = req.nextUrl.searchParams.get("date");
  const legacyDate = dateParam && parseLegacyDate(dateParam, mode);
  if (dateParam && !legacyDate) {
    return NextResponse.json(
      { message: LEGACY_DATE_REJECTED_MESSAGE, song: "", correct: false, startTimeStamp: "", endTimeStamp: "" },
      { status: 403 }
    );
  }
  const answerKey = legacyDate ? getYearMonthDay(legacyDate) : getDailyKey(new Date());
  console.log("Fetching answer from the database for date:", answerKey);
  const answerDocData = await getGameAnswerDataFromDatabase(database_collection_name, answerKey)

  // if the answer is not in the database, return an error
  // runbook: if this happens, the reset did NOT happen correctly
  if (!answerDocData || !answerDocData.song || !answerDocData.song.length) {
    console.error("Answer not found in the database for date", answerKey);
    return NextResponse.json(
      {
        message: `Answer not found in the database for date ${answerKey}`,
        song: "",
        correct: false,
        startTimeStamp: "",
        endTimeStamp: "",
      },
      { status: 500 }
    );
  }

  return NextResponse.json(
      {
        message: `Here is today's answer.`,
        correct: true,
        song: answerDocData.song,
        startTimeStamp: answerDocData.startTimeStamp,
        endTimeStamp: answerDocData.endTimeStamp,
      },
      { status: 200 }
    );
}

/**
 * Check if the answer is correct.
 * Checks the answer in the database in the "today" document.
 * @param req
 */
export async function checkGameAnswer(
  req: NextRequest,
  mode: GameMode
): Promise<NextResponse<ICheckAnswerResult>> {
  const database_collection_name = mode.collection;
  const reqJSON = await req.json();
  console.log("Request body:", reqJSON);
  if (!reqJSON.answer || !reqJSON.answer.length) {
    return NextResponse.json(
      {
        message: `Missing answer in request body`,
        correct: false,
        startTimeStamp: "",
        endTimeStamp: "",
      },
      { status: 400 }
    );
  }

  const legacyDate = reqJSON.date && parseLegacyDate(reqJSON.date, mode);
  if (reqJSON.date && !legacyDate) {
    return NextResponse.json(
      { message: LEGACY_DATE_REJECTED_MESSAGE, correct: false, startTimeStamp: "", endTimeStamp: "" },
      { status: 403 }
    );
  }
  const answerKey = legacyDate ? getYearMonthDay(legacyDate) : getDailyKey(new Date());
  console.log("Fetching answer from the database for date:", answerKey);
  const answerDocData = await getGameAnswerDataFromDatabase(database_collection_name, answerKey)

  // if the answer is not in the database, return an error
  // runbook: if this happens, the reset did NOT happen correctly
  if (!answerDocData || !answerDocData.song || !answerDocData.song.length) {
    console.error("Answer not found in the database for date", answerKey);
    return NextResponse.json(
      {
        message: `Answer not found in the database for date ${answerKey}`,
        correct: false,
        startTimeStamp: "",
        endTimeStamp: "",
      },
      { status: 500 }
    );
  }

  // compare with the payload from the request
  console.log(
    "Comparing answer with the answer in the database",
    answerDocData.song,
    "vs user submitted answer",
    reqJSON.answer
  );
  if (answerDocData.song !== reqJSON.answer) {
    return NextResponse.json(
      {
        message: `Incorrect answer.`,
        correct: false,
        startTimeStamp: "",
        endTimeStamp: "",
      },
      { status: 200 }
    );
  } else {
    // winner!
    return NextResponse.json(
      {
        message: `Correct answer!`,
        correct: true,
        song: answerDocData.song,
        startTimeStamp: answerDocData.startTimeStamp,
        endTimeStamp: answerDocData.endTimeStamp,
      },
      { status: 200 }
    );
  }
}
