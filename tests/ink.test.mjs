import assert from "node:assert/strict";
import { test } from "node:test";

import { hash, noise, strokeOutline } from "../src/ink.js";

test("hash is repeatable and stays between 0 and 1", () => {
  for (let seed = -50; seed < 50; seed += 0.7) {
    assert.equal(hash(seed), hash(seed));
    assert.ok(hash(seed) >= 0 && hash(seed) < 1);
  }
});

test("noise passes through hash at whole numbers and blends between them", () => {
  assert.equal(noise(3), hash(3));
  const middle = noise(3.5);
  assert.ok(middle >= Math.min(hash(3), hash(4)) && middle <= Math.max(hash(3), hash(4)));
});

test("a stroke outline goes down one side and back up the other", () => {
  const points = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 20, y: 0 }];
  const outline = strokeOutline(points, () => 4);
  assert.equal(outline.length, 6);
  assert.deepEqual(outline.slice(0, 3).map(({ y }) => y), [4, 4, 4]);
  assert.deepEqual(outline.slice(3).map(({ x }) => x), [20, 10, 0]);
  assert.deepEqual(outline.slice(3).map(({ y }) => y), [-4, -4, -4]);
});

test("the stroke width follows widthAt along its length", () => {
  const points = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 20, y: 0 }];
  const outline = strokeOutline(points, (t) => 1 + t * 4);
  assert.deepEqual(outline.slice(0, 3).map(({ y }) => y), [1, 3, 5]);
});
