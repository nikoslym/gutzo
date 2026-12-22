"use client";

import { openCookieSettings } from "@/lib/analytics/consent";

export function CookieSettingsButton({ className = "" }: { className?: string }) {
  return (
    <button
      type="button"
      className={`text-sm font-medium text-ink/50 underline decoration-line underline-offset-2 transition hover:text-ink ${className}`}
      onClick={() => openCookieSettings()}
    >
      Cookie settings
    </button>
  );
}
