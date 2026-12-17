"use client";

import { useState, type ReactNode } from "react";
import { GuessSlider } from "@/components/games/controls";
import type { GameProps } from "@/components/games/types";

function Whale() {
  return (
    <svg viewBox="0 0 240 80" className="h-auto w-full" aria-hidden="true">
      <path
        fill="#243b53"
        d="M12 42C28 16 78 10 132 18c38 6 70 2 96 8-18 8-14 20-36 24 4 16-28 22-70 20C78 68 28 66 12 42Z"
      />
      <path fill="#243b53" d="M188 28c18-16 36-10 40 2-16 2-28 6-40 12 0-6 0-10 0-14Z" />
      <circle cx="48" cy="36" r="2.4" fill="#f4efe6" />
    </svg>
  );
}

function Car() {
  return (
    <svg viewBox="0 0 240 80" className="h-auto w-full" aria-hidden="true">
      <path fill="#ef5d3a" d="M18 48h28l22-18h78l28 18h48v16H18Z" />
      <circle cx="68" cy="64" r="12" fill="#1a1714" />
      <circle cx="176" cy="64" r="12" fill="#1a1714" />
      <circle cx="68" cy="64" r="5" fill="#f4efe6" />
      <circle cx="176" cy="64" r="5" fill="#f4efe6" />
    </svg>
  );
}

function Bus() {
  return (
    <svg viewBox="0 0 240 80" className="h-auto w-full" aria-hidden="true">
      <rect x="12" y="22" width="216" height="36" rx="8" fill="#ef5d3a" />
      <rect x="24" y="30" width="28" height="16" rx="2" fill="#fffaf3" />
      <rect x="60" y="30" width="28" height="16" rx="2" fill="#fffaf3" />
      <rect x="96" y="30" width="28" height="16" rx="2" fill="#fffaf3" />
      <rect x="132" y="30" width="28" height="16" rx="2" fill="#fffaf3" />
      <rect x="168" y="30" width="28" height="16" rx="2" fill="#fffaf3" />
      <circle cx="52" cy="64" r="12" fill="#1a1714" />
      <circle cx="188" cy="64" r="12" fill="#1a1714" />
      <circle cx="52" cy="64" r="5" fill="#f4efe6" />
      <circle cx="188" cy="64" r="5" fill="#f4efe6" />
    </svg>
  );
}

function TargetShape({ label }: { label: string }) {
  return label.toLowerCase().includes("bus") ? <Bus /> : <Car />;
}

function ScaleRow({
  ratio,
  label,
  children,
}: {
  ratio: number;
  label: string;
  children: ReactNode;
}) {
  return (
    <figure className="grid gap-1" style={{ width: `${ratio * 100}%` }}>
      {children}
      <figcaption className="truncate text-xs text-ink/60">{label}</figcaption>
    </figure>
  );
}

export function SizeGame({ challenge, phase, reveal, onDraft }: GameProps) {
  const interaction = challenge.interaction;
  const [percent, setPercent] = useState<number | null>(null);
  if (interaction.kind !== "size") return null;
  if (phase === "loading" || phase === "error") return null;

  const guessRatio = reveal?.comparison?.guessRatio ?? (percent === null ? undefined : percent / 100);
  const correctRatio = phase === "reveal" ? reveal?.comparison?.correctRatio : undefined;
  const reference = `${interaction.referenceLabel} · ${interaction.referenceLength} ${interaction.referenceUnit}`;

  return (
    <div className="grid gap-4">
      <ScaleRow ratio={1} label={reference}>
        <Whale />
      </ScaleRow>
      {guessRatio !== undefined ? (
        <ScaleRow ratio={guessRatio} label={`Your ${interaction.targetLabel}`}>
          <TargetShape label={interaction.targetLabel} />
        </ScaleRow>
      ) : (
        <p className="text-sm text-ink/70">
          Slide until the {interaction.targetLabel} looks the right length.
        </p>
      )}
      {correctRatio !== undefined ? (
        <ScaleRow ratio={correctRatio} label={`Actual ${interaction.targetLabel}`}>
          <TargetShape label={interaction.targetLabel} />
        </ScaleRow>
      ) : null}
      {phase === "answer" ? (
        <GuessSlider
          min={interaction.minPercent}
          max={interaction.maxPercent}
          step={1}
          disabled={false}
          text={(value) => `${value}% of the ${interaction.referenceLabel}`}
          onChange={(value) => {
            setPercent(value);
            onDraft({ kind: "ratio", ratio: value / 100 });
          }}
        />
      ) : null}
    </div>
  );
}
