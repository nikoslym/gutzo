import "server-only";

import type { Fixture } from "@/lib/challenges/fixtures";
import {
  landingX,
  PREDICT_BINS,
  predictInteraction,
  predictScoring,
  withAutoPause,
  type PredictConfig,
} from "@/lib/challenges/physics";
import { spatialDistance, type MemoryShape, type SpatialScene } from "@/lib/scenes/render";

type MemoryItem = Pick<MemoryShape, "shape" | "color" | "flash"> & { size?: number };

const BLUE = "#2f6fed";
const RED = "#ef5d3a";
const YELLOW = "#e6b325";
const GREEN = "#2f6f4e";
const NAVY = "#1f3a8a";
const SKY = "#4f8ff0";
const FOREST = "#1f5c3a";
const LEAF = "#5fae4f";

const QUANTITY_SCORING = { method: "log_proportional" as const, L: 1.1 };
const BOARD = { gravity: 420, ground: 200, radius: 10, step: 0.05, width: 320, height: 220 };
const TWO_SIDES = [
  { id: "left", label: "Left" },
  { id: "right", label: "Right" },
];
const THREE_SECTIONS = [
  { id: "left", label: "Left" },
  { id: "middle", label: "Middle" },
  { id: "right", label: "Right" },
];
const COLOR_CHOICES = [
  { id: "blue", label: "Blue", swatch: BLUE },
  { id: "red", label: "Red", swatch: RED },
  { id: "yellow", label: "Yellow", swatch: YELLOW },
  { id: "green", label: "Green", swatch: GREEN },
];
const SHADE_CHOICES = [
  { id: "navy", label: "Navy", swatch: NAVY },
  { id: "sky", label: "Sky blue", swatch: SKY },
  { id: "forest", label: "Forest green", swatch: FOREST },
  { id: "leaf", label: "Leaf green", swatch: LEAF },
];

function memoryLayout(items: MemoryItem[], seed: number): MemoryShape[] {
  let state = seed;
  const next = () => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return state / 2_147_483_648;
  };
  const order = items.map((_, index) => index);
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(next() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  const cols = 6;
  const rows = Math.ceil(items.length / cols);
  return order.map((itemIndex, slot) => {
    const item = items[itemIndex]!;
    const col = slot % cols;
    const row = Math.floor(slot / cols);
    return {
      shape: item.shape,
      color: item.color,
      flash: item.flash,
      size: item.size ?? 11 + Math.round(next() * 3),
      x: Math.round(34 + col * 58 + (next() - 0.5) * 14),
      y: Math.round(220 / (rows * 2) + row * (220 / rows) + (next() - 0.5) * 14),
    };
  });
}

function repeat(count: number, item: MemoryItem): MemoryItem[] {
  return Array.from({ length: count }, () => ({ ...item }));
}

function quantity(
  id: string,
  count: number,
  seed: number,
  options: {
    layout?: "scatter" | "clusters" | "grid" | "ring";
    mixedShapes?: boolean;
    subset?: { color: string; count: number };
    exposureMs?: number;
    max?: number;
    prompt?: string;
    unit?: string;
    fact: string;
    sceneAlt: string;
  },
): Fixture {
  const answerCount = options.subset?.count ?? count;
  const unit = options.unit ?? (options.mixedShapes || options.subset ? "shapes" : "dots");
  return {
    id,
    version: 1,
    type: "quantity",
    title: "Quantity estimation",
    prompt: options.prompt ?? `How many ${unit} appeared?`,
    unit,
    timer: { exposureMs: options.exposureMs ?? 3_600, answerMs: 8_000 },
    interaction: { kind: "quantity", min: 0, max: options.max ?? Math.max(80, count + 20), step: 1 },
    scoring: QUANTITY_SCORING,
    answer: { kind: "number", value: answerCount, display: `${answerCount} ${unit}` },
    fact: options.fact,
    scene: {
      kind: "dots",
      seed,
      count,
      layout: options.layout,
      mixedShapes: options.mixedShapes,
      subset: options.subset,
    },
    sceneAlt: options.sceneAlt,
  };
}

function whichSide(
  id: string,
  left: number,
  right: number,
  options: {
    middle?: number;
    sizeBias?: boolean;
    packed?: number;
    mixedColors?: boolean;
    seed: number;
    fact: string;
    sceneAlt: string;
  },
): Fixture {
  const counts =
    options.middle === undefined
      ? { left, right }
      : { left, middle: options.middle, right };
  const winner = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]!;
  const three = options.middle !== undefined;
  return {
    id,
    version: 1,
    type: "which_side",
    title: three ? "Which section has more?" : "Which side has more?",
    prompt: three ? "Which section has the most dots?" : "Which side has more dots?",
    timer: { answerMs: three ? 7_500 : 7_000 },
    interaction: {
      kind: "choice",
      choices: three ? [...THREE_SECTIONS] : [...TWO_SIDES],
    },
    scoring: { method: "binary" },
    answer: {
      kind: "choice",
      id: winner[0],
      display: winner[0][0]!.toUpperCase() + winner[0].slice(1),
    },
    fact: options.fact,
    scene: {
      kind: "sides",
      seed: options.seed,
      left,
      right,
      middle: options.middle,
      sizeBias: options.sizeBias,
      packed: options.packed,
      mixedColors: options.mixedColors,
    },
    sceneAlt: options.sceneAlt,
  };
}

function timeQuiz(
  id: string,
  durationMs: number,
  motion: "steady" | "ease" | "pause" | "surge" | "bounce" | "zigzag",
  fact: string,
): Fixture {
  const seconds = durationMs / 1000;
  return {
    id,
    version: 1,
    type: "time",
    title: "Time estimation",
    prompt: "How long did the dot take to cross?",
    unit: "seconds",
    timer: { exposureMs: durationMs + 1_000, answerMs: 8_000 },
    interaction: { kind: "duration", min: 0, max: Math.max(12, Math.ceil(seconds) + 4), step: 0.1 },
    scoring: { method: "relative", floor: 1, tolerance: Math.max(0.2, seconds * 0.06) },
    answer: { kind: "number", value: seconds, display: `${seconds.toFixed(1)} seconds` },
    fact,
    scene: { kind: "time", durationMs, motion },
    sceneAlt: `A ${motion} crossing lasting ${seconds.toFixed(1)} seconds`,
  };
}

function spatial(
  id: string,
  prompt: string,
  unit: string,
  scene: SpatialScene,
  options: { max: number; step: number; floor: number; tolerance: number; sceneAlt: string; fact: (d: string) => string },
): Fixture {
  const value = Math.round(spatialDistance(scene) * 10) / 10;
  const display = `${value.toLocaleString("en-US")} ${unit}`;
  return {
    id,
    version: 2,
    type: "spatial",
    title: "Spatial estimation",
    prompt,
    unit,
    timer: { answerMs: 12_000 },
    interaction: { kind: "distance", min: 0, max: options.max, step: options.step },
    scoring: { method: "relative", floor: options.floor, tolerance: options.tolerance },
    answer: { kind: "number", value, display },
    fact: options.fact(display),
    scene,
    sceneAlt: options.sceneAlt,
  };
}

const FIVE_BINS = [
  { id: "far-left", label: "Far left", x1: 0, x2: 64 },
  { id: "left", label: "Left", x1: 64, x2: 128 },
  { id: "middle", label: "Middle", x1: 128, x2: 192 },
  { id: "right", label: "Right", x1: 192, x2: 256 },
  { id: "far-right", label: "Far right", x1: 256, x2: 320 },
];

function predict(
  id: string,
  prompt: string,
  physics: PredictConfig,
  fact: string,
): Fixture {
  const x = landingX(physics);
  return {
    id,
    version: 2,
    type: "predict",
    title: "Predict the outcome",
    prompt,
    timer: { exposureMs: Math.round(physics.pause * 1000) + 900, answerMs: 8_000 },
    interaction: predictInteraction(physics),
    scoring: predictScoring(),
    answer: { kind: "number", value: x, display: `${Math.round(x)} from the left` },
    fact,
    physics,
  };
}

