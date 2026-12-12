import assert from "node:assert/strict";
import { test } from "node:test";

import { edges } from "../src/body.js";
import { createLegs, knee, moveLegs } from "../src/legs.js";
import { createSpine } from "../src/spine.js";

const REACH = 30;

function setup() {
  const spine = createSpine(20, 9, 200, 100);
  const legs = createLegs([5]);
  moveLegs(legs, spine, edges(spine, 20), 1 / 60, REACH);
  return { spine, legs };
}

function shift(spine, dx) {
  for (const point of spine) point.x += dx;
}

test("feet stay planted while the body stands still", () => {
  const { spine, legs } = setup();
  const before = legs.map(({ x, y }) => ({ x, y }));
  for (let frame = 0; frame < 30; frame += 1) moveLegs(legs, spine, edges(spine, 20), 1 / 60, REACH);
  assert.deepEqual(legs.map(({ x, y }) => ({ x, y })), before);
});

test("a foot steps once the body moves away from it", () => {
  const { spine, legs } = setup();
  const startX = legs[0].x;
  shift(spine, 40);
  for (let frame = 0; frame < 30; frame += 1) moveLegs(legs, spine, edges(spine, 20), 1 / 60, REACH);
  assert.ok(legs[0].x > startX + 30, `foot only moved to ${legs[0].x}`);
});

test("both feet of a pair are never in the air together", () => {
  const { spine, legs } = setup();
  shift(spine, 40);
  for (let frame = 0; frame < 30; frame += 1) {
    moveLegs(legs, spine, edges(spine, 20), 1 / 60, REACH);
    assert.ok(legs[0].progress >= 1 || legs[1].progress >= 1, `frame ${frame}`);
  }
});

test("the knee keeps both bones at their length", () => {
  const hip = { x: 0, y: 0 };
  const foot = { x: 30, y: 10 };
  const joint = knee(hip, foot, 20, 1);
  assert.ok(Math.abs(Math.hypot(joint.x, joint.y) - 20) < 1e-9);
  assert.ok(Math.abs(Math.hypot(foot.x - joint.x, foot.y - joint.y) - 20) < 1e-9);
});
