import assert from "node:assert/strict";
import { test } from "node:test";

import { STAGES, growthFor, grownIn, stageAt } from "../src/evolution.js";

test("a new dragon is a hatchling with no growth", () => {
  assert.equal(stageAt(0), 0);
  assert.equal(growthFor(0), 0);
});

test("each stage starts exactly at its distance", () => {
  for (const [index, stage] of STAGES.entries()) {
    assert.equal(stageAt(stage.at), index);
    assert.equal(growthFor(stage.at), index / (STAGES.length - 1));
  }
});

test("growth only ever rises and stops at 1", () => {
  let previous = -1;
  for (let distance = 0; distance < 40000; distance += 250) {
    const growth = growthFor(distance);
    assert.ok(growth >= previous);
    previous = growth;
  }
  assert.equal(growthFor(1e9), 1);
});

test("grownIn clamps between 0 and 1", () => {
  assert.equal(grownIn(0.1, 0.3, 0.5), 0);
  assert.equal(grownIn(0.4, 0.3, 0.5).toFixed(6), "0.500000");
  assert.equal(grownIn(0.9, 0.3, 0.5), 1);
});
