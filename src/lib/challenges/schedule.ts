import "server-only";

/** First day of the curated ten-day run, in Europe/Athens. */
export const SCHEDULE_START = "2026-12-17";

/** Quizzes in a daily run. */
export const DAILY_ROUNDS = 5;

/**
 * Ten days × five rounds. Each day mixes five different mechanics.
 * Adjacent days share at most two types (nine mechanics cannot give
 * two disjoint five-quiz days).
 * Each entry is a fixture id from the challenge bank.
 */
export const DAY_LINEUPS = [
  ["numerical-mariana", "quantity-dots", "size-whale-car", "percentage-ocean", "time-practice"],
  ["which-side-sparse", "percentage-nitrogen", "time-quick", "visual-memory-colors", "spatial-posts"],
  ["spatial-shelves", "visual-memory-flash", "predict-two-pegs", "quantity-cluster", "size-whale-bus"],
  ["quantity-clumps", "numerical-bones", "percentage-freshwater", "which-side-dots", "predict-ball"],
  ["time-slow", "which-side-big-dots", "spatial-map-pins", "numerical-everest", "visual-memory-red"],
  [
    "visual-memory-shapes",
    "quantity-red-only",
    "numerical-burj",
    "predict-five-pockets",
    "size-pitch-bus",
  ],
  [
    "percentage-antarctica-ice",
    "predict-wall",
    "size-giraffe-person",
    "practice-time-steady-a",
    "which-side-crowd",
  ],
  ["which-side-three", "time-crossing", "visual-memory-shades", "quantity-scatter", "spatial-close"],
  [
    "spatial-perspective",
    "percentage-left-handed",
    "quantity-grid",
    "numerical-moon",
    "size-tower-statue",
  ],
  ["numerical-pyramid", "which-side-packed", "time-medium", "spatial-high-rail", "predict-lob"],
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

export type PracticeCatalogEntry = {
  id: string;
  source: "practice";
};

/**
 * Practice bank only. Daily quizzes stay unique and never appear here.
 * Pass the practice ids from listPracticeIds() so schedule stays free of the fixture module.
 */
export function practiceCatalog(practiceIds: readonly string[]): PracticeCatalogEntry[] {
  return practiceIds.map((id) => ({ id, source: "practice" as const }));
}

/**
 * Three practice quizzes with different mechanics when the pool allows.
 */
export function pickPracticeSet(
  practiceIds: readonly string[],
  random: () => number = Math.random,
  typeForId: (id: string) => string | undefined,
): string[] {
  const catalog = practiceCatalog(practiceIds);
  const byType = new Map<string, string[]>();
  for (const entry of catalog) {
    const type = typeForId(entry.id);
    if (!type) continue;
    const list = byType.get(type) ?? [];
    list.push(entry.id);
    byType.set(type, list);
  }
  const types = [...byType.keys()];
  for (let i = types.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [types[i], types[j]] = [types[j]!, types[i]!];
  }
  const picked: string[] = [];
  for (const type of types) {
    if (picked.length >= 3) break;
    const options = byType.get(type) ?? [];
    if (options.length === 0) continue;
    const id = options[Math.floor(random() * options.length)]!;
    picked.push(id);
  }
  if (picked.length < 3) {
    const remaining = catalog.map((entry) => entry.id).filter((id) => !picked.includes(id));
    while (picked.length < 3 && remaining.length > 0) {
      const index = Math.floor(random() * remaining.length);
      picked.push(remaining.splice(index, 1)[0]!);
    }
  }
  return picked.slice(0, 3);
}
