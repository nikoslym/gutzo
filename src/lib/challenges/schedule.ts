import "server-only";

/** First day of the curated ten-day run, in Europe/Athens. */
export const SCHEDULE_START = "2026-12-17";

/**
 * Ten days × three rounds. Adjacent days share no game types.
 * Each entry is a fixture id from the challenge bank.
 */
export const DAY_LINEUPS = [
  ["numerical-mariana", "quantity-dots", "size-whale-car"],
  ["which-side-sparse", "percentage-nitrogen", "time-quick"],
  ["spatial-wide", "visual-memory-red", "predict-ball"],
  ["quantity-cluster", "numerical-everest", "percentage-body-water"],
  ["time-slow", "which-side-crowd", "spatial-close"],
  ["visual-memory-yellow", "quantity-scatter", "numerical-eiffel"],
  ["percentage-land", "predict-ball", "size-whale-bus"],
  ["which-side-tight", "time-crossing", "visual-memory-colors"],
  ["spatial-posts", "percentage-ocean", "quantity-dense"],
  ["numerical-moon", "which-side-dots", "time-medium"],
] as const;

export type DayLineup = (typeof DAY_LINEUPS)[number];

export function athensDateKey(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Athens",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function utcNoonForAthensDate(key: string): number {
  const [year, month, day] = key.split("-").map(Number);
  return Date.UTC(year, month - 1, day, 10, 0, 0);
}

/** Zero-based index into DAY_LINEUPS, wrapping after the tenth day. */
export function dayIndexForDate(date: Date = new Date()): number {
  const today = athensDateKey(date);
  const start = utcNoonForAthensDate(SCHEDULE_START);
  const current = utcNoonForAthensDate(today);
  const diff = Math.floor((current - start) / 86_400_000);
  const length = DAY_LINEUPS.length;
  return ((diff % length) + length) % length;
}

export function lineupForDate(date: Date = new Date()): DayLineup {
  return DAY_LINEUPS[dayIndexForDate(date)];
}

export function challengeIdsForDate(date: Date = new Date()): readonly string[] {
  return lineupForDate(date);
}

/** 1-based day number for local testing (`?day=3` → the third lineup). */
export function challengeIdsForDayNumber(dayNumber: number): readonly string[] | null {
  if (!Number.isInteger(dayNumber) || dayNumber < 1 || dayNumber > DAY_LINEUPS.length) {
    return null;
  }
  return DAY_LINEUPS[dayNumber - 1];
}

/** Calendar key for a curated day number (1–10), used on the results screen. */
export function dateKeyForDayNumber(dayNumber: number): string | null {
  if (!Number.isInteger(dayNumber) || dayNumber < 1 || dayNumber > DAY_LINEUPS.length) {
    return null;
  }
  const start = utcNoonForAthensDate(SCHEDULE_START);
  const stamp = new Date(start + (dayNumber - 1) * 86_400_000);
  return stamp.toISOString().slice(0, 10);
}
