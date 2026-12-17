import { getFixture } from "@/lib/challenges/fixtures";
import { issueStartToken, tokenSecret } from "@/lib/session/token";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const fixture = getFixture(id);
  if (!fixture) {
    return Response.json({ error: "Unknown challenge." }, { status: 404 });
  }
  const startedAt = Date.now();
  return Response.json({
    token: issueStartToken(
      { id: fixture.id, version: fixture.version, startedAt },
      tokenSecret(),
    ),
    startedAt,
    serverNow: startedAt,
    exposureMs: fixture.timer.exposureMs ?? 0,
    answerMs: fixture.timer.answerMs,
  });
}
