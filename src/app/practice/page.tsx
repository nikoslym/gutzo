import Link from "next/link";
import { BrandHeader } from "@/components/brand-header";
import { primaryButton, secondaryButton, Screen } from "@/components/screen";

export const metadata = {
  title: "Practice",
  description: "Warm up with random Gutzo quizzes from the practice bank, separate from the daily run.",
  alternates: { canonical: "/practice" },
};

export default function PracticePage() {
  return (
    <Screen>
      <BrandHeader size="compact" />
      <h1 className="display mt-6 text-4xl leading-none font-medium">Practice</h1>
      <p className="mt-3 leading-6 text-ink/75">
        Random quizzes from the practice bank, separate from the daily run. See your score after
        each round, keep going as long as you like, then end the session for a summary.
      </p>
      <Link href="/practice/session" className={`${primaryButton} mt-6 w-full`}>
        Start practice
      </Link>
      <Link href="/" className={`${secondaryButton} mt-3 w-full`}>
        Back home
      </Link>
    </Screen>
  );
}
