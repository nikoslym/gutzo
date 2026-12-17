import type { Keyframe, PredictBin } from "@/lib/challenges/types";

export const PREDICT = {
  x0: 28,
  y0: 36,
  vx: 190,
  vy: -10,
  gravity: 420,
  ground: 200,
  radius: 10,
  pegX: 180,
  pegY: 130,
  pegR: 16,
  pause: 0.49,
  step: 0.05,
  width: 320,
  height: 220,
} as const;

export const PREDICT_BINS: PredictBin[] = [
  { id: "left", label: "Left", x1: 0, x2: 120 },
  { id: "center", label: "Center", x1: 120, x2: 220 },
  { id: "right", label: "Right", x1: 220, x2: 320 },
];

const STEP = 1 / 240;

type Sim = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  landed: boolean;
};

function roundTo(value: number, places: number): number {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

function advance(sim: Sim, dt: number): void {
  if (sim.landed) return;
  sim.vy += PREDICT.gravity * dt;
  sim.x += sim.vx * dt;
  sim.y += sim.vy * dt;
  sim.t += dt;

  const dx = sim.x - PREDICT.pegX;
  const dy = sim.y - PREDICT.pegY;
  const dist = Math.hypot(dx, dy);
  const min = PREDICT.pegR + PREDICT.radius;
  if (dist > 0 && dist < min) {
    const nx = dx / dist;
    const ny = dy / dist;
    sim.x += nx * (min - dist);
    sim.y += ny * (min - dist);
    const intoPeg = sim.vx * nx + sim.vy * ny;
    if (intoPeg < 0) {
      sim.vx -= 2 * intoPeg * nx;
      sim.vy -= 2 * intoPeg * ny;
    }
  }

  if (sim.y >= PREDICT.ground) {
    sim.y = PREDICT.ground;
    sim.landed = true;
  }
}

function simulate(until: number): Sim {
  const sim: Sim = {
    x: PREDICT.x0,
    y: PREDICT.y0,
    vx: PREDICT.vx,
    vy: PREDICT.vy,
    t: 0,
    landed: false,
  };
  while (sim.t < until - 1e-9 && !sim.landed) {
    advance(sim, Math.min(STEP, until - sim.t));
  }
  return sim;
}

export function ballAt(t: number): Keyframe {
  const sim = simulate(Math.max(0, t));
  return { t: roundTo(sim.t, 3), x: roundTo(sim.x, 2), y: roundTo(sim.y, 2) };
}

export function landingTime(): number {
  const sim = simulate(8);
  return sim.t;
}

export function sampleFrames(start: number, end: number): Keyframe[] {
  const count = Math.max(1, Math.round((end - start) / PREDICT.step));
  const frames: Keyframe[] = [];
  for (let index = 0; index <= count; index += 1) {
    const t = start + ((end - start) * index) / count;
    frames.push(ballAt(Math.min(t, end)));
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

export function gapToPeg(frame: Keyframe): number {
  return Math.hypot(frame.x - PREDICT.pegX, frame.y - PREDICT.pegY) - (PREDICT.pegR + PREDICT.radius);
}
