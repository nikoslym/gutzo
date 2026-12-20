import { GAME_TYPES, type GameType, type PublicChallenge } from "@/lib/challenges/types";
import type { TypeStats } from "@/lib/stats/types";

/** Shuffle a copy with Fisher–Yates. */
export function shuffleChallenges(
  challenges: readonly PublicChallenge[],
  random: () => number = Math.random,
): PublicChallenge[] {
  const next = [...challenges];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [next[i], next[j]] = [next[j]!, next[i]!];
  }
  return next;
}

/**
 * Next practice quiz from a shuffled deck.
 * Avoids repeating the same id back-to-back when the pool has more than one.
 */
export function takeNextChallenge(
  deck: PublicChallenge[],
  lastId: string | null,
  pool: readonly PublicChallenge[],
  random: () => number = Math.random,
): { challenge: PublicChallenge; deck: PublicChallenge[] } {
  const nextDeck = deck.length > 0 ? deck : shuffleChallenges(pool, random);
  if (nextDeck.length === 0) {
    throw new Error("Practice pool is empty");
  }
  if (lastId && nextDeck.length > 1 && nextDeck[0]?.id === lastId) {
    const swap = 1 + Math.floor(random() * (nextDeck.length - 1));
    [nextDeck[0], nextDeck[swap]] = [nextDeck[swap]!, nextDeck[0]!];
  }
  const challenge = nextDeck[0]!;
  return { challenge, deck: nextDeck.slice(1) };
}

export function sessionTotal(scores: readonly number[]): number {
  return scores.reduce((sum, score) => sum + score, 0);
}

export function sessionAverage(scores: readonly number[]): number {
  if (scores.length === 0) return 0;
  return Math.round(sessionTotal(scores) / scores.length);
}

export type SessionRound = {
  type: GameType;
  score: number;
};

export type SessionStats = {
  quizzes: number;
  total: number;
  average: number;
  best: number;
  perfectRounds: number;
  byType: TypeStats[];
};

/** Summarise one practice session for the end screen. */
export function computeSessionStats(rounds: readonly SessionRound[]): SessionStats {
  const scores = rounds.map((round) => round.score);
  const buckets = new Map<GameType, number[]>();
  for (const round of rounds) {
    const list = buckets.get(round.type) ?? [];
    list.push(round.score);
    buckets.set(round.type, list);
  }
  const byType = GAME_TYPES.map((type) => {
    const list = buckets.get(type) ?? [];
    if (list.length === 0) return null;
    const sum = list.reduce((a, b) => a + b, 0);
    return {
      type,
      plays: list.length,
      average: Math.round(sum / list.length),
      best: Math.max(...list),
    };
  }).filter((row): row is TypeStats => row !== null);

  return {
    quizzes: rounds.length,
    total: sessionTotal(scores),
    average: sessionAverage(scores),
    best: scores.length === 0 ? 0 : Math.max(...scores),
    perfectRounds: scores.filter((score) => score >= 100).length,
    byType,
  };
}
