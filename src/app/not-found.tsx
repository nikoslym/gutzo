import Link from "next/link";
import { primaryButton, Screen, Wordmark } from "@/components/screen";

export default function NotFound() {
  return (
    <Screen>
      <Wordmark size="compact" />
      <h1 className="display mt-6 text-4xl leading-none font-medium">That round isn&apos;t here.</h1>
      <Link href="/" className={`${primaryButton} mt-6`}>
        Back to the games
      </Link>
    </Screen>
  );
}
