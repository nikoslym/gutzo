import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PlayRound } from "@/components/play-round";
import { getFixture, toPublic } from "@/lib/challenges/fixtures";
import { practiceCatalog } from "@/lib/challenges/schedule";

export const metadata = {
  title: "Practice quiz · Gutzo",
};

export default function PracticeQuizPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="px-5 py-6 text-ink/60">Get ready…</p>}>
      <PracticeQuiz params={params} />
    </Suspense>
  );
}

async function PracticeQuiz({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const allowed = new Set(practiceCatalog(new Date()).map((entry) => entry.id));
  if (!allowed.has(id)) notFound();
  const fixture = getFixture(id);
  if (!fixture) notFound();
  return <PlayRound challenge={toPublic(fixture)} />;
}