function numerical(
  id: string,
  prompt: string,
  unit: string,
  slider: { max: number; step: number },
  scoring: { floor: number; tolerance: number },
  value: number,
  display: string,
  fact: string,
): Fixture {
  return {
    id,
    version: 1,
    type: "numerical",
    title: "Numerical estimation",
    prompt,
    unit,
    timer: { answerMs: 12_000 },
    interaction: { kind: "slider", min: 0, max: slider.max, step: slider.step },
    scoring: { method: "relative", ...scoring },
    answer: { kind: "number", value, display },
    fact,
  };
}

function percentage(id: string, prompt: string, value: number, tolerance: number, fact: string): Fixture {
  return {
    id,
    version: 1,
    type: "percentage",
    title: "Percentage estimation",
    prompt,
    timer: { answerMs: 10_000 },
    interaction: { kind: "percent" },
    scoring: { method: "absolute_tolerance", tolerance },
    answer: { kind: "number", value, display: `${value}%` },
    fact,
  };
}

function size(
  id: string,
  prompt: string,
  interaction: Extract<Fixture["interaction"], { kind: "size" }>,
  targetLength: number,
  display: string,
  fact: string,
  scoring: Fixture["scoring"] = { method: "ratio", floor: 0.05, tolerance: 0.02 },
): Fixture {
  return {
    id,
    version: 1,
    type: "size",
    title: "Size estimation",
    prompt,
    timer: { answerMs: 12_000 },
    interaction,
    scoring,
    answer: {
      kind: "ratio",
      targetLength,
      referenceLength: interaction.referenceLength,
      display,
    },
    fact,
  };
}

const QUANTITY: Fixture[] = [
  quantity("practice-quantity-scatter-a", 24, 401, {
    layout: "scatter",
    fact: "There were 24 dots scattered across the field.",
    sceneAlt: "A light scatter of colorful dots",
  }),
  quantity("practice-quantity-scatter-b", 37, 403, {
    layout: "scatter",
    fact: "There were 37 dots. Mid-sized fields are easy to overcount if you double-count clumps.",
    sceneAlt: "A mid-sized scatter of colorful dots",
  }),
  quantity("practice-quantity-scatter-c", 52, 407, {
    layout: "scatter",
    max: 100,
    exposureMs: 3_200,
    fact: "There were 52 dots. Dense scatters reward a quick area estimate.",
    sceneAlt: "A dense scatter of colorful dots",
  }),
  quantity("practice-quantity-clumps-a", 28, 409, {
    layout: "clusters",
    fact: "There were 28 dots in a few clumps.",
    sceneAlt: "Dots in a few small clumps",
  }),
  quantity("practice-quantity-clumps-b", 44, 419, {
    layout: "clusters",
    fact: "There were 44 dots packed into clumps.",
    sceneAlt: "Dots packed into clumps",
  }),
  quantity("practice-quantity-clumps-c", 58, 421, {
    layout: "clusters",
    max: 100,
    exposureMs: 3_200,
    fact: "There were 58 dots. Overlapping clumps hide the true count.",
    sceneAlt: "Crowded clumps of dots",
  }),
  quantity("practice-quantity-grid-a", 30, 431, {
    layout: "grid",
    fact: "There were 30 dots on a gappy grid.",
    sceneAlt: "Dots on a sparse uneven grid",
  }),
  quantity("practice-quantity-grid-b", 45, 433, {
    layout: "grid",
    max: 90,
    fact: "There were 45 dots. Missing cells throw off a quick rows×columns multiply.",
    sceneAlt: "Dots on a denser uneven grid",
  }),
  quantity("practice-quantity-rings-a", 26, 439, {
    layout: "ring",
    mixedShapes: true,
    prompt: "How many shapes appeared?",
    unit: "shapes",
    fact: "There were 26 shapes on the rings.",
    sceneAlt: "Mixed shapes on rings",
  }),
  quantity("practice-quantity-rings-b", 39, 443, {
    layout: "ring",
    mixedShapes: true,
    prompt: "How many shapes appeared?",
    unit: "shapes",
    fact: "There were 39 shapes on three rings.",
    sceneAlt: "A fuller set of mixed shapes on rings",
  }),
  quantity("practice-quantity-mixed-a", 21, 449, {
    mixedShapes: true,
    prompt: "How many shapes appeared?",
    unit: "shapes",
    fact: "There were 21 shapes. Mixing forms splits your attention.",
    sceneAlt: "A light mix of circles, squares, and triangles",
  }),
  quantity("practice-quantity-mixed-b", 34, 457, {
    mixedShapes: true,
    prompt: "How many shapes appeared?",
    unit: "shapes",
    fact: "There were 34 shapes of mixed kinds.",
    sceneAlt: "A denser mix of circles, squares, and triangles",
  }),
  quantity("practice-quantity-red-a", 40, 461, {
    mixedShapes: true,
    subset: { color: "#ef5d3a", count: 14 },
    prompt: "How many red items appeared? Ignore the other colors.",
    unit: "red items",
    exposureMs: 4_000,
    fact: "There were 14 red items among 40 in total.",
    sceneAlt: "Mixed shapes with some red items",
  }),
  quantity("practice-quantity-red-b", 48, 463, {
    mixedShapes: true,
    subset: { color: "#ef5d3a", count: 22 },
    prompt: "How many red items appeared? Ignore the other colors.",
    unit: "red items",
    exposureMs: 4_200,
    max: 90,
    fact: "There were 22 red items among 48 in total.",
    sceneAlt: "Mixed shapes with many red items",
  }),
  quantity("practice-quantity-blue-only", 42, 467, {
    mixedShapes: true,
    subset: { color: "#2f6fed", count: 16 },
    prompt: "How many blue items appeared? Ignore the other colors.",
    unit: "blue items",
    exposureMs: 4_000,
    fact: "There were 16 blue items among 42 in total.",
    sceneAlt: "Mixed shapes with some blue items",
  }),
  quantity("practice-quantity-scatter-d", 19, 479, {
    layout: "scatter",
    exposureMs: 3_000,
    fact: "There were 19 dots. Sparse fields still tempt people to overcount.",
    sceneAlt: "A sparse scatter of colorful dots",
  }),
  quantity("practice-quantity-scatter-e", 63, 487, {
    layout: "scatter",
    max: 110,
    exposureMs: 3_000,
    fact: "There were 63 dots. A quick count of density beats trying to tally every one.",
    sceneAlt: "A very dense scatter of colorful dots",
  }),
  quantity("practice-quantity-clumps-d", 33, 491, {
    layout: "clusters",
    fact: "There were 33 dots across a few uneven clumps.",
    sceneAlt: "Uneven clumps of dots",
  }),
  quantity("practice-quantity-grid-c", 36, 499, {
    layout: "grid",
    max: 80,
    fact: "There were 36 dots. Gaps in the grid make row×column guesses drift.",
    sceneAlt: "Dots on a broken grid",
  }),
  quantity("practice-quantity-rings-c", 48, 503, {
    layout: "ring",
    mixedShapes: true,
    prompt: "How many shapes appeared?",
    unit: "shapes",
    max: 90,
    exposureMs: 3_200,
    fact: "There were 48 shapes on the rings.",
    sceneAlt: "A crowded set of mixed shapes on rings",
  }),
  quantity("practice-quantity-green-only", 50, 509, {
    mixedShapes: true,
    subset: { color: "#2f6f4e", count: 18 },
    prompt: "How many green items appeared? Ignore the other colors.",
    unit: "green items",
    exposureMs: 4_000,
    max: 90,
    fact: "There were 18 green items among 50 in total.",
    sceneAlt: "Mixed shapes with some green items",
  }),
];

