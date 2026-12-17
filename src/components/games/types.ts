"use client";

import type { PlayerAnswer, PublicChallenge, Reveal } from "@/lib/challenges/types";

export type RoundPhase = "loading" | "exposure" | "answer" | "reveal" | "error";

export type GameProps = {
  challenge: PublicChallenge;
  phase: RoundPhase;
  reveal: Reveal | null;
  onDraft: (answer: PlayerAnswer) => void;
  onCommit: (answer: PlayerAnswer) => void;
};
