import { GUTZO_SITE_URL } from "@/lib/brand/site";

export { GUTZO_SITE_URL };
export const SHARE_TITLE = "Gutzo";

export function buildDailyShareText(input: {
  dateKey: string;
  score: number;
  betterThanPercent: number;
  rounds: { title: string; score: number }[];
  practice?: boolean;
}): string {
  const lines = input.rounds.map((round) => `${round.title} · ${round.score}`).join("\n");
  const headline = input.practice
    ? `Gutzo practice · ${input.dateKey}`
    : `Gutzo ${input.dateKey}`;
  const standing = input.practice
    ? `Score ${input.score} · Practice (not counted for today)`
    : `Score ${input.score} · Better than ${input.betterThanPercent}% of today's players`;
  return [headline, standing, lines, "Trust your gut.", GUTZO_SITE_URL].join("\n");
}

export function xIntentUrl(text: string): string {
  return `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
}

export function facebookSharerUrl(url: string = GUTZO_SITE_URL): string {
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
}

export function isAndroidUserAgent(ua: string): boolean {
  return /Android/i.test(ua);
}

export function isFirefoxUserAgent(ua: string): boolean {
  return /Firefox|FxiOS/i.test(ua);
}

export function supportsAndroidShareIntents(ua: string): boolean {
  return isAndroidUserAgent(ua) && !isFirefoxUserAgent(ua);
}

export function facebookAppIntentUrl(
  text: string,
  fallbackUrl: string = facebookSharerUrl(),
): string {
  return (
    "intent:#Intent;" +
    "action=android.intent.action.SEND;" +
    "type=text/plain;" +
    `S.android.intent.extra.TEXT=${encodeURIComponent(text)};` +
    "package=com.facebook.katana;" +
    `S.browser_fallback_url=${encodeURIComponent(fallbackUrl)};` +
    "end"
  );
}

export function openShareIntent(url: string): void {
  if (typeof window === "undefined") return;
  window.open(url, "_blank", "noopener,noreferrer");
}

export function canUseWebShare(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.share === "function";
}

export function canShareImageFile(file: File): boolean {
  if (!canUseWebShare() || typeof navigator.canShare !== "function") return false;
  try {
    return navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

export function imageSharePayload(file: File): ShareData {
  return { files: [file], title: SHARE_TITLE };
}

export function textSharePayload(text: string): ShareData {
  return { title: SHARE_TITLE, text, url: GUTZO_SITE_URL };
}

export function beginImageShare(file: File): Promise<void> {
  return navigator.share(imageSharePayload(file));
}

export function beginTextShare(text: string): Promise<void> {
  return navigator.share(textSharePayload(text));
}
