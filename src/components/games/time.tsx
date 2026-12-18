"use client";

import { GuessSlider, SceneFrame, formatEstimate } from "@/components/games/controls";
import type { GameProps } from "@/components/games/types";

export function TimeGame({ challenge, phase, onDraft }: GameProps) {
  const interaction = challenge.interaction;
  if (interaction.kind !== "duration" || !challenge.sceneUrl) return null;
  if (phase === "loading" || phase === "error") return null;
  return (
    <div className="grid gap-4">
      <SceneFrame src={challenge.sceneUrl} alt={challenge.sceneAlt ?? ""} />
      {phase === "exposure" ? (
        <p className="text-sm text-ink/70">Watch the whole crossing — speed and path can change.</p>
      ) : null}
      {phase === "answer" ? (
        <GuessSlider
          min={interaction.min}
          max={interaction.max}
          step={interaction.step}
          disabled={false}
          text={(value) => `${formatEstimate(value)} seconds`}
          onChange={(value) => onDraft({ kind: "duration", seconds: value })}
        />
      ) : null}
    </div>
  );
}
