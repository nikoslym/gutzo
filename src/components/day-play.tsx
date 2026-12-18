"use client";

import { useState } from "react";
import { DayResults } from "@/components/day-results";
import { PlayRound } from "@/components/play-round";
import type { PublicChallenge } from "@/lib/challenges/types";

export function DayPlay({
  challenges,
  dateKey,
}: {
  challenges: PublicChallenge[];
  dateKey: string;
}) {
  const [index, setIndex] = useState(0);
  const [scores, setScores] = useState<number[]>([]);
  const [run, setRun] = useState(0);

  if (scores.length === 3) {
    return (
      <DayResults
        dateKey={dateKey}
        challenges={challenges}
        scores={scores}
        onReplay={() => {
          setScores([]);
          setIndex(0);
          setRun((value) => value + 1);
        }}
      />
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
