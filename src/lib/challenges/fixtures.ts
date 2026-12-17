import "server-only";

import { landingBin, PREDICT, PREDICT_BINS, sampleFrames } from "@/lib/challenges/physics";
import type {
  GameType,
  PublicChallenge,
  PublicInteraction,
  ScoringConfig,
  SecretAnswer,
  TimerConfig,
} from "@/lib/challenges/types";
import type { SceneSpec } from "@/lib/scenes/render";

const BLUE = "#2f6fed";
const RED = "#ef5d3a";
const YELLOW = "#e6b325";
const GREEN = "#2f6f4e";

export type Fixture = {
  id: string;
  version: number;
  type: GameType;
  title: string;
  prompt: string;
  unit?: string;
  timer: TimerConfig;
  interaction: PublicInteraction;
  scoring: ScoringConfig;
  fact: string;
  answer: SecretAnswer;
  scene?: SceneSpec;
  sceneAlt?: string;
};

const landing = landingBin();

const predictInteraction: PublicInteraction = {
  kind: "predict",
  choices: PREDICT_BINS.map((bin) => ({ id: bin.id, label: bin.label })),
  bins: PREDICT_BINS,
  keyframes: [],
  width: PREDICT.width,
  height: PREDICT.height,
  ground: PREDICT.ground,
  peg: { x: PREDICT.pegX, y: PREDICT.pegY, r: PREDICT.pegR },
};

