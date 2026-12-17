import { getFixture, toPublic } from "@/lib/challenges/fixtures";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const fixture = getFixture(id);
  if (!fixture) {
    return Response.json({ error: "Unknown challenge." }, { status: 404 });
  }
  return Response.json(toPublic(fixture));
}
