"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { secondaryButton, Screen, Wordmark } from "@/components/screen";
import { GAME_LABELS } from "@/lib/challenges/types";
import { computePlayerStats } from "@/lib/stats/compute";
import { athensDateKey } from "@/lib/stats/dates";
import type { PlayerStats } from "@/lib/stats/types";

function StatTile({ value, label }: { value: string; label: string }) {
  return (
    <div className="panel border border-line px-3 py-3">
      <p className="display text-2xl leading-none font-semibold tabular-nums text-coral">{value}</p>
      <p className="mt-1.5 text-xs font-medium text-ink/55">{label}</p>
    </div>
  );
}

export function StatsPanel() {
  const [stats, setStats] = useState<PlayerStats | null>(null);

  useEffect(() => {
    setStats(computePlayerStats(athensDateKey()));
  }, []);

  return (
    <Screen>
      <div className="flex items-start justify-between gap-3">
        <Wordmark size="compact" />
        <Link href="/" className={secondaryButton}>
          Home
        </Link>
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

          {stats.byType.length > 0 ? (
            <section className="panel mt-6 border border-line p-4">
              <h2 className="text-xs font-semibold tracking-[0.16em] text-ink/50 uppercase">
                By quiz type
              </h2>
              <ul className="mt-3 grid gap-3">
                {stats.byType.map((row) => (
                  <li key={row.type} className="grid gap-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-sm font-semibold leading-5">
                        {GAME_LABELS[row.type]}
                      </span>
                      <span className="shrink-0 text-xs tabular-nums text-ink/55">
                        {row.plays} play{row.plays === 1 ? "" : "s"}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-line/80">
                        <div
                          className="h-full rounded-full bg-coral"
                          style={{ width: `${Math.min(100, row.average)}%` }}
                        />
                      </div>
                      <span className="w-24 shrink-0 text-right text-sm tabular-nums text-ink/80">
                        avg {row.average} · best {row.best}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {stats.practiceRounds > 0 ? (
            <p className="mt-4 text-sm text-ink/60">
              Includes {stats.practiceRounds} practice quiz
              {stats.practiceRounds === 1 ? "" : "zes"} in the type averages.
            </p>
          ) : null}
        </>
      )}

      <Link href="/day" className={`${secondaryButton} mt-8 w-full`}>
        Play today
      </Link>
    </Screen>
  );
}
