"use client";

import { useEffect, useState } from "react";
import { GuessSlider } from "@/components/games/controls";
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

function Mark({
  x,
  width,
  ground,
  height,
  tone,
  label,
}: {
  x: number;
  width: number;
  ground: number;
  height: number;
  tone: "guess" | "answer";
  label: string;
}) {
  const color = tone === "guess" ? "bg-coral" : "bg-moss";
  return (
    <div
      className="pointer-events-none absolute -translate-x-1/2"
      style={{
        left: `${(x / width) * 100}%`,
        top: `${(ground / height) * 100}%`,
      }}
    >
      <div className={`mx-auto h-8 w-1 -translate-y-full rounded-full ${color}`} />
      <div className={`mx-auto size-3 -translate-y-1/2 rounded-full ${color} ring-2 ring-card`} />
      <p className="mt-1 whitespace-nowrap text-center text-[10px] font-semibold text-ink/70">{label}</p>
    </div>
  );
}

export function PredictGame({ challenge, phase, reveal, onDraft }: GameProps) {
  const interaction = challenge.interaction;
  const frames =
    phase === "reveal" && reveal?.outcomeKeyframes && reveal.outcomeKeyframes.length > 0
      ? reveal.outcomeKeyframes
      : interaction.kind === "predict"
        ? interaction.keyframes
        : [];
  const playing = phase === "exposure" || phase === "reveal";
  const position = useBall(frames, playing);
  const [guess, setGuess] = useState<number | null>(null);

  // GuessSlider remounts each answer window, but this mark state survives
  // "Play again" / loading unless we clear it with the round.
  useEffect(() => {
    if (phase === "loading" || phase === "exposure") setGuess(null);
  }, [phase, challenge.id]);

  if (interaction.kind !== "predict") return null;
  if (phase === "loading" || phase === "error") return null;

  const landing =
    phase === "reveal" && reveal?.outcomeKeyframes && reveal.outcomeKeyframes.length > 0
      ? reveal.outcomeKeyframes[reveal.outcomeKeyframes.length - 1]!.x
      : null;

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
        <div
          className="absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-coral shadow-sm"
          style={{
            left: `${(position.x / interaction.width) * 100}%`,
            top: `${(position.y / interaction.height) * 100}%`,
          }}
        />
        {guess !== null && (phase === "answer" || phase === "reveal") ? (
          <Mark
            x={guess}
            width={interaction.width}
            ground={interaction.ground}
            height={interaction.height}
            tone="guess"
            label="You"
          />
        ) : null}
        {landing !== null ? (
          <Mark
            x={landing}
            width={interaction.width}
            ground={interaction.ground}
            height={interaction.height}
            tone="answer"
            label="Landed"
          />
        ) : null}
      </div>
      {phase === "exposure" ? (
        <p className="text-sm text-ink/70">Watch the flight, then mark where you think it lands.</p>
      ) : null}
      {phase === "answer" ? (
        <>
          <GuessSlider
            min={interaction.min}
            max={interaction.max}
            step={interaction.step}
            disabled={false}
            text={(value) => `${value}`}
            onChange={(value) => {
              setGuess(value);
              onDraft({ kind: "number", value });
            }}
          />
          <p className="text-sm text-ink/60">Slide to mark the landing spot along the floor.</p>
        </>
      ) : null}
    </div>
  );
}
