"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ScoreCurve } from "@/components/score-curve";
import { BrandHeader } from "@/components/brand-header";
import { primaryButton, secondaryButton, Screen } from "@/components/screen";
import type { PublicChallenge } from "@/lib/challenges/types";
import { dailyScore } from "@/lib/scoring/score";
import { standingForScore } from "@/lib/scoring/standing";
import { downloadShareCard, shareCardFile } from "@/lib/share/card";
import {
  beginImageShare,
  beginTextShare,
  buildDailyShareText,
  canShareImageFile,
  canUseWebShare,
  facebookAppIntentUrl,
  facebookSharerUrl,
  openShareIntent,
  supportsAndroidShareIntents,
  xIntentUrl,
} from "@/lib/share/social";
import { playFanfare } from "@/lib/sound/play";
import { saveDailyResult } from "@/lib/stats/storage";

export function DayResults({
  dateKey,
  challenges,
  scores,
  onReplay,
  practice = false,
}: {
  dateKey: string;
  challenges: PublicChallenge[];
  scores: number[];
  onReplay: () => void;
  practice?: boolean;
}) {
  const total = dailyScore([scores[0], scores[1], scores[2]]);
  const types = challenges.map((challenge) => challenge.type);
  const standing = useMemo(
    () => standingForScore(total, types, dateKey),
    [total, types, dateKey],
  );

  const fanfarePlayed = useRef(false);
  useEffect(() => {
    saveDailyResult({
      dateKey,
      total,
      practice,
      rounds: challenges.map((challenge, index) => ({
        type: challenge.type,
        score: scores[index] ?? 0,
        challengeId: challenge.id,
      })),
    });
    if (!fanfarePlayed.current) {
      fanfarePlayed.current = true;
      playFanfare();
    }
  }, [dateKey, total, practice, challenges, scores]);
  const rounds = useMemo(
    () =>
      challenges.map((challenge, index) => ({
        title: challenge.title,
        score: scores[index] ?? 0,
      })),
    [challenges, scores],
  );

  const shareText = useMemo(
    () =>
      buildDailyShareText({
        dateKey,
        score: total,
        betterThanPercent: standing.betterThanPercent,
        rounds,
        practice,
      }),
    [dateKey, total, standing.betterThanPercent, rounds, practice],
  );

  const [copied, setCopied] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);
  const [imageReady, setImageReady] = useState(false);
  const preparedFile = useRef<File | null>(null);

  const cardInput = useCallback(
    () => ({
      dateKey,
      score: total,
      betterThanPercent: standing.betterThanPercent,
      rounds,
      practice,
    }),
    [dateKey, total, standing.betterThanPercent, rounds, practice],
  );

  useEffect(() => {
    let cancelled = false;
    preparedFile.current = null;
    void shareCardFile(cardInput())
      .then((file) => {
        if (cancelled) return;
        preparedFile.current = file;
        setImageReady(true);
      })
      .catch(() => {
        if (cancelled) return;
        preparedFile.current = null;
        setImageReady(false);
      });
    return () => {
      cancelled = true;
    };
  }, [cardInput]);

  async function copyShare() {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  async function saveImage() {
    setImageBusy(true);
    await downloadShareCard(cardInput());
    setImageBusy(false);
  }

  function shareInstagram() {
    const file = preparedFile.current;
    if (file && canShareImageFile(file)) {
      void beginImageShare(file).catch(() => undefined);
      return;
    }
    if (canUseWebShare()) {
      void beginTextShare(shareText).catch(() => undefined);
    }
  }

  function shareFacebook() {
    if (supportsAndroidShareIntents(navigator.userAgent)) {
      openShareIntent(facebookAppIntentUrl(shareText));
      return;
    }
    if (canUseWebShare()) {
      void beginTextShare(shareText).catch(() => undefined);
      return;
    }
    openShareIntent(facebookSharerUrl());
  }

  function shareX() {
    openShareIntent(xIntentUrl(shareText));
  }

  return (
    <Screen>
      <BrandHeader size="compact" />
      <p className="mt-6 text-sm font-medium text-moss">
        {practice ? "Practice" : dateKey}
      </p>
      <h1 className="display mt-2 text-4xl leading-none font-medium">
        {practice ? "Practice score" : "Daily score"}
      </h1>
      <p className="display reveal-pop mt-2 text-7xl leading-none font-semibold tabular-nums text-coral">
        {total}
      </p>
      <div className="panel mt-6 border border-line px-3 py-4">
        <ScoreCurve
          standing={standing}
          score={total}
          caption={
            practice
              ? "Practice only · not counted for today"
              : undefined
          }
        />
      </div>
      <ol className="mt-5 grid gap-2">
        {challenges.map((challenge, round) => (
          <li key={challenge.id} className="panel flex items-center justify-between px-4 py-3">
            <span>{challenge.title}</span>
            <span className="font-semibold tabular-nums">{scores[round]}</span>
          </li>
        ))}
      </ol>
      <div className="mt-6 grid grid-cols-[1.4fr_1fr] gap-2">
        <button type="button" className={primaryButton} onClick={() => void copyShare()}>
          {copied ? "Copied!" : "Copy result"}
        </button>
        <button
          type="button"
          className={secondaryButton}
          disabled={imageBusy}
          onClick={() => void saveImage()}
        >
          {imageBusy ? "…" : imageReady ? "Image" : "Image"}
        </button>
      </div>
      <div className="mt-5 grid gap-2">
        <p className="text-center text-xs font-semibold tracking-[0.16em] text-ink/50 uppercase">
          Share
        </p>
        <div className="grid grid-cols-3 gap-2">
          <button type="button" className={secondaryButton} onClick={shareInstagram}>
            Instagram
          </button>
          <button type="button" className={secondaryButton} onClick={shareFacebook}>
            Facebook
          </button>
          <button type="button" className={secondaryButton} onClick={shareX}>
            X
          </button>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" className={primaryButton} onClick={onReplay}>
          Play again
        </button>
        <Link href="/stats" className={secondaryButton}>
          Stats
        </Link>
        <Link href={practice ? "/practice" : "/"} className={secondaryButton}>
          {practice ? "Practice bank" : "Home"}
        </Link>
      </div>
    </Screen>
  );
}
