import { connection } from "next/server";
import Link from "next/link";
import { Suspense } from "react";
import { CookieSettingsButton } from "@/components/analytics/cookie-settings-button";
import { BrandHeader } from "@/components/brand-header";
import { primaryButton, secondaryButton, Screen } from "@/components/screen";
import {
  GUTZO_SITE_URL,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TAGLINE,
} from "@/lib/brand/site";

const beats = [
  {
    title: "Look",
    body: "You get a question, and sometimes only a moment with it.",
  },
  {
    title: "Guess",
    body: "Trust the answer that shows up first, and lock it in.",
  },
  {
    title: "Score",
    body: "Closer is better. Your day is the average of the five.",
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: SITE_NAME,
  url: GUTZO_SITE_URL,
  description: SITE_DESCRIPTION,
  applicationCategory: "GameApplication",
  operatingSystem: "Any",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "EUR",
  },
  slogan: SITE_TAGLINE,
};

export default function Home() {
  return (
    <Screen>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <BrandHeader as="h1" />
      <section className="panel rise mt-8 border border-line px-5 py-5">
        <p className="text-sm font-medium text-moss">Daily Quizzes</p>
        <Suspense fallback={<p className="mt-1 text-lg font-semibold">&nbsp;</p>}>
          <TodayDate />
        </Suspense>
        <p className="mt-3 leading-6 text-ink/75">
          Five short quizzes are ready. Guess, then see how close you were.
        </p>
        <Link href="/day" className={`${primaryButton} mt-5 w-full`}>
          Start today&apos;s quizzes
        </Link>
        <Link href="/practice" className={`${secondaryButton} mt-3 w-full`}>
          Practice
        </Link>
      </section>
      <h2 className="display mt-8 text-2xl leading-none font-medium">How it works</h2>
      <ol className="mt-4 grid gap-4">
        {beats.map((beat, index) => (
          <li
            key={beat.title}
            className="rise grid grid-cols-[auto_1fr] gap-x-3"
            style={{ animationDelay: `${80 + index * 60}ms` }}
          >
            <span className="display text-2xl leading-none text-coral">{index + 1}</span>
            <span>
              <span className="block font-semibold">{beat.title}</span>
              <span className="mt-1 block text-sm leading-5 text-ink/70">{beat.body}</span>
            </span>
          </li>
        ))}
      </ol>
      <Link href="/stats" className={`${secondaryButton} mt-8 w-full`}>
        Your stats
      </Link>
      <div className="mt-6 flex justify-center gap-4">
        <Link
          href="/privacy"
          className="text-sm font-medium text-ink/50 underline decoration-line underline-offset-2 transition hover:text-ink"
        >
          Privacy
        </Link>
        <CookieSettingsButton />
      </div>
    </Screen>
  );
}

async function TodayDate() {
  await connection();
  const today = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Europe/Athens",
  }).format(new Date());

  return <p className="mt-1 text-lg font-semibold">{today}</p>;
}
