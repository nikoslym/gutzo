"use client";

import { GuessSlider, formatEstimate } from "@/components/games/controls";
import type { GameProps } from "@/components/games/types";

export function NumericalGame({ challenge, phase, onDraft }: GameProps) {
  const interaction = challenge.interaction;
  if (phase !== "answer" || (interaction.kind !== "slider" && interaction.kind !== "number")) {
    return null;
  }
  const unit = challenge.unit ?? "";
  if (interaction.kind === "number") {
    return (
      <label className="grid gap-2">
        <span className="text-sm text-ink/70">Your estimate</span>
        <input
          type="number"
          min={interaction.min}
          max={interaction.max}
          step={interaction.step}
          className="w-full rounded-2xl border border-line bg-card px-4 py-4 text-3xl font-semibold outline-none focus:border-coral"
          onInput={(event) => {
            const next = Number(event.currentTarget.value);
            if (Number.isFinite(next)) onDraft({ kind: "number", value: next });
          }}
        />
      </label>
    );
  }
  return (
    <GuessSlider
      min={interaction.min}
      max={interaction.max}
      step={interaction.step}
      disabled={false}
      text={(value) => `${formatEstimate(value)} ${unit}`.trim()}
      onChange={(value) => onDraft({ kind: "number", value })}
    />
  );
}
