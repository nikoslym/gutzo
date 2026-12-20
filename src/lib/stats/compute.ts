import { GAME_TYPES, type GameType } from "@/lib/challenges/types";
import {
  athensDateKey,
  longestStreakFromKeys,
  previousDateKey,
  streakFromKeys,
} from "@/lib/stats/dates";
import {
  loadHistory,
  loadPersonalBest,
  loadPracticeRounds,
  loadStreak,
} from "@/lib/stats/storage";
import type { PlayerStats, PracticeRound, StoredRound, TypeStats } from "@/lib/stats/types";

function pushRound(
  buckets: Map<GameType, number[]>,
  type: GameType,
  score: number,
): void {
  const list = buckets.get(type) ?? [];
  list.push(score);
  buckets.set(type, list);
}

function typeStatsFrom(buckets: Map<GameType, number[]>): TypeStats[] {
  return GAME_TYPES.map((type) => {
    const scores = buckets.get(type) ?? [];
    if (scores.length === 0) {
      return { type, plays: 0, average: 0, best: 0 };
    }
    const sum = scores.reduce((a, b) => a + b, 0);
    return {
      type,
      plays: scores.length,
      average: Math.round(sum / scores.length),
      best: Math.max(...scores),
    };
  }).filter((row) => row.plays > 0);
}

export function computePlayerStats(
  todayKey: string = athensDateKey(),
): PlayerStats {
  const history = loadHistory();
  const days = Object.values(history);
  const keys = Object.keys(history);
  const practice = loadPracticeRounds();

  const buckets = new Map<GameType, number[]>();
  let perfectRounds = 0;
  let roundsPlayed = 0;
  let scoreSum = 0;

  for (const day of days) {
    scoreSum += day.total;
    for (const round of day.rounds as StoredRound[]) {
      roundsPlayed += 1;
      pushRound(buckets, round.type, round.score);
      if (round.score >= 100) perfectRounds += 1;
    }
  }

  for (const round of practice as PracticeRound[]) {
    roundsPlayed += 1;
    pushRound(buckets, round.type, round.score);
    if (round.score >= 100) perfectRounds += 1;
  }

  const daysPlayed = days.length;
  const storedStreak = loadStreak();
  const fromHistory = streakFromKeys(keys, todayKey);
  const currentStreak = Math.max(storedStreak, fromHistory);
  const longestStreak = Math.max(currentStreak, longestStreakFromKeys(keys));

  // Average of the last up to 7 completed daily totals ending at today/yesterday.
  let lastSevenAverage: number | null = null;
  if (daysPlayed > 0) {
    const recent: number[] = [];
    let cursor = history[todayKey] ? todayKey : previousDateKey(todayKey);
    for (let i = 0; i < 7; i += 1) {
      const day = history[cursor];
      if (day) recent.push(day.total);
      cursor = previousDateKey(cursor);
    }
    if (recent.length > 0) {
      lastSevenAverage = Math.round(recent.reduce((a, b) => a + b, 0) / recent.length);
    }
  }

  return {
    daysPlayed,
    personalBest: loadPersonalBest(),
    averageDaily: daysPlayed > 0 ? Math.round(scoreSum / daysPlayed) : 0,
    currentStreak,
    longestStreak,
    perfectRounds,
    roundsPlayed,
    practiceRounds: practice.length,
    lastSevenAverage,
    byType: typeStatsFrom(buckets),
  };
}
