import type { PublicChallenge } from "@/lib/challenges/types";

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
