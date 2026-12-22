"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useSyncExternalStore } from "react";
import {
  closeCookieSettings,
  getBannerMode,
  readConsent,
  subscribeConsent,
  writeConsent,
} from "@/lib/analytics/consent";

function hiddenBanner(): "hidden" {
  return "hidden";
}

const skipButton =
  "inline-flex min-h-9 items-center justify-center rounded-full border border-line bg-card px-4 py-1.5 text-sm font-semibold text-ink shadow-[0_2px_0_#e4d9c8] transition hover:-translate-y-px active:translate-y-0.5 active:shadow-none";

const acceptButton =
  "inline-flex min-h-9 items-center justify-center rounded-full bg-coral px-4 py-1.5 text-sm font-semibold text-white shadow-[0_2px_0_#c2412a] transition hover:-translate-y-px hover:brightness-105 active:translate-y-0.5 active:shadow-[0_1px_0_#c2412a]";

/** Non-blocking banner. The game stays usable; Google is not contacted until accept. */
export function CookieConsent() {
  const titleId = useId();
  const bodyId = useId();
  const frameRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const mode = useSyncExternalStore(subscribeConsent, getBannerMode, hiddenBanner);
  const open = mode !== "hidden";

  useEffect(() => {
    if (!open) {
      document.documentElement.style.removeProperty("--consent-banner-space");
      return;
    }
    const frame = frameRef.current;
    if (!frame) return;
    const apply = () => {
      document.documentElement.style.setProperty(
        "--consent-banner-space",
        `${frame.offsetHeight}px`,
      );
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(frame);
    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty("--consent-banner-space");
    };
  }, [open]);

  useEffect(() => {
    if (mode !== "settings") return;
    dialogRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeCookieSettings();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode]);

  if (!open) return null;

  const stored = readConsent();

  return (
    <div
      ref={frameRef}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        tabIndex={-1}
        className="consent-card panel pointer-events-auto w-full border border-line px-4 py-3 outline-none"
      >
        <p id={titleId} className="sr-only">
          {mode === "settings" ? "Cookie settings" : "Cookies"}
        </p>
        <p id={bodyId} className="text-sm leading-5 text-ink/70">
          {mode === "settings" ? "Cookie settings. " : null}
          Analytics cookies help us see how people play.{" "}
          <Link
            href="/privacy"
            className="font-semibold text-ink/60 underline decoration-line underline-offset-2 hover:text-ink"
          >
            Privacy
          </Link>
        </p>
        {mode === "settings" && stored ? (
          <p className="mt-1.5 text-xs font-medium text-ink/55">
            Current choice: {stored === "granted" ? "accepted" : "skipped"}
          </p>
        ) : null}
        <div className="mt-2.5 flex justify-end gap-2">
          <button type="button" className={skipButton} onClick={() => writeConsent("denied")}>
            Skip
          </button>
          <button type="button" className={acceptButton} onClick={() => writeConsent("granted")}>
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}
