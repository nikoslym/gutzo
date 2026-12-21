"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { GameBoard } from "@/components/games/board";
import { ColorSwatch } from "@/components/games/controls";
import type { RoundPhase } from "@/components/games/types";
import { SoundToggle } from "@/components/sound-toggle";
import { primaryButton, secondaryButton } from "@/components/screen";
import type { PlayerAnswer, PublicChallenge, Reveal } from "@/lib/challenges/types";
import { playLock, playReveal } from "@/lib/sound/play";
import { phaseAt, remainingMs } from "@/lib/session/phase";

const choiceKinds = new Set(["choice"]);

export function PlayRound({
  challenge,
  step = 1,
  total = 1,
  onComplete,
  completeLabel = "Continue",
  onEndSession,
  endSessionLabel = "End session",
  progressLabel,
  sessionTotal,
}: {
  challenge: PublicChallenge;
  step?: number;
  total?: number;
  onComplete?: (score: number) => void;
  completeLabel?: string;
  onEndSession?: (score: number) => void;
  endSessionLabel?: string;
  /** Overrides the default “Round X of Y” label. */
  progressLabel?: string;
  /** Running session total shown in the header during practice. */
  sessionTotal?: number;
}) {
  const [attempt, setAttempt] = useState(0);
  const sessionKey = `${challenge.id}:${attempt}`;
  const [seenSession, setSeenSession] = useState(sessionKey);
  const [phase, setPhase] = useState<RoundPhase>("loading");
  const [remaining, setRemaining] = useState(challenge.timer.answerMs);
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [armed, setArmed] = useState(false);
  if (seenSession !== sessionKey) {
    setSeenSession(sessionKey);
    setPhase("loading");
    setReveal(null);
    setError(null);
    setArmed(false);
    setRemaining(challenge.timer.answerMs);
  }
  const draftRef = useRef<PlayerAnswer | null>(null);
  const interactedRef = useRef(false);
  const tokenRef = useRef<string | null>(null);
  const submitRef = useRef<(answer: PlayerAnswer) => void>(() => {});

  useEffect(() => {
    let cancelled = false;
    let timer = 0;
    const generation = attempt;
    interactedRef.current = false;
    draftRef.current = null;

    const send = async (answer: PlayerAnswer, token: string) => {
      try {
        const response = await fetch(`/api/challenges/${challenge.id}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token, answer }),
        });
        const body = (await response.json()) as Reveal & { error?: string };
        if (cancelled || generation !== attempt) return;
        if (!response.ok || typeof body.score !== "number") {
          setError(body.error ?? "The connection dropped. Try the round again.");
          setPhase("error");
          return;
        }
        playReveal(body.score);
        setReveal(body);
        setPhase("reveal");
      } catch {
        if (cancelled || generation !== attempt) return;
        setError("The connection dropped. Try the round again.");
        setPhase("error");
      }
    };

    let submitted = false;
    tokenRef.current = null;
    submitRef.current = (answer: PlayerAnswer) => {
      const token = tokenRef.current;
      if (submitted || !token) return;
      submitted = true;
      playLock();
      void send(answer, token);
    };

    async function start() {
      try {
        const response = await fetch(`/api/challenges/${challenge.id}/start`, { method: "POST" });
        const body = (await response.json()) as {
          token?: string;
          startedAt?: number;
          serverNow?: number;
          error?: string;
        };
        if (cancelled) return;
        if (!response.ok || !body.token || body.startedAt === undefined || body.serverNow === undefined) {
          throw new Error(body.error ?? "start failed");
        }
        tokenRef.current = body.token;
        const startedAt = body.startedAt;
        const offset = body.serverNow - Date.now();
        const tick = () => {
          if (cancelled || submitted) return;
          const elapsed = Date.now() + offset - startedAt;
          const next = phaseAt(elapsed, challenge.timer);
          if (next === "done") {
            const answer =
              interactedRef.current && draftRef.current
                ? draftRef.current
                : { kind: "unanswered" as const };
            submitRef.current(answer);
            return;
          }
          setPhase(next);
          setRemaining(remainingMs(elapsed, challenge.timer));
        };
        tick();
        timer = window.setInterval(tick, 100);
      } catch {
        if (!cancelled) {
          setError("The connection dropped. Try the round again.");
          setPhase("error");
        }
      }
    }

    void start();
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      submitRef.current = () => {};
    };
  }, [attempt, challenge]);

  function onDraft(answer: PlayerAnswer) {
    if (phase !== "answer") return;
    interactedRef.current = true;
    draftRef.current = answer;
    setArmed(true);
  }

  function onCommit(answer: PlayerAnswer) {
    if (phase !== "answer") return;
    interactedRef.current = true;
    draftRef.current = answer;
    submitRef.current(answer);
  }

  const seconds = Math.max(0, Math.ceil(remaining / 1000));
  const hideClock = challenge.type === "time" && phase === "exposure";
  const showTimer = (phase === "exposure" || phase === "answer") && !hideClock;
  const windowMs =
    phase === "exposure" ? (challenge.timer.exposureMs ?? remaining) : challenge.timer.answerMs;
  const timerWidth = windowMs > 0 ? Math.max(0, Math.min(100, (remaining / windowMs) * 100)) : 0;
  const canLock = !choiceKinds.has(challenge.interaction.kind);

  return (
    <div className="app-shell flex min-h-full flex-col gap-6 px-5 py-6 lg:px-6 lg:py-8">
      <header className="grid gap-3">
        <div className="flex items-center justify-between gap-3 text-sm">
          <Link href="/" className="mark text-ink transition hover:text-coral">
            Gutzo
          </Link>
          <div className="flex items-center gap-1">
            <span className="text-ink/60">
              {progressLabel ?? `Round ${step} of ${total}`}
              {sessionTotal !== undefined ? ` · ${sessionTotal}` : ""}
            </span>
            <SoundToggle className="-mr-1" />
          </div>
        </div>
        <p className="text-sm font-medium text-moss">{challenge.title}</p>
        <h1 className="display text-[2.15rem] leading-[1.05] font-medium">{challenge.prompt}</h1>
        {showTimer ? (
          <div className="grid gap-2">
            <p className="flex items-baseline justify-between" aria-live="polite">
              <span className="text-sm text-ink/60">{phase === "exposure" ? "Look" : "Answer"}</span>
              <span
                key={seconds}
                className={`tick text-4xl font-semibold tabular-nums ${seconds <= 3 ? "text-coral" : ""}`}
              >
                {seconds}
              </span>
            </p>
            <div className="h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
              <div
                className={`timer-fill h-full rounded-full ${seconds <= 3 ? "bg-coral" : "bg-moss"}`}
                style={{ width: `${timerWidth}%` }}
              />
            </div>
          </div>
        ) : null}
      </header>

      {phase === "loading" ? <p className="waiting text-ink/60">Get ready…</p> : null}

      <GameBoard
        key={sessionKey}
        challenge={challenge}
        phase={phase}
        reveal={reveal}
        onDraft={onDraft}
        onCommit={onCommit}
      />

      {phase === "answer" && canLock ? (
        <button
          type="button"
          className={primaryButton}
          disabled={!armed}
          onClick={() => {
            if (draftRef.current) submitRef.current(draftRef.current);
          }}
        >
          Lock it in
        </button>
      ) : null}

      {phase === "error" ? (
        <div className="panel grid gap-3 p-5">
          <p>{error}</p>
          <button type="button" className={primaryButton} onClick={() => setAttempt((value) => value + 1)}>
            Try again
          </button>
        </div>
      ) : null}

      {phase === "reveal" && reveal ? (
        <section className="panel reveal-pop grid gap-3 p-5">
          <p className="text-sm text-ink/60">Round score</p>
          <p className="display text-6xl leading-none font-semibold tabular-nums text-coral">{reveal.score}</p>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-ink/60">You · </span>
            {reveal.playerSwatch ? <ColorSwatch color={reveal.playerSwatch} /> : null}
            <span>{reveal.playerLabel}</span>
          </p>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-ink/60">Answer · </span>
            {reveal.correctSwatch ? <ColorSwatch color={reveal.correctSwatch} /> : null}
            <span>{reveal.correctLabel}</span>
          </p>
          {reveal.deltaLabel ? <p className="text-sm text-ink/70">{reveal.deltaLabel}</p> : null}
          <p className="text-sm leading-6">{reveal.fact}</p>
          {onComplete ? (
            <div className="grid gap-3">
              <button type="button" className={primaryButton} onClick={() => onComplete(reveal.score)}>
                {completeLabel}
              </button>
              {onEndSession ? (
                <button
                  type="button"
                  className={secondaryButton}
                  onClick={() => onEndSession(reveal.score)}
                >
                  {endSessionLabel}
                </button>
              ) : null}
            </div>
          ) : (
            <div className="flex flex-wrap gap-3">
              <button type="button" className={primaryButton} onClick={() => setAttempt((value) => value + 1)}>
                Play again
              </button>
              <Link href="/" className={secondaryButton}>
                Home
              </Link>
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
