"use client";

import { GuessSlider, SceneFrame, formatEstimate } from "@/components/games/controls";
import type { GameProps } from "@/components/games/types";

export function SpatialGame({ challenge, phase, onDraft }: GameProps) {
  const interaction = challenge.interaction;
  if (interaction.kind !== "distance" || !challenge.sceneUrl) return null;
  if (phase === "loading" || phase === "error") return null;
  const unit = challenge.unit ?? "";
  return (
    <div className="grid gap-4">
      <SceneFrame src={challenge.sceneUrl} alt={challenge.sceneAlt ?? ""} />
      {phase === "answer" ? (
        <GuessSlider
          min={interaction.min}
          max={interaction.max}
          step={interaction.step}
          disabled={false}
          text={(value) => `${formatEstimate(value)} ${unit}`.trim()}
          onChange={(value) => onDraft({ kind: "number", value })}
        />
      ) : null}
    </div>
  );
}
