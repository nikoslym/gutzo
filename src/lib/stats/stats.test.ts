import assert from "node:assert/strict";
import { describe, it, beforeEach } from "node:test";
import { computePlayerStats } from "@/lib/stats/compute";
import {
  longestStreakFromKeys,
  previousDateKey,
  streakFromKeys,
} from "@/lib/stats/dates";
import {
  clearLocalStats,
  loadHistory,
  loadPersonalBest,
  loadPracticeRounds,
  loadStreak,
  saveDailyResult,
  savePracticeRound,
} from "@/lib/stats/storage";

class MemoryStorage {
  private data = new Map<string, string>();
  getItem(key: string) {
    return this.data.has(key) ? this.data.get(key)! : null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, String(value));
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
  clear() {
    this.data.clear();
  }
}

describe("stats dates", () => {
  it("walks consecutive Athens date keys", () => {
    assert.equal(previousDateKey("2026-12-20"), "2026-12-19");
    assert.equal(streakFromKeys(["2026-12-18", "2026-12-19", "2026-12-20"], "2026-12-20"), 3);
    assert.equal(streakFromKeys(["2026-12-18", "2026-12-19"], "2026-12-20"), 2);
    assert.equal(longestStreakFromKeys(["2026-12-17", "2026-12-19", "2026-12-20", "2026-12-21"]), 3);
  });
});

describe("local stats storage", () => {
  beforeEach(() => {
    (globalThis as { window?: unknown }).window = globalThis;
    (globalThis as { localStorage?: Storage }).localStorage = new MemoryStorage() as unknown as Storage;
    clearLocalStats();
  });

  it("saves the first daily finish and ignores a replay", () => {
    const rounds = [
      { type: "numerical" as const, score: 80, challengeId: "a" },
      { type: "quantity" as const, score: 70, challengeId: "b" },
      { type: "size" as const, score: 90, challengeId: "c" },
    ];
    const first = saveDailyResult({ dateKey: "2026-12-20", total: 80, rounds });
    assert.equal(first.saved, true);
    assert.equal(first.personalBest, true);
    assert.equal(first.streak, 1);
    assert.equal(loadPersonalBest(), 80);
    assert.equal(loadStreak(), 1);

    const replay = saveDailyResult({ dateKey: "2026-12-20", total: 99, rounds });
    assert.equal(replay.saved, false);
    assert.equal(loadPersonalBest(), 80);
    assert.equal(Object.keys(loadHistory()).length, 1);
  });

  it("extends the streak across consecutive days", () => {
    const rounds = [
      { type: "time" as const, score: 50, challengeId: "t1" },
      { type: "spatial" as const, score: 60, challengeId: "s1" },
      { type: "predict" as const, score: 70, challengeId: "p1" },
    ];
    saveDailyResult({ dateKey: "2026-12-18", total: 60, rounds });
    const next = saveDailyResult({ dateKey: "2026-12-19", total: 72, rounds });
    assert.equal(next.saved, true);
    assert.equal(next.streak, 2);
    assert.equal(loadPersonalBest(), 72);
  });

  it("skips practice when saving a daily result", () => {
    saveDailyResult({
      dateKey: "2026-12-20",
      total: 10,
      practice: true,
      rounds: [{ type: "numerical", score: 10, challengeId: "n" }],
    });
    assert.deepEqual(loadHistory(), {});
    assert.equal(loadStreak(), 0);
  });

  it("records practice rounds for type averages", () => {
    savePracticeRound({ type: "predict", score: 40, challengeId: "p" });
    savePracticeRound({ type: "predict", score: 80, challengeId: "p2" });
    assert.equal(loadPracticeRounds().length, 2);

    saveDailyResult({
      dateKey: "2026-12-20",
      total: 70,
      rounds: [
        { type: "predict", score: 60, challengeId: "d1" },
        { type: "size", score: 80, challengeId: "d2" },
        { type: "time", score: 70, challengeId: "d3" },
      ],
    });

    const stats = computePlayerStats("2026-12-20");
    assert.equal(stats.daysPlayed, 1);
    assert.equal(stats.currentStreak, 1);
    assert.equal(stats.practiceRounds, 2);
    const predict = stats.byType.find((row) => row.type === "predict");
    assert.ok(predict);
    assert.equal(predict!.plays, 3);
    assert.equal(predict!.average, Math.round((40 + 80 + 60) / 3));
    assert.equal(predict!.best, 80);
  });
});
