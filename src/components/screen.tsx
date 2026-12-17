import type { ReactNode } from "react";

export const primaryButton =
  "inline-flex min-h-12 items-center justify-center rounded-full bg-coral px-5 py-3 text-base font-semibold text-white transition hover:brightness-105 disabled:opacity-40";

export const secondaryButton =
  "inline-flex min-h-12 items-center justify-center rounded-full border border-line bg-card px-5 py-3 text-base font-semibold text-ink";

export function Screen({ children }: { children: ReactNode }) {
  return <div className="mx-auto flex min-h-full w-full max-w-md flex-col px-5 py-6">{children}</div>;
}
