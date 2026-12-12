import assert from "node:assert/strict";
import { test } from "node:test";

import { edges } from "../src/body.js";
import { bodyShape } from "../src/painter.js";
import { createSpine } from "../src/spine.js";

test("the brush outline stays close to the body width", () => {
  const spine = createSpine(30, 9, 300, 200);
  const outline = edges(spine, 20);
  const shape = bodyShape(spine, outline, 2.5);
  assert.equal(shape.length, 60);
  for (const [index, point] of shape.slice(0, 30).entries()) {
    const offset = Math.abs(point.y - 200);
    assert.ok(offset >= outline[index].width * 0.85 && offset <= outline[index].width * 1.15, `point ${index} at ${offset}`);
  }
});

test("the brush outline is the same for the same moment", () => {
  const spine = createSpine(30, 9, 300, 200);
  const outline = edges(spine, 20);
  assert.deepEqual(bodyShape(spine, outline, 1), bodyShape(spine, outline, 1));
});
