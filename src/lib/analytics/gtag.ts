import { CONSENT_DENIED_STORAGE } from "@/lib/analytics/config";
import { clearGoogleAnalyticsCookies, type AnalyticsConsent } from "@/lib/analytics/consent";

type ConsentState = "granted" | "denied";

type ConsentParams = {
  ad_storage?: ConsentState;
  ad_user_data?: ConsentState;
  ad_personalization?: ConsentState;
  analytics_storage?: ConsentState;
  functionality_storage?: ConsentState;
  personalization_storage?: ConsentState;
  security_storage?: ConsentState;
  wait_for_update?: number;
};

type Gtag = {
  (command: "consent", action: "default" | "update", params: ConsentParams): void;
  (command: "js", date: Date): void;
  (command: "config", targetId: string, config?: Record<string, unknown>): void;
  (command: "event", eventName: string, params?: Record<string, unknown>): void;
};

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
    __gutzoGaConfigured?: boolean;
  }
}

function ensureGtag(): Gtag {
  window.dataLayer = window.dataLayer ?? [];
  if (!window.gtag) {
    window.gtag = function gtag() {
      // The Google tag reads the Arguments object, not a rest array.
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer?.push(arguments);
    } as Gtag;
  }
  return window.gtag;
}

let cookieClearGeneration = 0;
let appliedConsent: AnalyticsConsent | null = null;

function clearCookiesAfterDeny(): void {
  const generation = ++cookieClearGeneration;
  const run = () => {
    if (generation !== cookieClearGeneration) return;
    clearGoogleAnalyticsCookies();
  };
  run();
  window.setTimeout(run, 500);
}

/** Queue a granted analytics consent and start the Google tag once. Does not load the script. */
export function grantAnalytics(): void {
  if (appliedConsent === "granted" && window.__gutzoGaConfigured) return;

  const resuming = appliedConsent === "denied" && Boolean(window.__gutzoGaConfigured);
  cookieClearGeneration += 1;
  const gtag = ensureGtag();
  gtag("consent", "update", { analytics_storage: "granted" });
  appliedConsent = "granted";

  if (resuming) {
    gtag("event", "page_view", {
      page_location: window.location.href,
      page_path: `${window.location.pathname}${window.location.search}`,
      page_title: document.title,
    });
    return;
  }
  if (window.__gutzoGaConfigured) return;

  gtag("js", new Date());
  window.dataLayer?.push({
    "gtm.start": new Date().getTime(),
    event: "gtm.js",
  });
  window.__gutzoGaConfigured = true;
}

/** Stop analytics collection and remove GA cookies already written on this host. */
export function denyAnalytics(): void {
  if (typeof window === "undefined" || appliedConsent === "denied") return;
  if (window.gtag || window.dataLayer) {
    ensureGtag()("consent", "update", { ...CONSENT_DENIED_STORAGE });
  }
  appliedConsent = "denied";
  clearCookiesAfterDeny();
}
