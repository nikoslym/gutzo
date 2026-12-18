import { connection } from "next/server";
import { Suspense } from "react";
import { DayPlay } from "@/components/day-play";
import { getFixture, toPublic } from "@/lib/challenges/fixtures";
import { athensDateKey, pickPracticeSet } from "@/lib/challenges/schedule";
import type { PublicChallenge } from "@/lib/challenges/types";

export const metadata = {
  title: "Practice set · Gutzo",
};

export default function PracticeSetPage() {
  return (
    <Suspense fallback={<p className="px-5 py-6 text-ink/60">Get ready…</p>}>
      <PracticeSet />
    </Suspense>
  );
}

async function PracticeSet() {
  await connection();
  const ids = pickPracticeSet(new Date(), Math.random, (id) => getFixture(id)?.type);
  if (ids.length < 3) {
    return <p className="px-5 py-6 text-ink/70">Not enough practice quizzes yet.</p>;
  }
  const challenges = ids.map((id) => {
    const fixture = getFixture(id);
    if (!fixture) throw new Error(`Missing practice challenge ${id}`);
    return toPublic(fixture);
  }) satisfies PublicChallenge[];

  return (
    <DayPlay challenges={challenges} dateKey={athensDateKey(new Date())} practice />
  );
}
