import { brush, fillShape, noise, strokeOutline } from "./ink.js";
import { knee } from "./legs.js";

function forwardAt(spine, index) {
  const ahead = spine[Math.max(0, index - 1)];
  const behind = spine[Math.min(spine.length - 1, index + 1)];
  const length = Math.hypot(ahead.x - behind.x, ahead.y - behind.y) || 1;
  return { x: (ahead.x - behind.x) / length, y: (ahead.y - behind.y) / length };
}

/** Points along a quadratic curve, for brush strokes that bend. */
function curve(from, control, to, count = 7) {
  return Array.from({ length: count }, (_, index) => {
    const t = index / (count - 1);
    const a = (1 - t) * (1 - t);
    const b = 2 * (1 - t) * t;
    const c = t * t;
    return { x: a * from.x + b * control.x + c * to.x, y: a * from.y + b * control.y + c * to.y };
  });
}

/** The body outline, its edges shaken a little so it reads as a brush mark, not a vector. */
export function bodyShape(spine, outline, time) {
  const rough = (index, side) => 1 + (noise(index * 0.55 + side * 17 + time * 0.6) - 0.5) * 0.28;
  const left = outline.map((edge, index) => ({
    x: spine[index].x + (edge.left.x - spine[index].x) * rough(index, 1),
    y: spine[index].y + (edge.left.y - spine[index].y) * rough(index, 1),
  }));
  const right = outline.map((edge, index) => ({
    x: spine[index].x + (edge.right.x - spine[index].x) * rough(index, 2),
    y: spine[index].y + (edge.right.y - spine[index].y) * rough(index, 2),
  }));
  return [...left, ...right.reverse()];
}

function paintBody(context, spine, outline, colors, time) {
  context.fillStyle = colors.ink;
  fillShape(context, bodyShape(spine, outline, time));

  // Dry brush: pale streaks where the bristles ran out of ink.
  context.lineCap = "round";
  for (let bristle = 0; bristle < 7; bristle += 1) {
    const offset = -0.7 + (bristle / 6) * 1.4;
    context.strokeStyle = `rgba(${colors.paperRGB}, ${0.07 + 0.12 * noise(bristle * 3.3)})`;
    context.lineWidth = 0.7 + noise(bristle * 5.1) * 0.9;
    context.beginPath();
    for (let index = 2; index < outline.length - 3; index += 1) {
      const edge = outline[index];
      const x = spine[index].x + edge.nx * edge.width * offset;
      const y = spine[index].y + edge.ny * edge.width * offset;
      if (noise(index * 0.45 + bristle * 11.7) > 0.58) context.lineTo(x, y);
      else context.moveTo(x, y);
    }
    context.stroke();
  }

  // Scales: crescents that open towards the head.
  context.strokeStyle = `rgba(${colors.paperRGB}, 0.2)`;
  context.lineWidth = 1;
  for (let index = 4; index < outline.length - 8; index += 2) {
    const edge = outline[index];
    const forward = forwardAt(spine, index);
    const angle = Math.atan2(forward.y, forward.x);
    for (const across of [-0.4, 0.4]) {
      context.beginPath();
      context.arc(
        spine[index].x + edge.nx * edge.width * across - forward.x * edge.width * 0.3,
        spine[index].y + edge.ny * edge.width * across - forward.y * edge.width * 0.3,
        edge.width * 0.42,
        angle - 1.1,
        angle + 1.1
      );
      context.stroke();
    }
  }
}

function paintRidge(context, spine, outline, colors) {
  context.fillStyle = colors.accent;
  for (let index = 3; index < outline.length - 6; index += 2) {
    const edge = outline[index];
    const forward = forwardAt(spine, index);
    const length = edge.width * 1.1;
    const base = spine[index];
    context.beginPath();
    context.moveTo(base.x + edge.nx * edge.width * 0.16, base.y + edge.ny * edge.width * 0.16);
    context.lineTo(base.x - forward.x * length, base.y - forward.y * length);
    context.lineTo(base.x - edge.nx * edge.width * 0.16, base.y - edge.ny * edge.width * 0.16);
    context.closePath();
    context.fill();
  }
}

