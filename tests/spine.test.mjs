import assert from "node:assert/strict";
import { test } from "node:test";

import { createSpine, follow, steer, wander } from "../src/spine.js";

const FLIGHT = { maxSpeed: 900, acceleration: 3.2, slowRadius: 260, orbit: 420 };

test("follow keeps every link the same length", () => {
  const spine = createSpine(10, 9, 0, 0);
  spine[0].x = 300;
  spine[0].y = -120;
  follow(spine, 9);
  for (let index = 1; index < spine.length; index += 1) {
    const length = Math.hypot(spine[index].x - spine[index - 1].x, spine[index].y - spine[index - 1].y);
    assert.ok(Math.abs(length - 9) < 1e-9, `link ${index} is ${length}`);
  }
});

test("follow separates points that sit on top of each other", () => {
  const spine = [{ x: 5, y: 5 }, { x: 5, y: 5 }];
  follow(spine, 9);
  assert.deepEqual(spine[1], { x: -4, y: 5 });
});

test("steer flies toward the target and never faster than the limit", () => {
  const head = { x: 0, y: 0, vx: 0, vy: 0 };
  let fastest = 0;
  for (let step = 0; step < 120; step += 1) {
    steer(head, { x: 2000, y: 0 }, 1 / 60, FLIGHT);
    fastest = Math.max(fastest, Math.hypot(head.vx, head.vy));
  }
  assert.ok(head.x > 500, `only reached ${head.x}`);
  assert.ok(fastest <= FLIGHT.maxSpeed + 1e-6, `reached ${fastest}`);
});

test("steer circles a target close by instead of stopping on it", () => {
  const head = { x: 100, y: 0, vx: 0, vy: 0 };
  for (let step = 0; step < 600; step += 1) steer(head, { x: 0, y: 0 }, 1 / 60, FLIGHT);
  assert.ok(Math.hypot(head.vx, head.vy) > 50, "the head stopped");
  assert.ok(Math.hypot(head.x, head.y) < FLIGHT.slowRadius, "the head drifted away");
});

test("steer gives the same path at 30 and 120 frames per second", () => {
  const run = (fps) => {
    const head = { x: 0, y: 0, vx: 0, vy: 0 };
    for (let step = 0; step < fps; step += 1) steer(head, { x: 800, y: 300 }, 1 / fps, FLIGHT);
    return head;
  };
  const slow = run(30);
  const fast = run(120);
  assert.ok(Math.hypot(slow.x - fast.x, slow.y - fast.y) < 40, "frame rate changed the path");
});

test("wander stays inside the view", () => {
  for (let time = 0; time < 200; time += 0.37) {
    const { x, y } = wander(time, 1200, 800);
    assert.ok(x > 0 && x < 1200 && y > 0 && y < 800, `${x}, ${y} at ${time}`);
  }
});
