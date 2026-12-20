export const GAME_TYPES = [
  "numerical",
  "percentage",
  "quantity",
  "which_side",
  "visual_memory",
  "time",
  "spatial",
  "predict",
  "size",
] as const;

export type GameType = (typeof GAME_TYPES)[number];

export const GAME_LABELS: Record<GameType, string> = {
  numerical: "Numerical estimation",
  percentage: "Percentage estimation",
  quantity: "Quantity estimation",
  which_side: "Which side has more?",
  visual_memory: "Visual memory",
  time: "Time estimation",
  spatial: "Spatial estimation",
  predict: "Predict the outcome",
  size: "Size estimation",
};

export type TimerConfig = {
  exposureMs?: number;
  answerMs: number;
};

export type Choice = {
  id: string;
  label: string;
  /** Optional hex (or CSS) colour shown beside the label on colour/shade quizzes. */
  swatch?: string;
};

export type Keyframe = {
  t: number;
  x: number;
  y: number;
};

export type PredictBin = {
  id: string;
  label: string;
  x1: number;
  x2: number;
};

export type SliderInteraction = {
  kind: "slider" | "number" | "quantity" | "distance";
  min: number;
  max: number;
  step: number;
};

export type PublicInteraction =
  | SliderInteraction
  | { kind: "percent" }
  | { kind: "choice"; choices: Choice[] }
  | { kind: "duration"; min: number; max: number; step: number }
  | {
      kind: "predict";
      keyframes: Keyframe[];
      width: number;
      height: number;
      ground: number;
      pegs: { x: number; y: number; r: number }[];
      walls?: boolean;
      /** Slider range along the floor (board x). */
      min: number;
      max: number;
      step: number;
    }
  | {
      kind: "size";
      referenceLabel: string;
      referenceLength: number;
      referenceUnit: string;
      targetLabel: string;
      /** Target as a percent of the reference; above 100 means the target is the bigger one. */
      minPercent: number;
      maxPercent: number;
      referenceIcon?: SizeIcon;
      targetIcon?: SizeIcon;
      axis?: "length" | "height";
      /** Slider step in percentage points; defaults to 1. */
      step?: number;
    };

export type SizeIcon = "whale" | "car" | "bus" | "pitch" | "giraffe" | "person" | "tower" | "statue";

export type PublicChallenge = {
  id: string;
  version: number;
  type: GameType;
  title: string;
  prompt: string;
  unit?: string;
  timer: TimerConfig;
  interaction: PublicInteraction;
  sceneUrl?: string;
  sceneAlt?: string;
};

export type PlayerAnswer =
  | { kind: "number"; value: number }
  | { kind: "choice"; id: string }
  | { kind: "duration"; seconds: number }
  | { kind: "tap"; elapsedMs: number }
  | { kind: "ratio"; ratio: number }
  | { kind: "unanswered" };

export type ScoringConfig =
  | {
      method: "relative";
      floor: number;
      tolerance?: number;
      exponent?: number;
    }
  | { method: "log_proportional"; L: number }
  | { method: "absolute_tolerance"; tolerance: number }
  | { method: "binary" }
  | {
      /** Exact pocket = 100; an immediate neighbour in `order` = nearMiss (default 50). */
      method: "adjacent_choice";
      order: string[];
      nearMiss?: number;
    }
  | {
      method: "ratio";
      floor?: number;
      tolerance?: number;
      exponent?: number;
    };

export type SecretAnswer =
  | { kind: "number"; value: number; display: string }
  | { kind: "choice"; id: string; display: string }
  | {
      kind: "ratio";
      targetLength: number;
      referenceLength: number;
      display: string;
    };

export type SizeComparison = {
  guessRatio?: number;
  correctRatio: number;
};

export type Reveal = {
  score: number;
  playerLabel: string;
  correctLabel: string;
  /** Colour chip for the player's choice, when the round used swatches. */
  playerSwatch?: string;
  /** Colour chip for the correct choice, when the round used swatches. */
  correctSwatch?: string;
  delta?: number;
  deltaLabel?: string;
  fact: string;
  comparison?: SizeComparison;
  outcomeKeyframes?: Keyframe[];
};
