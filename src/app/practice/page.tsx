import { connection } from "next/server";
import Link from "next/link";
import { Suspense } from "react";
import { primaryButton, secondaryButton, Screen, Wordmark } from "@/components/screen";
import { getFixture, toPublic } from "@/lib/challenges/fixtures";
import { practiceCatalog } from "@/lib/challenges/schedule";

export const metadata = {
  title: "Practice · Gutzo",
};

export default function PracticePage() {
  return (
    <Suspense fallback={<p className="px-5 py-6 text-ink/60">Loading practice…</p>}>
      <PracticeHub />
    </Suspense>
  );
}

async function PracticeHub() {
  await connection();
  const catalog = practiceCatalog(new Date());
  const items = catalog.flatMap((entry) => {
    const fixture = getFixture(entry.id);
    if (!fixture) return [];
    return [{ entry, challenge: toPublic(fixture) }];
  });

  return (
    <Screen>
      <Wordmark size="compact" />
      <h1 className="display mt-6 text-4xl leading-none font-medium">Practice</h1>
      <p className="mt-3 leading-6 text-ink/75">
        Warm up on past daily quizzes and a few practice-only ones. Practice does not count for
        today.
      </p>
      <Link href="/practice/set" className={`${primaryButton} mt-6 w-full`}>
        Play a random set
      </Link>
      <Link href="/" className={`${secondaryButton} mt-3 w-full`}>
        Back home
      </Link>
      <h2 className="display mt-8 text-2xl leading-none font-medium">Quiz bank</h2>
      {items.length === 0 ? (
        <p className="mt-3 text-ink/60">No practice quizzes yet.</p>
      ) : (
        <ul className="mt-4 grid gap-3">
          {items.map(({ entry, challenge }, index) => (
            <li key={challenge.id} className="rise" style={{ animationDelay: `${index * 35}ms` }}>
              <Link
                href={`/practice/${challenge.id}`}
                className="panel block border border-line px-4 py-4 transition hover:-translate-y-0.5 hover:border-coral"
              >
                <span className="text-sm font-medium text-moss">
                  {entry.source === "past"
                    ? `From ${entry.dateKey ?? "a past day"}`
                    : "Practice only"}
                </span>
                <span className="mt-1 block text-lg font-semibold leading-6">{challenge.prompt}</span>
                <span className="mt-1 block text-sm text-ink/55">{challenge.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Screen>
  );
}
