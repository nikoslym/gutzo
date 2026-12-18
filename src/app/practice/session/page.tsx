import { connection } from "next/server";
import Link from "next/link";
import { Suspense } from "react";
import { PracticeSession } from "@/components/practice-session";
import { secondaryButton, Screen, Wordmark } from "@/components/screen";
import { getFixture, toPublic } from "@/lib/challenges/fixtures";
import { practiceCatalog } from "@/lib/challenges/schedule";

export const metadata = {
  title: "Practice session · Gutzo",
};

export default function PracticeSessionPage() {
  return (
    <Suspense fallback={<p className="px-5 py-6 text-ink/60">Get ready…</p>}>
      <PracticeSessionLoader />
    </Suspense>
  );
}

async function PracticeSessionLoader() {
  await connection();
  const pool = practiceCatalog(new Date()).flatMap((entry) => {
    const fixture = getFixture(entry.id);
    return fixture ? [toPublic(fixture)] : [];
  });

  if (pool.length === 0) {
    return (
      <Screen>
        <Wordmark size="compact" />
        <h1 className="display mt-6 text-4xl leading-none font-medium">Practice</h1>
        <p className="mt-3 text-ink/70">No practice quizzes are ready yet.</p>
        <Link href="/" className={`${secondaryButton} mt-6 self-start`}>
          Home
        </Link>
      </Screen>
    );
  }

  return <PracticeSession pool={pool} />;
}
