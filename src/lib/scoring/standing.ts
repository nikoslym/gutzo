import type { GameType } from "@/lib/challenges/types";

/** Daily score is the mean of three 0–100 rounds. */
export const DAILY_SCORE_MAX = 100;

/**
 * Typical round score for a finished player, by mechanic.
 * Tuned so denser/trickier boards sit a little lower.
 */
const TYPE_EXPECTED: Record<GameType, number> = {
  numerical: 58,
  percentage: 62,
  quantity: 55,
  which_side: 52,
  visual_memory: 46,
  time: 50,
  spatial: 54,
  predict: 42,
  size: 56,
};

export type DistributionParams = {
  mean: number;
  std: number;
};

export type ScoreStanding = {
  params: DistributionParams;
  /** 1–99: share of today's curve below this score. */
  betterThanPercent: number;
  curve: { score: number; density: number }[];
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededUnit(seed: number, salt: number): number {
  let state = (seed ^ Math.imul(salt, 0x9e3779b9)) >>> 0;
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  return state / 0x100000000;
}

function erf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;
  const t = 1 / (1 + p * ax);
  const y = 1 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-ax * ax);
  return sign * y;
}

export function normalPdf(x: number, mean: number, std: number): number {
  const s = Math.max(std, 1e-6);
  const z = (x - mean) / s;
  return Math.exp(-0.5 * z * z) / (s * Math.sqrt(2 * Math.PI));
}

export function normalCdf(x: number, mean: number, std: number): number {
  const s = Math.max(std, 1e-6);
  return 0.5 * (1 + erf((x - mean) / (s * Math.SQRT2)));
}

/** Expected daily mean from the three mechanics, with a tiny day-stable jitter. */
export function estimateDayMean(types: readonly GameType[], dateKey: string): number {
  const base = types.reduce((sum, type) => sum + TYPE_EXPECTED[type], 0) / Math.max(types.length, 1);
  const seed = hashString(`gutzo:mean:${dateKey}`);
  const jitter = (seededUnit(seed, 1) - 0.5) * 8;
  return clamp(base + jitter, 35, 75);
}

export function estimateDayStd(types: readonly GameType[], dateKey: string): number {
  const binary = types.filter((type) =>
    type === "which_side" || type === "visual_memory" || type === "predict",
  ).length;
  const seed = hashString(`gutzo:std:${dateKey}`);
  const jitter = (seededUnit(seed, 2) - 0.5) * 4;
  return clamp(16 + binary * 3 + jitter, 14, 28);
}

export function buildDayDistribution(
  types: readonly GameType[],
  dateKey: string,
): DistributionParams {
  return {
    mean: estimateDayMean(types, dateKey),
    std: estimateDayStd(types, dateKey),
  };
}

export function betterThanPercent(score: number, params: DistributionParams): number {
  const raw = normalCdf(score - 0.5, params.mean, params.std) * 100;
  return Math.round(clamp(raw, 1, 99));
}

export function curvePoints(
  params: DistributionParams,
  steps = 48,
): { score: number; density: number }[] {
  const pts: { score: number; density: number }[] = [];
  let peak = 0;
  for (let i = 0; i <= steps; i += 1) {
    const score = (DAILY_SCORE_MAX * i) / steps;
    const density = normalPdf(score, params.mean, params.std);
    peak = Math.max(peak, density);
    pts.push({ score, density });
  }
  if (peak <= 0) return pts.map((point) => ({ ...point, density: 0 }));
  return pts.map((point) => ({ score: point.score, density: point.density / peak }));
}

export function standingForScore(
  score: number,
  types: readonly GameType[],
  dateKey: string,
): ScoreStanding {
  const params = buildDayDistribution(types, dateKey);
  return {
    params,
    betterThanPercent: betterThanPercent(score, params),
    curve: curvePoints(params),
  };
}
