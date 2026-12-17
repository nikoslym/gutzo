"use client";

import { ChoiceList, SceneFrame } from "@/components/games/controls";
import type { GameProps } from "@/components/games/types";

export function WhichSideGame({ challenge, phase, onCommit }: GameProps) {
  const interaction = challenge.interaction;
  if (interaction.kind !== "choice" || !challenge.sceneUrl) return null;
  if (phase === "loading" || phase === "error") return null;
  return (
    <div className="grid gap-4">
      <SceneFrame src={challenge.sceneUrl} alt={challenge.sceneAlt ?? ""} />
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
