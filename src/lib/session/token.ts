import { createHmac, timingSafeEqual } from "node:crypto";
import type { TimerConfig } from "@/lib/challenges/types";

export const SUBMIT_SKEW_MS = 3_000;

export type StartPayload = {
  v: 1;
  id: string;
  version: number;
  startedAt: number;
};

export type TokenCheck =
  | { ok: true; startedAt: number; id: string; version: number }
  | { ok: false; reason: "invalid" | "mismatch" | "late" | "early" };

export function tokenSecret(): string {
  return process.env.GUTZO_TOKEN_SECRET ?? "gutzo-dev-secret";
}

export function issueStartToken(payload: Omit<StartPayload, "v">, secret: string): string {
  const body = Buffer.from(JSON.stringify({ v: 1, ...payload } satisfies StartPayload)).toString(
    "base64url",
  );
  const signature = createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${signature}`;
}

function readPayload(token: string, secret: string): StartPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, signature] = parts;
  if (!body || !signature) return null;
  const expected = createHmac("sha256", secret).update(body).digest("base64url");
  const given = Buffer.from(signature);
  const actual = Buffer.from(expected);
  if (given.length !== actual.length || !timingSafeEqual(given, actual)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as StartPayload;
    if (parsed.v !== 1 || typeof parsed.id !== "string" || typeof parsed.version !== "number") {
      return null;
    }
    if (!Number.isFinite(parsed.startedAt)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function checkStartToken(
  token: string,
  expected: { id: string; version: number; timer: TimerConfig; now: number },
  secret: string,
): TokenCheck {
  const payload = readPayload(token, secret);
  if (!payload) return { ok: false, reason: "invalid" };
  if (payload.id !== expected.id || payload.version !== expected.version) {
    return { ok: false, reason: "mismatch" };
  }
  if (payload.startedAt > expected.now + SUBMIT_SKEW_MS) {
    return { ok: false, reason: "early" };
  }
  const limit =
    payload.startedAt + (expected.timer.exposureMs ?? 0) + expected.timer.answerMs + SUBMIT_SKEW_MS;
  if (expected.now > limit) return { ok: false, reason: "late" };
  return { ok: true, startedAt: payload.startedAt, id: payload.id, version: payload.version };
}
