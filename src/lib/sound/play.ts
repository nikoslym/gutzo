import { loadSoundEnabled, saveSoundEnabled } from "@/lib/sound/prefs";

type Tone = {
  freq: number;
  duration: number;
  type?: OscillatorType;
  gain?: number;
  delay?: number;
  ramp?: "down" | "bell";
};

let ctx: AudioContext | null = null;
let enabled = true;
let hydrated = false;

function hydrate(): void {
  if (hydrated) return;
  hydrated = true;
  enabled = loadSoundEnabled();
}

export function getSoundEnabled(): boolean {
  hydrate();
  return enabled;
}

export function setSoundEnabled(next: boolean): void {
  hydrate();
  enabled = next;
  saveSoundEnabled(next);
}

function audioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!ctx) ctx = new AudioCtx();
  return ctx;
}

/** Resume the audio context after a user gesture. */
export async function unlockSound(): Promise<void> {
  const audio = audioContext();
  if (!audio) return;
  if (audio.state === "suspended") {
    try {
      await audio.resume();
    } catch {
      // ignore
    }
  }
}

function playTones(tones: Tone[]): void {
  hydrate();
  if (!enabled) return;
  const audio = audioContext();
  if (!audio) return;
  void unlockSound();
  const now = audio.currentTime;

  for (const tone of tones) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = tone.type ?? "sine";
    osc.frequency.value = tone.freq;
    const peak = tone.gain ?? 0.045;
    const start = now + (tone.delay ?? 0);
    const end = start + tone.duration;

    gain.gain.setValueAtTime(0.0001, start);
    if (tone.ramp === "bell") {
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
    } else {
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
    }

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(start);
    osc.stop(end + 0.02);
  }
}

/** Soft UI tick (toggle, light feedback). */
export function playTap(): void {
  playTones([{ freq: 620, duration: 0.05, type: "triangle", gain: 0.03 }]);
}

/** Locking in an answer. */
export function playLock(): void {
  playTones([
    { freq: 380, duration: 0.07, type: "triangle", gain: 0.04 },
    { freq: 520, duration: 0.09, type: "sine", gain: 0.035, delay: 0.05 },
  ]);
}

/** Score reveal — brighter when the score is higher. */
export function playReveal(score: number): void {
  const clamped = Math.max(0, Math.min(100, score));
  const base = 280 + clamped * 3.2;
  playTones([
    { freq: base, duration: 0.12, type: "sine", gain: 0.05, ramp: "bell" },
    { freq: base * 1.5, duration: 0.16, type: "triangle", gain: 0.028, delay: 0.04, ramp: "bell" },
  ]);
}

/** Soft day / session complete. */
export function playFanfare(): void {
  playTones([
    { freq: 392, duration: 0.12, type: "sine", gain: 0.04, ramp: "bell" },
    { freq: 494, duration: 0.12, type: "sine", gain: 0.04, delay: 0.1, ramp: "bell" },
    { freq: 587, duration: 0.18, type: "triangle", gain: 0.045, delay: 0.2, ramp: "bell" },
  ]);
}
