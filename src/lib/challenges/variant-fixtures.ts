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

/** Deterministic jittered 6×3 grid; item order is shuffled so colours don't line up. */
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

const BLUE = "#2f6fed";
const RED = "#ef5d3a";
const YELLOW = "#e6b325";
const GREEN = "#2f6f4e";

const QUANTITY_SCORING = { method: "log_proportional", L: 1.1 } as const;

const QUANTITY_VARIANTS: Fixture[] = [
  {
    id: "quantity-clumps",
    version: 1,
    type: "quantity",
    title: "Quantity estimation",
    prompt: "How many dots appeared?",
    unit: "dots",
    timer: { exposureMs: 3_600, answerMs: 8_000 },
    interaction: { kind: "quantity", min: 0, max: 90, step: 1 },
    scoring: QUANTITY_SCORING,
    answer: { kind: "number", value: 46, display: "46 dots" },
    fact: "There were 46 dots in a few tight clumps. Clumps hide dots behind each other, so they're easy to undercount.",
    scene: { kind: "dots", seed: 61, count: 46, layout: "clusters" },
    sceneAlt: "Colorful dots gathered in a few clumps",
  },
  {
    id: "quantity-grid",
    version: 1,
    type: "quantity",
    title: "Quantity estimation",
    prompt: "How many dots appeared?",
    unit: "dots",
    timer: { exposureMs: 3_400, answerMs: 8_000 },
    interaction: { kind: "quantity", min: 0, max: 90, step: 1 },
    scoring: QUANTITY_SCORING,
    answer: { kind: "number", value: 38, display: "38 dots" },
    fact: "There were 38 dots on a gappy grid. Rows tempt you to multiply, but the missing cells throw that off.",
    scene: { kind: "dots", seed: 67, count: 38, layout: "grid" },
    sceneAlt: "Dots arranged on an uneven grid with gaps",
  },
  {
    id: "quantity-rings",
    version: 1,
    type: "quantity",
    title: "Quantity estimation",
    prompt: "How many shapes appeared?",
    unit: "shapes",
    timer: { exposureMs: 3_800, answerMs: 8_000 },
    interaction: { kind: "quantity", min: 0, max: 80, step: 1 },
    scoring: QUANTITY_SCORING,
    answer: { kind: "number", value: 33, display: "33 shapes" },
    fact: "There were 33 shapes on three rings. Circles, squares, and triangles all counted.",
    scene: { kind: "dots", seed: 71, count: 33, layout: "ring", mixedShapes: true },
    sceneAlt: "Mixed shapes arranged on three rings",
  },
  {
    id: "quantity-red-only",
    version: 1,
    type: "quantity",
    title: "Quantity estimation",
    prompt: "How many red items appeared? Ignore the other colors.",
    unit: "red items",
    timer: { exposureMs: 4_200, answerMs: 8_000 },
    interaction: { kind: "quantity", min: 0, max: 60, step: 1 },
    scoring: QUANTITY_SCORING,
    answer: { kind: "number", value: 17, display: "17 red items" },
    fact: "There were 17 red items among 44 in total. Filtering by colour under time pressure is harder than it looks.",
    scene: { kind: "dots", seed: 73, count: 44, mixedShapes: true, subset: { color: "#ef5d3a", count: 17 } },
    sceneAlt: "Mixed shapes in many colors, some of them red",
  },
  {
    id: "quantity-mixed-shapes",
    version: 1,
    type: "quantity",
    title: "Quantity estimation",
    prompt: "How many shapes appeared?",
    unit: "shapes",
    timer: { exposureMs: 3_600, answerMs: 8_000 },
    interaction: { kind: "quantity", min: 0, max: 80, step: 1 },
    scoring: QUANTITY_SCORING,
    answer: { kind: "number", value: 29, display: "29 shapes" },
    fact: "There were 29 shapes. Mixing circles, squares, and triangles splits your attention.",
    scene: { kind: "dots", seed: 79, count: 29, mixedShapes: true },
    sceneAlt: "A scattered mix of circles, squares, and triangles",
  },
];

