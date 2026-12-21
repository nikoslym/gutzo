import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PlayRound } from "@/components/play-round";
import { challengeIdForType, getFixture, toPublic } from "@/lib/challenges/fixtures";
import { GAME_TYPES } from "@/lib/challenges/types";

export function generateStaticParams() {
  return GAME_TYPES.map((type) => ({ type }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ type: string }>;
}): Promise<Metadata> {
  const { type } = await params;
  const id = challengeIdForType(type);
  const fixture = id ? getFixture(id) : undefined;
  return {
    title: fixture?.title ?? "Play",
    description: fixture
      ? `${fixture.title}: trust your gut and see how close you get.`
      : "Play a Gutzo quiz.",
    robots: { index: false, follow: false },
  };
}

export default function PlayPage({ params }: { params: Promise<{ type: string }> }) {
  return (
    <Suspense fallback={<p className="px-5 py-6 text-ink/60">Get ready…</p>}>
      <Playable params={params} />
    </Suspense>
  );
}

async function Playable({ params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  const id = challengeIdForType(type);
  const fixture = id ? getFixture(id) : undefined;
  if (!fixture) notFound();
  return <PlayRound challenge={toPublic(fixture)} />;
}
