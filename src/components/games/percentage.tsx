"use client";

import { GuessSlider } from "@/components/games/controls";
import type { GameProps } from "@/components/games/types";

export function PercentageGame({ challenge, phase, onDraft }: GameProps) {
  if (phase !== "answer" || challenge.interaction.kind !== "percent") return null;
  return (
    <GuessSlider
      min={0}
      max={100}
      step={1}
      disabled={false}
      text={(value) => `${value}%`}
      onChange={(value) => onDraft({ kind: "number", value })}
    />
  );
}
