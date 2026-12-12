import assert from "node:assert/strict";
import { test } from "node:test";

import { wingPose, wingSkeleton } from "../src/wings.js";

test("a level wing at rest reaches all the way out", () => {
  const pose = wingPose(Math.PI / 2, 0, 0, 1);
  assert.equal(pose.reach, 1);
});

test("hard flying beats the wing deeper than gliding", () => {
  const glide = wingPose(-Math.PI / 2, 0, 0, 1);
  const beat = wingPose(-Math.PI / 2, 1, 0, 1);
  assert.ok(beat.reach < glide.reach);
  assert.ok(beat.sweep > glide.sweep);
});

test("only the wing on the inside of a turn tucks in", () => {
  const inside = wingPose(Math.PI / 2, 0, 1, 1);
  const outside = wingPose(Math.PI / 2, 0, 1, -1);
  assert.ok(inside.reach < outside.reach);
  assert.equal(outside.reach, 1);
});

test("every finger reaches out and back from the wrist", () => {
  const { wrist, fingers } = wingSkeleton({ reach: 1, sweep: 0.1 });
  assert.equal(fingers.length, 4);
  for (const { tip } of fingers) {
    assert.ok(tip.x > wrist.x, "finger points inwards");
    assert.ok(tip.y < wrist.y, "finger points forwards");
  }
});

test("folding the wing pulls the fingers in", () => {
  const open = wingSkeleton({ reach: 1, sweep: 0.1 });
  const folded = wingSkeleton({ reach: 0.5, sweep: 0.4 });
  for (let index = 0; index < 4; index += 1) {
    assert.ok(folded.fingers[index].tip.x < open.fingers[index].tip.x);
  }
});
