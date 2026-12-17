import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { checkStartToken, issueStartToken } from "@/lib/session/token";

const secret = "test-secret";
const timer = { exposureMs: 1_000, answerMs: 5_000 };

function check(token: string, now: number, id = "numerical-mariana", version = 1) {
  return checkStartToken(token, { id, version, timer, now }, secret);
}

describe("start tokens", () => {
  it("accepts a token inside the deadline and the skew window", () => {
    const startedAt = 1_000_000;
    const token = issueStartToken({ id: "numerical-mariana", version: 1, startedAt }, secret);
    assert.equal(check(token, startedAt).ok, true);
    assert.equal(check(token, startedAt + 9_000).ok, true);
    const late = check(token, startedAt + 9_001);
    assert.deepEqual(late, { ok: false, reason: "late" });
  });

  it("rejects a tampered signature, the wrong challenge, and a future start", () => {
    const token = issueStartToken(
      { id: "numerical-mariana", version: 1, startedAt: 5_000 },
      secret,
    );
    const [body, signature] = token.split(".");
    assert.equal(check(`${body}.${signature?.slice(0, -1)}x`, 5_000).ok, false);
    assert.deepEqual(check(token, 5_000, "other"), { ok: false, reason: "mismatch" });
    assert.deepEqual(check(token, 5_000, "numerical-mariana", 2), {
      ok: false,
      reason: "mismatch",
    });
    assert.deepEqual(check(token, 1_000), { ok: false, reason: "early" });
    assert.equal(check("not-a-token", 5_000).ok, false);
  });
});