const WHICH_SIDE: Fixture[] = [
  whichSide("practice-which-side-plain-a", 16, 12, {
    seed: 501,
    fact: "The left side had 16 dots and the right had 12.",
    sceneAlt: "Two groups of dots, left ahead",
  }),
  whichSide("practice-which-side-plain-b", 15, 19, {
    seed: 503,
    fact: "The right side had 19 dots and the left had 15.",
    sceneAlt: "Two groups of dots, right ahead",
  }),
  whichSide("practice-which-side-bias-a", 13, 18, {
    seed: 509,
    sizeBias: true,
    fact: "The right had 18 small dots; the left had 13 big ones.",
    sceneAlt: "Bigger dots on the left, more dots on the right",
  }),
  whichSide("practice-which-side-bias-b", 20, 14, {
    seed: 511,
    sizeBias: true,
    fact: "The left had 20 small dots; the right had 14 big ones.",
    sceneAlt: "Bigger dots on the right, more dots on the left",
  }),
  whichSide("practice-which-side-packed-a", 21, 17, {
    seed: 521,
    packed: 0,
    fact: "The left had 21 dots in a tight patch; the right had 17 spread out.",
    sceneAlt: "Packed left, spread right",
  }),
  whichSide("practice-which-side-packed-b", 16, 22, {
    seed: 523,
    packed: 1,
    fact: "The right had 22 dots in a tight patch; the left had 16 spread out.",
    sceneAlt: "Spread left, packed right",
  }),
  whichSide("practice-which-side-mixed-a", 18, 15, {
    seed: 529,
    mixedColors: true,
    fact: "The left had 18 multicolored dots and the right had 15.",
    sceneAlt: "Two multicolored groups, left ahead",
  }),
  whichSide("practice-which-side-mixed-b", 14, 19, {
    seed: 541,
    mixedColors: true,
    fact: "The right had 19 multicolored dots and the left had 14.",
    sceneAlt: "Two multicolored groups, right ahead",
  }),
  whichSide("practice-which-side-three-a", 12, 14, {
    seed: 547,
    middle: 17,
    fact: "The middle had 17 dots, the right 14, and the left 12.",
    sceneAlt: "Three sections, middle ahead",
  }),
  whichSide("practice-which-side-three-b", 18, 13, {
    seed: 557,
    middle: 15,
    fact: "The left had 18 dots, the middle 15, and the right 13.",
    sceneAlt: "Three sections, left ahead",
  }),
  whichSide("practice-which-side-three-bias-a", 14, 19, {
    seed: 563,
    middle: 16,
    sizeBias: true,
    fact: "The right had 19 small dots, the middle 16, and the left 14 big ones.",
    sceneAlt: "Three sections with size bias, right ahead",
  }),
  whichSide("practice-which-side-plain-c", 22, 18, {
    seed: 569,
    fact: "The left side had 22 dots and the right had 18.",
    sceneAlt: "Two groups of dots, left ahead by a few",
  }),
  whichSide("practice-which-side-plain-d", 11, 17, {
    seed: 571,
    fact: "The right side had 17 dots and the left had 11.",
    sceneAlt: "Two groups of dots, right clearly ahead",
  }),
  whichSide("practice-which-side-bias-c", 17, 21, {
    seed: 577,
    sizeBias: true,
    mixedColors: true,
    fact: "The right had 21 small multicolored dots; the left had 17 bigger ones.",
    sceneAlt: "Size bias and mixed colors, right ahead",
  }),
  whichSide("practice-which-side-packed-c", 24, 19, {
    seed: 587,
    packed: 0,
    mixedColors: true,
    fact: "The left had 24 multicolored dots in a tight patch; the right had 19 spread out.",
    sceneAlt: "Packed multicolored left, spread right",
  }),
  whichSide("practice-which-side-three-c", 15, 20, {
    seed: 593,
    middle: 13,
    fact: "The right had 20 dots, the left 15, and the middle 13.",
    sceneAlt: "Three sections, right ahead",
  }),
  whichSide("practice-which-side-three-d", 16, 15, {
    seed: 599,
    middle: 21,
    sizeBias: true,
    fact: "The middle had 21 small dots, the left 16, and the right 15 bigger ones.",
    sceneAlt: "Three sections with size bias, middle ahead",
  }),
];

const TIME: Fixture[] = [
  timeQuiz("practice-time-steady-a", 3_200, "steady", "A steady crossing took 3.2 seconds."),
  timeQuiz("practice-time-steady-b", 5_400, "steady", "A steady crossing took 5.4 seconds."),
  timeQuiz("practice-time-ease-a", 3_800, "ease", "Easing in and out still adds up to 3.8 seconds."),
  timeQuiz("practice-time-ease-b", 6_400, "ease", "Easing in and out still adds up to 6.4 seconds."),
  timeQuiz("practice-time-pause-a", 4_600, "pause", "Including the slow mid-track crawl, the crossing took 4.6 seconds."),
  timeQuiz("practice-time-pause-b", 7_000, "pause", "Including the slow mid-track crawl, the crossing took 7.0 seconds."),
  timeQuiz("practice-time-surge-a", 3_100, "surge", "The surge made the finish look faster, but the whole crossing was 3.1 seconds."),
  timeQuiz("practice-time-surge-b", 4_900, "surge", "The surge made the finish look faster, but the whole crossing was 4.9 seconds."),
  timeQuiz("practice-time-bounce-a", 3_700, "bounce", "The bouncing path still took 3.7 seconds."),
  timeQuiz("practice-time-bounce-b", 5_600, "bounce", "The bouncing path still took 5.6 seconds."),
  timeQuiz("practice-time-zigzag-a", 3_300, "zigzag", "The zigzag path took 3.3 seconds end to end."),
  timeQuiz("practice-time-zigzag-b", 5_100, "zigzag", "The zigzag path took 5.1 seconds end to end."),
  timeQuiz("practice-time-steady-c", 2_400, "steady", "A short steady crossing took 2.4 seconds."),
  timeQuiz("practice-time-steady-d", 7_200, "steady", "A long steady crossing took 7.2 seconds."),
  timeQuiz("practice-time-ease-c", 4_500, "ease", "Easing in and out still adds up to 4.5 seconds."),
  timeQuiz("practice-time-pause-c", 5_500, "pause", "Including the slow mid-track crawl, the crossing took 5.5 seconds."),
  timeQuiz("practice-time-surge-c", 6_200, "surge", "The late surge looked quick, but the whole crossing was 6.2 seconds."),
  timeQuiz("practice-time-bounce-c", 4_200, "bounce", "The bouncing path still took 4.2 seconds."),
  timeQuiz("practice-time-zigzag-c", 6_800, "zigzag", "The zigzag path took 6.8 seconds end to end."),
];

