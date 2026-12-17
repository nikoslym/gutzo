import type { Keyframe, PredictBin } from "@/lib/challenges/types";

export const PREDICT = {
  x0: 36,
  y0: 176,
  vx: 210,
  vy: -280,
  gravity: 560,
  ground: 200,
  pause: 0.4,
  step: 0.05,
  width: 320,
  height: 220,
} as const;

export const PREDICT_BINS: PredictBin[] = [
  { id: "left", label: "Left", x1: 0, x2: 120 },
  { id: "center", label: "Center", x1: 120, x2: 220 },
  { id: "right", label: "Right", x1: 220, x2: 320 },
];

function roundTo(value: number, places: number): number {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

export function ballAt(t: number): Keyframe {
  const x = PREDICT.x0 + PREDICT.vx * t;
  const y = PREDICT.y0 + PREDICT.vy * t + 0.5 * PREDICT.gravity * t * t;
  return { t: roundTo(t, 3), x: roundTo(x, 2), y: roundTo(y, 2) };
}

export function landingTime(): number {
  const a = 0.5 * PREDICT.gravity;
  const b = PREDICT.vy;
  const c = PREDICT.y0 - PREDICT.ground;
  const discriminant = b * b - 4 * a * c;
  const root = Math.sqrt(discriminant);
  const first = (-b + root) / (2 * a);
  const second = (-b - root) / (2 * a);
  return Math.max(first, second);
}

export function sampleFrames(start: number, end: number): Keyframe[] {
  const count = Math.max(1, Math.round((end - start) / PREDICT.step));
  const frames: Keyframe[] = [];
  for (let index = 0; index <= count; index += 1) {
    const t = start + ((end - start) * index) / count;
    frames.push(ballAt(t));
  }
  return frames;
}

export function binForX(x: number): PredictBin {
  const found = PREDICT_BINS.find((bin, index) => {
    const last = index === PREDICT_BINS.length - 1;
    return x >= bin.x1 && (last ? x <= bin.x2 : x < bin.x2);
  });
  return found ?? PREDICT_BINS[PREDICT_BINS.length - 1];
}

export function landingBin(): PredictBin {
  return binForX(ballAt(landingTime()).x);
}
