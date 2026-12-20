"use client";

import { useState, type ReactNode } from "react";
import { GuessSlider } from "@/components/games/controls";
import type { GameProps } from "@/components/games/types";
import type { SizeIcon } from "@/lib/challenges/types";

const WIDE = "h-auto w-full";
const TALL = "h-full w-auto";

function Whale() {
  return (
    <svg viewBox="0 0 240 80" className={WIDE} aria-hidden="true">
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
    <svg viewBox="0 0 240 80" className={WIDE} aria-hidden="true">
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
    <svg viewBox="0 0 240 80" className={WIDE} aria-hidden="true">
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

/** Upright side profile for height comparisons (length bus looks wrong when scaled by height). */
function BusTall() {
  return (
    <svg viewBox="0 0 100 160" className={TALL} aria-hidden="true" preserveAspectRatio="xMidYMax meet">
      <path
        fill="#ef5d3a"
        d="M18 28c0-10 8-18 20-18h36c14 0 22 10 22 22v88H18V28Z"
      />
      <rect x="28" y="24" width="18" height="22" rx="3" fill="#fffaf3" />
      <rect x="52" y="24" width="18" height="22" rx="3" fill="#fffaf3" />
      <rect x="28" y="54" width="18" height="18" rx="2" fill="#fffaf3" />
      <rect x="52" y="54" width="18" height="18" rx="2" fill="#fffaf3" />
      <rect x="28" y="80" width="18" height="18" rx="2" fill="#fffaf3" />
      <rect x="52" y="80" width="18" height="18" rx="2" fill="#fffaf3" />
      <circle cx="36" cy="132" r="14" fill="#1a1714" />
      <circle cx="72" cy="132" r="14" fill="#1a1714" />
      <circle cx="36" cy="132" r="5" fill="#f4efe6" />
      <circle cx="72" cy="132" r="5" fill="#f4efe6" />
    </svg>
  );
}

function Pitch() {
  return (
    <svg viewBox="0 0 240 80" className={WIDE} aria-hidden="true">
      <rect x="2" y="6" width="236" height="68" rx="4" fill="#2f6f4e" />
      <rect x="2" y="6" width="236" height="68" rx="4" fill="none" stroke="#fffaf3" strokeWidth="2" />
      <line x1="120" y1="6" x2="120" y2="74" stroke="#fffaf3" strokeWidth="2" />
      <circle cx="120" cy="40" r="12" fill="none" stroke="#fffaf3" strokeWidth="2" />
      <rect x="2" y="24" width="22" height="32" fill="none" stroke="#fffaf3" strokeWidth="2" />
      <rect x="216" y="24" width="22" height="32" fill="none" stroke="#fffaf3" strokeWidth="2" />
    </svg>
  );
}

function Giraffe() {
  return (
    <svg viewBox="0 0 90 200" className={TALL} aria-hidden="true" preserveAspectRatio="xMidYMax meet">
      {/* legs */}
      <path fill="#d9a21f" d="M34 118h8v70h-9Zm16 0h8v70h-9Zm-22 8h7v62h-8Zm38 4h7v58h-8Z" />
      {/* body */}
      <ellipse cx="46" cy="108" rx="28" ry="22" fill="#e6b325" />
      {/* neck */}
      <path fill="#e6b325" d="M48 20c6 0 10 4 11 14 2 22 2 44-1 66h-14c1-22 2-44 0-64-1-8 0-14 4-16Z" />
      {/* head */}
      <ellipse cx="58" cy="18" rx="14" ry="10" fill="#e6b325" />
      <ellipse cx="68" cy="20" rx="8" ry="5" fill="#e6b325" />
      {/* ossicones + ear */}
      <rect x="50" y="4" width="3" height="12" rx="1.5" fill="#a06a1c" />
      <rect x="58" y="2" width="3" height="12" rx="1.5" fill="#a06a1c" />
      <circle cx="51.5" cy="4" r="2.5" fill="#a06a1c" />
      <circle cx="59.5" cy="2" r="2.5" fill="#a06a1c" />
      <path fill="#e6b325" d="M44 14c-6-2-10 2-8 8 4-2 6-4 8-8Z" />
      <circle cx="62" cy="16" r="1.6" fill="#1a1714" />
      {/* spots */}
      <circle cx="40" cy="100" r="4" fill="#a06a1c" />
      <circle cx="54" cy="112" r="3.5" fill="#a06a1c" />
      <circle cx="48" cy="52" r="3" fill="#a06a1c" />
      <circle cx="52" cy="74" r="2.8" fill="#a06a1c" />
      <circle cx="46" cy="90" r="2.4" fill="#a06a1c" />
      <circle cx="36" cy="116" r="2.2" fill="#a06a1c" />
      {/* tail */}
      <path fill="#a06a1c" d="M20 100c-8 6-10 18-6 22 2-6 6-12 10-16Z" />
    </svg>
  );
}

function Person() {
  return (
    <svg viewBox="0 0 80 240" className={TALL} aria-hidden="true" preserveAspectRatio="xMidYMax meet">
      <circle cx="40" cy="24" r="18" fill="#1a1714" />
      <path fill="#ef5d3a" d="M20 50h40l6 80H56l-4-50v156H42V146h-4v90H28V80l-4 50H14Z" />
    </svg>
  );
}

function Tower() {
  return (
    <svg viewBox="0 0 80 240" className={TALL} aria-hidden="true" preserveAspectRatio="xMidYMax meet">
      <path fill="#5b4a3a" d="M39 2h2l2 40 4 50 8 70 21 76H52c-2-20-6-34-12-34s-10 14-12 34H4l21-76 8-70 4-50Z" />
      <rect x="20" y="158" width="40" height="6" fill="#fffaf3" opacity="0.5" />
      <rect x="30" y="92" width="20" height="4" fill="#fffaf3" opacity="0.5" />
    </svg>
  );
}

function Statue() {
  return (
    <svg viewBox="0 0 80 240" className={TALL} aria-hidden="true" preserveAspectRatio="xMidYMax meet">
      <rect x="14" y="160" width="52" height="80" fill="#b9a98f" />
      <path fill="#5f9e8f" d="M30 70h20l6 90H24Z" />
      <circle cx="40" cy="60" r="10" fill="#5f9e8f" />
      <path fill="#5f9e8f" d="M48 70l10-50h6l-8 54Z" />
      <path fill="#e6b325" d="M58 8c4 4 6 8 3 12h-6c-2-4 0-8 3-12Z" />
    </svg>
  );
}

const ICONS: Record<SizeIcon, () => ReactNode> = {
  whale: Whale,
  car: Car,
  bus: Bus,
  pitch: Pitch,
  giraffe: Giraffe,
  person: Person,
  tower: Tower,
  statue: Statue,
};

function iconFor(icon: SizeIcon | undefined, label: string): SizeIcon {
  if (icon) return icon;
  if (label.toLowerCase().includes("whale")) return "whale";
  return label.toLowerCase().includes("bus") ? "bus" : "car";
}

function renderIcon(icon: SizeIcon, axis: "length" | "height"): ReactNode {
  if (axis === "height" && icon === "bus") return <BusTall />;
  return ICONS[icon]();
}

function ScaleRow({ ratio, label, icon }: { ratio: number; label: string; icon: SizeIcon }) {
  return (
    <figure className="grid gap-1" style={{ width: `${ratio * 100}%` }}>
      {renderIcon(icon, "length")}
      <figcaption className="truncate text-xs text-ink/60">{label}</figcaption>
    </figure>
  );
}

function ScaleColumn({ ratio, label, icon }: { ratio: number; label: string; icon: SizeIcon }) {
  return (
    <figure className="flex h-full min-w-0 flex-1 flex-col gap-1">
      <div className="flex min-h-0 flex-1 items-end justify-center">
        <div className="flex w-full justify-center" style={{ height: `${ratio * 100}%` }}>
          {renderIcon(icon, "height")}
        </div>
      </div>
      <figcaption className="w-full truncate text-center text-xs text-ink/60">{label}</figcaption>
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
  // When the target can outgrow the reference, shrink everything so the biggest size still fits.
  const scale = Math.min(1, 100 / interaction.maxPercent);
  const referenceIcon = iconFor(interaction.referenceIcon, interaction.referenceLabel);
  const targetIcon = iconFor(interaction.targetIcon, interaction.targetLabel);
  const verb = interaction.axis === "height" ? "tall" : "long";

  const rows = [
    { key: "reference", ratio: scale, label: reference, icon: referenceIcon },
    ...(guessRatio !== undefined
      ? [{ key: "guess", ratio: guessRatio * scale, label: `Your ${interaction.targetLabel}`, icon: targetIcon }]
      : []),
    ...(correctRatio !== undefined
      ? [{ key: "actual", ratio: correctRatio * scale, label: `Actual ${interaction.targetLabel}`, icon: targetIcon }]
      : []),
  ];

  return (
    <div className="grid gap-4">
      {interaction.axis === "height" ? (
        <div className="flex h-64 items-end gap-3 border-b border-line pb-1">
          {rows.map((row) => (
            <ScaleColumn key={row.key} ratio={row.ratio} label={row.label} icon={row.icon} />
          ))}
        </div>
      ) : (
        rows.map((row) => <ScaleRow key={row.key} ratio={row.ratio} label={row.label} icon={row.icon} />)
      )}
      {guessRatio === undefined ? (
        <p className="text-sm text-ink/70">
          Slide until the {interaction.targetLabel} looks the right size.
        </p>
      ) : null}
      {phase === "answer" ? (
        <GuessSlider
          min={interaction.minPercent}
          max={interaction.maxPercent}
          step={interaction.step ?? 1}
          disabled={false}
          text={(value) =>
            value > 100
              ? `${(value / 100).toFixed(1)}× as ${verb} as the ${interaction.referenceLabel}`
              : `${value}% of the ${interaction.referenceLabel}`
          }
          onChange={(value) => {
            setPercent(value);
            onDraft({ kind: "ratio", ratio: value / 100 });
          }}
        />
      ) : null}
    </div>
  );
}
