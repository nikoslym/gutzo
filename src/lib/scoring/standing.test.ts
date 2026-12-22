import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  betterThanPercent,
  buildDayDistribution,
  standingForScore,
} from "@/lib/scoring/standing";

describe("daily standing", () => {
  it("estimates a day curve from the day's mechanics", () => {
    const params = buildDayDistribution(
      ["numerical", "quantity", "size", "percentage", "time"],
      "2026-12-17",
    );
    assert.ok(params.mean > 40 && params.mean < 75);
    assert.ok(params.std >= 14 && params.std <= 28);
  });

  it("gives low scores a low percentile and high scores a high one", () => {
    const types = ["which_side", "visual_memory", "predict"] as const;
    const dateKey = "2026-12-19";
    const low = betterThanPercent(20, buildDayDistribution(types, dateKey));
    const high = betterThanPercent(95, buildDayDistribution(types, dateKey));
    assert.ok(low >= 1 && low <= 45, `low ${low}`);
    assert.ok(high >= 85 && high <= 99, `high ${high}`);
  });

  it("returns a curve and a clamped standing", () => {
    const standing = standingForScore(83, ["numerical", "quantity", "size"], "2026-12-17");
    assert.ok(standing.betterThanPercent >= 1 && standing.betterThanPercent <= 99);
    assert.ok(standing.curve.length > 10);
  });
});
