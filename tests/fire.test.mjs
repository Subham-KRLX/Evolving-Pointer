import assert from "node:assert/strict";
import { test } from "node:test";

import { breathe, burn, createFire, puff } from "../src/fire.js";

const steady = () => 0.5;

test("fire flies the way the dragon faces and slows down", () => {
  const fire = createFire();
  breathe(fire, 0, 0, 0, 1, 600, steady);
  burn(fire, 0.1);
  const first = { ...fire[0] };
  burn(fire, 0.1);
  // It swirls a little, but mostly goes forward, and slows as it goes.
  assert.ok(first.x > 0 && Math.abs(first.y) < first.x * 0.2);
  assert.ok(Math.hypot(fire[0].vx, fire[0].vy) < Math.hypot(first.vx, first.vy));
});

test("burnt out particles are removed", () => {
  const fire = createFire();
  breathe(fire, 0, 0, 0, 20, 600, steady);
  // Flames, then the smoke they leave, then nothing.
  for (let step = 0; step < 200; step += 1) burn(fire, 1 / 60, steady);
  assert.equal(fire.length, 0);
});

test("the fire never holds more than 1400 particles", () => {
  const fire = createFire();
  breathe(fire, 0, 0, 0, 3000, 600, steady);
  puff(fire, 0, 0, 0, 50, steady);
  burn(fire, 1, () => 0);
  assert.ok(fire.length <= 1400);
});

test("flames leave the mouth with the dragon's own speed added", () => {
  const still = createFire();
  const moving = createFire();
  breathe(still, 0, 0, 0, 1, 300, steady);
  breathe(moving, 0, 0, 0, 1, 300, steady, { vx: 200, vy: 0 });
  assert.ok(moving[0].vx > still[0].vx);
});

test("a dying flame can leave smoke behind", () => {
  const fire = createFire();
  breathe(fire, 0, 0, 0, 1, 300, () => 0.9);
  burn(fire, 2, () => 0);
  assert.equal(fire.length, 1);
  assert.equal(fire[0].kind, "smoke");
});
