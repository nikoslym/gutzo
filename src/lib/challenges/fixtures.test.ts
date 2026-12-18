import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { challengeIdForType, getFixture, listPublicChallenges, SAMPLE_DAY_IDS, toPublic } from "@/lib/challenges/fixtures";
import {
  binForX,
  gapToPeg,
  hasLanded,
  landingBin,
  landingTime,
  naiveBin,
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

  it("gives every predict variant a hidden, non-obvious landing", () => {
    const expected: Record<string, string> = {
      "predict-two-pegs": "right",
      "predict-wall": "center",
      "predict-five-pockets": "right",
      "predict-lob": "center",
      "predict-peg-right": "right",
      "predict-five-far": "far-left",
    };
    const landings = new Set<string>();
    for (const [id, bin] of Object.entries(expected)) {
      const fixture = getFixture(id)!;
      const physics = fixture.physics!;
      landings.add(bin);
      assert.ok(hasLanded(physics), id);
      assert.equal(landingBin(physics).id, bin, id);
      assert.equal(fixture.answer.kind === "choice" && fixture.answer.id, bin, id);
      assert.notEqual(naiveBin(physics).id, bin, `${id} should beat the naive guess`);
      assert.ok(physics.pause >= 0.3, id);
      assert.equal(fixture.scoring.method, "adjacent_choice", id);
      const pub = toPublic(fixture);
      if (pub.interaction.kind !== "predict") throw new Error(id);
      for (const frame of pub.interaction.keyframes) {
        assert.ok(frame.t <= physics.pause + 1e-9, id);
        assert.ok(gapToPeg(frame, physics) > 8, `${id} shows a peg hit`);
      }
      assert.equal(pub.interaction.choices.length, physics.bins.length);
      assert.equal(keysIn(pub).includes("physics"), false);
      const reveal = buildReveal(fixture, { kind: "choice", id: bin });
      assert.equal(reveal.score, 100);
      const last = reveal.outcomeKeyframes!.at(-1)!;
      assert.equal(binForX(last.x, physics).id, bin, id);
    }
    assert.ok(landings.size >= 3, "predict variants should land in different pockets");
    const twoPegs = getFixture("predict-two-pegs")!.physics!;
    assert.notEqual(landingBin({ ...twoPegs, pegs: [twoPegs.pegs[0]!] }).id, "right");
    assert.notEqual(landingBin({ ...twoPegs, pegs: [twoPegs.pegs[1]!] }).id, "right");
  });

  it("awards adjacent-pocket near misses at 50 on predict rounds", () => {
    const five = getFixture("predict-five-far")!;
    assert.equal(buildReveal(five, { kind: "choice", id: "far-left" }).score, 100);
    const near = buildReveal(five, { kind: "choice", id: "left" });
    assert.equal(near.score, 50);
    assert.equal(near.deltaLabel, "Next pocket over");
    assert.equal(buildReveal(five, { kind: "choice", id: "right" }).score, 0);
    const three = getFixture("predict-two-pegs")!;
    assert.equal(buildReveal(three, { kind: "choice", id: "right" }).score, 100);
    assert.equal(buildReveal(three, { kind: "choice", id: "center" }).score, 50);
    assert.equal(buildReveal(three, { kind: "choice", id: "left" }).score, 0);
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

  it("reveals the predict outcome only from the scored result", () => {
    const fixture = getFixture("predict-ball")!;
    const reveal = buildReveal(fixture, { kind: "choice", id: "left" });
    assert.equal(reveal.score, 100);
    assert.ok((reveal.outcomeKeyframes ?? []).some((frame) => frame.t > PREDICT.pause));
    const pub = JSON.stringify(toPublic(fixture));
    assert.equal(pub.includes(String(landingTime())), false);
  });
});
