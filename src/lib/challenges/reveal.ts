import type {
  Fixture,
} from "@/lib/challenges/fixtures";
import { landingTime, PREDICT, sampleFrames } from "@/lib/challenges/physics";
import type { PlayerAnswer, Reveal } from "@/lib/challenges/types";
import { officialScore, type CorrectValue } from "@/lib/scoring/score";

function formatNumber(value: number): string {
  return value.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

function withUnit(value: number, unit?: string): string {
  const text = formatNumber(value);
  return unit ? `${text} ${unit}` : text;
}

function correctValue(fixture: Fixture): CorrectValue {
  if (fixture.answer.kind === "choice") return { kind: "choice", id: fixture.answer.id };
  if (fixture.answer.kind === "ratio") {
    return {
      kind: "ratio",
      ratio: fixture.answer.targetLength / fixture.answer.referenceLength,
    };
  }
  return { kind: "number", value: fixture.answer.value };
}

function choiceLabel(fixture: Fixture, id: string): string {
  const interaction = fixture.interaction;
  if (interaction.kind === "choice") {
    return interaction.choices.find((choice) => choice.id === id)?.label ?? id;
  }
  return id;
}

function landingLabel(value: number): string {
  return `${formatNumber(Math.round(value))} from the left`;
}

function playerLabel(fixture: Fixture, submission: PlayerAnswer): string {
  if (submission.kind === "unanswered") return "No answer";
  if (submission.kind === "choice") return choiceLabel(fixture, submission.id);
  if (submission.kind === "duration") return withUnit(submission.seconds, "seconds");
  if (submission.kind === "tap") return withUnit(submission.elapsedMs / 1000, "seconds");
  if (submission.kind === "ratio") {
    const reference =
      fixture.interaction.kind === "size" ? fixture.interaction.referenceLabel : "the reference";
    if (submission.ratio > 1) return `${formatNumber(Math.round(submission.ratio * 10) / 10)}× the ${reference}`;
    return `${formatNumber(submission.ratio * 100)}% of the ${reference}`;
  }
  if (fixture.type === "predict" && submission.kind === "number") return landingLabel(submission.value);
  if (fixture.interaction.kind === "percent") return `${formatNumber(submission.value)}%`;
  return withUnit(submission.value, fixture.unit);
}

function describeDelta(delta: number, unit: string): string | undefined {
  const magnitude = formatNumber(Math.abs(delta));
  if (magnitude === "0") return "Exact";
  if (delta === 0) return "Exact";
  return `${magnitude} ${unit} ${delta < 0 ? "low" : "high"}`.trim();
}

function choiceSwatch(fixture: Fixture, id: string | undefined): string | undefined {
  if (!id || fixture.interaction.kind !== "choice") return undefined;
  return fixture.interaction.choices.find((choice) => choice.id === id)?.swatch;
}

export function buildReveal(fixture: Fixture, submission: PlayerAnswer): Reveal {
  const { score, delta } = officialScore(fixture.scoring, correctValue(fixture), submission);
  const correctId = fixture.answer.kind === "choice" ? fixture.answer.id : undefined;
  const reveal: Reveal = {
    score,
    playerLabel: playerLabel(fixture, submission),
    correctLabel: fixture.answer.display,
    playerSwatch: submission.kind === "choice" ? choiceSwatch(fixture, submission.id) : undefined,
    correctSwatch: choiceSwatch(fixture, correctId),
    fact: fixture.fact,
  };

  if (submission.kind !== "unanswered" && delta !== undefined && fixture.answer.kind !== "choice") {
    const shown = fixture.answer.kind === "ratio" ? delta * 100 : delta;
    if (fixture.type === "predict") {
      const magnitude = formatNumber(Math.abs(Math.round(shown)));
      reveal.delta = shown;
      reveal.deltaLabel =
        magnitude === "0" ? "Exact" : `${magnitude} ${shown < 0 ? "too far left" : "too far right"}`;
    } else {
      const unit =
        fixture.answer.kind === "ratio" || fixture.interaction.kind === "percent"
          ? "percentage points"
          : fixture.type === "time"
            ? "seconds"
            : (fixture.unit ?? "");
      reveal.delta = shown;
      reveal.deltaLabel = describeDelta(shown, unit);
    }
  }

  if (fixture.answer.kind === "ratio") {
    reveal.comparison = {
      correctRatio: fixture.answer.targetLength / fixture.answer.referenceLength,
      guessRatio: submission.kind === "ratio" ? submission.ratio : undefined,
    };
  }

  if (fixture.type === "predict") {
    const physics = fixture.physics ?? PREDICT;
    reveal.outcomeKeyframes = sampleFrames(physics.pause, landingTime(physics), physics);
  }

  return reveal;
}
