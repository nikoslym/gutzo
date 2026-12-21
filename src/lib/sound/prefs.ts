const SOUND_KEY = "gutzo:sound";

function canUseStorage(): boolean {
  return typeof window !== "undefined";
}

/** Sound is on by default. */
export function loadSoundEnabled(): boolean {
  if (!canUseStorage()) return true;
  try {
    const raw = localStorage.getItem(SOUND_KEY);
    if (raw === null) return true;
    return raw !== "0";
  } catch {
    return true;
  }
}

export function saveSoundEnabled(enabled: boolean): void {
  if (!canUseStorage()) return;
  try {
    localStorage.setItem(SOUND_KEY, enabled ? "1" : "0");
  } catch {
    // ignore quota / private mode
  }
}
