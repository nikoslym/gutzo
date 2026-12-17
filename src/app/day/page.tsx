import { connection } from "next/server";
import { Suspense } from "react";
import { DayPlay } from "@/components/day-play";
import { getFixture, toPublic } from "@/lib/challenges/fixtures";
import { challengeIdsForDate } from "@/lib/challenges/schedule";
import type { PublicChallenge } from "@/lib/challenges/types";

export const metadata = {
  title: "Today · Gutzo",
};

export default function DayPage() {
  return (
    <Suspense fallback={<p className="px-5 py-6 text-ink/60">Get ready…</p>}>
      <TodayDay />
    </Suspense>
  );
}

async function TodayDay() {
  await connection();
  const challenges = challengeIdsForDate(new Date()).map((id) => {
    const fixture = getFixture(id);
    if (!fixture) throw new Error(`Missing sample challenge ${id}`);
    return toPublic(fixture);
  }) satisfies PublicChallenge[];

  return <DayPlay challenges={challenges} />;
}
