"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PlayRound } from "@/components/play-round";
import { StatTile, TypeStatsList } from "@/components/stat-tiles";
import { BrandHeader } from "@/components/brand-header";
import { primaryButton, secondaryButton, Screen } from "@/components/screen";
import type { PublicChallenge } from "@/lib/challenges/types";
import { computeSessionStats, sessionTotal, takeNextChallenge } from "@/lib/practice/session";
import { playFanfare } from "@/lib/sound/play";
import { savePracticeRound } from "@/lib/stats/storage";

type RoundRecord = {
  challenge: PublicChallenge;
  score: number;
};

type Deal = {
  current: PublicChallenge;
  deck: PublicChallenge[];
};

export function PracticeSession({ pool }: { pool: PublicChallenge[] }) {
  const [deal, setDeal] = useState<Deal | null>(null);
  const [records, setRecords] = useState<RoundRecord[]>([]);
  const [done, setDone] = useState(false);
  const [run, setRun] = useState(0);

  // Deal after mount so the first paint matches the server ("Get ready…").
  // Picking during render with `typeof window` caused a hydration mismatch.
  useEffect(() => {
    if (pool.length === 0) return;
    setDeal((current) => {
      if (current) return current;
      const picked = takeNextChallenge([], null, pool);
      return { current: picked.challenge, deck: picked.deck };
    });
  }, [pool]);

  const fanfarePlayed = useRef(false);
  useEffect(() => {
    if (!done) {
      fanfarePlayed.current = false;
      return;
    }
    if (fanfarePlayed.current) return;
    fanfarePlayed.current = true;
    playFanfare();
  }, [done]);

  if (done) {
    const session = computeSessionStats(
      records.map((record) => ({ type: record.challenge.type, score: record.score })),
    );
    return (
      <Screen>
        <BrandHeader size="compact" />
        <p className="mt-6 text-sm font-medium text-moss">Practice</p>
        <h1 className="display mt-2 text-4xl leading-none font-medium">Session summary</h1>
        <p className="display reveal-pop mt-2 text-7xl leading-none font-semibold tabular-nums text-coral">
          {session.total}
        </p>
        <p className="mt-2 text-ink/70">
          {session.quizzes} quiz{session.quizzes === 1 ? "" : "zes"} · average {session.average}
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <StatTile value={String(session.quizzes)} label="Quizzes played" />
          <StatTile value={String(session.average)} label="Average score" />
          <StatTile value={String(session.best)} label="Best round" />
          <StatTile value={String(session.perfectRounds)} label="Perfect rounds" />
        </div>

        <div className="mt-6">
          <TypeStatsList rows={session.byType} />
        </div>

        <ol className="mt-6 grid gap-2">
          {records.map((record, index) => (
            <li
              key={`${record.challenge.id}-${index}`}
              className="panel flex items-center justify-between gap-3 px-4 py-3"
            >
              <span>
                <span className="block text-sm text-ink/55">Quiz {index + 1}</span>
                <span className="font-semibold leading-5">{record.challenge.prompt}</span>
              </span>
              <span className="shrink-0 font-semibold tabular-nums">{record.score}</span>
            </li>
          ))}
        </ol>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            className={primaryButton}
            onClick={() => {
              const restarted = takeNextChallenge([], null, pool);
              setRecords([]);
              setDone(false);
              setDeal({ current: restarted.challenge, deck: restarted.deck });
              setRun((value) => value + 1);
            }}
          >
            New session
          </button>
          <Link href="/stats" className={secondaryButton}>
            All stats
          </Link>
          <Link href="/" className={secondaryButton}>
            Home
          </Link>
        </div>
      </Screen>
    );
  }

  if (!deal) {
    return <p className="px-5 py-6 text-ink/60">Get ready…</p>;
  }

  const active = deal;
  const quizNumber = records.length + 1;
  const runningTotal = sessionTotal(records.map((record) => record.score));

  function advance(score: number, end: boolean) {
    savePracticeRound({
      type: active.current.type,
      score,
      challengeId: active.current.id,
    });
    const nextRecords = [...records, { challenge: active.current, score }];
    setRecords(nextRecords);
    if (end) {
      setDone(true);
      return;
    }
    const picked = takeNextChallenge(active.deck, active.current.id, pool);
    setDeal({ current: picked.challenge, deck: picked.deck });
    setRun((value) => value + 1);
  }

  return (
    <PlayRound
      key={`${run}-${active.current.id}`}
      challenge={active.current}
      step={quizNumber}
      progressLabel={`Quiz ${quizNumber}`}
      sessionTotal={runningTotal}
      completeLabel="Next quiz"
      onComplete={(score) => advance(score, false)}
      onEndSession={(score) => advance(score, true)}
      endSessionLabel={records.length === 0 ? "End after this quiz" : "End session"}
    />
  );
}
