import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { challengeIdForType, getFixture, listPublicChallenges, SAMPLE_DAY_IDS, toPublic } from "@/lib/challenges/fixtures";
import { gapToPeg, landingTime, PREDICT, sampleFrames } from "@/lib/challenges/physics";
import { DAY_LINEUPS } from "@/lib/challenges/schedule";
import { GAME_TYPES } from "@/lib/challenges/types";
import { buildReveal } from "@/lib/challenges/reveal";

function numbersIn(value: unknown, found: number[] = []): number[] {
  if (typeof value === "number") found.push(value);
  else if (Array.isArray(value)) value.forEach((item) => numbersIn(item, found));
  else if (value && typeof value === "object") {
    Object.values(value).forEach((item) => numbersIn(item, found));
  }
  return found;
}

function keysIn(value: unknown, found: string[] = []): string[] {
  if (Array.isArray(value)) value.forEach((item) => keysIn(item, found));
  else if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      found.push(key);
      keysIn(child, found);
    }
  }
  return found;
}

describe("public challenges", () => {
  it("covers every mechanic and keeps the first day on three different types", () => {
    const publics = listPublicChallenges();
    assert.equal(new Set(publics.map((challenge) => challenge.type)).size, GAME_TYPES.length);
    for (const type of GAME_TYPES) {
      assert.ok(publics.some((challenge) => challenge.type === type), type);
    }
    assert.deepEqual(SAMPLE_DAY_IDS, DAY_LINEUPS[0]);
    assert.equal(SAMPLE_DAY_IDS.length, 3);
    const dayTypes = SAMPLE_DAY_IDS.map((id) => getFixture(id)?.type);
    assert.equal(new Set(dayTypes).size, 3);
    assert.equal(challengeIdForType("size"), "size-whale-car");
    assert.equal(challengeIdForType("missing"), null);
  });

  it("omits answers, scoring, and future animation frames", () => {
    for (const fixture of listPublicChallenges().map((challenge) => getFixture(challenge.id)!)) {
      const pub = toPublic(fixture);
      const keys = keysIn(pub);
      for (const banned of ["scoring", "fact", "answer", "scene", "targetLength", "correct"]) {
        assert.equal(keys.includes(banned), false, `${fixture.id} exposed ${banned}`);
      }
      const numbers = numbersIn(pub);
      if (fixture.answer.kind === "number") {
        assert.equal(numbers.includes(fixture.answer.value), false, fixture.id);
      }
      if (fixture.answer.kind === "ratio") {
        assert.equal(numbers.includes(fixture.answer.targetLength), false);
        const ratio = fixture.answer.targetLength / fixture.answer.referenceLength;
        assert.equal(numbers.includes(ratio), false);
      }
      const json = JSON.stringify(pub);
      if (fixture.id === "numerical-mariana") assert.equal(json.includes("Challenger"), false);
      if (fixture.id === "size-whale-car") assert.equal(json.includes("4.5"), false);
      if (fixture.id === "spatial-posts") assert.equal(json.includes("16.5"), false);
      if (fixture.id === "time-crossing") assert.equal(json.includes("4.2"), false);
    }

    const predict = toPublic(getFixture("predict-ball")!);
    assert.equal(predict.interaction.kind, "predict");
    if (predict.interaction.kind !== "predict") return;
    assert.ok(predict.interaction.keyframes.length > 2);
    for (const frame of predict.interaction.keyframes) {
      assert.ok(frame.t <= PREDICT.pause + 1e-9);
    }
    const outcome = sampleFrames(PREDICT.pause, landingTime());
    assert.ok(outcome.some((frame) => frame.t > PREDICT.pause + 0.05));
    for (const frame of predict.interaction.keyframes) {
      assert.ok(gapToPeg(frame) > 8, "the shown flight must stop before the peg");
    }
    const paused = predict.interaction.keyframes[predict.interaction.keyframes.length - 1];
    assert.ok(outcome.some((frame) => frame.x < paused.x - 20), "the peg should knock the ball back");
    const answer = getFixture("predict-ball")?.answer;
    assert.equal(answer?.kind === "choice" && answer.id, "left");
  });

  it("keeps the spatial answer equal to the drawn distance", () => {
    const fixture = getFixture("spatial-posts");
    assert.ok(fixture?.scene?.kind === "spatial");
    if (fixture?.scene?.kind !== "spatial" || fixture.answer.kind !== "number") return;
    const railPx = fixture.scene.railX2 - fixture.scene.railX1;
    const metres = ((fixture.scene.rightX - fixture.scene.leftX) * fixture.scene.railMeters) / railPx;
    assert.equal(metres, fixture.answer.value);
  });

  it("reveals the predict outcome only from the scored result", () => {
    const fixture = getFixture("predict-ball")!;
    const reveal = buildReveal(fixture, { kind: "choice", id: "left" });
    assert.equal(reveal.score, 100);
    assert.ok((reveal.outcomeKeyframes ?? []).some((frame) => frame.t > PREDICT.pause));
    const pub = JSON.stringify(toPublic(fixture));
    assert.equal(pub.includes(String(landingTime())), false);
  });
});
