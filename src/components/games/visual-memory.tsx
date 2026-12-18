"use client";

import { ChoiceList, SceneFrame } from "@/components/games/controls";
import type { GameProps } from "@/components/games/types";

export function VisualMemoryGame({ challenge, phase, onCommit }: GameProps) {
  const interaction = challenge.interaction;
  if (interaction.kind !== "choice" || !challenge.sceneUrl) return null;
  const showScene = phase === "exposure" || phase === "reveal";
  const src = phase === "reveal" ? `${challenge.sceneUrl}&still=1` : challenge.sceneUrl;
  return (
    <div className="grid gap-4">
      {showScene ? <SceneFrame src={src} alt={challenge.sceneAlt ?? ""} /> : null}
      {phase === "exposure" ? <p className="text-sm text-ink/70">Look closely. The scene will disappear.</p> : null}
      {phase === "answer" ? (
        <ChoiceList
          choices={interaction.choices}
          disabled={false}
          onChoose={(id) => onCommit({ kind: "choice", id })}
        />
      ) : null}
    </div>
  );
}
