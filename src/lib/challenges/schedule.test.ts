import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getFixture, listFixtures, listPracticeIds } from "@/lib/challenges/fixtures";
import {
  athensDateKey,
  challengeIdsForDate,
  challengeIdsForDayNumber,
  DAY_LINEUPS,
  dayIndexForDate,
  pickPracticeSet,
  practiceCatalog,
  SCHEDULE_START,
} from "@/lib/challenges/schedule";
import { GAME_TYPES } from "@/lib/challenges/types";

describe("ten-day schedule", () => {
  it("covers ten varied days without repeating a type inside a day", () => {
    assert.equal(DAY_LINEUPS.length, 10);
    for (const [index, lineup] of DAY_LINEUPS.entries()) {
      assert.equal(lineup.length, 5, `day ${index + 1}`);
      const types = lineup.map((id) => {
        const fixture = getFixture(id);
        assert.ok(fixture, `missing ${id}`);
        return fixture.type;
      });
      assert.equal(new Set(types).size, 5, `day ${index + 1} should mix five mechanics`);
      for (const type of types) {
        assert.ok((GAME_TYPES as readonly string[]).includes(type));
      }
    }
  });

  it("keeps adjacent days from repeating too many mechanics", () => {
    for (let index = 0; index < DAY_LINEUPS.length; index += 1) {
      const current = new Set(DAY_LINEUPS[index].map((id) => getFixture(id)!.type));
      const next = new Set(DAY_LINEUPS[(index + 1) % DAY_LINEUPS.length].map((id) => getFixture(id)!.type));
      const shared = [...current].filter((type) => next.has(type));
      assert.ok(
        shared.length <= 2,
        `day ${index + 1} and ${(index + 1) % DAY_LINEUPS.length + 1} share ${shared.join(", ")}`,
      );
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

  it("keeps daily quizzes unique and files everything else under practice", () => {
    const daily = new Set<string>(DAY_LINEUPS.flat());
    const practice = new Set(listPracticeIds());
    assert.equal(practice.size, listPracticeIds().length, "duplicate practice id");
    for (const id of daily) {
      assert.equal(practice.has(id), false, `${id} daily quiz leaked into practice`);
    }
    for (const fixture of listFixtures()) {
      assert.ok(daily.has(fixture.id) || practice.has(fixture.id), `${fixture.id} is in no pool`);
    }
    assert.ok(practice.size >= 80, `practice bank too small: ${practice.size}`);
  });

  it("builds practice sessions only from the practice bank", () => {
    const practiceIds = listPracticeIds();
    const catalog = practiceCatalog(practiceIds);
    assert.equal(catalog.length, practiceIds.length);
    assert.ok(catalog.every((entry) => entry.source === "practice"));
    for (const id of DAY_LINEUPS.flat()) {
      assert.equal(
        catalog.some((entry) => entry.id === id),
        false,
        `${id} must stay out of practice`,
      );
    }
    let unit = 0;
    const random = () => {
      unit += 0.17;
      return unit % 1;
    };
    const set = pickPracticeSet(practiceIds, random, (id) => getFixture(id)?.type);
    assert.equal(set.length, 3);
    assert.equal(new Set(set).size, 3);
  });
});