const SPATIAL: Fixture[] = [
  spatial(
    "practice-spatial-posts-a",
    "How far apart are the two posts? The green rail is 10 metres.",
    "metres",
    { kind: "spatial", leftX: 80, rightX: 300, railX1: 40, railX2: 180, railMeters: 10 },
    {
      max: 40,
      step: 0.5,
      floor: 2,
      tolerance: 0.5,
      sceneAlt: "Two posts beside a 10 metre rail",
      fact: (d) => `The posts are ${d} apart.`,
    },
  ),
  spatial(
    "practice-spatial-posts-b",
    "How far apart are the two posts? The green rail is 6 metres.",
    "metres",
    { kind: "spatial", leftX: 50, rightX: 310, railX1: 60, railX2: 180, railMeters: 6 },
    {
      max: 40,
      step: 0.5,
      floor: 1.5,
      tolerance: 0.4,
      sceneAlt: "Two posts beside a 6 metre rail",
      fact: (d) => `The posts are ${d} apart.`,
    },
  ),
  spatial(
    "practice-spatial-shelves-a",
    "How far apart are the two shelves? The green rail is 80 cm.",
    "centimetres",
    {
      kind: "spatial",
      orientation: "vertical",
      leftX: 48,
      rightX: 168,
      railX1: 100,
      railX2: 180,
      railMeters: 80,
      railLabel: "80 cm",
    },
    {
      max: 250,
      step: 1,
      floor: 15,
      tolerance: 5,
      sceneAlt: "Two shelves beside an 80 cm rail",
      fact: (d) => `The shelves are ${d} apart.`,
    },
  ),
  spatial(
    "practice-spatial-shelves-b",
    "How far apart are the two shelves? The green rail is 1.5 metres.",
    "metres",
    {
      kind: "spatial",
      orientation: "vertical",
      leftX: 40,
      rightX: 210,
      railX1: 90,
      railX2: 180,
      railMeters: 1.5,
    },
    {
      max: 6,
      step: 0.1,
      floor: 0.3,
      tolerance: 0.1,
      sceneAlt: "Two shelves beside a 1.5 metre rail",
      fact: (d) => `The shelves are ${d} apart.`,
    },
  ),
  spatial(
    "practice-spatial-map-a",
    "How far apart are the two pins? The green bar is 5 km.",
    "kilometres",
    {
      kind: "spatial",
      orientation: "diagonal",
      leftX: 50,
      leftY: 40,
      rightX: 290,
      rightY: 160,
      railX1: 40,
      railX2: 160,
      railMeters: 5,
      railLabel: "5 km",
    },
    {
      max: 25,
      step: 0.1,
      floor: 1,
      tolerance: 0.4,
      sceneAlt: "Two map pins with a 5 km scale bar",
      fact: (d) => `As the crow flies, the pins are ${d} apart.`,
    },
  ),
  spatial(
    "practice-spatial-map-b",
    "How far apart are the two pins? The green bar is 1 km.",
    "kilometres",
    {
      kind: "spatial",
      orientation: "diagonal",
      leftX: 70,
      leftY: 60,
      rightX: 270,
      rightY: 150,
      railX1: 50,
      railX2: 130,
      railMeters: 1,
      railLabel: "1 km",
    },
    {
      max: 10,
      step: 0.1,
      floor: 0.4,
      tolerance: 0.15,
      sceneAlt: "Two map pins with a 1 km scale bar",
      fact: (d) => `As the crow flies, the pins are ${d} apart.`,
    },
  ),
  spatial(
    "practice-spatial-high-rail-a",
    "How far apart are the two posts? The green rail is 15 metres.",
    "metres",
    { kind: "spatial", leftX: 120, rightX: 250, railX1: 40, railX2: 310, railY: 22, railMeters: 15 },
    {
      max: 30,
      step: 0.5,
      floor: 1,
      tolerance: 0.3,
      sceneAlt: "Two posts under a long 15 metre rail",
      fact: (d) => `The posts are ${d} apart.`,
    },
  ),
  spatial(
    "practice-spatial-perspective-a",
    "The green rail at the front is 8 metres. How far apart are the two posts at the back?",
    "metres",
    {
      kind: "spatial",
      leftX: 100,
      rightX: 250,
      railX1: 50,
      railX2: 210,
      railMeters: 8,
      farScale: 0.5,
    },
    {
      max: 40,
      step: 0.5,
      floor: 2,
      tolerance: 0.5,
      sceneAlt: "Perspective field with an 8 metre front rail",
      fact: (d) => `The posts are ${d} apart. Perspective shrinks the back of the field.`,
    },
  ),
  spatial(
    "practice-spatial-desk-a",
    "How far apart are the two marks? The green ruler is 15 cm.",
    "centimetres",
    // Rail sits in the clear gap between the marks so the "15 cm" label stays readable.
    { kind: "spatial", leftX: 70, rightX: 290, railX1: 110, railX2: 200, railMeters: 15, railLabel: "15 cm" },
    {
      max: 80,
      step: 1,
      floor: 4,
      tolerance: 2,
      sceneAlt: "Two marks beside a 15 cm ruler",
      fact: (d) => `The marks are ${d} apart.`,
    },
  ),
  spatial(
    "practice-spatial-posts-c",
    "How far apart are the two posts? The green rail is 4 metres.",
    "metres",
    { kind: "spatial", leftX: 60, rightX: 280, railX1: 70, railX2: 150, railMeters: 4 },
    {
      max: 30,
      step: 0.5,
      floor: 1,
      tolerance: 0.3,
      sceneAlt: "Two posts beside a short 4 metre rail",
      fact: (d) => `The posts are ${d} apart.`,
    },
  ),
  spatial(
    "practice-spatial-shelves-c",
    "How far apart are the two shelves? The green rail is 120 cm.",
    "centimetres",
    {
      kind: "spatial",
      orientation: "vertical",
      leftX: 55,
      rightX: 190,
      railX1: 95,
      railX2: 185,
      railMeters: 120,
      railLabel: "120 cm",
    },
    {
      max: 300,
      step: 1,
      floor: 20,
      tolerance: 6,
      sceneAlt: "Two shelves beside a 120 cm rail",
      fact: (d) => `The shelves are ${d} apart.`,
    },
  ),
  spatial(
    "practice-spatial-map-c",
    "How far apart are the two pins? The green bar is 2.5 km.",
    "kilometres",
    {
      kind: "spatial",
      orientation: "diagonal",
      leftX: 55,
      leftY: 50,
      rightX: 285,
      rightY: 170,
      railX1: 45,
      railX2: 145,
      railMeters: 2.5,
      railLabel: "2.5 km",
    },
    {
      max: 15,
      step: 0.1,
      floor: 0.5,
      tolerance: 0.2,
      sceneAlt: "Two map pins with a 2.5 km scale bar",
      fact: (d) => `As the crow flies, the pins are ${d} apart.`,
    },
  ),
  spatial(
    "practice-spatial-desk-b",
    "How far apart are the two marks? The green ruler is 30 cm.",
    "centimetres",
    { kind: "spatial", leftX: 55, rightX: 275, railX1: 100, railX2: 190, railMeters: 30, railLabel: "30 cm" },
    {
      max: 120,
      step: 1,
      floor: 6,
      tolerance: 3,
      sceneAlt: "Two marks beside a 30 cm ruler",
      fact: (d) => `The marks are ${d} apart.`,
    },
  ),
  spatial(
    "practice-spatial-perspective-b",
    "The green rail at the front is 12 metres. How far apart are the two posts at the back?",
    "metres",
    {
      kind: "spatial",
      leftX: 90,
      rightX: 270,
      railX1: 40,
      railX2: 220,
      railMeters: 12,
      farScale: 0.45,
    },
    {
      max: 50,
      step: 0.5,
      floor: 2,
      tolerance: 0.6,
      sceneAlt: "Perspective field with a 12 metre front rail",
      fact: (d) => `The posts are ${d} apart. Perspective shrinks the back of the field.`,
    },
  ),
];

