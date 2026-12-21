import type { Metadata } from "next";
import { Suspense } from "react";
import { StatsPanel } from "@/components/stats-panel";

export const metadata: Metadata = {
  title: "Stats",
  description: "Your Gutzo streaks, averages, and per-quiz progress saved on this device.",
  robots: { index: false, follow: false },
};

export default function StatsPage() {
  return (
    <Suspense fallback={<p className="px-5 py-6 text-ink/60">Loading…</p>}>
      <StatsPanel />
    </Suspense>
  );
}
