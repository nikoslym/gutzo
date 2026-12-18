import type { Keyframe, PredictBin, PublicInteraction, ScoringConfig } from "@/lib/challenges/types";

export type Peg = { x: number; y: number; r: number };

/** Everything needed to replay one deterministic predict-the-outcome flight. */
export type PredictConfig = {
  x0: number;
  y0: number;
  vx: number;
  vy: number;
  gravity: number;
  ground: number;
  radius: number;
  pegs: Peg[];
  /** Side walls the ball bounces off. */
  walls?: boolean;
  /** Seconds of flight shown before the player answers. */
  pause: number;
  step: number;
  width: number;
  height: number;
  /** Optional visual sections; scoring uses the continuous landing x. */
  bins?: PredictBin[];
};

export const PREDICT_BINS: PredictBin[] = [
  { id: "left", label: "Left", x1: 0, x2: 120 },
  { id: "center", label: "Center", x1: 120, x2: 220 },
  { id: "right", label: "Right", x1: 220, x2: 320 },
];

export const PREDICT: PredictConfig = {
  x0: 28,
  y0: 36,
  vx: 190,
  vy: -10,
  gravity: 420,
  ground: 200,
  radius: 10,
  pegs: [{ x: 180, y: 130, r: 16 }],
  pause: 0.49,
  step: 0.05,
  width: 320,
  height: 220,
};

const STEP = 1 / 240;
const WALL_RESTITUTION = 0.85;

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

function advance(sim: Sim, dt: number, config: PredictConfig): void {
  if (sim.landed) return;
  sim.vy += config.gravity * dt;
  sim.x += sim.vx * dt;
  sim.y += sim.vy * dt;
  sim.t += dt;

  for (const peg of config.pegs) {
    const dx = sim.x - peg.x;
    const dy = sim.y - peg.y;
    const dist = Math.hypot(dx, dy);
    const min = peg.r + config.radius;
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
  }

  if (config.walls) {
    if (sim.x < config.radius && sim.vx < 0) {
      sim.x = config.radius;
      sim.vx = -sim.vx * WALL_RESTITUTION;
    } else if (sim.x > config.width - config.radius && sim.vx > 0) {
      sim.x = config.width - config.radius;
      sim.vx = -sim.vx * WALL_RESTITUTION;
    }
  }

  if (sim.y >= config.ground) {
    sim.y = config.ground;
    sim.landed = true;
  }
}

function simulate(until: number, config: PredictConfig): Sim {
  const sim: Sim = {
    x: config.x0,
    y: config.y0,
    vx: config.vx,
    vy: config.vy,
    t: 0,
    landed: false,
  };
  while (sim.t < until - 1e-9 && !sim.landed) {
    advance(sim, Math.min(STEP, until - sim.t), config);
  }
  return sim;
}

export function ballAt(t: number, config: PredictConfig = PREDICT): Keyframe {
  const sim = simulate(Math.max(0, t), config);
  return { t: roundTo(sim.t, 3), x: roundTo(sim.x, 2), y: roundTo(sim.y, 2) };
}

export function landingTime(config: PredictConfig = PREDICT): number {
  return simulate(8, config).t;
}

export function hasLanded(config: PredictConfig = PREDICT): boolean {
  return simulate(8, config).landed;
}

export function sampleFrames(start: number, end: number, config: PredictConfig = PREDICT): Keyframe[] {
  const count = Math.max(1, Math.round((end - start) / config.step));
  const frames: Keyframe[] = [];
  for (let index = 0; index <= count; index += 1) {
    const t = start + ((end - start) * index) / count;
    frames.push(ballAt(Math.min(t, end), config));
  }
  return frames;
}

export function binForX(x: number, config: PredictConfig = PREDICT): PredictBin {
  const bins = config.bins ?? PREDICT_BINS;
  const found = bins.find((bin, index) => {
    const last = index === bins.length - 1;
    return x >= bin.x1 && (last ? x <= bin.x2 : x < bin.x2);
  });
  return found ?? (x < bins[0]!.x1 ? bins[0]! : bins[bins.length - 1]!);
}

export function landingX(config: PredictConfig = PREDICT): number {
  return roundTo(ballAt(landingTime(config), config).x, 1);
}

export function landingBin(config: PredictConfig = PREDICT): PredictBin {
  return binForX(landingX(config), config);
}

/** Closest the ball gets to any peg surface at this frame. */
export function gapToPeg(frame: Keyframe, config: PredictConfig = PREDICT): number {
  return Math.min(
    ...config.pegs.map((peg) => Math.hypot(frame.x - peg.x, frame.y - peg.y) - (peg.r + config.radius)),
  );
}

/** First moment the ball touches a peg, a wall, or the ground. */
export function firstContactTime(config: PredictConfig): number {
  for (let t = 0; t < 8; t += 0.005) {
    const frame = ballAt(t, config);
    if (gapToPeg(frame, config) < 1) return t;
    if (config.walls && (frame.x < config.radius + 1 || frame.x > config.width - config.radius - 1)) return t;
    if (frame.y >= config.ground) return t;
  }
  return 8;
}

/** Stop the shown flight a beat before the first contact so the outcome stays hidden. */
export function withAutoPause(config: Omit<PredictConfig, "pause">): PredictConfig {
  const draft = { ...config, pause: 0 };
  return { ...draft, pause: Math.floor((firstContactTime(draft) - 0.14) * 100) / 100 };
}

/**
 * Continuous landing score: full marks within a few board units, then a soft falloff.
 * Tolerance is in the same units as board x (0…width).
 */
export function predictScoring(tolerance = 80): ScoringConfig {
  return { method: "absolute_tolerance", tolerance };
}

/** Board layout for the client; frames are filled in by toPublic. */
export function predictInteraction(config: PredictConfig): PublicInteraction {
  return {
    kind: "predict",
    keyframes: [],
    width: config.width,
    height: config.height,
    ground: config.ground,
    pegs: config.pegs,
    walls: config.walls,
    min: 0,
    max: config.width,
    step: 1,
  };
}

/** Where the ball would land if pegs and walls didn't exist — the naive guess. */
export function naiveLandingX(config: PredictConfig = PREDICT): number {
  return landingX({ ...config, pegs: [], walls: false });
}

/** @deprecated Prefer naiveLandingX — kept for older tests. */
export function naiveBin(config: PredictConfig = PREDICT): PredictBin {
  return binForX(naiveLandingX(config), config);
}