const TWO_SIDES = {
  kind: "choice",
  choices: [
    { id: "left", label: "Left" },
    { id: "right", label: "Right" },
  ],
} as const;

const THREE_SECTIONS = {
  kind: "choice",
  choices: [
    { id: "left", label: "Left" },
    { id: "middle", label: "Middle" },
    { id: "right", label: "Right" },
  ],
} as const;

const WHICH_SIDE_VARIANTS: Fixture[] = [
  {
    id: "which-side-big-dots",
    version: 1,
    type: "which_side",
    title: "Which side has more?",
    prompt: "Which side has more dots?",
    timer: { answerMs: 7_000 },
    interaction: { ...TWO_SIDES, choices: [...TWO_SIDES.choices] },
    scoring: { method: "binary" },
    answer: { kind: "choice", id: "right", display: "Right" },
    fact: "The right side had 19 small dots; the left had 14 big ones. Bigger dots fill more space, so they feel like more.",
    scene: { kind: "sides", seed: 81, left: 14, right: 19, sizeBias: true },
    sceneAlt: "Big dots on the left, smaller dots on the right",
  },
  {
    id: "which-side-packed",
    version: 1,
    type: "which_side",
    title: "Which side has more?",
    prompt: "Which side has more dots?",
    timer: { answerMs: 7_000 },
    interaction: { ...TWO_SIDES, choices: [...TWO_SIDES.choices] },
    scoring: { method: "binary" },
    answer: { kind: "choice", id: "left", display: "Left" },
    fact: "The left side had 23 dots squeezed into a small patch; the right had 18 spread out. Spread-out dots look like more.",
    scene: { kind: "sides", seed: 83, left: 23, right: 18, packed: 0 },
    sceneAlt: "A tight patch of dots on the left, loose dots on the right",
  },
  {
    id: "which-side-mixed",
    version: 1,
    type: "which_side",
    title: "Which side has more?",
    prompt: "Which side has more dots?",
    timer: { answerMs: 6_500 },
    interaction: { ...TWO_SIDES, choices: [...TWO_SIDES.choices] },
    scoring: { method: "binary" },
    answer: { kind: "choice", id: "right", display: "Right" },
    fact: "The right side had 20 dots and the left had 17. Mixed colours stop you from comparing two solid blocks.",
    scene: { kind: "sides", seed: 89, left: 17, right: 20, mixedColors: true },
    sceneAlt: "Two groups of multicolored dots",
  },
  {
    id: "which-side-three",
    version: 1,
    type: "which_side",
    title: "Which section has more?",
    prompt: "Which section has the most dots?",
    timer: { answerMs: 7_500 },
    interaction: { ...THREE_SECTIONS, choices: [...THREE_SECTIONS.choices] },
    scoring: { method: "binary" },
    answer: { kind: "choice", id: "middle", display: "Middle" },
    fact: "The middle had 16 dots, the right 14, and the left 13.",
    scene: { kind: "sides", seed: 97, left: 13, middle: 16, right: 14 },
    sceneAlt: "Three sections of dots",
  },
  {
    id: "which-side-three-bias",
    version: 1,
    type: "which_side",
    title: "Which section has more?",
    prompt: "Which section has the most dots?",
    timer: { answerMs: 7_500 },
    interaction: { ...THREE_SECTIONS, choices: [...THREE_SECTIONS.choices] },
    scoring: { method: "binary" },
    answer: { kind: "choice", id: "right", display: "Right" },
    fact: "The right had 21 small dots, the left 18, and the middle 15 big ones.",
    scene: { kind: "sides", seed: 101, left: 18, middle: 15, right: 21, sizeBias: true },
    sceneAlt: "Three sections with dots of different sizes",
  },
];

const COLOR_CHOICES = [
  { id: "blue", label: "Blue", swatch: BLUE },
  { id: "red", label: "Red", swatch: RED },
  { id: "yellow", label: "Yellow", swatch: YELLOW },
  { id: "green", label: "Green", swatch: GREEN },
];