export const FIXTURES: readonly Fixture[] = [
  {
    id: "numerical-mariana",
    version: 1,
    type: "numerical",
    title: "Numerical estimation",
    prompt: "How deep is the Mariana Trench?",
    unit: "metres",
    timer: { answerMs: 12_000 },
    interaction: { kind: "slider", min: 0, max: 25_000, step: 50 },
    scoring: { method: "relative", floor: 1_000, tolerance: 100 },
    answer: { kind: "number", value: 10_935, display: "10,935 metres" },
    fact: "Challenger Deep, the deepest known point in the Mariana Trench, is about 10,935 metres down.",
  },
  {
    id: "percentage-ocean",
    version: 1,
    type: "percentage",
    title: "Percentage estimation",
    prompt: "What percentage of Earth's surface is covered by water?",
    timer: { answerMs: 10_000 },
    interaction: { kind: "percent" },
    scoring: { method: "absolute_tolerance", tolerance: 25 },
    answer: { kind: "number", value: 71, display: "71%" },
    fact: "Water covers about 71% of Earth's surface, and almost all of that water is ocean.",
  },
  {
    id: "quantity-dots",
    version: 1,
    type: "quantity",
    title: "Quantity estimation",
    prompt: "How many dots appeared?",
    unit: "dots",
    timer: { exposureMs: 4_000, answerMs: 8_000 },
    interaction: { kind: "quantity", min: 0, max: 80, step: 1 },
    scoring: { method: "log_proportional", L: 1.1 },
    answer: { kind: "number", value: 28, display: "28 dots" },
    fact: "There were 28 dots. Clusters are usually easier to estimate than counting one by one.",
    scene: { kind: "dots", seed: 7, count: 28 },
    sceneAlt: "A scattered field of dots",
  },
  {
    id: "which-side-dots",
    version: 1,
    type: "which_side",
    title: "Which side has more?",
    prompt: "Which side has more dots?",
    timer: { answerMs: 7_000 },
    interaction: {
      kind: "choice",
      choices: [
        { id: "left", label: "Left" },
        { id: "right", label: "Right" },
      ],
    },
    scoring: { method: "binary" },
    answer: { kind: "choice", id: "left", display: "Left" },
    fact: "The left group had 18 dots and the right group had 14.",
    scene: { kind: "sides", seed: 3, left: 18, right: 14 },
    sceneAlt: "Two groups of dots",
  },
  {
    id: "visual-memory-colors",
    version: 1,
    type: "visual_memory",
    title: "Visual memory",
    prompt: "Which color appeared most often?",
    timer: { exposureMs: 4_000, answerMs: 8_000 },
    interaction: {
      kind: "choice",
      choices: [
        { id: "blue", label: "Blue" },
        { id: "red", label: "Red" },
        { id: "yellow", label: "Yellow" },
        { id: "green", label: "Green" },
      ],
    },
    scoring: { method: "binary" },
    answer: { kind: "choice", id: "blue", display: "Blue" },
    fact: "Blue appeared five times, ahead of red, yellow, and green.",
    scene: {
      kind: "memory",
      shapes: [
        { shape: "circle", color: BLUE, x: 48, y: 48, size: 18 },
        { shape: "square", color: BLUE, x: 110, y: 64, size: 16 },
        { shape: "circle", color: RED, x: 180, y: 46, size: 14 },
        { shape: "circle", color: YELLOW, x: 250, y: 70, size: 18 },
        { shape: "square", color: BLUE, x: 310, y: 48, size: 14 },
        { shape: "circle", color: GREEN, x: 70, y: 130, size: 16 },
        { shape: "square", color: RED, x: 140, y: 150, size: 18 },
        { shape: "circle", color: BLUE, x: 210, y: 128, size: 20 },
        { shape: "square", color: YELLOW, x: 280, y: 150, size: 15 },
        { shape: "circle", color: RED, x: 330, y: 120, size: 12 },
        { shape: "square", color: BLUE, x: 46, y: 188, size: 12 },
      ],
    },
    sceneAlt: "A brief arrangement of colored shapes",
  },
  {
    id: "time-crossing",
    version: 1,
    type: "time",
    title: "Time estimation",
    prompt: "How long did the dot take to cross?",
    unit: "seconds",
    timer: { exposureMs: 5_200, answerMs: 8_000 },
    interaction: { kind: "duration", min: 0, max: 12, step: 0.1 },
    scoring: { method: "relative", floor: 1, tolerance: 0.25 },
    answer: { kind: "number", value: 4.2, display: "4.2 seconds" },
    fact: "The dot took 4.2 seconds to cross the track.",
    scene: { kind: "time", durationMs: 4_200 },
    sceneAlt: "A dot crossing a track",
  },
  {
    id: "spatial-posts",
    version: 1,
    type: "spatial",
    title: "Spatial estimation",
    prompt: "How far apart are the two posts? The green rail is 10 metres.",
    unit: "metres",
    timer: { answerMs: 12_000 },
    interaction: { kind: "distance", min: 0, max: 40, step: 0.5 },
    scoring: { method: "relative", floor: 2, tolerance: 0.5 },
    answer: { kind: "number", value: 16.5, display: "16.5 metres" },
    fact: "The posts are 16.5 metres apart. The green rail is the 10-metre reference.",
    scene: { kind: "spatial", leftX: 56, rightX: 320, railX1: 40, railX2: 200, railMeters: 10 },
    sceneAlt: "Two posts beside a 10 metre rail",
  },
  {
    id: "predict-ball",
    version: 2,
    type: "predict",
    title: "Predict the outcome",
    prompt: "The ball is heading for the peg. Where will it land?",
    timer: { exposureMs: 1_400, answerMs: 7_000 },
    interaction: predictInteraction,
    scoring: { method: "binary" },
    answer: {
      kind: "choice",
      id: landing.id,
      display: `The ${landing.label.toLowerCase()} pocket`,
    },
    fact: "The peg kicks the ball off the straight arc and into the left pocket. Every player sees the same flight.",
  },
  {
    id: "size-whale-car",
    version: 1,
    type: "size",
    title: "Size estimation",
    prompt: "A blue whale is 30 metres long. Resize the car to its real length beside the whale.",
    timer: { answerMs: 12_000 },
    interaction: {
      kind: "size",
      referenceLabel: "blue whale",
      referenceLength: 30,
      referenceUnit: "metres",
      minPercent: 4,
      maxPercent: 70,
    },
    scoring: { method: "ratio", floor: 0.05, tolerance: 0.02 },
    answer: {
      kind: "ratio",
      targetLength: 4.5,
      referenceLength: 30,
      display: "15% of the whale (4.5 metres)",
    },
    fact: "A typical car is about 4.5 metres long. Beside a 30-metre blue whale, that is 15% of its length.",
  },
];

const FIXTURE_BY_ID = new Map(FIXTURES.map((fixture) => [fixture.id, fixture]));

export const SAMPLE_DAY_IDS = ["numerical-mariana", "quantity-dots", "size-whale-car"] as const;

export function getFixture(id: string): Fixture | undefined {
  return FIXTURE_BY_ID.get(id);
}

export function listFixtures(): readonly Fixture[] {
  return FIXTURES;
}

export function challengeIdForType(type: string): string | null {
  const fixture = FIXTURES.find((item) => item.type === type);
  return fixture?.id ?? null;
}

export function toPublic(fixture: Fixture): PublicChallenge {
  const interaction =
    fixture.interaction.kind === "predict"
      ? { ...fixture.interaction, keyframes: sampleFrames(0, PREDICT.pause) }
      : fixture.interaction;

  return {
    id: fixture.id,
    version: fixture.version,
    type: fixture.type,
    title: fixture.title,
    prompt: fixture.prompt,
    unit: fixture.unit,
    timer: fixture.timer,
    interaction,
    sceneUrl: fixture.scene
      ? `/api/challenges/${fixture.id}/scene?v=${fixture.version}`
      : undefined,
    sceneAlt: fixture.sceneAlt,
  };
}

export function listPublicChallenges(): PublicChallenge[] {
  return FIXTURES.map(toPublic);
}
