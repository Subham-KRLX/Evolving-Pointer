import assert from "node:assert/strict";
import { test } from "node:test";

import { edges } from "../src/body.js";
import { bodyShape, wingShapes, within } from "../src/painter.js";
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

test("a foot left far behind is drawn at the end of the leg", () => {
  assert.deepEqual(within({ x: 0, y: 0 }, { x: 300, y: 400 }, 50), { x: 30, y: 40 });
  assert.deepEqual(within({ x: 0, y: 0 }, { x: 3, y: 4 }, 50), { x: 3, y: 4 });
});

test("flying straight, the two wings are mirror images", () => {
  const spine = createSpine(64, 9, 600, 300);
  const [left, right] = wingShapes(spine, edges(spine, 26), 260, { phase: 1, effort: 0.5, bank: 0 });
  left.membrane.forEach((point, index) => {
    const mirror = right.membrane[index];
    assert.ok(Math.abs(point.x - mirror.x) < 1e-6, `point ${index} x`);
    assert.ok(Math.abs(point.y - 300 + (mirror.y - 300)) < 1e-6, `point ${index} y`);
  });
});

test("a bent body does not make one wing bigger than the other", () => {
  // A spine curving through a quarter circle.
  const spine = Array.from({ length: 64 }, (_, index) => {
    const angle = index * 0.05;
    return { x: 400 + Math.cos(angle) * 300, y: 400 + Math.sin(angle) * 300 };
  });
  const [left, right] = wingShapes(spine, edges(spine, 26), 260, { phase: 1, effort: 0.5, bank: 0 });
  const size = (wing) => wing.membrane.map((point) => Math.hypot(point.x - wing.shoulder.x, point.y - wing.shoulder.y));
  const leftSize = size(left);
  size(right).forEach((distance, index) => assert.ok(Math.abs(distance - leftSize[index]) < 1e-6, `point ${index}`));
});
