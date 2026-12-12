import assert from "node:assert/strict";
import { test } from "node:test";

import { edges, mix, widthAt } from "../src/body.js";
import { createSpine } from "../src/spine.js";

test("the chest is wider than both the neck and the tail", () => {
  const chest = widthAt(0.16, 20);
  assert.ok(chest > widthAt(0, 20));
  assert.ok(chest > widthAt(0.9, 20));
});

test("the tail ends in a fine point, never zero", () => {
  assert.equal(widthAt(1, 20), 0.6);
});

test("edges sit the body width away from the spine on each side", () => {
  const spine = createSpine(11, 10, 0, 0);
  const outline = edges(spine, 20);
  for (const [index, side] of outline.entries()) {
    assert.ok(Math.abs(side.left.y - side.width) < 1e-9, `left ${index}`);
    assert.ok(Math.abs(side.right.y + side.width) < 1e-9, `right ${index}`);
    assert.equal(side.left.x, spine[index].x);
  }
});

test("mix blends colours channel by channel", () => {
  assert.equal(mix("#000000", "#ffffff", 0), "rgb(0,0,0)");
  assert.equal(mix("#000000", "#ffffff", 1), "rgb(255,255,255)");
  assert.equal(mix("#ff0000", "#0000ff", 0.5), "rgb(128,0,128)");
});
