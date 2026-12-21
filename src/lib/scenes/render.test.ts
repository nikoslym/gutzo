import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getFixture } from "@/lib/challenges/fixtures";
import { railLabelX, renderScene } from "@/lib/scenes/render";

function itemCount(svg: string): number {
  const body = svg.replace(/<defs>[\s\S]*?<\/defs>/, "").replace(/<rect width="360"[^>]*\/>/, "");
  return body.match(/<(circle|rect|path) /g)?.length ?? 0;
}

describe("quantity variants", () => {
  for (const id of ["quantity-clumps", "quantity-grid", "quantity-rings", "quantity-mixed-shapes"]) {
    it(`draws exactly the answer count for ${id}`, () => {
      const fixture = getFixture(id)!;
      assert.equal(fixture.answer.kind, "number");
      if (fixture.answer.kind !== "number") return;
      assert.equal(itemCount(renderScene(fixture.scene!)), fixture.answer.value);
    });
  }

  it("keeps the subset colour unique to the counted items", () => {
    const fixture = getFixture("quantity-red-only")!;
    const svg = renderScene(fixture.scene!);
    const body = svg.replace(/<defs>[\s\S]*?<\/defs>/, "");
    assert.equal(itemCount(svg), 44);
    assert.equal(body.match(/#ef5d3a/g)?.length, 17);
    assert.equal(body.includes("#c45c26"), false);
    assert.equal(body.includes("dot-speckle"), false);
  });

  it("mixes shapes when asked", () => {
    const svg = renderScene(getFixture("quantity-mixed-shapes")!.scene!);
    assert.match(svg, /<path d="M/);
    assert.match(svg, /<rect x=/);
  });
});

describe("which-side variants", () => {
  it("draws every section's dots and the dividers", () => {
    for (const id of ["which-side-big-dots", "which-side-packed", "which-side-mixed", "which-side-three", "which-side-three-bias"]) {
      const scene = getFixture(id)!.scene!;
      assert.equal(scene.kind, "sides");
      if (scene.kind !== "sides") continue;
      const svg = renderScene(scene);
      const total = scene.left + scene.right + (scene.middle ?? 0);
      assert.equal(svg.match(/<circle /g)?.length, total, id);
      assert.equal(svg.match(/<line /g)?.length, scene.middle === undefined ? 1 : 2, id);
    }
  });

  it("gives the sparser section bigger dots under sizeBias", () => {
    const svg = renderScene({ kind: "sides", seed: 1, left: 10, right: 20, sizeBias: true });
    assert.match(svg, /r="11\.0"/);
    assert.match(svg, /r="5\.5"/);
  });

  it("marks the answer as the section with the most dots", () => {
    for (const id of ["which-side-big-dots", "which-side-packed", "which-side-mixed", "which-side-three", "which-side-three-bias"]) {
      const fixture = getFixture(id)!;
      if (fixture.scene?.kind !== "sides" || fixture.answer.kind !== "choice") continue;
      const counts: Record<string, number> = { left: fixture.scene.left, right: fixture.scene.right };
      if (fixture.scene.middle !== undefined) counts.middle = fixture.scene.middle;
      const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]![0];
      assert.equal(fixture.answer.id, best, id);
    }
  });
});

describe("visual memory variants", () => {
  function tally(id: string, key: "shape" | "color"): Map<string, number> {
    const scene = getFixture(id)!.scene!;
    const counts = new Map<string, number>();
    if (scene.kind !== "memory") return counts;
    for (const shape of scene.shapes) counts.set(shape[key], (counts.get(shape[key]) ?? 0) + 1);
    return counts;
  }

  it("has a single clear winner for each question", () => {
    const shapes = tally("visual-memory-shapes", "shape");
    assert.deepEqual([shapes.get("triangle"), shapes.get("circle"), shapes.get("square")], [6, 5, 4]);
    const pairs = tally("visual-memory-circles-squares", "shape");
    assert.ok((pairs.get("square") ?? 0) > (pairs.get("circle") ?? 0));
    const flash = tally("visual-memory-flash", "color");
    assert.equal(Math.max(...flash.values()), flash.get("#2f6fed"));
    const shades = tally("visual-memory-shades", "color");
    assert.equal(Math.max(...shades.values()), shades.get("#1f5c3a"));
  });

  it("draws triangles and keeps shapes inside the frame", () => {
    const scene = getFixture("visual-memory-shapes")!.scene!;
    assert.match(renderScene(scene), /<path d="M/);
    if (scene.kind !== "memory") return;
    for (const shape of scene.shapes) {
      assert.ok(shape.x > 10 && shape.x < 350 && shape.y > 10 && shape.y < 210);
    }
  });

  it("flashes two halves and renders a still frame for the reveal", () => {
    const scene = getFixture("visual-memory-flash")!.scene!;
    const animated = renderScene(scene);
    assert.equal(animated.match(/<animate /g)?.length, 2);
    const still = renderScene(scene, { still: true });
    assert.equal(still.includes("<animate"), false);
    assert.equal(itemCount(still), 16);
  });
});

describe("spatial variants", () => {
  it("computes the answer from the drawn geometry", () => {
    const expected: Record<string, number> = {
      "spatial-shelves": 1.8,
      "spatial-map-pins": 5.4,
      "spatial-high-rail": 6,
      "spatial-perspective": 15,
      "spatial-desk": 66,
    };
    for (const [id, value] of Object.entries(expected)) {
      const fixture = getFixture(id)!;
      assert.equal(fixture.answer.kind === "number" && fixture.answer.value, value, id);
      const labels = [...renderScene(fixture.scene!).matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
      assert.ok(labels.length > 0, id);
      for (const label of labels) assert.equal(label!.includes(String(value)), false, `${id} leaks its answer`);
    }
  });

  it("draws each orientation with its own frame", () => {
    assert.match(renderScene(getFixture("spatial-shelves")!.scene!), /viewBox="0 0 360 260"/);
    assert.match(renderScene(getFixture("spatial-map-pins")!.scene!), /2 km/);
    assert.match(renderScene(getFixture("spatial-perspective")!.scene!), /<path d="M20 170/);
    assert.match(renderScene(getFixture("spatial-desk")!.scene!), /30 cm/);
  });

  it("keeps the rail caption clear of the black marks", () => {
    const desk = getFixture("practice-spatial-desk-a")!.scene!;
    assert.equal(desk.kind, "spatial");
    if (desk.kind !== "spatial") return;
    const x = railLabelX(desk);
    assert.ok(Math.abs(x - desk.leftX) >= 18, `label ${x} under left mark`);
    assert.ok(Math.abs(x - desk.rightX) >= 18, `label ${x} under right mark`);
    const svg = renderScene(desk);
    const textIndex = svg.indexOf(">15 cm<");
    const leftPost = svg.indexOf(`x1="${desk.leftX}"`);
    assert.ok(textIndex > leftPost, "rail label should paint after the posts");
  });
});

describe("scene svg", () => {
  it("draws quantity and which-side scenes without an answer attribute", () => {
    const quantity = getFixture("quantity-dots")!;
    const sides = getFixture("which-side-dots")!;
    assert.ok(quantity.scene && sides.scene);
    const quantitySvg = renderScene(quantity.scene!);
    const sidesSvg = renderScene(sides.scene!);
    for (const svg of [quantitySvg, sidesSvg]) {
      assert.equal(svg.includes("data-count"), false);
      assert.equal(svg.includes("data-answer"), false);
      assert.equal(svg.includes("answer"), false);
    }
    const quantityWithoutDefs = quantitySvg.replace(/<defs>[\s\S]*?<\/defs>/, "");
    assert.equal(quantityWithoutDefs.match(/<circle /g)?.length, 28);
    assert.match(quantitySvg, /id="dot-stripe"/);
    assert.match(quantitySvg, /url\(#dot-/);
    assert.match(quantitySvg, /#ef5d3a|#2f6fed|#2f6f4e/);
    assert.equal(sidesSvg.match(/<circle /g)?.length, 32);
    assert.match(sidesSvg, /#ef5d3a/);
    assert.match(sidesSvg, /#2f6fed/);
    assert.match(sidesSvg, /<line /);
  });

  it("keeps the time and distance answers out of labeled fields", () => {
    const time = renderScene(getFixture("time-crossing")!.scene!);
    const spatial = renderScene(getFixture("spatial-posts")!.scene!);
    assert.match(time, /<animate /);
    assert.match(time, /attributeName="cy"/);
    assert.equal(time.includes("data-answer"), false);
    assert.equal(spatial.includes("16.5"), false);
    assert.match(spatial, /10 m/);
  });

  it("varies time-crossing motion beyond steady speed", () => {
    const bounce = renderScene({ kind: "time", durationMs: 4_000, motion: "bounce" });
    const pause = renderScene({ kind: "time", durationMs: 4_000, motion: "pause" });
    const surge = renderScene({ kind: "time", durationMs: 4_000, motion: "surge" });
    const zigzag = renderScene({ kind: "time", durationMs: 4_000, motion: "zigzag" });
    const ease = renderScene({ kind: "time", durationMs: 4_000, motion: "ease" });
    assert.match(bounce, /attributeName="cy"/);
    assert.match(zigzag, /attributeName="cy"/);
    assert.match(pause, /keyTimes="0;0\.28;0\.38;0\.48;0\.58;1"/);
    assert.match(pause, /values="28;150;168;186;204;332"/);
    assert.match(surge, /keyTimes="0;0\.55;1"/);
    assert.match(ease, /keySplines/);
  });
});
