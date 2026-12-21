import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { loadSoundEnabled, saveSoundEnabled } from "@/lib/sound/prefs";

class MemoryStorage {
  private data = new Map<string, string>();
  getItem(key: string) {
    return this.data.has(key) ? this.data.get(key)! : null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, String(value));
  }
}

describe("sound prefs", () => {
  beforeEach(() => {
    (globalThis as { window?: unknown }).window = globalThis;
    (globalThis as { localStorage?: Storage }).localStorage = new MemoryStorage() as unknown as Storage;
  });

  it("defaults to enabled and round-trips through storage", () => {
    assert.equal(loadSoundEnabled(), true);
    saveSoundEnabled(false);
    assert.equal(loadSoundEnabled(), false);
    saveSoundEnabled(true);
    assert.equal(loadSoundEnabled(), true);
  });
});