const NAVY = "#1f3a8a";
const SKY = "#4f8ff0";
const FOREST = "#1f5c3a";
const LEAF = "#5fae4f";

const SHADE_CHOICES = [
  { id: "navy", label: "Navy", swatch: NAVY },
  { id: "sky", label: "Sky blue", swatch: SKY },
  { id: "forest", label: "Forest green", swatch: FOREST },
  { id: "leaf", label: "Leaf green", swatch: LEAF },
];

const MEMORY_VARIANTS: Fixture[] = [
  {
    id: "visual-memory-shapes",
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
    answer: { kind: "choice", id: "triangle", display: "Triangles" },
    fact: "There were six triangles, five circles, and four squares. Colours were spread evenly to throw you off.",
    scene: {
      kind: "memory",
      shapes: memoryLayout(
        [
          ...repeat(2, { shape: "triangle", color: BLUE }),
          ...repeat(2, { shape: "triangle", color: GREEN }),
          { shape: "triangle", color: RED },
          { shape: "triangle", color: YELLOW },
          ...repeat(2, { shape: "circle", color: RED }),
          { shape: "circle", color: BLUE },
          { shape: "circle", color: YELLOW },
          { shape: "circle", color: GREEN },
          ...repeat(2, { shape: "square", color: YELLOW }),
          { shape: "square", color: RED },
          { shape: "square", color: BLUE },
        ],
        211,
      ),
    },
    sceneAlt: "Circles, squares, and triangles in four colors",
  },
  {
    id: "visual-memory-circles-squares",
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
    answer: { kind: "choice", id: "square", display: "More squares" },
    fact: "There were nine small squares and eight big circles. Big shapes grab more attention than their numbers deserve.",
    scene: {
      kind: "memory",
      shapes: memoryLayout(
        [
          ...repeat(3, { shape: "circle", color: BLUE, size: 16 }),
          ...repeat(3, { shape: "circle", color: RED, size: 16 }),
          ...repeat(2, { shape: "circle", color: GREEN, size: 15 }),
          ...repeat(3, { shape: "square", color: BLUE, size: 9 }),
          ...repeat(3, { shape: "square", color: RED, size: 9 }),
          ...repeat(3, { shape: "square", color: YELLOW, size: 9 }),
        ],
        223,
      ),
    },
    sceneAlt: "Big circles and small squares",
  },
  {
    id: "visual-memory-flash",
    version: 2,
    type: "visual_memory",
    title: "Visual memory",
    prompt: "Across both flashes, which color appeared most often?",
    timer: { exposureMs: 3_600, answerMs: 8_000 },
    interaction: { kind: "choice", choices: [...COLOR_CHOICES] },
    scoring: { method: "binary" },
    answer: { kind: "choice", id: "blue", display: "Blue" },
    fact: "Red led the first flash, but blue took over in the second: six blue overall against five red, three green, and two yellow.",
    scene: {
      kind: "memory",
      flashMs: 3_400,
      shapes: memoryLayout(
        [
          ...repeat(4, { shape: "circle", color: RED, flash: 1 }),
          ...repeat(2, { shape: "square", color: BLUE, flash: 1 }),
          { shape: "circle", color: GREEN, flash: 1 },
          { shape: "square", color: YELLOW, flash: 1 },
          ...repeat(4, { shape: "square", color: BLUE, flash: 2 }),
          { shape: "circle", color: RED, flash: 2 },
          ...repeat(2, { shape: "circle", color: GREEN, flash: 2 }),
          { shape: "square", color: YELLOW, flash: 2 },
        ],
        227,
      ),
    },
    sceneAlt: "Colored shapes shown in two quick flashes",
  },
  {
    id: "visual-memory-shades",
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
    fact: "Forest green appeared six times, leaf green five, navy four, and sky blue three.",
    scene: {
      kind: "memory",
      shapes: memoryLayout(
        [
          ...repeat(3, { shape: "circle", color: FOREST }),
          ...repeat(3, { shape: "square", color: FOREST }),
          ...repeat(3, { shape: "circle", color: LEAF }),
          ...repeat(2, { shape: "square", color: LEAF }),
          ...repeat(2, { shape: "circle", color: NAVY }),
          ...repeat(2, { shape: "square", color: NAVY }),
          ...repeat(2, { shape: "circle", color: SKY }),
          { shape: "square", color: SKY },
        ],
        229,
      ),
    },
    sceneAlt: "Shapes in two shades of blue and two shades of green",
  },
];

