import "server-only";

import { landingBin, PREDICT, PREDICT_BINS, sampleFrames } from "@/lib/challenges/physics";
import { DAY_LINEUPS } from "@/lib/challenges/schedule";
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

function spatialMetres(
  leftX: number,
  rightX: number,
  railX1: number,
  railX2: number,
  railMeters: number,
): number {
  return ((rightX - leftX) * railMeters) / (railX2 - railX1);
}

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
    id: "numerical-everest",
    version: 1,
    type: "numerical",
    title: "Numerical estimation",
    prompt: "How tall is Mount Everest?",
    unit: "metres",
    timer: { answerMs: 12_000 },
    interaction: { kind: "slider", min: 0, max: 12_000, step: 25 },
    scoring: { method: "relative", floor: 500, tolerance: 50 },
    answer: { kind: "number", value: 8_849, display: "8,849 metres" },
    fact: "Mount Everest stands 8,849 metres above sea level on the China–Nepal border.",
  },
  {
    id: "numerical-eiffel",
    version: 1,
    type: "numerical",
    title: "Numerical estimation",
    prompt: "How tall is the Eiffel Tower to the tip?",
    unit: "metres",
    timer: { answerMs: 10_000 },
    interaction: { kind: "slider", min: 0, max: 600, step: 5 },
    scoring: { method: "relative", floor: 40, tolerance: 5 },
    answer: { kind: "number", value: 330, display: "330 metres" },
    fact: "With its antennas, the Eiffel Tower reaches about 330 metres.",
  },
  {
    id: "numerical-moon",
    version: 1,
    type: "numerical",
    title: "Numerical estimation",
    prompt: "How far is the Moon from Earth, on average?",
    unit: "kilometres",
    timer: { answerMs: 12_000 },
    interaction: { kind: "slider", min: 0, max: 800_000, step: 1_000 },
    scoring: { method: "relative", floor: 20_000, tolerance: 5_000 },
    answer: { kind: "number", value: 384_400, display: "384,400 kilometres" },
    fact: "The average Earth–Moon distance is about 384,400 kilometres.",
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
    id: "percentage-nitrogen",
    version: 1,
    type: "percentage",
    title: "Percentage estimation",
    prompt: "What percentage of Earth's atmosphere is nitrogen?",
    timer: { answerMs: 10_000 },
    interaction: { kind: "percent" },
    scoring: { method: "absolute_tolerance", tolerance: 25 },
    answer: { kind: "number", value: 78, display: "78%" },
    fact: "Dry air is about 78% nitrogen, with oxygen making up most of the rest.",
  },
  {
    id: "percentage-body-water",
    version: 1,
    type: "percentage",
    title: "Percentage estimation",
    prompt: "About what percentage of an adult human body is water?",
    timer: { answerMs: 10_000 },
    interaction: { kind: "percent" },
    scoring: { method: "absolute_tolerance", tolerance: 25 },
    answer: { kind: "number", value: 60, display: "60%" },
    fact: "An adult body is roughly 60% water, though the share varies with age and body composition.",
  },
  {
    id: "percentage-land",
    version: 1,
    type: "percentage",
    title: "Percentage estimation",
    prompt: "What percentage of Earth's surface is land?",
    timer: { answerMs: 10_000 },
    interaction: { kind: "percent" },
    scoring: { method: "absolute_tolerance", tolerance: 25 },
    answer: { kind: "number", value: 29, display: "29%" },
    fact: "Land covers about 29% of Earth's surface; the rest is water.",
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
    id: "quantity-cluster",
    version: 1,
    type: "quantity",
    title: "Quantity estimation",
    prompt: "How many dots appeared?",
    unit: "dots",
    timer: { exposureMs: 3_500, answerMs: 8_000 },
    interaction: { kind: "quantity", min: 0, max: 80, step: 1 },
    scoring: { method: "log_proportional", L: 1.1 },
    answer: { kind: "number", value: 41, display: "41 dots" },
    fact: "There were 41 dots. A quick glance at clumps usually beats a slow count.",
    scene: { kind: "dots", seed: 11, count: 41 },
    sceneAlt: "A denser field of dots",
  },
  {
    id: "quantity-scatter",
    version: 1,
    type: "quantity",
    title: "Quantity estimation",
    prompt: "How many dots appeared?",
    unit: "dots",
    timer: { exposureMs: 4_000, answerMs: 8_000 },
    interaction: { kind: "quantity", min: 0, max: 60, step: 1 },
    scoring: { method: "log_proportional", L: 1.1 },
    answer: { kind: "number", value: 17, display: "17 dots" },
    fact: "There were 17 dots. Sparse fields are easy to undercount if you rush.",
    scene: { kind: "dots", seed: 19, count: 17 },
    sceneAlt: "A sparse field of dots",
  },
  {
    id: "quantity-dense",
    version: 1,
    type: "quantity",
    title: "Quantity estimation",
    prompt: "How many dots appeared?",
    unit: "dots",
    timer: { exposureMs: 3_200, answerMs: 8_000 },
    interaction: { kind: "quantity", min: 0, max: 90, step: 1 },
    scoring: { method: "log_proportional", L: 1.1 },
    answer: { kind: "number", value: 53, display: "53 dots" },
    fact: "There were 53 dots. Dense scenes reward a rough area estimate over a tally.",
    scene: { kind: "dots", seed: 23, count: 53 },
    sceneAlt: "A crowded field of dots",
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
    id: "which-side-sparse",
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
    answer: { kind: "choice", id: "right", display: "Right" },
    fact: "The right group had 16 dots and the left group had 12.",
    scene: { kind: "sides", seed: 14, left: 12, right: 16 },
    sceneAlt: "Two sparse groups of dots",
  },
  {
    id: "which-side-crowd",
    version: 1,
    type: "which_side",
    title: "Which side has more?",
    prompt: "Which side has more dots?",
    timer: { answerMs: 6_500 },
    interaction: {
      kind: "choice",
      choices: [
        { id: "left", label: "Left" },
        { id: "right", label: "Right" },
      ],
    },
    scoring: { method: "binary" },
    answer: { kind: "choice", id: "left", display: "Left" },
    fact: "The left group had 22 dots and the right group had 19.",
    scene: { kind: "sides", seed: 27, left: 22, right: 19 },
    sceneAlt: "Two crowded groups of dots",
  },
  {
    id: "which-side-tight",
    version: 1,
    type: "which_side",
    title: "Which side has more?",
    prompt: "Which side has more dots?",
    timer: { answerMs: 6_500 },
    interaction: {
      kind: "choice",
      choices: [
        { id: "left", label: "Left" },
        { id: "right", label: "Right" },
      ],
    },
    scoring: { method: "binary" },
    answer: { kind: "choice", id: "right", display: "Right" },
    fact: "The right group had 21 dots and the left group had 15.",
    scene: { kind: "sides", seed: 41, left: 15, right: 21 },
    sceneAlt: "Two uneven groups of dots",
  },
  {
    id: "visual-memory-colors",
    version: 2,
    type: "visual_memory",
    title: "Visual memory",
    prompt: "Which color appeared most often?",
    timer: { exposureMs: 3_400, answerMs: 8_000 },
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
    fact: "Blue appeared six times, just ahead of red with five. Yellow and green each had three.",
    scene: {
      kind: "memory",
      shapes: [
        { shape: "circle", color: BLUE, x: 36, y: 40, size: 14 },
        { shape: "square", color: RED, x: 92, y: 48, size: 13 },
        { shape: "circle", color: YELLOW, x: 148, y: 36, size: 12 },
        { shape: "square", color: BLUE, x: 204, y: 52, size: 14 },
        { shape: "circle", color: GREEN, x: 260, y: 40, size: 13 },
        { shape: "square", color: RED, x: 316, y: 50, size: 12 },
        { shape: "circle", color: BLUE, x: 58, y: 102, size: 13 },
        { shape: "square", color: YELLOW, x: 118, y: 110, size: 12 },
        { shape: "circle", color: RED, x: 176, y: 96, size: 15 },
        { shape: "square", color: BLUE, x: 234, y: 108, size: 13 },
        { shape: "circle", color: GREEN, x: 292, y: 98, size: 12 },
        { shape: "square", color: RED, x: 40, y: 164, size: 12 },
        { shape: "circle", color: BLUE, x: 98, y: 172, size: 14 },
        { shape: "square", color: GREEN, x: 158, y: 158, size: 11 },
        { shape: "circle", color: RED, x: 216, y: 170, size: 13 },
        { shape: "square", color: YELLOW, x: 274, y: 160, size: 12 },
        { shape: "circle", color: BLUE, x: 328, y: 174, size: 12 },
      ],
    },
    sceneAlt: "A crowded arrangement of colored shapes",
  },
  {
    id: "visual-memory-red",
    version: 2,
    type: "visual_memory",
    title: "Visual memory",
    prompt: "Which color appeared most often?",
    timer: { exposureMs: 3_200, answerMs: 8_000 },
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
    answer: { kind: "choice", id: "red", display: "Red" },
    fact: "Red appeared six times, just ahead of blue with five. Yellow and green each had three.",
    scene: {
      kind: "memory",
      shapes: [
        { shape: "square", color: RED, x: 42, y: 38, size: 13 },
        { shape: "circle", color: BLUE, x: 98, y: 50, size: 14 },
        { shape: "square", color: YELLOW, x: 156, y: 40, size: 12 },
        { shape: "circle", color: RED, x: 212, y: 54, size: 13 },
        { shape: "square", color: GREEN, x: 270, y: 42, size: 12 },
        { shape: "circle", color: BLUE, x: 324, y: 52, size: 13 },
        { shape: "square", color: RED, x: 64, y: 104, size: 14 },
        { shape: "circle", color: YELLOW, x: 124, y: 96, size: 12 },
        { shape: "square", color: BLUE, x: 182, y: 110, size: 13 },
        { shape: "circle", color: RED, x: 240, y: 98, size: 15 },
        { shape: "square", color: GREEN, x: 300, y: 112, size: 11 },
        { shape: "circle", color: BLUE, x: 48, y: 168, size: 12 },
        { shape: "square", color: RED, x: 108, y: 176, size: 13 },
        { shape: "circle", color: GREEN, x: 168, y: 162, size: 12 },
        { shape: "square", color: BLUE, x: 226, y: 172, size: 12 },
        { shape: "circle", color: YELLOW, x: 284, y: 160, size: 13 },
        { shape: "square", color: RED, x: 330, y: 178, size: 12 },
      ],
    },
    sceneAlt: "Colored shapes with red barely ahead of blue",
  },
  {
    id: "visual-memory-yellow",
    version: 2,
    type: "visual_memory",
    title: "Visual memory",
    prompt: "Which color appeared most often?",
    timer: { exposureMs: 3_200, answerMs: 8_000 },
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
    answer: { kind: "choice", id: "yellow", display: "Yellow" },
    fact: "Yellow appeared six times, just ahead of green with five. Blue and red each had three.",
    scene: {
      kind: "memory",
      shapes: [
        { shape: "circle", color: YELLOW, x: 38, y: 42, size: 14 },
        { shape: "square", color: GREEN, x: 96, y: 50, size: 13 },
        { shape: "circle", color: BLUE, x: 154, y: 38, size: 12 },
        { shape: "square", color: YELLOW, x: 210, y: 54, size: 13 },
        { shape: "circle", color: RED, x: 268, y: 42, size: 12 },
        { shape: "square", color: GREEN, x: 322, y: 52, size: 12 },
        { shape: "circle", color: YELLOW, x: 60, y: 106, size: 13 },
        { shape: "square", color: BLUE, x: 120, y: 98, size: 12 },
        { shape: "circle", color: GREEN, x: 178, y: 112, size: 14 },
        { shape: "square", color: YELLOW, x: 236, y: 100, size: 13 },
        { shape: "circle", color: RED, x: 294, y: 110, size: 12 },
        { shape: "square", color: GREEN, x: 44, y: 170, size: 12 },
        { shape: "circle", color: YELLOW, x: 104, y: 178, size: 14 },
        { shape: "square", color: RED, x: 164, y: 164, size: 11 },
        { shape: "circle", color: GREEN, x: 222, y: 174, size: 13 },
        { shape: "square", color: BLUE, x: 280, y: 162, size: 12 },
        { shape: "circle", color: YELLOW, x: 332, y: 176, size: 12 },
      ],
    },
    sceneAlt: "Colored shapes with yellow barely ahead of green",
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
    id: "time-quick",
    version: 1,
    type: "time",
    title: "Time estimation",
    prompt: "How long did the dot take to cross?",
    unit: "seconds",
    timer: { exposureMs: 3_600, answerMs: 8_000 },
    interaction: { kind: "duration", min: 0, max: 10, step: 0.1 },
    scoring: { method: "relative", floor: 1, tolerance: 0.2 },
    answer: { kind: "number", value: 2.8, display: "2.8 seconds" },
    fact: "The dot took 2.8 seconds to cross the track.",
    scene: { kind: "time", durationMs: 2_800 },
    sceneAlt: "A faster crossing",
  },
  {
    id: "time-slow",
    version: 1,
    type: "time",
    title: "Time estimation",
    prompt: "How long did the dot take to cross?",
    unit: "seconds",
    timer: { exposureMs: 7_200, answerMs: 8_000 },
    interaction: { kind: "duration", min: 0, max: 14, step: 0.1 },
    scoring: { method: "relative", floor: 1, tolerance: 0.3 },
    answer: { kind: "number", value: 6.1, display: "6.1 seconds" },
    fact: "The dot took 6.1 seconds to cross the track.",
    scene: { kind: "time", durationMs: 6_100 },
    sceneAlt: "A slower crossing",
  },
  {
    id: "time-medium",
    version: 1,
    type: "time",
    title: "Time estimation",
    prompt: "How long did the dot take to cross?",
    unit: "seconds",
    timer: { exposureMs: 4_400, answerMs: 8_000 },
    interaction: { kind: "duration", min: 0, max: 12, step: 0.1 },
    scoring: { method: "relative", floor: 1, tolerance: 0.25 },
    answer: { kind: "number", value: 3.5, display: "3.5 seconds" },
    fact: "The dot took 3.5 seconds to cross the track.",
    scene: { kind: "time", durationMs: 3_500 },
    sceneAlt: "A medium-speed crossing",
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
    answer: {
      kind: "number",
      value: spatialMetres(56, 320, 40, 200, 10),
      display: `${spatialMetres(56, 320, 40, 200, 10)} metres`,
    },
    fact: `The posts are ${spatialMetres(56, 320, 40, 200, 10)} metres apart. The green rail is the 10-metre reference.`,
    scene: { kind: "spatial", leftX: 56, rightX: 320, railX1: 40, railX2: 200, railMeters: 10 },
    sceneAlt: "Two posts beside a 10 metre rail",
  },
  {
    id: "spatial-wide",
    version: 1,
    type: "spatial",
    title: "Spatial estimation",
    prompt: "How far apart are the two posts? The green rail is 8 metres.",
    unit: "metres",
    timer: { answerMs: 12_000 },
    interaction: { kind: "distance", min: 0, max: 50, step: 0.5 },
    scoring: { method: "relative", floor: 2, tolerance: 0.5 },
    answer: {
      kind: "number",
      value: spatialMetres(40, 340, 48, 176, 8),
      display: `${spatialMetres(40, 340, 48, 176, 8)} metres`,
    },
    fact: `The posts are ${spatialMetres(40, 340, 48, 176, 8)} metres apart. The green rail is the 8-metre reference.`,
    scene: { kind: "spatial", leftX: 40, rightX: 340, railX1: 48, railX2: 176, railMeters: 8 },
    sceneAlt: "Two distant posts beside an 8 metre rail",
  },
  {
    id: "spatial-close",
    version: 1,
    type: "spatial",
    title: "Spatial estimation",
    prompt: "How far apart are the two posts? The green rail is 12 metres.",
    unit: "metres",
    timer: { answerMs: 12_000 },
    interaction: { kind: "distance", min: 0, max: 30, step: 0.5 },
    scoring: { method: "relative", floor: 2, tolerance: 0.5 },
    answer: {
      kind: "number",
      value: spatialMetres(110, 250, 60, 204, 12),
      display: `${spatialMetres(110, 250, 60, 204, 12)} metres`,
    },
    fact: `The posts are ${spatialMetres(110, 250, 60, 204, 12)} metres apart. The green rail is the 12-metre reference.`,
    scene: { kind: "spatial", leftX: 110, rightX: 250, railX1: 60, railX2: 204, railMeters: 12 },
    sceneAlt: "Two closer posts beside a 12 metre rail",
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
      targetLabel: "car",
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
  {
    id: "size-whale-bus",
    version: 1,
    type: "size",
    title: "Size estimation",
    prompt: "A blue whale is 30 metres long. Resize the bus to its real length beside the whale.",
    timer: { answerMs: 12_000 },
    interaction: {
      kind: "size",
      referenceLabel: "blue whale",
      referenceLength: 30,
      referenceUnit: "metres",
      targetLabel: "bus",
      minPercent: 8,
      maxPercent: 80,
    },
    scoring: { method: "ratio", floor: 0.05, tolerance: 0.02 },
    answer: {
      kind: "ratio",
      targetLength: 12,
      referenceLength: 30,
      display: "40% of the whale (12 metres)",
    },
    fact: "A typical city bus is about 12 metres long. Beside a 30-metre blue whale, that is 40% of its length.",
  },
];

const FIXTURE_BY_ID = new Map(FIXTURES.map((fixture) => [fixture.id, fixture]));

/** @deprecated Prefer challengeIdsForDate from schedule.ts */
export const SAMPLE_DAY_IDS = DAY_LINEUPS[0];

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

export function assertScheduleFixtures(): void {
  for (const [day, lineup] of DAY_LINEUPS.entries()) {
    for (const id of lineup) {
      if (!FIXTURE_BY_ID.has(id)) {
        throw new Error(`Day ${day + 1} references missing fixture ${id}`);
      }
    }
  }
}

assertScheduleFixtures();
