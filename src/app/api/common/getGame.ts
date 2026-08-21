import { S3 } from "@/app/api/cloudflare";
import { GetObjectCommand, PutObjectCommand, S3ServiceException } from "@aws-sdk/client-s3";
import { createSnippetKey } from "./util";
import { getNextResetTime, getYearMonthDay, getGameDate } from "@/util/time";
import { NextRequest } from "next/server";
import { FIREBASE_STORAGE_BUCKET_NAME, SONG_LIST } from "@/constants";
import { createAudioSnippet } from "./reset/util";
import { firestore } from "@/app/api/firebase";
import fs from "fs";

/**
 * Parse a date string in format "YYYY-M-D" to a Date object
 * Sets hour to noon UTC (12:00) to avoid getDailyKey's reset-hour adjustment
 * (which subtracts a day if hour < RESET_HOUR_UTC)
 */
function parseDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
}

/**
 * retrieve the daily song snippet from the storage
 * @param database_collection_name - Firestore collection / R2 bucket name
 * @param req - NextJS request to extract date query param
 * @param seedSalt - Optional seed salt to differentiate song selection (e.g., "-instrumental")
 * @returns
 */
export async function getGame(
  database_collection_name: string,
  req: NextRequest,
  seedSalt: string = ""
) {
  const dateParam = req.nextUrl.searchParams.get("date");
  // If date provided, parse it; otherwise use today
  const today = new Date();
  const targetDate = dateParam ? parseDate(dateParam) : today;

  // Guardrail: prevent requesting future dates (no pregeneration)
  if (dateParam) {
    const currentGameDate = getGameDate(); // today's game date accounting for reset hour
    // Compare dates - targetDate is at noon UTC, currentGameDate is at midnight UTC
    // So we compare year-month-day only
    const targetDateOnly = new Date(Date.UTC(targetDate.getUTCFullYear(), targetDate.getUTCMonth(), targetDate.getUTCDate()));
    const currentDateOnly = new Date(Date.UTC(currentGameDate.getUTCFullYear(), currentGameDate.getUTCMonth(), currentGameDate.getUTCDate()));
    
    if (targetDateOnly.getTime() >= currentDateOnly.getTime()) {
      console.log(`Blocked current/future date request: ${dateParam} (current game date: ${getYearMonthDay(currentGameDate)})`);
      return new Response("Nice try! Legacy mode can't access today's game or future dates. But if this is unexpected behavior, please reach out!", { status: 403 });
    }
  }

  try {

    console.log("Target date is ", targetDate);
    const snippetFileKey = createSnippetKey(targetDate);

    console.log("Getting snippet for", snippetFileKey);

    const { Body, ContentType, ContentLength, LastModified, ETag } =
      await S3.send(
        new GetObjectCommand({
          Bucket: database_collection_name,
          Key: snippetFileKey,
        })
      );

    if (!Body) {
      console.error("File not found");
      return new Response("File not found", { status: 404 });
    }

    // compute seconds until next master midnight
    const nextMidnight = getNextResetTime(today); // implement to return Date at next central midnight
    console.log("Next reset time is", nextMidnight);
    let secondsUntilReset = Math.max(
      0,
      Math.floor((nextMidnight.getTime() - today.getTime()) / 1000)
    );

    // safety buffer so we don't race exactly at midnight
    const SAFETY_BUFFER_SECONDS = 90;
    secondsUntilReset = Math.max(5, secondsUntilReset - SAFETY_BUFFER_SECONDS);

    // Choose headers: s-maxage for CDN, max-age for browsers
    const cacheControl = [
      `public`,
      `max-age=${secondsUntilReset}`,
      `s-maxage=${secondsUntilReset}`,
      `must-revalidate`,
      `stale-while-revalidate=30`,
    ].join(", ");

    // Cloudflare R2 returns a ReadableStream
    const stream = Body as ReadableStream;

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": ContentType || "audio/mpeg",
        ...(ContentLength
          ? { "Content-Length": ContentLength.toString() }
          : {}),
        "Cache-Control": cacheControl,
        Expires: nextMidnight.toUTCString(),
        "X-Resolved-Date": today.toISOString(),
        ...(ETag ? { ETag } : {}),
        ...(LastModified
          ? { "Last-Modified": LastModified.toUTCString() }
          : {}),
      },
    });
  } catch (err) {
    if (err instanceof S3ServiceException) {
      switch (err.name) {
        case "NoSuchKey":
          // If a date param was provided and snippet doesn't exist, generate it on-the-fly
          if (dateParam) {
            console.log(`Snippet not found for ${dateParam}, generating on-the-fly...`);
            try {
              const snippetResult = await createAudioSnippet(
                targetDate,
                "mp3",
                database_collection_name,
                FIREBASE_STORAGE_BUCKET_NAME,
                SONG_LIST,
                seedSalt
              );

              if (!snippetResult.result || !snippetResult.audioOutputPath) {
                console.error("Failed to generate snippet:", snippetResult.message);
                return new Response(`Failed to generate legacy snippet: ${snippetResult.message}`, {
                  status: 500,
                });
              }

              // Read the generated file
              const fileBuffer = fs.readFileSync(snippetResult.audioOutputPath);

              // Upload to R2 for future requests
              const snippetFileKey = createSnippetKey(targetDate);
              await S3.send(
                new PutObjectCommand({
                  Bucket: database_collection_name,
                  Key: snippetFileKey,
                  Body: fileBuffer,
                  ContentType: "audio/mp3",
                })
              );
              console.log(`Uploaded generated snippet to R2: ${snippetFileKey}`);

              // Update Firestore answer document with timestamps if needed
              if (snippetResult.timeStamp) {
                try {
                  const answerKey = getYearMonthDay(targetDate);
                  const answerDocRef = firestore
                    .collection(database_collection_name)
                    .doc("answers")
                    .collection("answers")
                    .doc(answerKey);
                  
                  const existingDoc = await answerDocRef.get();
                  const existingData = existingDoc.data();
                  
                  // Only update if timestamps are missing or different
                  const needsUpdate = !existingData?.startTimeStamp || 
                                      !existingData?.endTimeStamp ||
                                      existingData.startTimeStamp !== snippetResult.timeStamp.start ||
                                      existingData.endTimeStamp !== snippetResult.timeStamp.end;
                  
                  if (needsUpdate) {
                    await answerDocRef.set({
                      startTimeStamp: snippetResult.timeStamp.start,
                      endTimeStamp: snippetResult.timeStamp.end,
                    }, { merge: true });
                    console.log(`Updated timestamps for ${answerKey}: ${snippetResult.timeStamp.start} - ${snippetResult.timeStamp.end}`);
                  } else {
                    console.log(`Timestamps already up-to-date for ${answerKey}`);
                  }
                } catch (firestoreErr) {
                  // Non-critical - log but don't fail the request
                  console.error("Error updating Firestore timestamps:", firestoreErr);
                }
              }

              // Return the snippet
              return new Response(fileBuffer, {
                status: 200,
                headers: {
                  "Content-Type": "audio/mpeg",
                  "Content-Length": fileBuffer.length.toString(),
                  "Cache-Control": "public, max-age=31536000, immutable",
                  "X-Generated-On-Fly": "true",
                  "X-Resolved-Date": targetDate.toISOString(),
                },
              });
            } catch (genErr) {
              console.error("Error generating snippet on-the-fly:", genErr);
              return new Response("Failed to generate snippet on-the-fly.", {
                status: 500,
              });
            }
          }
          // No date param provided and today's snippet not found
          return new Response("Today's snippet could not be found.", {
            status: 404,
          });
        case "AccessDenied":
          return new Response("Server was denied to today's snippet.", {
            status: 403,
          });
        case "InvalidObjectState":
          return new Response("Snippet cannot be retrieved (archived).", {
            status: 409,
          });
        case "SlowDown":
        case "ServiceUnavailable":
          return new Response("S3 service is busy, try again later.", {
            status: 503,
          });
        case "InternalError":
          return new Response("S3 internal error occurred.", { status: 500 });
        case "SignatureDoesNotMatch":
        case "InvalidAccessKeyId":
          return new Response("Server credentials misconfigured.", {
            status: 401,
          });
        default:
          return new Response(
            `S3 error occurred: ${err.name} - ${err.message}`,
            { status: 500 }
          );
      }
    }
    console.error("Error retrieving audio snippet:", err);
    return new Response("Internal Server Error", { status: 500 });
  }
}
