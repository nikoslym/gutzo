import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseStoredConsent } from "@/lib/analytics/consent";

describe("analytics consent storage", () => {
  it("accepts a current granted or denied choice", () => {
    assert.equal(parseStoredConsent(JSON.stringify({ v: 1, analytics: "granted" })), "granted");
    assert.equal(parseStoredConsent(JSON.stringify({ v: 1, analytics: "denied" })), "denied");
  });

  it("ignores missing, stale, or malformed values", () => {
    assert.equal(parseStoredConsent(null), null);
    assert.equal(parseStoredConsent("{"), null);
    assert.equal(parseStoredConsent(JSON.stringify({ v: 0, analytics: "granted" })), null);
    assert.equal(parseStoredConsent(JSON.stringify({ v: 1, analytics: "maybe" })), null);
  });
});
