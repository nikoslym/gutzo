import type { ReactNode } from "react";

export const primaryButton =
  "inline-flex min-h-12 items-center justify-center rounded-full bg-coral px-5 py-3 text-base font-semibold text-white shadow-[0_4px_0_#c2412a] transition hover:-translate-y-px hover:brightness-105 active:translate-y-0.5 active:shadow-[0_1px_0_#c2412a] disabled:translate-y-0 disabled:opacity-40 disabled:shadow-none";

export const secondaryButton =
  "inline-flex min-h-12 items-center justify-center rounded-full border border-line bg-card px-5 py-3 text-base font-semibold text-ink shadow-[0_3px_0_#e4d9c8] transition hover:-translate-y-px active:translate-y-0.5 active:shadow-none";

export function Wordmark({
  as = "p",
  size = "hero",
}: {
  as?: "h1" | "p";
  size?: "hero" | "compact";
}) {
  const Tag = as;
  return (
    <Tag className={size === "hero" ? "brand brand-hero" : "brand brand-compact"}>
      <span className="brand-name">Gutzo</span>
      <span className="brand-tag">Trust your gut.</span>
    </Tag>
  );
}

export function Screen({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-full w-full max-w-md flex-col px-5 pt-11 pb-8">{children}</div>
  );
}
