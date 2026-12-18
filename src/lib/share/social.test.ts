import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildDailyShareText,
  facebookSharerUrl,
  GUTZO_SITE_URL,
  xIntentUrl,
} from "@/lib/share/social";

describe("daily share text", () => {
  it("includes the score, percentile, rounds, and site", () => {
    const text = buildDailyShareText({
      dateKey: "2026-12-18",
      score: 83,
      betterThanPercent: 72,
      rounds: [
        { title: "Numerical estimation", score: 90 },
        { title: "Quantity estimation", score: 70 },
        { title: "Size estimation", score: 88 },
      ],
    });
    assert.match(text, /Gutzo 2026-12-18/);
    assert.match(text, /Score 83/);
    assert.match(text, /Better than 72%/);
    assert.match(text, /Numerical estimation · 90/);
    assert.match(text, /Trust your gut\./);
    assert.match(text, new RegExp(GUTZO_SITE_URL));
  });

  it("builds X and Facebook intent URLs", () => {
    const text = "Gutzo 90";
    assert.equal(
      xIntentUrl(text),
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`,
    );
    assert.equal(
      facebookSharerUrl(),
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(GUTZO_SITE_URL)}`,
    );
  });
});
