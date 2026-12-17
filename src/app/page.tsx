import Link from "next/link";
import { primaryButton, Screen } from "@/components/screen";
import { listPublicChallenges } from "@/lib/challenges/fixtures";

export default function Home() {
  const challenges = listPublicChallenges();

  return (
    <Screen>
      <p className="font-semibold tracking-[0.18em] text-coral">GUTZO</p>
      <h1 className="mt-3 text-5xl font-semibold tracking-tight">Trust your gut.</h1>
      <p className="mt-3 text-lg leading-7 text-ink/75">
        Nine ways to guess. The score is decided on the server after you commit.
      </p>
      <Link href="/day" className={`${primaryButton} mt-6`}>
        Play the sample day
      </Link>
      <ul className="mt-8 grid gap-3">
        {challenges.map((challenge) => (
          <li key={challenge.id}>
            <Link
              href={`/play/${challenge.type}`}
              className="block rounded-3xl border border-line bg-card px-4 py-4 transition hover:border-coral"
            >
              <span className="text-sm font-medium text-moss">{challenge.title}</span>
              <span className="mt-1 block text-lg font-semibold leading-6">{challenge.prompt}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Screen>
  );
}