function spatialFixture(options: {
  id: string;
  prompt: string;
  unit: string;
  scene: SpatialScene;
  max: number;
  step: number;
  floor: number;
  tolerance: number;
  sceneAlt: string;
  fact: (display: string) => string;
}): Fixture {
  const value = Math.round(spatialDistance(options.scene) * 10) / 10;
  const display = `${value.toLocaleString("en-US")} ${options.unit}`;
  return {
    id: options.id,
    version: 2,
    type: "spatial",
    title: "Spatial estimation",
    prompt: options.prompt,
    unit: options.unit,
    timer: { answerMs: 12_000 },
    interaction: { kind: "distance", min: 0, max: options.max, step: options.step },
    scoring: { method: "relative", floor: options.floor, tolerance: options.tolerance },
    answer: { kind: "number", value, display },
    fact: options.fact(display),
    scene: options.scene,
    sceneAlt: options.sceneAlt,
  };
}

const SPATIAL_VARIANTS: Fixture[] = [
  spatialFixture({
    id: "spatial-shelves",
    prompt: "How far apart are the two shelves? The green rail is 1 metre.",
    unit: "metres",
    scene: {
      kind: "spatial",
      orientation: "vertical",
      leftX: 52,
      rightX: 196,
      railX1: 120,
      railX2: 200,
      railMeters: 1,
    },
    max: 5,
    step: 0.1,
    floor: 0.25,
    tolerance: 0.05,
    sceneAlt: "Two shelves on a wall beside a 1 metre rail",
    fact: (display) => `The shelves are ${display} apart. Vertical gaps tend to look bigger than the same gap lying flat.`,
  }),
  spatialFixture({
    id: "spatial-map-pins",
    prompt: "How far apart are the two pins? The green bar is 2 km.",
    unit: "kilometres",
    scene: {
      kind: "spatial",
      orientation: "diagonal",
      leftX: 60,
      leftY: 50,
      rightX: 300,
      rightY: 170,
      railX1: 40,
      railX2: 140,
      railMeters: 2,
      railLabel: "2 km",
    },
    max: 15,
    step: 0.1,
    floor: 0.6,
    tolerance: 0.15,
    sceneAlt: "Two pins on a map with a 2 km scale bar",
    fact: (display) => `As the crow flies, the pins are ${display} apart. Diagonals are longer than either side of the box around them.`,
  }),
  spatialFixture({
    id: "spatial-high-rail",
    prompt: "How far apart are the two posts? The green rail is 20 metres.",
    unit: "metres",
    scene: { kind: "spatial", leftX: 140, rightX: 230, railX1: 30, railX2: 330, railY: 22, railMeters: 20 },
    max: 30,
    step: 0.5,
    floor: 1,
    tolerance: 0.3,
    sceneAlt: "Two posts under a long 20 metre rail",
    fact: (display) => `The posts are ${display} apart. A long reference on a different row makes the gap harder to scale.`,
  }),
  spatialFixture({
    id: "spatial-perspective",
    prompt: "The green rail at the front is 10 metres. How far apart are the two posts at the back?",
    unit: "metres",
    scene: {
      kind: "spatial",
      leftX: 112,
      rightX: 244,
      railX1: 40,
      railX2: 200,
      railMeters: 10,
      farScale: 0.55,
    },
    max: 40,
    step: 0.5,
    floor: 2,
    tolerance: 0.5,
    sceneAlt: "A field in perspective with a rail at the front and two posts at the back",
    fact: (display) =>
      `The posts are ${display} apart. The back edge of the field is drawn at about half size, so the gap is nearly double what it looks.`,
  }),
  spatialFixture({
    id: "spatial-desk",
    prompt: "How far apart are the two marks? The green ruler is 30 cm.",
    unit: "centimetres",
    scene: { kind: "spatial", leftX: 64, rightX: 306, railX1: 120, railX2: 230, railMeters: 30, railLabel: "30 cm" },
    max: 150,
    step: 1,
    floor: 6,
    tolerance: 2,
    sceneAlt: "Two marks beside a 30 cm ruler",
    fact: (display) => `The marks are ${display} apart.`,
  }),
];

