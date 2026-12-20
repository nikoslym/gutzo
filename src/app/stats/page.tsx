import type { Metadata } from "next";
import { StatsPanel } from "@/components/stats-panel";

export const metadata: Metadata = {
  title: "Stats · Gutzo",
};

export default function StatsPage() {
  return <StatsPanel />;
}
