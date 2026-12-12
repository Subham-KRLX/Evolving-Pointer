/** Each stage starts once the head has flown this many pixels in total. */
export const STAGES = [
  { name: "Hatchling", at: 0 },
  { name: "Wyrm", at: 5000 },
  { name: "Drake", at: 14000 },
  { name: "Elder", at: 28000 },
];

/** Index of the stage reached after flying `distance` pixels. */
export function stageAt(distance) {
  let index = 0;
  while (index + 1 < STAGES.length && distance >= STAGES[index + 1].at) index += 1;
  return index;
}

/** Growth from 0 (just hatched) to 1 (fully grown), rising smoothly between stages. */
export function growthFor(distance) {
  const index = stageAt(distance);
  if (index === STAGES.length - 1) return 1;
  const start = STAGES[index].at;
  const end = STAGES[index + 1].at;
  return (index + (distance - start) / (end - start)) / (STAGES.length - 1);
}

/** How far a feature has grown in: 0 before `from`, 1 after `to`. */
export function grownIn(growth, from, to) {
  return Math.min(1, Math.max(0, (growth - from) / (to - from)));
}

/** How far through the current stage the dragon is, from 0 to 1. The last stage is always full. */
export function stageProgress(distance) {
  const index = stageAt(distance);
  if (index === STAGES.length - 1) return 1;
  return (distance - STAGES[index].at) / (STAGES[index + 1].at - STAGES[index].at);
}