const MEMORY: Fixture[] = [
  {
    id: "practice-memory-color-blue",
    version: 1,
    type: "visual_memory",
    title: "Visual memory",
    prompt: "Which color appeared most often?",
    timer: { exposureMs: 3_200, answerMs: 8_000 },
    interaction: { kind: "choice", choices: COLOR_CHOICES },
    scoring: { method: "binary" },
    answer: { kind: "choice", id: "blue", display: "Blue" },
    fact: "Blue appeared six times, just ahead of red with five.",
    scene: {
      kind: "memory",
      shapes: memoryLayout(
        [
          ...repeat(3, { shape: "circle", color: BLUE }),
          ...repeat(3, { shape: "square", color: BLUE }),
          ...repeat(3, { shape: "circle", color: RED }),
          ...repeat(2, { shape: "square", color: RED }),
          ...repeat(2, { shape: "circle", color: YELLOW }),
          { shape: "square", color: YELLOW },
          ...repeat(2, { shape: "circle", color: GREEN }),
          { shape: "square", color: GREEN },
        ],
        601,
      ),
    },
    sceneAlt: "Colored shapes with blue ahead",
  },
  {
    id: "practice-memory-color-red",
    version: 1,
    type: "visual_memory",
    title: "Visual memory",
    prompt: "Which color appeared most often?",
    timer: { exposureMs: 3_200, answerMs: 8_000 },
    interaction: { kind: "choice", choices: COLOR_CHOICES },
    scoring: { method: "binary" },
    answer: { kind: "choice", id: "red", display: "Red" },
    fact: "Red appeared seven times, ahead of green with five.",
    scene: {
      kind: "memory",
      shapes: memoryLayout(
        [
          ...repeat(4, { shape: "circle", color: RED }),
          ...repeat(3, { shape: "square", color: RED }),
          ...repeat(3, { shape: "circle", color: GREEN }),
          ...repeat(2, { shape: "square", color: GREEN }),
          ...repeat(2, { shape: "circle", color: BLUE }),
          { shape: "square", color: BLUE },
          ...repeat(2, { shape: "circle", color: YELLOW }),
          { shape: "square", color: YELLOW },
        ],
        607,
      ),
    },
    sceneAlt: "Colored shapes with red ahead",
  },
  {
    id: "practice-memory-shapes-circles",
    version: 1,
    type: "visual_memory",
    title: "Visual memory",
    prompt: "Which shape appeared most often?",
    timer: { exposureMs: 3_400, answerMs: 8_000 },
    interaction: {
      kind: "choice",
      choices: [
        { id: "circle", label: "Circles" },
        { id: "square", label: "Squares" },
        { id: "triangle", label: "Triangles" },
      ],
    },
    scoring: { method: "binary" },
    answer: { kind: "choice", id: "circle", display: "Circles" },
    fact: "There were seven circles, five squares, and four triangles.",
    scene: {
      kind: "memory",
      shapes: memoryLayout(
        [
          ...repeat(3, { shape: "circle", color: BLUE }),
          ...repeat(2, { shape: "circle", color: RED }),
          ...repeat(2, { shape: "circle", color: GREEN }),
          ...repeat(2, { shape: "square", color: YELLOW }),
          ...repeat(2, { shape: "square", color: RED }),
          { shape: "square", color: BLUE },
          ...repeat(2, { shape: "triangle", color: GREEN }),
          ...repeat(2, { shape: "triangle", color: YELLOW }),
        ],
        613,
      ),
    },
    sceneAlt: "Mixed shapes with circles ahead",
  },
  {
    id: "practice-memory-circles-vs-squares",
    version: 1,
    type: "visual_memory",
    title: "Visual memory",
    prompt: "Were there more circles or more squares?",
    timer: { exposureMs: 3_000, answerMs: 7_000 },
    interaction: {
      kind: "choice",
      choices: [
        { id: "circle", label: "More circles" },
        { id: "square", label: "More squares" },
      ],
    },
    scoring: { method: "binary" },
    answer: { kind: "choice", id: "circle", display: "More circles" },
    fact: "There were ten circles and eight squares.",
    scene: {
      kind: "memory",
      shapes: memoryLayout(
        [
          ...repeat(4, { shape: "circle", color: BLUE, size: 12 }),
          ...repeat(3, { shape: "circle", color: RED, size: 12 }),
          ...repeat(3, { shape: "circle", color: GREEN, size: 12 }),
          ...repeat(3, { shape: "square", color: YELLOW, size: 14 }),
          ...repeat(3, { shape: "square", color: RED, size: 14 }),
          ...repeat(2, { shape: "square", color: BLUE, size: 14 }),
        ],
        617,
      ),
    },
    sceneAlt: "Circles and squares in close counts",
  },
  {
    id: "practice-memory-flash-red",
    version: 1,
    type: "visual_memory",
    title: "Visual memory",
    prompt: "Across both flashes, which color appeared most often?",
    timer: { exposureMs: 3_600, answerMs: 8_000 },
    interaction: { kind: "choice", choices: COLOR_CHOICES },
    scoring: { method: "binary" },
    answer: { kind: "choice", id: "red", display: "Red" },
    fact: "Across both flashes, red appeared seven times, ahead of blue with five.",
    scene: {
      kind: "memory",
      flashMs: 3_400,
      shapes: memoryLayout(
        [
          ...repeat(3, { shape: "circle", color: RED, flash: 1 }),
          ...repeat(2, { shape: "square", color: BLUE, flash: 1 }),
          { shape: "circle", color: GREEN, flash: 1 },
          { shape: "square", color: YELLOW, flash: 1 },
          ...repeat(4, { shape: "square", color: RED, flash: 2 }),
          ...repeat(3, { shape: "circle", color: BLUE, flash: 2 }),
          { shape: "circle", color: GREEN, flash: 2 },
          { shape: "square", color: YELLOW, flash: 2 },
        ],
        619,
      ),
    },
    sceneAlt: "Two flashes of colored shapes",
  },
  {
    id: "practice-memory-shades-sky",
    version: 2,
    type: "visual_memory",
    title: "Visual memory",
    prompt: "Which shade appeared most often?",
    timer: { exposureMs: 3_600, answerMs: 8_000 },
    interaction: {
      kind: "choice",
      choices: [...SHADE_CHOICES],
    },
    scoring: { method: "binary" },
    answer: { kind: "choice", id: "sky", display: "Sky blue" },
    fact: "Sky blue appeared six times, navy five, forest four, and leaf three.",
    scene: {
      kind: "memory",
      shapes: memoryLayout(
        [
          ...repeat(3, { shape: "circle", color: SKY }),
          ...repeat(3, { shape: "square", color: SKY }),
          ...repeat(3, { shape: "circle", color: NAVY }),
          ...repeat(2, { shape: "square", color: NAVY }),
          ...repeat(2, { shape: "circle", color: FOREST }),
          ...repeat(2, { shape: "square", color: FOREST }),
          ...repeat(2, { shape: "circle", color: LEAF }),
          { shape: "square", color: LEAF },
        ],
        631,
      ),
    },
    sceneAlt: "Close blue and green shades with sky ahead",
  },
  {
    id: "practice-memory-color-green",
    version: 1,
    type: "visual_memory",
    title: "Visual memory",
    prompt: "Which color appeared most often?",
    timer: { exposureMs: 3_200, answerMs: 8_000 },
    interaction: { kind: "choice", choices: COLOR_CHOICES },
    scoring: { method: "binary" },
    answer: { kind: "choice", id: "green", display: "Green" },
    fact: "Green appeared seven times, ahead of yellow with five.",
    scene: {
      kind: "memory",
      shapes: memoryLayout(
        [
          ...repeat(4, { shape: "circle", color: GREEN }),
          ...repeat(3, { shape: "square", color: GREEN }),
          ...repeat(3, { shape: "circle", color: YELLOW }),
          ...repeat(2, { shape: "square", color: YELLOW }),
          ...repeat(2, { shape: "circle", color: BLUE }),
          { shape: "square", color: BLUE },
          ...repeat(2, { shape: "circle", color: RED }),
          { shape: "square", color: RED },
        ],
        641,
      ),
    },
    sceneAlt: "Colored shapes with green ahead",
  },
  {
    id: "practice-memory-shapes-squares",
    version: 1,
    type: "visual_memory",
    title: "Visual memory",
    prompt: "Which shape appeared most often?",
    timer: { exposureMs: 3_400, answerMs: 8_000 },
    interaction: {
      kind: "choice",
      choices: [
        { id: "circle", label: "Circles" },
        { id: "square", label: "Squares" },
        { id: "triangle", label: "Triangles" },
      ],
    },
    scoring: { method: "binary" },
    answer: { kind: "choice", id: "square", display: "Squares" },
    fact: "There were eight squares, five circles, and four triangles.",
    scene: {
      kind: "memory",
      shapes: memoryLayout(
        [
          ...repeat(3, { shape: "square", color: BLUE }),
          ...repeat(3, { shape: "square", color: RED }),
          ...repeat(2, { shape: "square", color: GREEN }),
          ...repeat(2, { shape: "circle", color: YELLOW }),
          ...repeat(2, { shape: "circle", color: BLUE }),
          { shape: "circle", color: RED },
          ...repeat(2, { shape: "triangle", color: GREEN }),
          ...repeat(2, { shape: "triangle", color: YELLOW }),
        ],
        643,
      ),
    },
    sceneAlt: "Mixed shapes with squares ahead",
  },
  {
    id: "practice-memory-triangles-vs-circles",
    version: 1,
    type: "visual_memory",
    title: "Visual memory",
    prompt: "Were there more triangles or more circles?",
    timer: { exposureMs: 3_000, answerMs: 7_000 },
    interaction: {
      kind: "choice",
      choices: [
        { id: "triangle", label: "More triangles" },
        { id: "circle", label: "More circles" },
      ],
    },
    scoring: { method: "binary" },
    answer: { kind: "choice", id: "triangle", display: "More triangles" },
    fact: "There were nine triangles and seven circles.",
    scene: {
      kind: "memory",
      shapes: memoryLayout(
        [
          ...repeat(3, { shape: "triangle", color: GREEN, size: 13 }),
          ...repeat(3, { shape: "triangle", color: YELLOW, size: 13 }),
          ...repeat(3, { shape: "triangle", color: RED, size: 13 }),
          ...repeat(3, { shape: "circle", color: BLUE, size: 12 }),
          ...repeat(2, { shape: "circle", color: RED, size: 12 }),
          ...repeat(2, { shape: "circle", color: GREEN, size: 12 }),
        ],
        647,
      ),
    },
    sceneAlt: "Triangles and circles in close counts",
  },
  {
    id: "practice-memory-flash-blue",
    version: 1,
    type: "visual_memory",
    title: "Visual memory",
    prompt: "Across both flashes, which color appeared most often?",
    timer: { exposureMs: 3_600, answerMs: 8_000 },
    interaction: { kind: "choice", choices: COLOR_CHOICES },
    scoring: { method: "binary" },
    answer: { kind: "choice", id: "blue", display: "Blue" },
    fact: "Across both flashes, blue appeared eight times, ahead of yellow with five.",
    scene: {
      kind: "memory",
      flashMs: 3_400,
      shapes: memoryLayout(
        [
          ...repeat(4, { shape: "circle", color: BLUE, flash: 1 }),
          ...repeat(2, { shape: "square", color: YELLOW, flash: 1 }),
          { shape: "circle", color: RED, flash: 1 },
          { shape: "square", color: GREEN, flash: 1 },
          ...repeat(4, { shape: "square", color: BLUE, flash: 2 }),
          ...repeat(3, { shape: "circle", color: YELLOW, flash: 2 }),
          { shape: "circle", color: RED, flash: 2 },
          { shape: "square", color: GREEN, flash: 2 },
        ],
        653,
      ),
    },
    sceneAlt: "Two flashes of colored shapes with blue ahead",
  },
  {
    id: "practice-memory-shades-forest",
    version: 2,
    type: "visual_memory",
    title: "Visual memory",
    prompt: "Which shade appeared most often?",
    timer: { exposureMs: 3_600, answerMs: 8_000 },
    interaction: {
      kind: "choice",
      choices: [...SHADE_CHOICES],
    },
    scoring: { method: "binary" },
    answer: { kind: "choice", id: "forest", display: "Forest green" },
    fact: "Forest green appeared seven times, leaf five, sky four, and navy three.",
    scene: {
      kind: "memory",
      shapes: memoryLayout(
        [
          ...repeat(4, { shape: "circle", color: FOREST }),
          ...repeat(3, { shape: "square", color: FOREST }),
          ...repeat(3, { shape: "circle", color: LEAF }),
          ...repeat(2, { shape: "square", color: LEAF }),
          ...repeat(2, { shape: "circle", color: SKY }),
          ...repeat(2, { shape: "square", color: SKY }),
          ...repeat(2, { shape: "circle", color: NAVY }),
          { shape: "square", color: NAVY },
        ],
        659,
      ),
    },
    sceneAlt: "Close blue and green shades with forest ahead",
  },
];

