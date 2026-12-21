import { connection } from "next/server";
import Link from "next/link";
import { Suspense } from "react";
import { PracticeSession } from "@/components/practice-session";
import { BrandHeader } from "@/components/brand-header";
import { secondaryButton, Screen } from "@/components/screen";
import { listPracticeFixtures, toPublic } from "@/lib/challenges/fixtures";

export const metadata = {
  title: "Practice session",
  description: "A free-play Gutzo session from the practice bank.",
  robots: { index: false, follow: false },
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
  const pool = listPracticeFixtures().map(toPublic);

  if (pool.length === 0) {
    return (
      <Screen>
        <BrandHeader size="compact" />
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
