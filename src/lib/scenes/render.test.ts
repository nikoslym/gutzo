import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getFixture } from "@/lib/challenges/fixtures";
import { renderScene } from "@/lib/scenes/render";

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
    assert.equal(time.includes("data-answer"), false);
    assert.equal(spatial.includes("16.5"), false);
    assert.match(spatial, /10 m/);
  });
});
