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
  ["spatial-shelves", "visual-memory-flash", "predict-two-pegs"],
  ["quantity-clumps", "numerical-bones", "percentage-freshwater"],
  ["time-slow", "which-side-big-dots", "spatial-map-pins"],
  ["visual-memory-shapes", "quantity-red-only", "numerical-burj"],
  ["percentage-antarctica-ice", "predict-wall", "size-giraffe-person"],
  ["which-side-three", "time-crossing", "visual-memory-shades"],
  ["spatial-perspective", "percentage-left-handed", "quantity-grid"],
  ["numerical-pyramid", "which-side-packed", "time-medium"],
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

/** Quizzes that never appear in the daily run — practice bank only. */
export const PRACTICE_ONLY_IDS = [
  "numerical-nile",
  "numerical-everest",
  "numerical-eiffel",
  "numerical-moon",
  "numerical-sun",
  "numerical-sunlight-minutes",
  "numerical-heartbeats",
  "percentage-oxygen",
  "percentage-ocean",
  "percentage-body-water",
  "percentage-land",
  "percentage-brain-weight",
  "percentage-sleep",
  "quantity-practice",
  "quantity-cluster",
  "quantity-scatter",
  "quantity-dense",
  "quantity-rings",
  "quantity-mixed-shapes",
  "which-side-practice",
  "which-side-dots",
  "which-side-crowd",
  "which-side-tight",
  "which-side-mixed",
  "which-side-three-bias",
  "visual-memory-green",
  "visual-memory-colors",
  "visual-memory-red",
  "visual-memory-yellow",
  "visual-memory-circles-squares",
  "time-practice",
  "spatial-practice",
  "spatial-posts",
  "spatial-wide",
  "spatial-close",
  "spatial-high-rail",
  "spatial-desk",
  "predict-ball",
  "predict-five-pockets",
  "predict-lob",
  "size-whale-bus",
  "size-pitch-bus",
  "size-tower-statue",
  "size-car-whale",
] as const;

export type PracticeCatalogEntry = {
  id: string;
  source: "past" | "practice";
  /** Present when the quiz came from a past daily. */
  dateKey?: string;
  dayNumber?: number;
};

/** Past daily quizzes only — today's lineup stays out of practice. */
export function pastDailyEntries(date: Date = new Date()): PracticeCatalogEntry[] {
  const todayIndex = dayIndexForDate(date);
  const entries: PracticeCatalogEntry[] = [];
  const seen = new Set<string>();
  for (let day = 0; day < todayIndex; day += 1) {
    const dateKey = dateKeyForDayNumber(day + 1);
    for (const id of DAY_LINEUPS[day]) {
      if (seen.has(id)) continue;
      seen.add(id);
      entries.push({
        id,
        source: "past",
        dateKey: dateKey ?? undefined,
        dayNumber: day + 1,
      });
    }
  }
  return entries;
}

/** Past dailies plus practice-only quizzes. */
export function practiceCatalog(date: Date = new Date()): PracticeCatalogEntry[] {
  const past = pastDailyEntries(date);
  const seen = new Set(past.map((entry) => entry.id));
  const practiceOnly = PRACTICE_ONLY_IDS.filter((id) => !seen.has(id)).map((id) => ({
    id,
    source: "practice" as const,
  }));
  return [...past, ...practiceOnly];
}

/**
 * Three practice quizzes with different mechanics when the pool allows.
 * Prefers mixing past and practice-only ids.
 */
export function pickPracticeSet(
  date: Date = new Date(),
  random: () => number = Math.random,
  typeForId: (id: string) => string | undefined,
): string[] {
  const catalog = practiceCatalog(date);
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
