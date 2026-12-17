import Link from "next/link";
import { primaryButton, Screen, Wordmark } from "@/components/screen";
import { listPublicChallenges } from "@/lib/challenges/fixtures";

export default function Home() {
  const challenges = listPublicChallenges();

  return (
    <Screen>
      <Wordmark as="h1" />
      <p className="mt-6 max-w-sm text-base leading-6 text-ink/75">
        Nine ways to guess. The score is decided on the server after you commit.
      </p>
      <Link href="/day" className={`${primaryButton} mt-6 self-start`}>
        Play the sample day
      </Link>
      <ul className="mt-8 grid gap-3">
        {challenges.map((challenge, index) => (
          <li key={challenge.id} className="rise" style={{ animationDelay: `${index * 45}ms` }}>
            <Link
              href={`/play/${challenge.type}`}
              className="panel block border border-line px-4 py-4 transition hover:-translate-y-0.5 hover:border-coral"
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