const BOARD = { gravity: 420, ground: 200, radius: 10, step: 0.05, width: 320, height: 220 };

const FIVE_BINS = [
  { id: "far-left", label: "Far left", x1: 0, x2: 64 },
  { id: "left", label: "Left", x1: 64, x2: 128 },
  { id: "middle", label: "Middle", x1: 128, x2: 192 },
  { id: "right", label: "Right", x1: 192, x2: 256 },
  { id: "far-right", label: "Far right", x1: 256, x2: 320 },
];

function predictFixture(options: {
  id: string;
  prompt: string;
  physics: PredictConfig;
  fact: string;
  version?: number;
}): Fixture {
  const x = landingX(options.physics);
  return {
    id: options.id,
    version: options.version ?? 3,
    type: "predict",
    title: "Predict the outcome",
    prompt: options.prompt,
    timer: { exposureMs: Math.round(options.physics.pause * 1000) + 900, answerMs: 8_000 },
    interaction: predictInteraction(options.physics),
    scoring: predictScoring(),
    answer: { kind: "number", value: x, display: `${Math.round(x)} from the left` },
    fact: options.fact,
    physics: options.physics,
  };
}

const PREDICT_VARIANTS: Fixture[] = [
  predictFixture({
    id: "predict-two-pegs",
    version: 4,
    prompt: "Two pegs stand in the way. Mark exactly where the ball will land.",
    physics: withAutoPause({
      ...BOARD,
      x0: 28,
      y0: 36,
      vx: 170,
      vy: -80,
      // Earlier peg layout kicked past the right edge (x≈450 on a 320 board).
      pegs: [
        { x: 110, y: 100, r: 14 },
        { x: 200, y: 160, r: 14 },
      ],
      bins: PREDICT_BINS,
    }),
    fact: "The first peg alone would drop it nearer the middle; the second kicks it farther right.",
  }),
  predictFixture({
    id: "predict-wall",
    prompt: "The box has walls. Mark exactly where the ball will land.",
    physics: withAutoPause({
      ...BOARD,
      x0: 40,
      y0: 120,
      vx: 340,
      vy: -200,
      walls: true,
      pegs: [{ x: 80, y: 140, r: 14 }],
      bins: PREDICT_BINS,
    }),
    fact: "The ball was heading right, but it bounced off the wall and dropped near the center. The peg never came into play.",
  }),
  predictFixture({
    id: "predict-five-pockets",
    prompt: "Mark exactly where the ball will land after the peg.",
    physics: withAutoPause({
      ...BOARD,
      x0: 28,
      y0: 40,
      vx: 120,
      vy: -120,
      pegs: [{ x: 140, y: 130, r: 16 }],
      bins: FIVE_BINS,
    }),
    fact: "The bounce looked short, but it carried well into the right half of the floor.",
  }),
  predictFixture({
    id: "predict-lob",
    prompt: "A high lob is heading for the peg. Mark exactly where it will land.",
    physics: withAutoPause({
      ...BOARD,
      x0: 28,
      y0: 180,
      vx: 130,
      vy: -300,
      pegs: [{ x: 180, y: 80, r: 16 }],
      bins: PREDICT_BINS,
    }),
    fact: "The lob clipped the peg and dropped near the center instead of sailing farther right.",
  }),
  predictFixture({
    id: "predict-peg-right",
    prompt: "The ball is heading for the peg. Mark exactly where it will land.",
    physics: withAutoPause({
      ...BOARD,
      x0: 28,
      y0: 40,
      vx: 120,
      vy: -80,
      pegs: [{ x: 100, y: 110, r: 16 }],
      bins: PREDICT_BINS,
    }),
    fact: "A low peg early in the flight kicks the ball deep into the right side.",
  }),
  predictFixture({
    id: "predict-five-far",
    prompt: "Mark exactly where the ball will land after the peg.",
    physics: withAutoPause({
      ...BOARD,
      x0: 28,
      y0: 40,
      vx: 120,
      vy: -120,
      pegs: [{ x: 160, y: 110, r: 16 }],
      bins: FIVE_BINS,
    }),
    fact: "The ball bounced back hard toward the far left. A mark a little less left would still score well.",
  }),
];

