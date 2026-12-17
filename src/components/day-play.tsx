"use client";

import Link from "next/link";
import { useState } from "react";
import { PlayRound } from "@/components/play-round";
import { primaryButton, secondaryButton, Screen } from "@/components/screen";
import type { PublicChallenge } from "@/lib/challenges/types";
import { dailyScore } from "@/lib/scoring/score";

export function DayPlay({ challenges }: { challenges: PublicChallenge[] }) {
  const [index, setIndex] = useState(0);
  const [scores, setScores] = useState<number[]>([]);
  const [run, setRun] = useState(0);

  if (scores.length === 3) {
    const total = dailyScore([scores[0], scores[1], scores[2]]);
    return (
      <Screen>
        <p className="font-semibold tracking-[0.18em] text-coral">GUTZO</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight">Daily score</h1>
        <p className="mt-2 text-7xl font-semibold tabular-nums text-coral">{total}</p>
        <ol className="mt-6 grid gap-2">
          {challenges.map((challenge, round) => (
            <li key={challenge.id} className="flex items-center justify-between rounded-2xl bg-card px-4 py-3">
              <span>{challenge.title}</span>
              <span className="font-semibold tabular-nums">{scores[round]}</span>
            </li>
          ))}
        </ol>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            className={primaryButton}
            onClick={() => {
              setScores([]);
              setIndex(0);
              setRun((value) => value + 1);
            }}
          >
            Play again
          </button>
          <Link href="/" className={secondaryButton}>
            All games
          </Link>
        </div>
      </Screen>
    );
  }

  const challenge = challenges[index];
  if (!challenge) return null;

  return (
    <PlayRound
      key={`${run}-${challenge.id}`}
      challenge={challenge}
      step={index + 1}
      total={challenges.length}
      completeLabel={index === challenges.length - 1 ? "See daily score" : "Next round"}
      onComplete={(score) => {
        setScores((current) => [...current, score]);
        setIndex((current) => current + 1);
      }}
    />
  );
}
