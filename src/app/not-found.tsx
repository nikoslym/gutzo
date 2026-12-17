import Link from "next/link";
import { primaryButton, Screen } from "@/components/screen";

export default function NotFound() {
  return (
    <Screen>
      <p className="font-semibold tracking-[0.18em] text-coral">GUTZO</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight">That round isn&apos;t here.</h1>
      <Link href="/" className={`${primaryButton} mt-6`}>
        Back to the games
      </Link>
    </Screen>
  );
}
