/** Return a straight chain of points, laid out to the left of (x, y). */
export function createSpine(count, spacing, x, y) {
  return Array.from({ length: count }, (_, index) => ({ x: x - index * spacing, y }));
}

/** Pull every point to exactly `spacing` behind the point before it, like links of a chain. */
export function follow(points, spacing) {
  for (let index = 1; index < points.length; index += 1) {
    const lead = points[index - 1];
    const point = points[index];
    const dx = point.x - lead.x;
    const dy = point.y - lead.y;
    const distance = Math.hypot(dx, dy);
    if (distance === 0) {
      point.x = lead.x - spacing;
      continue;
    }
    point.x = lead.x + (dx / distance) * spacing;
    point.y = lead.y + (dy / distance) * spacing;
  }
}

/**
 * Fly the head toward a target the way an animal would: it speeds up, slows
 * down to arrive and cannot turn on the spot. Near the target it circles it
 * instead of stopping on top of it.
 */
export function steer(head, target, dt, { maxSpeed, acceleration, slowRadius, orbit }) {
  const dx = target.x - head.x;
  const dy = target.y - head.y;
  const distance = Math.hypot(dx, dy);
  let desiredX = 0;
  let desiredY = 0;
  if (distance > 0.001) {
    const speed = maxSpeed * Math.min(1, distance / slowRadius);
    const circle = orbit * Math.max(0, 1 - distance / slowRadius);
    desiredX = ((dx * speed) - (dy * circle)) / distance;
    desiredY = ((dy * speed) + (dx * circle)) / distance;
  }
  const blend = 1 - Math.exp(-acceleration * dt);
  head.vx += (desiredX - head.vx) * blend;
  head.vy += (desiredY - head.vy) * blend;
  head.x += head.vx * dt;
  head.y += head.vy * dt;
}

/**
 * A slow figure-of-eight across the view, for the dragon to follow when
 * nobody is leading it.
 */
export function wander(time, width, height) {
  return {
    x: width / 2 + Math.sin(time * 0.37) * width * 0.24,
    y: height / 2 + Math.sin(time * 0.61) * Math.cos(time * 0.23) * height * 0.22,
  };
}
