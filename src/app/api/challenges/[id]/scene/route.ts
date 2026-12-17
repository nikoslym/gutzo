import { getFixture } from "@/lib/challenges/fixtures";
import { renderScene } from "@/lib/scenes/render";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const scene = getFixture(id)?.scene;
  if (!scene) {
    return new Response("Not found", { status: 404 });
  }
  return new Response(renderScene(scene), {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
