"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CookieSettingsButton } from "@/components/analytics/cookie-settings-button";
import { SoundToggle } from "@/components/sound-toggle";
import { StatTile, TypeStatsList } from "@/components/stat-tiles";
import { secondaryButton, Screen, Wordmark } from "@/components/screen";
import { computePlayerStats } from "@/lib/stats/compute";
import { athensDateKey } from "@/lib/stats/dates";
import type { PlayerStats } from "@/lib/stats/types";

export function StatsPanel() {
  const [stats, setStats] = useState<PlayerStats | null>(null);

  useEffect(() => {
    setStats(computePlayerStats(athensDateKey()));
  }, []);

  return (
    <Screen>
      <div className="flex items-center justify-between gap-3">
        <Wordmark size="compact" />
        <div className="flex items-center gap-2">
          <SoundToggle className="-mr-1" />
          <Link href="/" className={secondaryButton}>
            Home
          </Link>
        </div>
      </div>
      <p className="mt-6 text-sm font-medium text-moss">Your stats</p>
      <h1 className="display mt-2 text-4xl leading-none font-medium">Progress</h1>
      <p className="mt-2 text-sm leading-5 text-ink/70">
        Saved on this device for now. Sign-in and sync come later.
      </p>

      {stats === null ? (
        <p className="mt-6 text-ink/60">Loading…</p>
      ) : stats.daysPlayed === 0 && stats.practiceRounds === 0 ? (
        <p className="panel mt-6 border border-line px-4 py-6 text-center text-sm text-ink/65">
          Finish today&apos;s quizzes or a practice round to fill this in.
        </p>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <StatTile value={String(stats.currentStreak)} label="Current streak" />
            <StatTile value={String(stats.longestStreak)} label="Longest streak" />
            <StatTile value={String(stats.personalBest)} label="Best daily score" />
            <StatTile value={String(stats.averageDaily)} label="Average daily" />
            <StatTile value={String(stats.daysPlayed)} label="Days played" />
            <StatTile value={String(stats.perfectRounds)} label="Perfect rounds" />
            <StatTile value={String(stats.roundsPlayed)} label="Quizzes played" />
            <StatTile
              value={stats.lastSevenAverage === null ? "…" : String(stats.lastSevenAverage)}
              label="Last 7 days avg"
            />
          </div>

          <div className="mt-6">
            <TypeStatsList rows={stats.byType} />
          </div>

          {stats.practiceRounds > 0 ? (
            <p className="mt-4 text-sm text-ink/60">
              Includes {stats.practiceRounds} practice quiz
              {stats.practiceRounds === 1 ? "" : "zes"} in the type averages.
            </p>
          ) : null}
        </>
      )}

      <Link href="/day" className={`${secondaryButton} mt-8 w-full`}>
        Play today&apos;s quizzes
      </Link>
      <div className="mt-6 flex justify-center">
        <CookieSettingsButton />
      </div>
    </Screen>
  );
}
