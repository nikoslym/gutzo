import { DayPlay } from "@/components/day-play";
import { getFixture, SAMPLE_DAY_IDS, toPublic } from "@/lib/challenges/fixtures";
import type { PublicChallenge } from "@/lib/challenges/types";

export const metadata = {
  title: "Sample day · Gutzo",
};

export default function DayPage() {
  const challenges = SAMPLE_DAY_IDS.map((id) => {
    const fixture = getFixture(id);
    if (!fixture) throw new Error(`Missing sample challenge ${id}`);
    return toPublic(fixture);
  }) satisfies PublicChallenge[];

  return <DayPlay challenges={challenges} />;
}