const PREDICT: Fixture[] = [
  predict(
    "practice-predict-peg-right",
    "The ball is heading for the peg. Mark exactly where it will land.",
    withAutoPause({
      ...BOARD,
      x0: 28,
      y0: 40,
      vx: 120,
      vy: -80,
      pegs: [{ x: 100, y: 110, r: 16 }],
      bins: PREDICT_BINS,
    }),
    "An early kick from a low peg sends the ball deep into the right side.",
  ),
  predict(
    "practice-predict-peg-center",
    "The ball is heading for the peg. Mark exactly where it will land.",
    withAutoPause({
      ...BOARD,
      x0: 28,
      y0: 40,
      vx: 160,
      vy: -120,
      pegs: [{ x: 220, y: 150, r: 16 }],
      bins: PREDICT_BINS,
    }),
    "It looked bound for the right, but the peg dropped it nearer the center.",
  ),
  predict(
    "practice-predict-two-pegs-right",
    "Two pegs stand in the way. Mark exactly where the ball will land.",
    withAutoPause({
      ...BOARD,
      x0: 28,
      y0: 36,
      vx: 170,
      vy: -80,
      pegs: [
        { x: 110, y: 100, r: 14 },
        { x: 200, y: 160, r: 14 },
      ],
      bins: PREDICT_BINS,
    }),
    "Either peg alone lands elsewhere; together they push the ball farther right.",
  ),
  predict(
    "practice-predict-two-pegs-center",
    "Two pegs stand in the way. Mark exactly where the ball will land.",
    withAutoPause({
      ...BOARD,
      x0: 28,
      y0: 36,
      vx: 200,
      vy: -80,
      pegs: [
        { x: 170, y: 130, r: 14 },
        { x: 230, y: 140, r: 14 },
      ],
      bins: PREDICT_BINS,
    }),
    "The first peg alone would go right; the second knocks it back toward the center.",
  ),
  predict(
    "practice-predict-wall-left",
    "The box has walls. Mark exactly where the ball will land.",
    withAutoPause({
      ...BOARD,
      x0: 40,
      y0: 100,
      vx: 280,
      vy: -160,
      walls: true,
      pegs: [{ x: 250, y: 120, r: 14 }],
      bins: PREDICT_BINS,
    }),
    "After the wall bounce, the peg on the right shoved the ball toward the left.",
  ),
  predict(
    "practice-predict-wall-center",
    "The box has walls. Mark exactly where the ball will land.",
    withAutoPause({
      ...BOARD,
      x0: 40,
      y0: 100,
      vx: 280,
      vy: -220,
      walls: true,
      pegs: [{ x: 60, y: 150, r: 14 }],
      bins: PREDICT_BINS,
    }),
    "The wall bounce drops it near the center. The peg barely matters.",
  ),
  predict(
    "practice-predict-lob-center",
    "A high lob is heading for the peg. Mark exactly where it will land.",
    withAutoPause({
      ...BOARD,
      x0: 28,
      y0: 180,
      vx: 130,
      vy: -300,
      pegs: [{ x: 180, y: 80, r: 16 }],
      bins: PREDICT_BINS,
    }),
    "The lob clipped the peg and settled near the center instead of farther right.",
  ),
  predict(
    "practice-predict-five-right",
    "Mark exactly where the ball will land after the peg.",
    withAutoPause({
      ...BOARD,
      x0: 28,
      y0: 40,
      vx: 120,
      vy: -120,
      pegs: [{ x: 140, y: 130, r: 16 }],
      bins: FIVE_BINS,
    }),
    "It landed well into the right half. A mark a little farther right still scores well.",
  ),
  predict(
    "practice-predict-five-far-left",
    "Mark exactly where the ball will land after the peg.",
    withAutoPause({
      ...BOARD,
      x0: 28,
      y0: 40,
      vx: 120,
      vy: -120,
      pegs: [{ x: 160, y: 110, r: 16 }],
      bins: FIVE_BINS,
    }),
    "A hard bounce sent it toward the far left. A mark a little less left would still score well.",
  ),
  predict(
    "practice-predict-five-far-right",
    "Mark exactly where the ball will land after the peg.",
    withAutoPause({
      ...BOARD,
      x0: 28,
      y0: 40,
      vx: 120,
      vy: -80,
      pegs: [{ x: 100, y: 110, r: 16 }],
      bins: FIVE_BINS,
    }),
    "The early kick carried all the way deep into the far right.",
  ),
  predict(
    "practice-predict-five-middle",
    "Mark exactly where the ball will land after the peg.",
    withAutoPause({
      ...BOARD,
      x0: 28,
      y0: 40,
      vx: 160,
      vy: -120,
      pegs: [{ x: 220, y: 150, r: 16 }],
      bins: FIVE_BINS,
    }),
    "It looked headed for the right half, but the peg dropped it nearer the middle.",
  ),
  predict(
    "practice-predict-soft-right",
    "The ball is heading for the peg. Mark exactly where it will land.",
    withAutoPause({
      ...BOARD,
      x0: 28,
      y0: 50,
      vx: 90,
      vy: -60,
      pegs: [{ x: 90, y: 140, r: 18 }],
      bins: PREDICT_BINS,
    }),
    "A soft early kick still carries deep into the right side.",
  ),
  predict(
    "practice-predict-wall-deep-left",
    "The box has walls. Mark exactly where the ball will land.",
    withAutoPause({
      ...BOARD,
      x0: 50,
      y0: 80,
      vx: 260,
      vy: -140,
      walls: true,
      pegs: [{ x: 240, y: 100, r: 15 }],
      bins: PREDICT_BINS,
    }),
    "After the wall bounce, the peg shoved the ball deep toward the left.",
  ),
  predict(
    "practice-predict-lob-left",
    "A high lob is heading for the peg. Mark exactly where it will land.",
    withAutoPause({
      ...BOARD,
      x0: 40,
      y0: 180,
      vx: 100,
      vy: -320,
      pegs: [{ x: 140, y: 60, r: 16 }],
      bins: PREDICT_BINS,
    }),
    "The lob clipped the peg and dropped back near the left instead of sailing on.",
  ),
  predict(
    "practice-predict-wall-soft-right",
    "The box has walls. Mark exactly where the ball will land.",
    withAutoPause({
      ...BOARD,
      x0: 60,
      y0: 90,
      vx: 240,
      vy: -180,
      walls: true,
      pegs: [{ x: 280, y: 140, r: 14 }],
      bins: PREDICT_BINS,
    }),
    "The wall bounce and late peg leave it near the far right.",
  ),
  predict(
    "practice-predict-wall-mid-right",
    "The box has walls. Mark exactly where the ball will land.",
    withAutoPause({
      ...BOARD,
      x0: 45,
      y0: 110,
      vx: 250,
      vy: -200,
      walls: true,
      pegs: [{ x: 90, y: 130, r: 14 }],
      bins: PREDICT_BINS,
    }),
    "After the bounce, the low peg nudged it into the right half.",
  ),
  predict(
    "practice-predict-five-soft-right",
    "Mark exactly where the ball will land after the peg.",
    withAutoPause({
      ...BOARD,
      x0: 28,
      y0: 48,
      vx: 95,
      vy: -70,
      pegs: [{ x: 95, y: 135, r: 16 }],
      bins: FIVE_BINS,
    }),
    "A soft kick still lands well into the right half.",
  ),
];

