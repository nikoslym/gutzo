import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ScoringConfig } from "@/lib/challenges/types";
import {
  dailyScore,
  officialScore,
  scoreAbsoluteTolerance,
  scoreAdjacentChoice,
  scoreLogProportional,
  scoreRelative,
} from "@/lib/scoring/score";

const relative: ScoringConfig = { method: "relative", floor: 1 };
const logged: ScoringConfig = { method: "log_proportional", L: 1.1 };
const percent: ScoringConfig = { method: "absolute_tolerance", tolerance: 25 };
const binary: ScoringConfig = { method: "binary" };
const ratio: ScoringConfig = { method: "ratio", floor: 0.05, tolerance: 0.02 };

describe("relative scoring", () => {
  it("scores an exact guess at 100 and scales a proportional miss", () => {
    assert.equal(scoreRelative(100, 100, { floor: 1 }), 100);
    assert.equal(scoreRelative(110, 100, { floor: 1 }), 90);
    assert.equal(scoreRelative(150, 100, { floor: 1 }), 50);
    assert.equal(scoreRelative(200, 100, { floor: 1 }), 0);
    assert.equal(scoreRelative(300, 100, { floor: 1 }), 0);
  });

  it("treats a tolerance band as a perfect score", () => {
    assert.equal(scoreRelative(104, 100, { floor: 1, tolerance: 5 }), 100);
    assert.equal(scoreRelative(106, 100, { floor: 1, tolerance: 5 }), 94);
  });

  it("uses the exponent as a curve on the error ratio", () => {
    const linear = scoreRelative(110, 100, { floor: 1, exponent: 1 });
    const curved = scoreRelative(110, 100, { floor: 1, exponent: 2 });
    assert.equal(linear, 90);
    assert.equal(curved, 99);
    assert.ok(curved > linear);
  });

  it("stays finite for zero, near-zero, and negative answers", () => {
    assert.equal(scoreRelative(0, 0, { floor: 10 }), 100);
    assert.equal(scoreRelative(5, 0, { floor: 10 }), 50);
    assert.equal(scoreRelative(0, 0, { floor: 0 }), 100);
    assert.equal(scoreRelative(5, 0, { floor: 0 }), 0);
    assert.equal(scoreRelative(0.02, 0.02, { floor: 1 }), 100);
    assert.equal(scoreRelative(0.52, 0.02, { floor: 1 }), 50);
    assert.equal(scoreRelative(-20, -40, { floor: 1 }), 50);
    assert.equal(scoreRelative(-40, -40, { floor: 1 }), 100);
    assert.equal(scoreRelative(Number.NaN, 10, { floor: 1 }), 0);
  });
});

describe("log proportional scoring", () => {
  it("scores the quantity curve, including zero", () => {
    assert.equal(scoreLogProportional(8, 8, 1), 100);
    assert.equal(scoreLogProportional(0, 0, 1), 100);
    const expected = Math.round(100 * Math.max(0, 1 - Math.abs(Math.log(2))));
    assert.equal(scoreLogProportional(1, 0, 1), expected);
    assert.equal(scoreLogProportional(-1, 8, 1), 0);
    assert.equal(scoreLogProportional(-5, 8, 1), 0);
  });

  it("gives a large miss a zero and a modest miss a partial score", () => {
    const modest = scoreLogProportional(22, 28, 1.1);
    const huge = scoreLogProportional(200, 28, 1.1);
    assert.ok(modest > 50 && modest < 100);
    assert.equal(huge, 0);
  });
});

describe("absolute tolerance scoring", () => {
  it("scores percentage points against a tolerance", () => {
    assert.equal(scoreAbsoluteTolerance(71, 71, 25), 100);
    assert.equal(scoreAbsoluteTolerance(60, 71, 25), 56);
    assert.equal(scoreAbsoluteTolerance(40, 71, 25), 0);
    assert.equal(scoreAbsoluteTolerance(71, 71, 0), 0);
  });
});

