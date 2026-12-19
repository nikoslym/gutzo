import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  challengeIdForType,
  getFixture,
  listPracticeFixtures,
  listPublicChallenges,
  SAMPLE_DAY_IDS,
  toPublic,
} from "@/lib/challenges/fixtures";
import {
  gapToPeg,
  hasLanded,
  landingX,
  landingTime,
  naiveLandingX,
  PREDICT,
  sampleFrames,
} from "@/lib/challenges/physics";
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
    assert.equal(predict.interaction.min, 0);
    assert.equal(predict.interaction.max, PREDICT.width);
    assert.equal(predict.interaction.step, 1);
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
    assert.equal(answer?.kind, "number");
    if (answer?.kind === "number") {
      assert.equal(answer.value, landingX(PREDICT));
    }
  });

  it("keeps the spatial answer equal to the drawn distance", () => {
    const fixture = getFixture("spatial-posts");
    assert.ok(fixture?.scene?.kind === "spatial");
    if (fixture?.scene?.kind !== "spatial" || fixture.answer.kind !== "number") return;
    const railPx = fixture.scene.railX2 - fixture.scene.railX1;
    const metres = ((fixture.scene.rightX - fixture.scene.leftX) * fixture.scene.railMeters) / railPx;
    assert.equal(metres, fixture.answer.value);
  });

  it("gives every predict variant a hidden, non-obvious continuous landing", () => {
    const ids = [
      "predict-two-pegs",
      "predict-wall",
      "predict-five-pockets",
      "predict-lob",
      "predict-peg-right",
      "predict-five-far",
    ];
    const landings = new Set<number>();
    for (const id of ids) {
      const fixture = getFixture(id)!;
      const physics = fixture.physics!;
      const x = landingX(physics);
      landings.add(x);
      assert.ok(hasLanded(physics), id);
      assert.equal(fixture.answer.kind, "number", id);
      if (fixture.answer.kind === "number") {
        assert.equal(fixture.answer.value, x, id);
      }
      assert.ok(Math.abs(naiveLandingX(physics) - x) > 20, `${id} should beat the naive guess`);
      assert.ok(physics.pause >= 0.3, id);
      assert.equal(fixture.scoring.method, "absolute_tolerance", id);
      const pub = toPublic(fixture);
      if (pub.interaction.kind !== "predict") throw new Error(id);
      assert.equal(pub.interaction.min, 0, id);
      assert.equal(pub.interaction.max, physics.width, id);
      for (const frame of pub.interaction.keyframes) {
        assert.ok(frame.t <= physics.pause + 1e-9, id);
        assert.ok(gapToPeg(frame, physics) > 8, `${id} shows a peg hit`);
      }
      assert.equal(keysIn(pub).includes("physics"), false);
      const reveal = buildReveal(fixture, { kind: "number", value: x });
      assert.equal(reveal.score, 100);
      const last = reveal.outcomeKeyframes!.at(-1)!;
      assert.ok(Math.abs(last.x - x) < 2, id);
    }
    assert.ok(landings.size >= 3, "predict variants should land in different spots");
    const twoPegs = getFixture("predict-two-pegs")!.physics!;
    const together = landingX(twoPegs);
    assert.ok(Math.abs(landingX({ ...twoPegs, pegs: [twoPegs.pegs[0]!] }) - together) > 15);
    assert.ok(Math.abs(landingX({ ...twoPegs, pegs: [twoPegs.pegs[1]!] }) - together) > 15);
  });

  it("keeps every predict landing inside the slider range", () => {
    const fixtures = [
      ...listPublicChallenges().map((challenge) => getFixture(challenge.id)!),
      ...listPracticeFixtures(),
    ];
    const seen = new Set<string>();
    for (const fixture of fixtures) {
      if (fixture.type !== "predict" || !fixture.physics) continue;
      if (seen.has(fixture.id)) continue;
      seen.add(fixture.id);
      const physics = fixture.physics;
      const x = landingX(physics);
      assert.ok(hasLanded(physics), fixture.id);
      assert.ok(
        x >= 0 && x <= physics.width,
        `${fixture.id} lands at ${x} outside 0…${physics.width}`,
      );
      if (fixture.answer.kind === "number") {
        assert.equal(fixture.answer.value, x, fixture.id);
        assert.ok(fixture.answer.value >= 0 && fixture.answer.value <= physics.width, fixture.id);
      }
      const pub = toPublic(fixture);
      if (pub.interaction.kind !== "predict") throw new Error(fixture.id);
      assert.equal(pub.interaction.max, physics.width, fixture.id);
    }
  });

  it("scores predict landings by distance along the floor", () => {
    const five = getFixture("predict-five-far")!;
    assert.equal(five.answer.kind, "number");
    if (five.answer.kind !== "number") return;
    const x = five.answer.value;
    assert.equal(buildReveal(five, { kind: "number", value: x }).score, 100);
    const near = buildReveal(five, { kind: "number", value: x + 40 });
    assert.ok(near.score > 40 && near.score < 100);
    assert.match(near.deltaLabel ?? "", /too far right/);
    const far = buildReveal(five, { kind: "number", value: x + 200 });
    assert.ok(far.score < near.score);
    const three = getFixture("predict-two-pegs")!;
    assert.equal(three.answer.kind, "number");
    if (three.answer.kind !== "number") return;
    assert.equal(buildReveal(three, { kind: "number", value: three.answer.value }).score, 100);
    assert.ok(buildReveal(three, { kind: "number", value: three.answer.value - 30 }).score > 50);
  });

  it("scores size variants, including the flipped bigger-than-reference round", () => {
    const flipped = getFixture("size-car-whale")!;
    const exact = buildReveal(flipped, { kind: "ratio", ratio: 30 / 4.5 });
    assert.equal(exact.score, 100);
    assert.match(buildReveal(flipped, { kind: "ratio", ratio: 5 }).playerLabel, /^5× the car$/);
    const giraffe = getFixture("size-giraffe-person")!;
    assert.equal(giraffe.interaction.kind === "size" && giraffe.interaction.axis, "height");
    assert.equal(buildReveal(giraffe, { kind: "ratio", ratio: 0.32 }).score, 100);
    for (const id of ["size-pitch-bus", "size-giraffe-person", "size-tower-statue", "size-car-whale"]) {
      const fixture = getFixture(id)!;
      if (fixture.interaction.kind !== "size" || fixture.answer.kind !== "ratio") throw new Error(id);
      const percent = (fixture.answer.targetLength / fixture.answer.referenceLength) * 100;
      assert.ok(percent > fixture.interaction.minPercent && percent < fixture.interaction.maxPercent, id);
    }
  });

  it("keeps size pairs close enough that the smaller shape stays readable", () => {
    const seen = new Set<string>();
    const fixtures = [
      ...listPublicChallenges().map((challenge) => getFixture(challenge.id)!),
      ...listPracticeFixtures(),
    ];
    for (const fixture of fixtures) {
      if (fixture.type !== "size" || fixture.answer.kind !== "ratio") continue;
      if (seen.has(fixture.id)) continue;
      seen.add(fixture.id);
      const a = fixture.answer.targetLength;
      const b = fixture.answer.referenceLength;
      const share = Math.min(a, b) / Math.max(a, b);
      assert.ok(
        share >= 0.055,
        `${fixture.id} smaller item is only ${(share * 100).toFixed(1)}% of the larger — need ≥5.5%`,
      );
    }
  });


  it("reveals the predict outcome only from the scored result", () => {
    const fixture = getFixture("predict-ball")!;
    assert.equal(fixture.answer.kind, "number");
    if (fixture.answer.kind !== "number") return;
    const reveal = buildReveal(fixture, { kind: "number", value: fixture.answer.value });
    assert.equal(reveal.score, 100);
    assert.ok((reveal.outcomeKeyframes ?? []).some((frame) => frame.t > PREDICT.pause));
    const pub = JSON.stringify(toPublic(fixture));
    assert.equal(pub.includes(String(landingTime())), false);
  });
});
