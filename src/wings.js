/*
 * Wing geometry in "wing space": x points away from the body, y points
 * forward, and one unit is the full span. The painter turns these points
 * into screen space for each side.
 */

// Angle of each finger, in radians back from straight out, and its length.
const FINGERS = [
  { angle: 0.12, length: 0.62 },
  { angle: 0.62, length: 0.66 },
  { angle: 1.05, length: 0.6 },
  { angle: 1.45, length: 0.48 },
];

/**
 * How one wing is held at this moment.
 * `phase` drives the beat, `effort` (0 to 1) is how hard it is flying,
 * `bank` (-1 to 1) is how sharply it turns, positive towards side +1.
 * Returns `reach` (how far out the wing shows from above) and `sweep`
 * (how far the fingers fold back).
 */
export function wingPose(phase, effort, bank, side) {
  const beat = Math.sin(phase);
  // From above, a raised or lowered wing looks shorter than a level one.
  const depth = 0.25 + 0.55 * effort;
  let reach = 1 - depth * (0.5 - 0.5 * beat);
  // The wing on the inside of a turn tucks in, just a little, so the pair still looks balanced.
  reach *= 1 - 0.12 * Math.max(0, bank * side);
  const sweep = 0.12 + 0.3 * (1 - reach);
  return { reach, sweep };
}

/** Shoulder, elbow, wrist and finger bones for a pose. Fingers curve backwards. */
export function wingSkeleton({ reach, sweep }) {
  const elbow = { x: 0.3 * reach, y: 0.16 };
  const wrist = { x: 0.52 * reach, y: 0.26 };
  const fingers = FINGERS.map(({ angle, length }) => {
    const turn = angle + sweep;
    const tip = {
      x: wrist.x + Math.cos(turn) * length * reach,
      y: wrist.y - Math.sin(turn) * length,
    };
    // Bow each bone outwards a little, like a finger under load.
    const control = {
      x: wrist.x + Math.cos(turn - 0.18) * length * 0.55 * reach,
      y: wrist.y - Math.sin(turn - 0.18) * length * 0.55,
    };
    return { tip, control };
  });
  return { shoulder: { x: 0, y: 0 }, elbow, wrist, fingers };
}
