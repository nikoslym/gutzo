import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getFixture, listFixtures } from "@/lib/challenges/fixtures";
import {
  athensDateKey,
  challengeIdsForDate,
  challengeIdsForDayNumber,
  DAY_LINEUPS,
  dayIndexForDate,
  pastDailyEntries,
  pickPracticeSet,
  PRACTICE_ONLY_IDS,
  practiceCatalog,
  SCHEDULE_START,
} from "@/lib/challenges/schedule";
import { GAME_TYPES } from "@/lib/challenges/types";

describe("ten-day schedule", () => {
  it("covers ten varied days without repeating a type inside a day", () => {
    assert.equal(DAY_LINEUPS.length, 10);
    for (const [index, lineup] of DAY_LINEUPS.entries()) {
      assert.equal(lineup.length, 3, `day ${index + 1}`);
      const types = lineup.map((id) => {
        const fixture = getFixture(id);
        assert.ok(fixture, `missing ${id}`);
        return fixture.type;
      });
      assert.equal(new Set(types).size, 3, `day ${index + 1} should mix three mechanics`);
      for (const type of types) {
        assert.ok((GAME_TYPES as readonly string[]).includes(type));
      }
    }
  });

  it("keeps adjacent days on different mechanic sets", () => {
    for (let index = 0; index < DAY_LINEUPS.length - 1; index += 1) {
      const current = new Set(DAY_LINEUPS[index].map((id) => getFixture(id)!.type));
      const next = new Set(DAY_LINEUPS[index + 1].map((id) => getFixture(id)!.type));
      for (const type of current) {
        assert.equal(next.has(type), false, `day ${index + 1} and ${index + 2} both use ${type}`);
      }
    }
  });

  it("maps Athens calendar dates onto the curated run", () => {
    assert.equal(athensDateKey(new Date("2026-12-17T12:00:00+02:00")), SCHEDULE_START);
    assert.equal(dayIndexForDate(new Date("2026-12-17T12:00:00+02:00")), 0);
    assert.equal(dayIndexForDate(new Date("2026-12-18T08:00:00+02:00")), 1);
    assert.equal(dayIndexForDate(new Date("2026-12-26T20:00:00+02:00")), 9);
    assert.equal(dayIndexForDate(new Date("2026-12-27T12:00:00+02:00")), 0);
    assert.deepEqual(challengeIdsForDate(new Date("2026-12-17T12:00:00+02:00")), [
      ...DAY_LINEUPS[0],
    ]);
  });

  it("lets a day number pick a lineup for local testing", () => {
    assert.deepEqual(challengeIdsForDayNumber(1), [...DAY_LINEUPS[0]]);
    assert.deepEqual(challengeIdsForDayNumber(10), [...DAY_LINEUPS[9]]);
    assert.equal(challengeIdsForDayNumber(0), null);
    assert.equal(challengeIdsForDayNumber(11), null);
  });

  it("files every bank quiz under exactly one of daily or practice-only", () => {
    const daily = new Set<string>(DAY_LINEUPS.flat());
    const practice = new Set<string>(PRACTICE_ONLY_IDS);
    assert.equal(practice.size, PRACTICE_ONLY_IDS.length, "duplicate practice id");
    for (const id of practice) {
      assert.ok(getFixture(id), `missing ${id}`);
      assert.equal(daily.has(id), false, `${id} would spoil a daily`);
    }
    for (const fixture of listFixtures()) {
      assert.ok(daily.has(fixture.id) || practice.has(fixture.id), `${fixture.id} is in no pool`);
    }
  });

  it("keeps today's daily out of practice and includes practice-only quizzes", () => {
    const onDayTwo = new Date("2026-12-18T12:00:00+02:00");
    const past = pastDailyEntries(onDayTwo);
    assert.ok(past.some((entry) => entry.id === "numerical-mariana"));
    assert.equal(
      past.some((entry) => (DAY_LINEUPS[1] as readonly string[]).includes(entry.id)),
      false,
    );
    const catalog = practiceCatalog(onDayTwo);
    for (const id of PRACTICE_ONLY_IDS) {
      assert.ok(catalog.some((entry) => entry.id === id && entry.source === "practice"));
    }
    let unit = 0;
    const random = () => {
      unit += 0.17;
      return unit % 1;
    };
    const set = pickPracticeSet(onDayTwo, random, (id) => getFixture(id)?.type);
    assert.equal(set.length, 3);
    assert.equal(new Set(set).size, 3);
  });
});