/** Flame-shaped tufts of mane along the back, fluttering in the wind of the flight. */
function paintMane(context, spine, outline, colors, amount, time) {
  if (amount <= 0) return;
  context.globalAlpha = 0.9;
  for (let index = 2; index < 36; index += 4) {
    const edge = outline[index];
    const forward = forwardAt(spine, index);
    const side = index % 8 === 2 ? 1 : -1;
    const length = edge.width * 2.6 * amount * (1 - index / 48);
    const flutter = Math.sin(time * 6 + index * 0.7) * length * 0.18;
    const root = { x: spine[index].x + edge.nx * edge.width * 0.6 * side, y: spine[index].y + edge.ny * edge.width * 0.6 * side };
    const tip = {
      x: root.x + edge.nx * side * (length * 0.3 + flutter) - forward.x * length * 1.2,
      y: root.y + edge.ny * side * (length * 0.3 + flutter) - forward.y * length * 1.2,
    };
    const control = {
      x: root.x + edge.nx * side * length * 0.45 - forward.x * length * 0.2,
      y: root.y + edge.ny * side * length * 0.45 - forward.y * length * 0.2,
    };
    brush(context, curve(root, control, tip), Math.max(1, length * 0.11), colors.ink);
  }
  context.globalAlpha = 1;
}

/** A fan of brush flicks at the end of the tail. */
function paintTail(context, spine, colors, size) {
  const last = spine.length - 1;
  const tip = spine[last];
  const forward = forwardAt(spine, last - 1);
  const length = 14 + 26 * size;
  for (let flick = -2; flick <= 2; flick += 1) {
    const angle = Math.atan2(-forward.y, -forward.x) + flick * 0.32;
    const end = { x: tip.x + Math.cos(angle) * length * (1 - Math.abs(flick) * 0.15), y: tip.y + Math.sin(angle) * length * (1 - Math.abs(flick) * 0.15) };
    const control = { x: tip.x + Math.cos(angle - flick * 0.2) * length * 0.5, y: tip.y + Math.sin(angle - flick * 0.2) * length * 0.5 };
    brush(context, curve(tip, control, end, 5), 1.2 + size * 2.2, colors.ink);
  }
}

function paintLegs(context, legs, spine, outline, colors, reach, amount) {
  if (amount <= 0) return;
  context.globalAlpha = amount;
  for (const leg of legs) {
    const edge = outline[leg.index];
    const point = spine[leg.index];
    const hip = { x: point.x + edge.nx * edge.width * 0.5 * leg.side, y: point.y + edge.ny * edge.width * 0.5 * leg.side };
    const forward = forwardAt(spine, leg.index);
    const bend = leg.side * (forward.x * edge.ny - forward.y * edge.nx) > 0 ? 1 : -1;
    const joint = knee(hip, leg, reach * 0.55, bend);
    context.fillStyle = colors.ink;
    fillShape(context, strokeOutline([hip, joint, { x: leg.x, y: leg.y }], (t) => edge.width * (0.42 - 0.28 * t)));
    const angle = Math.atan2(forward.y, forward.x);
    for (const spread of [-0.6, 0, 0.6]) {
      const end = { x: leg.x + Math.cos(angle + spread) * reach * 0.34, y: leg.y + Math.sin(angle + spread) * reach * 0.34 };
      const control = { x: leg.x + Math.cos(angle + spread * 1.6) * reach * 0.22, y: leg.y + Math.sin(angle + spread * 1.6) * reach * 0.22 };
      context.fillStyle = colors.ink;
      fillShape(context, strokeOutline(curve(leg, control, end, 5), (t) => 1.8 * (1 - t) + 0.2));
    }
  }
  context.globalAlpha = 1;
}

/** Leave a little diluted ink on the paper wherever the body passes. */
export function stain(context, spine, outline, colors) {
  context.save();
  context.filter = "blur(3px)";
  context.fillStyle = `rgba(${colors.inkRGB}, 0.03)`;
  fillShape(context, bodyShape(spine, outline, 0));
  context.restore();
}

export function paintDragon(context, dragon) {
  const { spine, outline, legs, colors, size, time } = dragon;
  paintLegs(context, legs, spine, outline, colors, size.reach, size.legs);
  paintMane(context, spine, outline, colors, size.mane, time);
  paintTail(context, spine, colors, size.growth);
  paintBody(context, spine, outline, colors, time);
  paintRidge(context, spine, outline, colors);
}
