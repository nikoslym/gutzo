import { buildReveal } from "@/lib/challenges/reveal";
import { getFixture, toPublic } from "@/lib/challenges/fixtures";
import { parsePlayerAnswer, validateSubmission } from "@/lib/challenges/validate";
import { checkStartToken, tokenSecret } from "@/lib/session/token";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const fixture = getFixture(id);
  if (!fixture) {
    return Response.json({ error: "Unknown challenge." }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Gutzo couldn't read that answer." }, { status: 400 });
  }

  const token = body && typeof body === "object" ? (body as { token?: unknown }).token : null;
  const answer = parsePlayerAnswer(
    body && typeof body === "object" ? (body as { answer?: unknown }).answer : null,
  );
  if (typeof token !== "string" || !answer) {
    return Response.json({ error: "Gutzo couldn't read that answer." }, { status: 400 });
  }

  const check = checkStartToken(
    token,
    { id: fixture.id, version: fixture.version, timer: fixture.timer, now: Date.now() },
    tokenSecret(),
  );
  if (!check.ok) {
    const error =
      check.reason === "late"
        ? "That answer arrived after the round closed."
        : "That round could not be scored.";
    return Response.json({ error }, { status: 400 });
  }

  const problem = validateSubmission(toPublic(fixture), answer);
  if (problem) {
    return Response.json({ error: problem }, { status: 400 });
  }

  return Response.json(buildReveal(fixture, answer));
}
