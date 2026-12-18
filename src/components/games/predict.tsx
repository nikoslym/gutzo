"use client";

import { useEffect, useState } from "react";
import { ChoiceList } from "@/components/games/controls";
import type { GameProps } from "@/components/games/types";
import type { Keyframe } from "@/lib/challenges/types";
import { positionAt } from "@/lib/session/keyframes";

function useBall(frames: readonly Keyframe[], playing: boolean): Keyframe {
  const idle = frames[frames.length - 1] ?? frames[0] ?? { t: 0, x: 0, y: 0 };
  const [playback, setPlayback] = useState<{ frames: readonly Keyframe[]; position: Keyframe } | null>(
    null,
  );

  useEffect(() => {
    if (!playing || frames.length === 0) return;
    const origin = frames[0].t;
    const end = frames[frames.length - 1].t;
    const started = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(end, origin + (now - started) / 1000);
      setPlayback({ frames, position: positionAt(frames, t) });
      if (t < end) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [frames, playing]);

  if (!playing) return idle;
  if (playback && playback.frames === frames) return playback.position;
  return frames[0] ?? idle;
}

export function PredictGame({ challenge, phase, reveal, onCommit }: GameProps) {
  const interaction = challenge.interaction;
  const frames =
    phase === "reveal" && reveal?.outcomeKeyframes && reveal.outcomeKeyframes.length > 0
      ? reveal.outcomeKeyframes
      : interaction.kind === "predict"
        ? interaction.keyframes
        : [];
  const playing = phase === "exposure" || phase === "reveal";
  const position = useBall(frames, playing);

  if (interaction.kind !== "predict") return null;
  if (phase === "loading" || phase === "error") return null;

  return (
    <div className="grid gap-4">
      <div
        className="relative overflow-hidden rounded-3xl bg-card"
        style={{ aspectRatio: `${interaction.width} / ${interaction.height}` }}
      >
        <div
          className="absolute right-0 left-0 border-t border-line"
          style={{ top: `${(interaction.ground / interaction.height) * 100}%` }}
        />
        {interaction.walls ? (
          <>
            <div className="absolute inset-y-0 left-0 w-1.5 bg-ink" />
            <div className="absolute inset-y-0 right-0 w-1.5 bg-ink" />
          </>
        ) : null}
        {interaction.pegs.map((peg, index) => (
          <div
            key={index}
            className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-ink bg-moss"
            style={{
              left: `${(peg.x / interaction.width) * 100}%`,
              top: `${(peg.y / interaction.height) * 100}%`,
              width: `${((peg.r * 2) / interaction.width) * 100}%`,
              height: `${((peg.r * 2) / interaction.height) * 100}%`,
            }}
          />
        ))}
        {interaction.bins.map((bin) => (
          <div
            key={bin.id}
            className="absolute bottom-0 border-x border-line bg-paper/60"
            style={{
              left: `${(bin.x1 / interaction.width) * 100}%`,
              width: `${((bin.x2 - bin.x1) / interaction.width) * 100}%`,
              height: "16%",
            }}
          />
        ))}
        <div
          className="absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-coral shadow-sm"
          style={{
            left: `${(position.x / interaction.width) * 100}%`,
            top: `${(position.y / interaction.height) * 100}%`,
          }}
        />
      </div>
      {phase === "exposure" ? <p className="text-sm text-ink/70">Watch the flight, then call the landing.</p> : null}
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