describe("official score", () => {
  it("scores unanswered as zero for every method", () => {
    const blank = { kind: "unanswered" } as const;
    assert.equal(officialScore(relative, { kind: "number", value: 100 }, blank).score, 0);
    assert.equal(officialScore(logged, { kind: "number", value: 28 }, blank).score, 0);
    assert.equal(officialScore(percent, { kind: "number", value: 71 }, blank).score, 0);
    assert.equal(officialScore(binary, { kind: "choice", id: "left" }, blank).score, 0);
    assert.equal(officialScore(ratio, { kind: "ratio", ratio: 0.15 }, blank).score, 0);
  });

  it("accepts a duration slider or a tap as the same numeric guess", () => {
    const correct = { kind: "number" as const, value: 4 };
    const slider = officialScore(relative, correct, { kind: "duration", seconds: 4.4 });
    const tap = officialScore(relative, correct, { kind: "tap", elapsedMs: 4400 });
    assert.equal(slider.score, tap.score);
    assert.equal(slider.delta, 0.4);
  });

  it("scores size by the ratio error", () => {
    const correct = { kind: "ratio" as const, ratio: 0.15 };
    assert.equal(officialScore(ratio, correct, { kind: "ratio", ratio: 0.15 }).score, 100);
    assert.equal(officialScore(ratio, correct, { kind: "ratio", ratio: 0.16 }).score, 100);
    const miss = officialScore(ratio, correct, { kind: "ratio", ratio: 0.3 });
    assert.ok(miss.score < 50);
    assert.ok(Math.abs((miss.delta ?? 0) - 0.15) < 1e-9);
  });

  it("keeps binary mechanics on 0 or 100", () => {
    const correct = { kind: "choice" as const, id: "blue" };
    assert.equal(officialScore(binary, correct, { kind: "choice", id: "blue" }).score, 100);
    assert.equal(officialScore(binary, correct, { kind: "choice", id: "red" }).score, 0);
    assert.equal(officialScore(binary, correct, { kind: "number", value: 1 }).score, 0);
  });

  it("scores neighbouring pockets as a half-credit near miss", () => {
    const order = ["far-left", "left", "middle", "right", "far-right"];
    assert.equal(scoreAdjacentChoice("far-left", "far-left", order), 100);
    assert.equal(scoreAdjacentChoice("left", "far-left", order), 50);
    assert.equal(scoreAdjacentChoice("far-left", "left", order), 50);
    assert.equal(scoreAdjacentChoice("middle", "far-left", order), 0);
    assert.equal(scoreAdjacentChoice(null, "far-left", order), 0);
    const scoring = { method: "adjacent_choice" as const, order, nearMiss: 50 };
    assert.equal(
      officialScore(scoring, { kind: "choice", id: "right" }, { kind: "choice", id: "far-right" }).score,
      50,
    );
  });
});

describe("daily score", () => {
  it("averages five rounds and rounds to the nearest integer", () => {
    assert.equal(dailyScore([85, 70, 95, 80, 90]), 84);
    assert.equal(dailyScore([100, 0, 100, 0, 100]), 60);
    assert.equal(dailyScore([0, 0, 1.5, 0, 0]), 0);
  });

  it("records that binary rounds make a daily mean spikier", () => {
    const binaryDay = [100, 0, 100, 0, 100] as const;
    const partialDay = [80, 70, 75, 72, 78] as const;
    const spread = (scores: readonly number[]) => Math.max(...scores) - Math.min(...scores);
    assert.ok(spread(binaryDay) > spread(partialDay));
    assert.equal(dailyScore(binaryDay), 60);
    assert.equal(dailyScore(partialDay), 75);
  });

  it("rejects a non-finite round score", () => {
    assert.throws(() => dailyScore([80, Number.NaN, 70, 60, 50]));
  });
});
