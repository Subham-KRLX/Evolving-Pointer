import assert from "node:assert/strict";
import { test } from "node:test";

import { breathe, burn, createFire } from "../src/fire.js";
import { PALETTES, nextPalette, paletteNamed } from "../src/palettes.js";

const steady = () => 0.5;

test("fire flies the way the dragon faces and slows down", () => {
  const fire = createFire();
  breathe(fire, 0, 0, 0, 1, 600, steady);
  burn(fire, 0.1);
  const first = { ...fire[0] };
  burn(fire, 0.1);
  assert.ok(first.x > 0 && Math.abs(first.y) < 1e-9);
  assert.ok(fire[0].vx < first.vx);
});

test("burnt out particles are removed", () => {
  const fire = createFire();
  breathe(fire, 0, 0, 0, 20, 600, steady);
  for (let step = 0; step < 70; step += 1) burn(fire, 1 / 60);
  assert.equal(fire.length, 0);
});

test("the fire never holds more than 600 particles", () => {
  const fire = createFire();
  breathe(fire, 0, 0, 0, 2000, 600, steady);
  assert.equal(fire.length, 600);
});

test("every palette sets every colour", () => {
  const keys = Object.keys(PALETTES[0].colors).sort();
  for (const palette of PALETTES) assert.deepEqual(Object.keys(palette.colors).sort(), keys, palette.name);
});

test("palettes are found by name and cycle in order", () => {
  assert.equal(paletteNamed("nope"), PALETTES[0]);
  assert.equal(paletteNamed("night").label, "Night");
  assert.equal(nextPalette(PALETTES[0]), PALETTES[1]);
  assert.equal(nextPalette(PALETTES[PALETTES.length - 1]), PALETTES[0]);
});
