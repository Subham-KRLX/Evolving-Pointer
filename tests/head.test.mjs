import assert from "node:assert/strict";
import { test } from "node:test";

import { createWhiskers, headFrame, moveWhiskers, toScreen } from "../src/head.js";

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);

test("the head faces away from the neck", () => {
  const frame = headFrame([{ x: 0, y: 10 }, { x: 0, y: 0 }]);
  close(frame.angle, Math.PI / 2);
});

test("toScreen turns head space with the head", () => {
  const point = toScreen({ x: 5, y: 5, angle: Math.PI / 2 }, 10, 0);
  close(point.x, 5);
  close(point.y, 15);
});

test("whiskers start on either side of the snout and keep their length", () => {
  const frame = { x: 0, y: 0, angle: 0 };
  const whiskers = createWhiskers(0, 0);
  moveWhiskers(whiskers, frame, 1);
  assert.deepEqual(whiskers[0][0], { x: 30, y: -5 });
  assert.deepEqual(whiskers[1][0], { x: 30, y: 5 });
  for (const whisker of whiskers) {
    for (let index = 1; index < whisker.length; index += 1) {
      const link = Math.hypot(whisker[index].x - whisker[index - 1].x, whisker[index].y - whisker[index - 1].y);
      close(link, 5);
    }
  }
});