const SIZE: Fixture[] = [
  size(
    "practice-size-bus-car",
    "A city bus is 12 metres long. Resize the car to its real length beside it.",
    {
      kind: "size",
      referenceLabel: "bus",
      referenceLength: 12,
      referenceUnit: "metres",
      targetLabel: "car",
      referenceIcon: "bus",
      targetIcon: "car",
      minPercent: 15,
      maxPercent: 80,
    },
    4.5,
    "38% of the bus (4.5 metres)",
    "A typical car is about 4.5 metres long, a bit over a third of a 12-metre city bus.",
  ),
  size(
    "practice-size-pitch-whale",
    "A football pitch is 105 metres long. Resize the blue whale to its real length beside it.",
    {
      kind: "size",
      referenceLabel: "football pitch",
      referenceLength: 105,
      referenceUnit: "metres",
      targetLabel: "blue whale",
      referenceIcon: "pitch",
      targetIcon: "whale",
      minPercent: 10,
      maxPercent: 60,
    },
    30,
    "29% of the pitch (30 metres)",
    "A 30-metre blue whale spans a bit under a third of a football pitch.",
  ),
  size(
    "practice-size-person-giraffe",
    "A person is 1.75 metres tall. Resize the giraffe to its real height beside them.",
    {
      kind: "size",
      referenceLabel: "person",
      referenceLength: 1.75,
      referenceUnit: "metres",
      targetLabel: "giraffe",
      referenceIcon: "person",
      targetIcon: "giraffe",
      axis: "height",
      minPercent: 150,
      maxPercent: 500,
    },
    5.5,
    "3.1× the person (5.5 metres)",
    "A tall giraffe is about 5.5 metres, a bit over three people stacked head to toe.",
    { method: "ratio", floor: 0.5, tolerance: 0.25 },
  ),
  size(
    "practice-size-statue-tower",
    "The Statue of Liberty is 93 metres tall, pedestal included. Now flip it: resize the Eiffel Tower beside it.",
    {
      kind: "size",
      referenceLabel: "Statue of Liberty",
      referenceLength: 93,
      referenceUnit: "metres",
      targetLabel: "Eiffel Tower",
      referenceIcon: "statue",
      targetIcon: "tower",
      axis: "height",
      minPercent: 150,
      maxPercent: 600,
    },
    330,
    "3.5× the statue (330 metres)",
    "The Eiffel Tower is about three and a half Statues of Liberty tall. Scaling up from a big landmark is still tricky.",
    { method: "ratio", floor: 0.5, tolerance: 0.25 },
  ),
  size(
    "practice-size-bus-person-height",
    "A city bus is about 3 metres tall. Resize the person to their real height beside it.",
    {
      kind: "size",
      referenceLabel: "bus",
      referenceLength: 3,
      referenceUnit: "metres",
      targetLabel: "person",
      referenceIcon: "bus",
      targetIcon: "person",
      axis: "height",
      minPercent: 20,
      maxPercent: 90,
    },
    1.75,
    "58% of the bus (1.75 metres)",
    "An adult comes up a bit over halfway on a city bus.",
  ),
  size(
    "practice-size-whale-bus",
    "A blue whale is about 30 metres long. Resize the city bus to its real length beside it.",
    {
      kind: "size",
      referenceLabel: "blue whale",
      referenceLength: 30,
      referenceUnit: "metres",
      targetLabel: "bus",
      referenceIcon: "whale",
      targetIcon: "bus",
      minPercent: 15,
      maxPercent: 80,
    },
    12,
    "40% of the whale (12 metres)",
    "A 12-metre city bus is about two fifths as long as a blue whale.",
  ),
  size(
    "practice-size-pitch-bus",
    "A football pitch is 105 metres long. Resize the city bus to its real length beside it.",
    {
      kind: "size",
      referenceLabel: "football pitch",
      referenceLength: 105,
      referenceUnit: "metres",
      targetLabel: "bus",
      referenceIcon: "pitch",
      targetIcon: "bus",
      minPercent: 5,
      maxPercent: 40,
    },
    12,
    "11% of the pitch (12 metres)",
    "A city bus is only about a ninth the length of a football pitch.",
  ),
  size(
    "practice-size-car-person-height",
    "A typical car is about 1.5 metres tall. Resize the person to their real height beside it.",
    {
      kind: "size",
      referenceLabel: "car",
      referenceLength: 1.5,
      referenceUnit: "metres",
      targetLabel: "person",
      referenceIcon: "car",
      targetIcon: "person",
      axis: "height",
      minPercent: 80,
      maxPercent: 160,
    },
    1.75,
    "117% of the car (1.75 metres)",
    "An adult stands a bit taller than a typical car is high.",
    { method: "ratio", floor: 0.15, tolerance: 0.08 },
  ),
  size(
    "practice-size-giraffe-person",
    "A giraffe is about 5.5 metres tall. Resize the person to their real height beside it.",
    {
      kind: "size",
      referenceLabel: "giraffe",
      referenceLength: 5.5,
      referenceUnit: "metres",
      targetLabel: "person",
      referenceIcon: "giraffe",
      targetIcon: "person",
      axis: "height",
      minPercent: 15,
      maxPercent: 60,
    },
    1.75,
    "32% of the giraffe (1.75 metres)",
    "An adult is about a third as tall as a giraffe.",
  ),
  size(
    "practice-size-whale-car",
    "A blue whale is about 30 metres long. Resize the car to its real length beside it.",
    {
      kind: "size",
      referenceLabel: "blue whale",
      referenceLength: 30,
      referenceUnit: "metres",
      targetLabel: "car",
      referenceIcon: "whale",
      targetIcon: "car",
      minPercent: 5,
      maxPercent: 40,
    },
    4.5,
    "15% of the whale (4.5 metres)",
    "A typical car is about 15% as long as a blue whale.",
  ),
];

