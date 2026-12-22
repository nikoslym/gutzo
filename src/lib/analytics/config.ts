/** Google Tag Manager container for Gutzo. Loaded only after analytics consent. */
export const GTM_CONTAINER_ID = "GTM-WJK8V6Q5";

export function googleTagSrc(id: string = GTM_CONTAINER_ID): string {
  return `https://www.googletagmanager.com/gtm.js?id=${id}`;
}

/** Storage signals that stay denied unless the visitor opts into analytics. */
export const CONSENT_DENIED_STORAGE = {
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
  analytics_storage: "denied",
  functionality_storage: "denied",
  personalization_storage: "denied",
  security_storage: "granted",
} as const;

/**
 * Runs before hydration and does not load Google. Default is denied so a tag
 * cannot write analytics cookies before the visitor chooses.
 */
export const CONSENT_DEFAULT_SNIPPET = `
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
window.gtag = gtag;
gtag('consent', 'default', ${JSON.stringify({
  ...CONSENT_DENIED_STORAGE,
  wait_for_update: 500,
})});
`.trim();
