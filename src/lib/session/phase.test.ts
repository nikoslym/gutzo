import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { phaseAt, remainingMs } from "@/lib/session/phase";

describe("session phases", () => {
  it("skips exposure when the fixture has none", () => {
    const timer = { answerMs: 10_000 };
    assert.equal(phaseAt(0, timer), "answer");
    assert.equal(phaseAt(9_999, timer), "answer");
    assert.equal(phaseAt(10_000, timer), "done");
    assert.equal(remainingMs(2_500, timer), 7_500);
  });

  it("plays exposure before the answer window", () => {
    const timer = { exposureMs: 4_000, answerMs: 8_000 };
    assert.equal(phaseAt(0, timer), "exposure");
    assert.equal(phaseAt(3_999, timer), "exposure");
    assert.equal(phaseAt(4_000, timer), "answer");
    assert.equal(phaseAt(11_999, timer), "answer");
    assert.equal(phaseAt(12_000, timer), "done");
    assert.equal(remainingMs(1_000, timer), 3_000);
    assert.equal(remainingMs(5_000, timer), 7_000);
    assert.equal(remainingMs(12_000, timer), 0);
  });
});
