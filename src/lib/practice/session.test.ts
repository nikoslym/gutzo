import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { PublicChallenge } from "@/lib/challenges/types";
import {
  computeSessionStats,
  sessionAverage,
  sessionTotal,
  shuffleChallenges,
  takeNextChallenge,
} from "@/lib/practice/session";

function stub(id: string, type: PublicChallenge["type"] = "numerical"): PublicChallenge {
  return {
    id,
    version: 1,
    type,
    title: id,
    prompt: id,
    timer: { answerMs: 1000 },
    interaction: { kind: "percent" },
  };
}

describe("practice session deck", () => {
  it("avoids an immediate repeat when the pool has more than one quiz", () => {
    const pool = [stub("a"), stub("b"), stub("c")];
    let unit = 0;
    const random = () => {
      unit += 0.31;
      return unit % 1;
    };
    let deck = shuffleChallenges(pool, random);
    let last: string | null = null;
    const seen: string[] = [];
    for (let i = 0; i < 9; i += 1) {
      const next = takeNextChallenge(deck, last, pool, random);
      assert.notEqual(next.challenge.id, last);
      seen.push(next.challenge.id);
      last = next.challenge.id;
      deck = next.deck;
    }
    assert.equal(seen.length, 9);
  });

  it("sums and averages session scores", () => {
    assert.equal(sessionTotal([80, 60, 100]), 240);
    assert.equal(sessionAverage([80, 60, 100]), 80);
    assert.equal(sessionAverage([]), 0);
  });

  it("summarises a session by type", () => {
    const stats = computeSessionStats([
      { type: "predict", score: 40 },
      { type: "predict", score: 80 },
      { type: "size", score: 100 },
    ]);
    assert.equal(stats.quizzes, 3);
    assert.equal(stats.total, 220);
    assert.equal(stats.average, 73);
    assert.equal(stats.best, 100);
    assert.equal(stats.perfectRounds, 1);
    const predict = stats.byType.find((row) => row.type === "predict");
    assert.ok(predict);
    assert.equal(predict!.plays, 2);
    assert.equal(predict!.average, 60);
    assert.equal(predict!.best, 80);
  });
});
