import type { GameType } from "@/lib/challenges/types";
import { previousDateKey } from "@/lib/stats/dates";
import type { DaySummary, PracticeRound, StoredRound } from "@/lib/stats/types";

const HISTORY_KEY = "gutzo:history";
const STREAK_KEY = "gutzo:streak";
const LAST_PLAY_KEY = "gutzo:lastPlayDate";
const PB_KEY = "gutzo:personalBest";
const PRACTICE_KEY = "gutzo:practiceRounds";

function canUseStorage(): boolean {
  return typeof window !== "undefined";
}

export function loadHistory(): Record<string, DaySummary> {
  if (!canUseStorage()) return {};
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, DaySummary>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function loadPersonalBest(): number {
  if (!canUseStorage()) return 0;
  try {
    return Number(localStorage.getItem(PB_KEY) ?? "0") || 0;
  } catch {
    return 0;
  }
}

export function loadStreak(): number {
  if (!canUseStorage()) return 0;
  try {
    return Number(localStorage.getItem(STREAK_KEY) ?? "0") || 0;
  } catch {
    return 0;
  }
}

export function loadLastPlayDate(): string | null {
  if (!canUseStorage()) return null;
  try {
    return localStorage.getItem(LAST_PLAY_KEY);
  } catch {
    return null;
  }
}

export function loadPracticeRounds(): PracticeRound[] {
  if (!canUseStorage()) return [];
  try {
    const raw = localStorage.getItem(PRACTICE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PracticeRound[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Record the first daily finish for `dateKey`.
 * Replays and practice days do not overwrite history or the streak.
 */
export function saveDailyResult(input: {
  dateKey: string;
  total: number;
  rounds: StoredRound[];
  practice?: boolean;
}): { saved: boolean; personalBest: boolean; streak: number } {
  if (!canUseStorage() || input.practice) {
    return { saved: false, personalBest: false, streak: loadStreak() };
  }

  try {
    const history = loadHistory();
    if (history[input.dateKey]) {
      return { saved: false, personalBest: false, streak: loadStreak() };
    }

    let beatBest = false;
    const pb = loadPersonalBest();
    if (input.total > pb) {
      localStorage.setItem(PB_KEY, String(input.total));
      beatBest = true;
    }

    const last = localStorage.getItem(LAST_PLAY_KEY);
    let streak = Number(localStorage.getItem(STREAK_KEY) ?? "0") || 0;
    if (last !== input.dateKey) {
      const yesterday = previousDateKey(input.dateKey);
      streak = last === yesterday ? streak + 1 : 1;
      localStorage.setItem(STREAK_KEY, String(streak));
      localStorage.setItem(LAST_PLAY_KEY, input.dateKey);
    }

    history[input.dateKey] = {
      dateKey: input.dateKey,
      total: input.total,
      rounds: input.rounds,
      completedAt: new Date().toISOString(),
    };
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    return { saved: true, personalBest: beatBest, streak };
  } catch {
    return { saved: false, personalBest: false, streak: loadStreak() };
  }
}

/** Append one practice quiz for type averages (does not affect streak or daily PB). */
export function savePracticeRound(input: {
  type: GameType;
  score: number;
  challengeId: string;
}): void {
  if (!canUseStorage()) return;
  try {
    const rounds = loadPracticeRounds();
    rounds.push({
      type: input.type,
      score: input.score,
      challengeId: input.challengeId,
      at: new Date().toISOString(),
    });
    // Cap growth so private-mode / long use stays light.
    const trimmed = rounds.length > 500 ? rounds.slice(-500) : rounds;
    localStorage.setItem(PRACTICE_KEY, JSON.stringify(trimmed));
  } catch {
    /* private mode / blocked storage */
  }
}

/** Test helper: wipe all Gutzo progress keys. */
export function clearLocalStats(): void {
  if (!canUseStorage()) return;
  try {
    localStorage.removeItem(HISTORY_KEY);
    localStorage.removeItem(STREAK_KEY);
    localStorage.removeItem(LAST_PLAY_KEY);
    localStorage.removeItem(PB_KEY);
    localStorage.removeItem(PRACTICE_KEY);
  } catch {
    /* ignore */
  }
}
