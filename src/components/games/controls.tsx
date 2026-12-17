"use client";

import { useEffect, useState } from "react";

export function formatEstimate(value: number): string {
  return value.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

export function GuessSlider({
  min,
  max,
  step,
  text,
  disabled,
  onChange,
}: {
  min: number;
  max: number;
  step: number;
  text: (value: number) => string;
  disabled: boolean;
  onChange: (value: number) => void;
}) {
  const [value, setValue] = useState<number | null>(null);

  return (
    <label className="grid gap-3">
      <span className="flex items-baseline justify-between gap-3">
        <span className="text-sm text-ink/70">Your estimate</span>
        <span className="text-3xl font-semibold tabular-nums">{value === null ? "—" : text(value)}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value ?? min}
        disabled={disabled}
        aria-valuetext={value === null ? "No estimate yet" : text(value)}
        onInput={(event) => {
          const next = Number(event.currentTarget.value);
          setValue(next);
          onChange(next);
        }}
      />
      <span className="flex justify-between text-xs text-ink/50">
        <span>{text(min)}</span>
        <span>{text(max)}</span>
      </span>
    </label>
  );
}

export function NumberGuess({
  min,
  max,
  disabled,
  onChange,
}: {
  min: number;
  max: number;
  disabled: boolean;
  onChange: (value: number) => void;
}) {
  return (
    <label className="grid gap-2">
      <span className="text-sm text-ink/70">How many?</span>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        disabled={disabled}
        className="w-full rounded-2xl border border-line bg-card px-4 py-4 text-3xl font-semibold outline-none focus:border-coral"
        onInput={(event) => {
          if (event.currentTarget.value === "") return;
          const next = Number(event.currentTarget.value);
          if (Number.isFinite(next)) onChange(next);
        }}
      />
    </label>
  );
}

export function ChoiceList({
  choices,
  disabled,
  onChoose,
}: {
  choices: { id: string; label: string }[];
  disabled: boolean;
  onChoose: (id: string) => void;
}) {
  return (
    <div className="grid gap-3">
      {choices.map((choice) => (
        <button
          key={choice.id}
          type="button"
          disabled={disabled}
          className="min-h-14 rounded-2xl border border-line bg-card px-4 py-4 text-left text-lg font-semibold shadow-[0_3px_0_#e4d9c8] transition hover:-translate-y-px hover:border-coral active:translate-y-0.5 active:shadow-none disabled:translate-y-0 disabled:opacity-50 disabled:shadow-none"
          onClick={() => onChoose(choice.id)}
        >
          {choice.label}
        </button>
      ))}
    </div>
  );
}

export function SceneFrame({ src, alt }: { src: string; alt: string }) {
  const [markup, setMarkup] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(src, { cache: "no-store", signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("scene");
        return response.text();
      })
      .then((svg) => {
        setMarkup(svg.replace(/<\?xml[^>]*\?>\s*/, ""));
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setMarkup(null);
      });
    return () => controller.abort();
  }, [src]);

  if (!markup) {
    return (
      <div className="aspect-[360/220] w-full rounded-3xl bg-card" role="img" aria-label={alt} />
    );
  }

  return (
    <div
      className="w-full overflow-hidden rounded-3xl bg-card [&_svg]:block [&_svg]:h-auto [&_svg]:w-full"
      role="img"
      aria-label={alt}
      // Server-rendered scene SVG, including the timed bar's SMIL motion.
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}
