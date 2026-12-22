import type { Metadata } from "next";
import Link from "next/link";
import { BrandHeader } from "@/components/brand-header";
import { CookieSettingsButton } from "@/components/analytics/cookie-settings-button";
import { secondaryButton, Screen } from "@/components/screen";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How Gutzo uses cookies and Google Analytics.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <Screen>
      <BrandHeader size="compact" />
      <p className="mt-6 text-sm font-medium text-moss">Privacy</p>
      <h1 className="display mt-2 text-4xl leading-none font-medium">Cookies</h1>
      <p className="mt-4 leading-6 text-ink/75">
        Gutzo works without an account. Scores and streaks stay on this device.
      </p>
      <p className="mt-3 leading-6 text-ink/75">
        If you accept, we load Google Tag Manager so Google Analytics can count visits and see
        which pages are used. Analytics stays off until you choose.
      </p>
      <p className="mt-3 leading-6 text-ink/75">
        You can change that choice at any time from cookie settings.
      </p>
      <div className="mt-6">
        <CookieSettingsButton />
      </div>
      <Link href="/" className={`${secondaryButton} mt-8 self-start`}>
        Home
      </Link>
    </Screen>
  );
}
