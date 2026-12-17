import type { PlayerAnswer, ScoringConfig } from "@/lib/challenges/types";

export function roundScore(raw: number): number {
  if (!Number.isFinite(raw)) return 0;
  return Math.min(100, Math.max(0, Math.round(raw)));
}

export function scoreRelative(
  guess: number,
  answer: number,
  config: { floor: number; tolerance?: number; exponent?: number },
): number {
  if (!Number.isFinite(guess) || !Number.isFinite(answer) || !Number.isFinite(config.floor)) {
    return 0;
  }
  const diff = Math.abs(guess - answer);
  if (config.tolerance !== undefined && diff <= config.tolerance) return 100;
  const scale = Math.max(Math.abs(answer), config.floor);
  if (scale === 0) return diff === 0 ? 100 : 0;
  const exponent = config.exponent ?? 1;
  const ratio = diff / scale;
  const penalized = Math.pow(ratio, exponent);
  return roundScore(100 * Math.max(0, 1 - penalized));
}

export function scoreLogProportional(guess: number, answer: number, L: number): number {
  if (!Number.isFinite(guess) || !Number.isFinite(answer) || !Number.isFinite(L) || L <= 0) {
    return 0;
  }
  if (guess <= -1 || answer <= -1) return 0;
  const error = Math.abs(Math.log((guess + 1) / (answer + 1)));
  return roundScore(100 * Math.max(0, 1 - error / L));
}

export function scoreAbsoluteTolerance(
  guess: number,
  answer: number,
  tolerance: number,
): number {
  if (
    !Number.isFinite(guess) ||
    !Number.isFinite(answer) ||
    !Number.isFinite(tolerance) ||
    tolerance <= 0
  ) {
    return 0;
  }
  const diff = Math.abs(guess - answer);
  return roundScore(100 * Math.max(0, 1 - diff / tolerance));
}

export function scoreBinary(guessId: string | null, correctId: string): number {
  if (guessId === null || guessId.length === 0) return 0;
  return guessId === correctId ? 100 : 0;
}

export type CorrectValue =
  | { kind: "number"; value: number }
  | { kind: "choice"; id: string }
  | { kind: "ratio"; ratio: number };

function guessNumber(submission: PlayerAnswer): number | null {
  if (submission.kind === "number") return submission.value;
  if (submission.kind === "duration") return submission.seconds;
  if (submission.kind === "tap") return submission.elapsedMs / 1000;
  if (submission.kind === "ratio") return submission.ratio;
  return null;
}

export function officialScore(
  scoring: ScoringConfig,
  correct: CorrectValue,
  submission: PlayerAnswer,
): { score: number; delta?: number } {
  if (submission.kind === "unanswered") return { score: 0 };

  if (scoring.method === "binary" || correct.kind === "choice") {
    const guessId = submission.kind === "choice" ? submission.id : null;
    const correctId = correct.kind === "choice" ? correct.id : "";
    return { score: scoreBinary(guessId, correctId) };
  }

  const guess = guessNumber(submission);
  if (guess === null || !Number.isFinite(guess)) return { score: 0 };

  const answer = correct.kind === "ratio" ? correct.ratio : correct.value;
  const delta = Math.round((guess - answer) * 1e6) / 1e6;

  if (scoring.method === "relative" || scoring.method === "ratio") {
    return {
      score: scoreRelative(guess, answer, {
        floor: scoring.floor ?? 0,
        tolerance: scoring.tolerance,
        exponent: scoring.exponent,
      }),
      delta,
    };
  }

  if (scoring.method === "log_proportional") {
    return { score: scoreLogProportional(guess, answer, scoring.L), delta };
  }

  return {
    score: scoreAbsoluteTolerance(guess, answer, scoring.tolerance),
    delta,
  };
}

export function dailyScore(scores: readonly [number, number, number]): number {
  for (const score of scores) {
    if (!Number.isFinite(score)) {
      throw new Error("Daily score needs three finite round scores");
    }
  }
  return Math.round((scores[0] + scores[1] + scores[2]) / 3);
}
