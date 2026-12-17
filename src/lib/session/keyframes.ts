import type { Keyframe } from "@/lib/challenges/types";

export function positionAt(frames: readonly Keyframe[], t: number): Keyframe {
  if (frames.length === 0) return { t, x: 0, y: 0 };
  const first = frames[0];
  if (t <= first.t) return first;
  for (let index = 1; index < frames.length; index += 1) {
    const next = frames[index];
    const previous = frames[index - 1];
    if (t <= next.t) {
      const span = next.t - previous.t;
      const progress = span === 0 ? 0 : (t - previous.t) / span;
      return {
        t,
        x: previous.x + (next.x - previous.x) * progress,
        y: previous.y + (next.y - previous.y) * progress,
      };
    }
  }
  return frames[frames.length - 1];
}
