"use client";

import Script from "next/script";
import { useLayoutEffect, useSyncExternalStore } from "react";
import { GTM_CONTAINER_ID, googleTagSrc } from "@/lib/analytics/config";
import { readConsent, subscribeConsent } from "@/lib/analytics/consent";
import { denyAnalytics, grantAnalytics } from "@/lib/analytics/gtag";

function readServerConsent(): null {
  return null;
}

/**
 * Loads Google Tag Manager only after the visitor has accepted analytics.
 * Consent is queued in a layout effect, before next/script injects the tag.
 */
export function GoogleAnalytics() {
  const consent = useSyncExternalStore(subscribeConsent, readConsent, readServerConsent);
  const scriptReady =
    consent === "granted" ||
    (typeof window !== "undefined" && Boolean(window.__gutzoGaConfigured));

  useLayoutEffect(() => {
    if (consent === "granted") grantAnalytics();
    else if (consent === "denied") denyAnalytics();
  }, [consent]);

  if (!scriptReady) return null;

  return <Script src={googleTagSrc(GTM_CONTAINER_ID)} strategy="afterInteractive" />;
}
