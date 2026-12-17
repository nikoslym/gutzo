"use client";

import { NumberGuess, SceneFrame } from "@/components/games/controls";
import type { GameProps } from "@/components/games/types";

export function QuantityGame({ challenge, phase, onDraft }: GameProps) {
  const interaction = challenge.interaction;
  if (interaction.kind !== "quantity" || !challenge.sceneUrl) return null;
  const showScene = phase === "exposure" || phase === "reveal";
  return (
    <div className="grid gap-4">
      {showScene ? <SceneFrame src={challenge.sceneUrl} alt={challenge.sceneAlt ?? ""} /> : null}
      {phase === "exposure" ? <p className="text-sm text-ink/70">Watch, then estimate.</p> : null}
      {phase === "answer" ? (
        <NumberGuess
          min={interaction.min}
          max={interaction.max}
          disabled={false}
          onChange={(value) => onDraft({ kind: "number", value })}
        />
      ) : null}
    </div>
  );
}
