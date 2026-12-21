import type { GameType } from "@/lib/challenges/types";

export type StoredRound = {
  type: GameType;
  score: number;
  challengeId: string;
};

/** One completed daily run (first play of that Athens date). */
export type DaySummary = {
  dateKey: string;
  total: number;
  rounds: StoredRound[];
  completedAt: string;
};

/** A single practice quiz, used for per-type averages. */
export type PracticeRound = {
  type: GameType;
  score: number;
  challengeId: string;
  at: string;
};

export type TypeStats = {
  type: GameType;
  plays: number;
  average: number;
  best: number;
};

export type PlayerStats = {
  daysPlayed: number;
  personalBest: number;
  averageDaily: number;
  currentStreak: number;
  longestStreak: number;
  perfectRounds: number;
  roundsPlayed: number;
  practiceRounds: number;
  lastSevenAverage: number | null;
  byType: TypeStats[];
};
