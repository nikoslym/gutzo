"use client";

import { useId } from "react";
import { DAILY_SCORE_MAX, type ScoreStanding } from "@/lib/scoring/standing";

const W = 320;
const H = 118;
const PAD_L = 8;
const PAD_R = 8;
const PAD_T = 14;
const PAD_B = 28;

function xForScore(score: number): number {
  return PAD_L + ((W - PAD_L - PAD_R) * score) / DAILY_SCORE_MAX;
}

function yForDensity(density: number): number {
  const plotH = H - PAD_T - PAD_B;
  return PAD_T + plotH * (1 - density);
}

export function ScoreCurve({
  standing,
  score,
  caption,
}: {
  standing: ScoreStanding;
  score: number;
  caption?: string;
}) {
  const gradId = useId();
  const { curve, betterThanPercent } = standing;
  const clamped = Math.min(DAILY_SCORE_MAX, Math.max(0, score));
  const youX = xForScore(clamped);
  const youDensity = curve.reduce((best, point) =>
    Math.abs(point.score - clamped) < Math.abs(best.score - clamped) ? point : best,
  ).density;
  const youY = yForDensity(youDensity);
  const line = curve
    .map((point, index) => {
      const x = xForScore(point.score);
      const y = yForDensity(point.density);
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
  const area = `${line} L${xForScore(DAILY_SCORE_MAX).toFixed(1)} ${(H - PAD_B).toFixed(1)} L${xForScore(0).toFixed(1)} ${(H - PAD_B).toFixed(1)} Z`;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full overflow-visible"
        role="img"
        aria-label={`Today's score curve. You: ${score}. Better than ${betterThanPercent}%`}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ef5d3a" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#ef5d3a" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <line x1={PAD_L} y1={H - PAD_B} x2={W - PAD_R} y2={H - PAD_B} stroke="#e4d9c8" strokeWidth="1" />
        <path d={area} fill={`url(#${gradId})`} />
        <path d={line} fill="none" stroke="#ef5d3a" strokeWidth="2" strokeLinejoin="round" />
        <line x1={youX} y1={youY} x2={youX} y2={H - PAD_B} stroke="#2f6f4e" strokeWidth="1.5" />
        <circle cx={youX} cy={youY} r="4" fill="#2f6f4e" stroke="#fffaf3" strokeWidth="1.5" />
        <text
          x={youX}
          y={H - 8}
          textAnchor="middle"
          fill="#2f6f4e"
          fontSize="9"
          fontWeight="700"
          style={{ fontFamily: "var(--font-sans)" }}
        >
          YOU
        </text>
        {[0, 25, 50, 75, 100].map((tick) => (
          <text
            key={tick}
            x={xForScore(tick)}
            y={H - PAD_B + 12}
            textAnchor="middle"
            fill="#1a171480"
            fontSize="8"
            style={{ fontFamily: "var(--font-sans)" }}
          >
            {tick}
          </text>
        ))}
      </svg>
      <p className="mt-2 text-center text-sm font-semibold text-coral">
        {caption ?? `Better than ${betterThanPercent}% of today's players`}
      </p>
    </div>
  );
}
