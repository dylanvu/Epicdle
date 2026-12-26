import { firestore } from "@/app/api/firebase";
import { S3 } from "@/app/api/cloudflare";
import { HeadObjectCommand, S3ServiceException } from "@aws-sdk/client-s3";
import { getYearMonthDay } from "@/util/time";
import { createSnippetKey } from "../util";
import { GameMode } from "@/config/modes";

export interface ModeCheckResult {
  firestoreExists: boolean;
  r2Exists: boolean;
  allGood: boolean;
}

interface VerificationResult {
  /** Keyed by mode id */
  checks: Record<string, ModeCheckResult>;
  recoveryNeeded: boolean;
}

export interface RecoveryResult {
  success: boolean;
  executionId?: string;
  error?: string;
}

/**
 * Check if tomorrow's data exists in both Firestore and R2 for a given mode
 */
async function checkModeData(
  targetDate: Date,
  databaseCollectionName: string
): Promise<ModeCheckResult> {
  const result: ModeCheckResult = {
    firestoreExists: false,
    r2Exists: false,
    allGood: false,
  };

  const dateKey = getYearMonthDay(targetDate);

  // Check Firestore
  try {
    const answersDocRef = firestore
      .collection(databaseCollectionName)
      .doc("answers")
      .collection("answers")
      .doc(dateKey);

    const snapshot = await answersDocRef.get();
    result.firestoreExists = snapshot.exists;

    if (result.firestoreExists) {
      console.log(
        `[VERIFY] Firestore document exists for ${databaseCollectionName}/${dateKey}`
      );
    } else {
      console.warn(
        `[VERIFY] Firestore document MISSING for ${databaseCollectionName}/${dateKey}`
      );
    }
  } catch (error) {
    console.error(
      `[VERIFY] Error checking Firestore for ${databaseCollectionName}:`,
      error
    );
    result.firestoreExists = false;
  }

  // Check R2
  try {
    const snippetKey = createSnippetKey(targetDate);
    await S3.send(
      new HeadObjectCommand({
        Bucket: databaseCollectionName,
        Key: snippetKey,
      })
    );
    result.r2Exists = true;
    console.log(
      `[VERIFY] R2 object exists for ${databaseCollectionName}/${snippetKey}`
    );
  } catch (error) {
    if (error instanceof S3ServiceException && (error.name === "NotFound" || error.$metadata.httpStatusCode === 404)) {
      console.warn(
        `[VERIFY] R2 object MISSING for ${databaseCollectionName}/${createSnippetKey(
          targetDate
        )}`
      );
      result.r2Exists = false;
    } else {
      console.error(
        `[VERIFY] Error checking R2 for ${databaseCollectionName}:`,
        error
      );
      result.r2Exists = false;
    }
  }

  result.allGood = result.firestoreExists && result.r2Exists;
  return result;
}

/**
 * Verify that tomorrow's data exists for every mode
 */
export async function verifyTomorrowData(modes: GameMode[]): Promise<VerificationResult> {
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);

  console.log(`[VERIFY] Checking data for tomorrow: ${getYearMonthDay(tomorrow)}`);

  const checks: Record<string, ModeCheckResult> = {};
  for (const mode of modes) {
    checks[mode.id] = await checkModeData(tomorrow, mode.collection);
  }

  return { checks, recoveryNeeded: Object.values(checks).some((check) => !check.allGood) };
}

interface VerificationLog {
  timestamp: Date;
  targetDate: string;
  checks: Record<string, ModeCheckResult>;
  recoveryNeeded: boolean;
  recoveryAttempted: boolean;
  recoveryResults?: Record<string, RecoveryResult>;
  totalDurationMs: number;
}

/**
 * Log verification results to Firestore
 */
export async function logVerification(log: VerificationLog): Promise<void> {
  try {
    const verificationId = log.timestamp.toISOString();
    await firestore
      .collection("cron-verifications")
      .doc(verificationId)
      .set({
        ...log,
        timestamp: log.timestamp,
      });
    console.log(`[VERIFY] Logged verification to cron-verifications/${verificationId}`);
  } catch (error) {
    console.error("[VERIFY] Failed to log verification (non-critical):", error);
  }
}

/**
 * Create a verification log object
 */
export function createVerificationLog(
  targetDate: string,
  checks: VerificationResult
): Omit<VerificationLog, "totalDurationMs"> {
  return {
    timestamp: new Date(),
    targetDate,
    checks: checks.checks,
    recoveryNeeded: checks.recoveryNeeded,
    recoveryAttempted: false,
  };
}
