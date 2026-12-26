import { GameMode } from "@/config/modes";
import { getGameDate } from "@/util/time";

export const LEGACY_DATE_REJECTED_MESSAGE =
  "Nice try! Legacy mode can only replay past days. But if this is unexpected behavior, please reach out!";

/**
 * Parses legacy mode's "YYYY-M-D" date.
 * Returns null unless it's between the mode's first day and yesterday
 * (tomorrow's answer already exists in the database once the nightly reset runs).
 */
export function parseLegacyDate(
  dateKey: string,
  mode: GameMode
): Date | null {
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(dateKey);
  if (!match) return null;

  const [year, month, day] = match.slice(1).map(Number);
  // noon UTC, so getDailyKey() doesn't roll it back a day for being before the reset hour
  const date = new Date(Date.UTC(year, month - 1, day, 12));

  const todaysGame = getGameDate(); // midnight UTC of today's game

  return date >= mode.startDate && date < todaysGame ? date : null;
}