const TEXT: Fixture[] = [
  numerical(
    "practice-numerical-amazon",
    "How long is the Amazon River?",
    "kilometres",
    { max: 12_000, step: 50 },
    { floor: 500, tolerance: 100 },
    6_400,
    "About 6,400 kilometres",
    "The Amazon is about 6,400 kilometres long, neck and neck with the Nile depending on how you measure.",
  ),
  numerical(
    "practice-numerical-sahara",
    "About how large is the Sahara Desert?",
    "million square kilometres",
    { max: 20, step: 0.1 },
    { floor: 1, tolerance: 0.5 },
    9.2,
    "About 9.2 million km²",
    "The Sahara covers roughly 9.2 million square kilometres, about the size of China or the United States.",
  ),
  numerical(
    "practice-numerical-olympic-pool",
    "How long is an Olympic swimming pool?",
    "metres",
    { max: 100, step: 1 },
    { floor: 5, tolerance: 1 },
    50,
    "50 metres",
    "An Olympic pool is 50 metres long and at least 2 metres deep.",
  ),
  numerical(
    "practice-numerical-light-year",
    "About how many kilometres are in one light-year?",
    "trillion kilometres",
    { max: 20, step: 0.1 },
    { floor: 1, tolerance: 0.5 },
    9.5,
    "About 9.5 trillion kilometres",
    "A light-year is roughly 9.5 trillion kilometres, the distance light travels in a year.",
  ),
  numerical(
    "practice-numerical-chess",
    "How many squares are on a chessboard?",
    "squares",
    { max: 200, step: 1 },
    { floor: 8, tolerance: 0 },
    64,
    "64 squares",
    "A chessboard is an 8×8 grid of 64 squares.",
  ),
  numerical(
    "practice-numerical-marathon",
    "How long is a marathon?",
    "kilometres",
    { max: 80, step: 0.1 },
    { floor: 2, tolerance: 0.5 },
    42.2,
    "42.2 kilometres",
    "A marathon is 42.195 kilometres, usually rounded to 42.2.",
  ),
  percentage(
    "practice-percentage-earth-land-ice",
    "What percentage of Earth's land surface is covered by ice?",
    10,
    20,
    "About 10% of Earth's land is permanently covered by ice, mostly in Antarctica and Greenland.",
  ),
  percentage(
    "practice-percentage-saltwater-fish",
    "Roughly what percentage of fish species live in salt water?",
    58,
    25,
    "A bit over half of known fish species, around 58%, live in salt water.",
  ),
  percentage(
    "practice-percentage-gold-jewelry",
    "About what percentage of mined gold ends up in jewelry?",
    50,
    25,
    "Roughly half of all mined gold is used in jewelry.",
  ),
  percentage(
    "practice-percentage-bees-honey",
    "About what percentage of the world's food crops depend on pollinators like bees?",
    35,
    25,
    "Around one third of global food crops depend to some degree on animal pollinators.",
  ),
  percentage(
    "practice-percentage-plastic-recycled",
    "Roughly what percentage of plastic ever produced has been recycled?",
    9,
    20,
    "Only about 9% of all plastic ever made has been recycled.",
  ),
  percentage(
    "practice-percentage-human-dna",
    "Humans and chimpanzees share about what percentage of their DNA?",
    98,
    15,
    "Humans and chimpanzees share roughly 98% of their DNA.",
  ),
  numerical(
    "practice-numerical-nile",
    "How long is the Nile River?",
    "kilometres",
    { max: 12_000, step: 50 },
    { floor: 500, tolerance: 100 },
    6_650,
    "About 6,650 kilometres",
    "The Nile is about 6,650 kilometres long, often listed as the world's longest river.",
  ),
  numerical(
    "practice-numerical-pacific",
    "About how deep is the average Pacific Ocean?",
    "metres",
    { max: 10_000, step: 50 },
    { floor: 400, tolerance: 80 },
    4_000,
    "About 4,000 metres",
    "The Pacific averages around 4,000 metres deep, far shallower than its deepest trenches.",
  ),
  numerical(
    "practice-numerical-cheetah",
    "About how fast can a cheetah sprint?",
    "kilometres per hour",
    { max: 150, step: 1 },
    { floor: 10, tolerance: 3 },
    100,
    "About 100 km/h",
    "Cheetahs can hit roughly 100 kilometres per hour in a short sprint.",
  ),
  numerical(
    "practice-numerical-earth-moon",
    "About how far is the Moon from Earth on average?",
    "kilometres",
    { max: 600_000, step: 1_000 },
    { floor: 20_000, tolerance: 5_000 },
    384_000,
    "About 384,000 kilometres",
    "The average Earth-Moon distance is about 384,000 kilometres.",
  ),
  numerical(
    "practice-numerical-blue-whale-heart",
    "About how heavy is a blue whale's heart?",
    "kilograms",
    { max: 1_000, step: 5 },
    { floor: 40, tolerance: 10 },
    180,
    "About 180 kilograms",
    "A blue whale's heart weighs around 180 kilograms, roughly the size of a small car's engine block.",
  ),
  percentage(
    "practice-percentage-earth-oxygen",
    "About what percentage of Earth's atmosphere is oxygen?",
    21,
    15,
    "Oxygen makes up about 21% of Earth's atmosphere by volume.",
  ),
  percentage(
    "practice-percentage-sleep",
    "Roughly what percentage of a human life is spent sleeping?",
    33,
    20,
    "About a third of a typical human life is spent asleep.",
  ),
  percentage(
    "practice-percentage-freshwater",
    "About what percentage of Earth's water is fresh water?",
    3,
    12,
    "Only about 3% of Earth's water is fresh; most of that is locked in ice.",
  ),
  percentage(
    "practice-percentage-internet-users",
    "Roughly what percentage of the world population uses the internet?",
    67,
    25,
    "Around two thirds of people worldwide are internet users.",
  ),
  percentage(
    "practice-percentage-rainforest",
    "The Amazon rainforest produces about what percentage of the world's oxygen?",
    20,
    20,
    "A common figure is about 20%, though the net contribution is debated and often lower.",
  ),
];

/** Parameterized practice-only quizzes. Never appear in the daily lineup. */
export const PRACTICE_BANK_FIXTURES: readonly Fixture[] = [
  ...QUANTITY,
  ...WHICH_SIDE,
  ...TIME,
  ...SPATIAL,
  ...MEMORY,
  ...PREDICT,
  ...SIZE,
  ...TEXT,
];