const SIZE_VARIANTS: Fixture[] = [
  {
    id: "size-pitch-bus",
    version: 1,
    type: "size",
    title: "Size estimation",
    prompt: "A football pitch is 105 metres long. Resize the bus to its real length beside it.",
    timer: { answerMs: 12_000 },
    interaction: {
      kind: "size",
      referenceLabel: "football pitch",
      referenceLength: 105,
      referenceUnit: "metres",
      targetLabel: "bus",
      referenceIcon: "pitch",
      targetIcon: "bus",
      minPercent: 3,
      maxPercent: 60,
    },
    scoring: { method: "ratio", floor: 0.05, tolerance: 0.02 },
    answer: { kind: "ratio", targetLength: 12, referenceLength: 105, display: "11% of the pitch (12 metres)" },
    fact: "A city bus is about 12 metres long, so roughly nine buses fit nose to tail along a 105-metre pitch.",
  },
  {
    id: "size-giraffe-person",
    version: 2,
    type: "size",
    title: "Size estimation",
    prompt: "A giraffe is 5.5 metres tall. Resize the person to their real height beside it.",
    timer: { answerMs: 12_000 },
    interaction: {
      kind: "size",
      referenceLabel: "giraffe",
      referenceLength: 5.5,
      referenceUnit: "metres",
      targetLabel: "person",
      referenceIcon: "giraffe",
      targetIcon: "person",
      axis: "height",
      minPercent: 10,
      maxPercent: 80,
    },
    scoring: { method: "ratio", floor: 0.05, tolerance: 0.02 },
    answer: { kind: "ratio", targetLength: 1.75, referenceLength: 5.5, display: "32% of the giraffe (1.75 metres)" },
    fact: "An adult is about 1.75 metres tall, which barely reaches the top of a tall giraffe's legs.",
  },
  {
    id: "size-tower-statue",
    version: 1,
    type: "size",
    title: "Size estimation",
    prompt: "The Eiffel Tower is 330 metres tall. Resize the Statue of Liberty, pedestal included, to its real height.",
    timer: { answerMs: 12_000 },
    interaction: {
      kind: "size",
      referenceLabel: "Eiffel Tower",
      referenceLength: 330,
      referenceUnit: "metres",
      targetLabel: "Statue of Liberty",
      referenceIcon: "tower",
      targetIcon: "statue",
      axis: "height",
      minPercent: 5,
      maxPercent: 70,
    },
    scoring: { method: "ratio", floor: 0.05, tolerance: 0.02 },
    answer: { kind: "ratio", targetLength: 93, referenceLength: 330, display: "28% of the tower (93 metres)" },
    fact: "From the ground to the torch, the Statue of Liberty is about 93 metres, a bit over a quarter of the Eiffel Tower.",
  },
  {
    id: "size-car-whale",
    version: 1,
    type: "size",
    title: "Size estimation",
    prompt: "A car is 4.5 metres long. Now flip it: resize the blue whale to its real length beside the car.",
    timer: { answerMs: 12_000 },
    interaction: {
      kind: "size",
      referenceLabel: "car",
      referenceLength: 4.5,
      referenceUnit: "metres",
      targetLabel: "blue whale",
      referenceIcon: "car",
      targetIcon: "whale",
      minPercent: 150,
      maxPercent: 1_000,
    },
    scoring: { method: "ratio", floor: 0.5, tolerance: 0.25 },
    answer: { kind: "ratio", targetLength: 30, referenceLength: 4.5, display: "6.7× the car (30 metres)" },
    fact: "A 30-metre blue whale is almost seven cars long. Scaling up from a small object is harder than scaling down.",
  },
];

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

