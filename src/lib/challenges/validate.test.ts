import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { toPublic, getFixture } from "@/lib/challenges/fixtures";
import { validateSubmission } from "@/lib/challenges/validate";

describe("submission validation", () => {
  it("accepts an in-range guess and a blank", () => {
    const numerical = toPublic(getFixture("numerical-mariana")!);
    assert.equal(validateSubmission(numerical, { kind: "unanswered" }), null);
    assert.equal(validateSubmission(numerical, { kind: "number", value: 12_000 }), null);
    assert.ok(validateSubmission(numerical, { kind: "number", value: 40_000 }));
    assert.ok(validateSubmission(numerical, { kind: "choice", id: "left" }));
  });

  it("accepts a time tap as well as the duration slider", () => {
    const time = toPublic(getFixture("time-crossing")!);
    assert.equal(validateSubmission(time, { kind: "duration", seconds: 4 }), null);
    assert.equal(validateSubmission(time, { kind: "tap", elapsedMs: 3_200 }), null);
    assert.ok(validateSubmission(time, { kind: "tap", elapsedMs: -1 }));
  });

  it("rejects a size ratio outside the slider", () => {
    const size = toPublic(getFixture("size-whale-car")!);
    assert.equal(validateSubmission(size, { kind: "ratio", ratio: 0.15 }), null);
    assert.ok(validateSubmission(size, { kind: "ratio", ratio: 0.9 }));
  });
});
