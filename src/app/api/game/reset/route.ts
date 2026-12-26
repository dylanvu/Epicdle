import { NextRequest, NextResponse } from "next/server";
import { MODE_LIST } from "@/config/modes";
import { performReset } from "@/app/api/common/reset/resetAPI";

export async function GET(req: NextRequest) {
  // vercel cron only makes GET requests
  // so just call the POST route as a workaround
  return POST(req);
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  // DEBUG MODE: use a provided body for the date to override the date to create the snippet for that date
  // I expect this to be in the format of YYYY-MM-DD
  const debug_body = (await req.text()) ?? "";
  let debug_tomorrow: null | Date = null;
  if (debug_body && debug_body.length > 0) {
    console.log("[DEBUG] Debug Body:", debug_body);
    debug_tomorrow = new Date(debug_body);
    debug_tomorrow.setUTCHours(8, 0, 0, 0);
    console.log("[DEBUG] Overriding date to ", debug_tomorrow);
  }

  const results = await Promise.all(
    MODE_LIST.map((mode) => performReset(req, mode, debug_tomorrow))
  );

  let status = 200;
  const combinedResult: Record<string, { ok: boolean; status: number }> = {};
  MODE_LIST.forEach((mode, i) => {
    combinedResult[mode.id] = { ok: results[i].ok, status: results[i].status };
    if (!results[i].ok) {
      status = 500;
      console.error(`Reset failed for ${mode.id}:`, results[i].status);
    }
  });

  console.log("combined reset result:", combinedResult);

  return NextResponse.json(combinedResult, { status: status });
}
