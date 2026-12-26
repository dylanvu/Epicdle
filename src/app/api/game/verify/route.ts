import { NextRequest, NextResponse } from "next/server";
import { GameMode, MODE_LIST } from "@/config/modes";
import {
  verifyTomorrowData,
  createVerificationLog,
  logVerification,
  ModeCheckResult,
  RecoveryResult,
} from "@/app/api/common/reset/verifyAndRecover";
import { performReset } from "@/app/api/common/reset/resetAPI";
import { getYearMonthDay } from "@/util/time";

async function recoverMode(
  req: NextRequest,
  mode: GameMode,
  check: ModeCheckResult,
  tomorrow: Date
): Promise<RecoveryResult> {
  if (check.allGood) {
    console.log(`[VERIFY] ${mode.id} data already exists, no recovery needed`);
    return { success: true };
  }
  console.log(`[VERIFY] Recovering ${mode.id}...`);
  try {
    const resetResult = await performReset(req, mode, tomorrow, "recovery");
    if (!resetResult.ok) {
      console.error(`[VERIFY] ${mode.id} recovery failed`);
      return { success: false, error: "Reset returned non-OK status" };
    }
    const { executionId } = await resetResult.json();
    console.log(`[VERIFY] ${mode.id} recovery successful:`, executionId);
    return { success: true, executionId };
  } catch (error) {
    console.error(`[VERIFY] ${mode.id} recovery error:`, error);
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}

export async function GET(req: NextRequest) {
  const startTime = Date.now();

  // Security: only allow Vercel cron to access this endpoint
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("Unauthorized", {
      status: 401,
    });
  }

  console.log("[VERIFY] Starting verification check...");

  // Calculate tomorrow's date
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const targetDateKey = getYearMonthDay(tomorrow);

  console.log(`[VERIFY] Target date: ${targetDateKey}`);

  const verificationResult = await verifyTomorrowData(MODE_LIST);

  // Create verification log (will add totalDurationMs at the end)
  const verificationLogPartial = createVerificationLog(
    targetDateKey,
    verificationResult
  );

  // If recovery is needed, attempt to regenerate missing data
  if (verificationResult.recoveryNeeded) {
    console.log("[VERIFY] Recovery needed! Attempting to regenerate...");
    verificationLogPartial.recoveryAttempted = true;

    const results = await Promise.all(
      MODE_LIST.map((mode) => recoverMode(req, mode, verificationResult.checks[mode.id], tomorrow))
    );
    verificationLogPartial.recoveryResults = Object.fromEntries(
      MODE_LIST.map((mode, i) => [mode.id, results[i]])
    );
  } else {
    console.log("[VERIFY] All data present, no recovery needed");
  }

  // Calculate total duration and create complete log
  const verificationLog = {
    ...verificationLogPartial,
    totalDurationMs: Date.now() - startTime,
  };
  await logVerification(verificationLog);

  // Return results
  return NextResponse.json(
    {
      targetDate: targetDateKey,
      checks: verificationLog.checks,
      recoveryNeeded: verificationLog.recoveryNeeded,
      recoveryAttempted: verificationLog.recoveryAttempted,
      recoveryResults: verificationLog.recoveryResults,
      totalDurationMs: verificationLog.totalDurationMs,
    },
    { status: 200 }
  );
}
