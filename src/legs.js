const STEP_TIME = 0.16;

/** Two pairs of legs, attached to the body at the given spine indexes. */
export function createLegs(indexes) {
  return indexes.flatMap((index) =>
    [-1, 1].map((side) => ({ index, side, x: 0, y: 0, from: null, to: null, progress: 1, placed: false }))
  );
}

/** Where a foot would rest right now: out to the side of its hip and a little ahead. */
export function restingSpot(spine, outline, leg, reach) {
  const point = spine[leg.index];
  const ahead = spine[leg.index - 1];
  const behind = spine[leg.index + 1];
  const forwardX = ahead.x - behind.x;
  const forwardY = ahead.y - behind.y;
  const length = Math.hypot(forwardX, forwardY) || 1;
  const side = outline[leg.index];
  const out = side.width + reach * 0.55;
  return {
    x: point.x + side.nx * out * leg.side + (forwardX / length) * reach * 0.35,
    y: point.y + side.ny * out * leg.side + (forwardY / length) * reach * 0.35,
  };
}

/**
 * Keep each foot planted until the body has moved too far from it, then
 * swing it forward. A foot never lifts while the foot opposite it is in the air.
 */
export function moveLegs(legs, spine, outline, dt, reach) {
  for (const leg of legs) {
    const spot = restingSpot(spine, outline, leg, reach);
    if (!leg.placed) {
      Object.assign(leg, { x: spot.x, y: spot.y, placed: true });
      continue;
    }
    if (leg.progress < 1) {
      leg.progress = Math.min(1, leg.progress + dt / STEP_TIME);
      const ease = 1 - Math.pow(1 - leg.progress, 3);
      leg.x = leg.from.x + (leg.to.x - leg.from.x) * ease;
      leg.y = leg.from.y + (leg.to.y - leg.from.y) * ease;
      continue;
    }
    const partner = legs.find((other) => other.index === leg.index && other.side !== leg.side);
    const stretched = Math.hypot(spot.x - leg.x, spot.y - leg.y) > reach * 0.7;
    if (stretched && partner.progress >= 1) {
      leg.from = { x: leg.x, y: leg.y };
      // Overshoot a little, so the foot lands ahead of the body instead of behind it.
      leg.to = { x: spot.x + (spot.x - leg.x) * 0.3, y: spot.y + (spot.y - leg.y) * 0.3 };
      leg.progress = 0;
    }
  }
}

/** Knee position for a two-bone leg from hip to foot, bending to the given side. */
export function knee(hip, foot, bone, bend) {
  const dx = foot.x - hip.x;
  const dy = foot.y - hip.y;
  const distance = Math.min(Math.hypot(dx, dy), bone * 2 - 0.001);
  const angle = Math.atan2(dy, dx) + bend * Math.acos(distance / (bone * 2));
  return { x: hip.x + Math.cos(angle) * bone, y: hip.y + Math.sin(angle) * bone };
}
