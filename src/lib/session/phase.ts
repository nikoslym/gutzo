import type { TimerConfig } from "@/lib/challenges/types";

export type TimedPhase = "exposure" | "answer" | "done";

export function exposureMs(timer: TimerConfig): number {
  return timer.exposureMs ?? 0;
}

export function phaseAt(elapsedMs: number, timer: TimerConfig): TimedPhase {
  const exposure = exposureMs(timer);
  if (exposure > 0 && elapsedMs < exposure) return "exposure";
  if (elapsedMs < exposure + timer.answerMs) return "answer";
  return "done";
}

export function remainingMs(elapsedMs: number, timer: TimerConfig): number {
  const exposure = exposureMs(timer);
  const phase = phaseAt(elapsedMs, timer);
  if (phase === "exposure") return Math.max(0, exposure - elapsedMs);
  if (phase === "answer") return Math.max(0, exposure + timer.answerMs - elapsedMs);
  return 0;
}