const TEXT_VARIANTS: Fixture[] = [
  numerical(
    "numerical-bones",
    "How many bones are in an adult human body?",
    "bones",
    { max: 500, step: 1 },
    { floor: 20, tolerance: 4 },
    206,
    "206 bones",
    "Adults have 206 bones. Babies start with around 300, and many fuse together as they grow.",
  ),
  numerical(
    "numerical-sun",
    "How far is the Sun from Earth, on average?",
    "million kilometres",
    { max: 400, step: 1 },
    { floor: 15, tolerance: 3 },
    150,
    "150 million kilometres",
    "Earth orbits about 150 million kilometres from the Sun. Light covers that in a little over eight minutes.",
  ),
  numerical(
    "numerical-sunlight-minutes",
    "How many minutes does sunlight take to reach Earth?",
    "minutes",
    { max: 30, step: 0.1 },
    { floor: 1, tolerance: 0.3 },
    8.3,
    "8.3 minutes",
    "Sunlight takes about 8 minutes 20 seconds to reach us, so you always see the Sun as it was a few minutes ago.",
  ),
  numerical(
    "numerical-pyramid",
    "About how many years ago was the Great Pyramid of Giza built?",
    "years",
    { max: 10_000, step: 50 },
    { floor: 400, tolerance: 100 },
    4_500,
    "About 4,500 years",
    "The Great Pyramid was finished around 2560 BC, roughly 4,500 years ago. Cleopatra lived closer to the Moon landing than to its construction.",
  ),
  numerical(
    "numerical-burj",
    "How tall is the Burj Khalifa?",
    "metres",
    { max: 1_500, step: 5 },
    { floor: 60, tolerance: 10 },
    828,
    "828 metres",
    "The Burj Khalifa in Dubai is 828 metres tall, two and a half Eiffel Towers.",
  ),
  numerical(
    "numerical-heartbeats",
    "About how many times does a resting heart beat in an hour?",
    "beats",
    { max: 10_000, step: 50 },
    { floor: 400, tolerance: 150 },
    4_200,
    "About 4,200 beats",
    "At around 70 beats a minute, a resting heart beats about 4,200 times an hour and over 100,000 times a day.",
  ),
  percentage(
    "percentage-freshwater",
    "What percentage of Earth's water is fresh water?",
    3,
    15,
    "Only about 3% of Earth's water is fresh, and most of that is locked in ice caps and glaciers.",
  ),
  percentage(
    "percentage-antarctica-ice",
    "What percentage of Antarctica is covered by ice?",
    98,
    15,
    "About 98% of Antarctica is under ice, on average almost two kilometres thick.",
  ),
  percentage(
    "percentage-left-handed",
    "Roughly what share of people are left-handed?",
    10,
    20,
    "About one person in ten is left-handed, a share that has stayed fairly steady across history.",
  ),
  percentage(
    "percentage-brain-weight",
    "What percentage of an adult's body weight is the brain?",
    2,
    15,
    "The brain is only about 2% of body weight, but it uses around 20% of the body's energy.",
  ),
  percentage(
    "percentage-sleep",
    "What fraction of a lifetime does the average person spend asleep? Answer as a percentage.",
    33,
    25,
    "Most people sleep about a third of their lives, roughly 33%.",
  ),
];

export const VARIANT_FIXTURES: readonly Fixture[] = [
  ...TEXT_VARIANTS,
  ...QUANTITY_VARIANTS,
  ...WHICH_SIDE_VARIANTS,
  ...MEMORY_VARIANTS,
  ...SPATIAL_VARIANTS,
  ...PREDICT_VARIANTS,
  ...SIZE_VARIANTS,
];
