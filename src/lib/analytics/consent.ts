export const CONSENT_STORAGE_KEY = "gutzo:analyticsConsent";
export const CONSENT_VERSION = 1;
export const CONSENT_EVENT = "gutzo:consent";

export type AnalyticsConsent = "granted" | "denied";

type StoredConsent = {
  v: number;
  analytics: AnalyticsConsent;
};

let memoryConsent: AnalyticsConsent | null = null;
let settingsOpen = false;

function emitConsent(): void {
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

export function parseStoredConsent(raw: string | null): AnalyticsConsent | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredConsent>;
    if (parsed.v !== CONSENT_VERSION) return null;
    if (parsed.analytics === "granted" || parsed.analytics === "denied") {
      return parsed.analytics;
    }
    return null;
  } catch {
    return null;
  }
}

export function readConsent(): AnalyticsConsent | null {
  if (typeof window === "undefined") return memoryConsent;
  try {
    const stored = parseStoredConsent(localStorage.getItem(CONSENT_STORAGE_KEY));
    if (stored) memoryConsent = stored;
    return stored ?? memoryConsent;
  } catch {
    return memoryConsent;
  }
}

export function writeConsent(value: AnalyticsConsent): void {
  memoryConsent = value;
  settingsOpen = false;
  try {
    const stored: StoredConsent = { v: CONSENT_VERSION, analytics: value };
    localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(stored));
  } catch {
    /* private mode: remember the choice for this document only */
  }
  emitConsent();
}

export function openCookieSettings(): void {
  settingsOpen = true;
  emitConsent();
}

export function closeCookieSettings(): void {
  if (!settingsOpen) return;
  settingsOpen = false;
  emitConsent();
}

export function subscribeConsent(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === CONSENT_STORAGE_KEY) onChange();
  };
  window.addEventListener(CONSENT_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CONSENT_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export type BannerMode = "hidden" | "prompt" | "settings";

export function getBannerMode(): BannerMode {
  if (settingsOpen) return "settings";
  if (readConsent() === null) return "prompt";
  return "hidden";
}

const GA_COOKIE = /^(?:_ga|_gid|_gat)(?:$|_)/;

/** Drop Google Analytics cookies on this host after a visitor withdraws consent. */
export function clearGoogleAnalyticsCookies(): void {
  if (typeof document === "undefined") return;
  const names = document.cookie
    .split(";")
    .map((part) => part.trim().split("=")[0] ?? "")
    .filter((name) => GA_COOKIE.test(name));
  if (names.length === 0) return;

  const host = window.location.hostname;
  const domains = new Set<string | undefined>([undefined, host, `.${host}`]);
  const parts = host.split(".").filter(Boolean);
  if (parts.length >= 2) {
    domains.add(`.${parts.slice(-2).join(".")}`);
  }

  const expires = "Thu, 01 Jan 1970 00:00:00 GMT";
  for (const name of names) {
    for (const domain of domains) {
      const domainAttr = domain ? `; domain=${domain}` : "";
      document.cookie = `${name}=; expires=${expires}; path=/${domainAttr}`;
    }
  }
}
