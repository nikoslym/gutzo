import { connection } from "next/server";
import { Suspense } from "react";
import { DayPlay } from "@/components/day-play";
import { getFixture, toPublic } from "@/lib/challenges/fixtures";
import {
  athensDateKey,
  challengeIdsForDate,
  challengeIdsForDayNumber,
  dateKeyForDayNumber,
} from "@/lib/challenges/schedule";
import type { PublicChallenge } from "@/lib/challenges/types";

export const metadata = {
  title: "Today",
  description: "Play today's three Gutzo quizzes and see how close your gut gets.",
  robots: { index: false, follow: false },
};

export default function DayPage({
  searchParams,
}: {
  searchParams: Promise<{ day?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<p className="px-5 py-6 text-ink/60">Get ready…</p>}>
      <TodayDay searchParams={searchParams} />
    </Suspense>
  );
}

async function TodayDay({
  searchParams,
}: {
  searchParams: Promise<{ day?: string | string[] }>;
}) {
  await connection();
  const params = await searchParams;
  const raw = Array.isArray(params.day) ? params.day[0] : params.day;
  const dayNumber = raw === undefined ? null : Number(raw);
  const override = dayNumber === null ? null : challengeIdsForDayNumber(dayNumber);
  const ids = override ?? challengeIdsForDate(new Date());
  const dateKey =
    (dayNumber === null ? null : dateKeyForDayNumber(dayNumber)) ?? athensDateKey(new Date());
  const challenges = ids.map((id) => {
    const fixture = getFixture(id);
    if (!fixture) throw new Error(`Missing sample challenge ${id}`);
    return toPublic(fixture);
  }) satisfies PublicChallenge[];

  return <DayPlay challenges={challenges} dateKey={dateKey} />;
}
