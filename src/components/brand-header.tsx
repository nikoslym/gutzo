"use client";

import { SoundToggle } from "@/components/sound-toggle";
import { Wordmark } from "@/components/screen";

export function BrandHeader({
  as = "p",
  size = "hero",
}: {
  as?: "h1" | "p";
  size?: "hero" | "compact";
}) {
  return (
    <div
      className={`flex justify-between gap-3 ${size === "hero" ? "items-start" : "items-center"}`}
    >
      <Wordmark as={as} size={size} />
      <SoundToggle className={size === "hero" ? "mt-1.5" : "-mr-1"} />
    </div>
  );
}
