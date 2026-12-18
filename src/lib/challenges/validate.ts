import type { PlayerAnswer, PublicChallenge } from "@/lib/challenges/types";

export function parsePlayerAnswer(value: unknown): PlayerAnswer | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  switch (record.kind) {
    case "unanswered":
      return { kind: "unanswered" };
    case "number":
      return typeof record.value === "number" ? { kind: "number", value: record.value } : null;
    case "choice":
      return typeof record.id === "string" ? { kind: "choice", id: record.id } : null;
    case "duration":
      return typeof record.seconds === "number" ? { kind: "duration", seconds: record.seconds } : null;
    case "tap":
      return typeof record.elapsedMs === "number" ? { kind: "tap", elapsedMs: record.elapsedMs } : null;
    case "ratio":
      return typeof record.ratio === "number" ? { kind: "ratio", ratio: record.ratio } : null;
    default:
      return null;
  }
}

function inRange(value: number, min: number, max: number): boolean {
  return Number.isFinite(value) && value >= min && value <= max;
}

export function validateSubmission(
  challenge: PublicChallenge,
  submission: PlayerAnswer,
): string | null {
  if (submission.kind === "unanswered") return null;
  const interaction = challenge.interaction;

  switch (interaction.kind) {
    case "slider":
    case "number":
    case "quantity":
    case "distance":
      if (submission.kind !== "number" || !inRange(submission.value, interaction.min, interaction.max)) {
        return "That guess doesn't fit this round.";
      }
      return null;
    case "percent":
      if (submission.kind !== "number" || !inRange(submission.value, 0, 100)) {
        return "Pick a percentage from 0 to 100.";
      }
      return null;
    case "choice":
      if (submission.kind !== "choice" || !interaction.choices.some((choice) => choice.id === submission.id)) {
        return "That isn't one of the choices.";
      }
      return null;
    case "predict":
      if (submission.kind !== "number" || !inRange(submission.value, interaction.min, interaction.max)) {
        return "Mark a spot along the floor.";
      }
      return null;
    case "duration":
      if (submission.kind === "duration" && inRange(submission.seconds, interaction.min, interaction.max)) {
        return null;
      }
      if (
        submission.kind === "tap" &&
        Number.isFinite(submission.elapsedMs) &&
        submission.elapsedMs >= 0 &&
        submission.elapsedMs <= 120_000
      ) {
        return null;
      }
      return "That time doesn't fit this round.";
    case "size": {
      if (submission.kind !== "ratio") return "Resize the object before submitting.";
      const percent = submission.ratio * 100;
      if (!inRange(percent, interaction.minPercent, interaction.maxPercent)) {
        return "That size is outside the slider.";
      }
      return null;
    }
    default: {
      const unreachable: never = interaction;
      return unreachable;
    }
  }
}
