import { brush, fillShape, noise, strokeOutline } from "./ink.js";
import { knee } from "./legs.js";
import { wingPose, wingSkeleton } from "./wings.js";

function forwardAt(spine, index) {
  const ahead = spine[Math.max(0, index - 1)];
  const behind = spine[Math.min(spine.length - 1, index + 1)];
  const length = Math.hypot(ahead.x - behind.x, ahead.y - behind.y) || 1;
  return { x: (ahead.x - behind.x) / length, y: (ahead.y - behind.y) / length };
}

/** `point`, pulled in to at most `limit` away from `from`. A leg can only reach so far. */
export function within(from, point, limit) {
  const dx = point.x - from.x;
  const dy = point.y - from.y;
  const distance = Math.hypot(dx, dy);
  if (distance <= limit) return { x: point.x, y: point.y };
  return { x: from.x + (dx / distance) * limit, y: from.y + (dy / distance) * limit };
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
    const foot = within(hip, leg, reach * 1.1);
    const joint = knee(hip, foot, reach * 0.55, bend);
    context.fillStyle = colors.ink;
    fillShape(context, strokeOutline([hip, joint, foot], (t) => edge.width * (0.42 - 0.28 * t)));
    const angle = Math.atan2(forward.y, forward.x);
    for (const spread of [-0.6, 0, 0.6]) {
      const end = { x: foot.x + Math.cos(angle + spread) * reach * 0.34, y: foot.y + Math.sin(angle + spread) * reach * 0.34 };
      const control = { x: foot.x + Math.cos(angle + spread * 1.6) * reach * 0.22, y: foot.y + Math.sin(angle + spread * 1.6) * reach * 0.22 };
      context.fillStyle = colors.ink;
      fillShape(context, strokeOutline(curve(foot, control, end, 5), (t) => 1.8 * (1 - t) + 0.2));
    }
  }
  context.globalAlpha = 1;
}

const SHOULDER = 10;

/** A point along a quadratic curve. */
function along(from, control, to, t) {
  const a = (1 - t) * (1 - t);
  const b = 2 * (1 - t) * t;
  const c = t * t;
  return { x: a * from.x + b * control.x + c * to.x, y: a * from.y + b * control.y + c * to.y };
}

/** A sagging membrane edge from `from` to `to`, torn in a few places. */
function tornEdge(from, to, pull, depth, seed) {
  const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  const control = { x: middle.x + (pull.x - middle.x) * depth, y: middle.y + (pull.y - middle.y) * depth };
  const points = [];
  for (let step = 1; step < 10; step += 1) {
    const point = along(from, control, to, step / 10);
    const tear = noise(seed + step * 1.7);
    if (tear > 0.74) {
      // A notch: pull this one point in towards the wrist.
      const cut = (tear - 0.74) * 2.2;
      point.x += (pull.x - point.x) * cut * 0.35;
      point.y += (pull.y - point.y) * cut * 0.35;
    }
    points.push(point);
  }
  return points;
}

/** Each wing in screen space: its bones, claws and membrane outline. */
export function wingShapes(spine, outline, span, wing) {
  if (span <= 1) return [];
  const edge = outline[SHOULDER];
  // Face the wings along a long stretch of the body, so a bend near the shoulder doesn't twist one wing more than the other.
  const ahead = spine[SHOULDER - 6];
  const behind = spine[SHOULDER + 6];
  const length = Math.hypot(ahead.x - behind.x, ahead.y - behind.y) || 1;
  const forward = { x: (ahead.x - behind.x) / length, y: (ahead.y - behind.y) / length };
  const normal = { x: -forward.y, y: forward.x };
  return [-1, 1].map((side) => {
    const pose = wingPose(wing.phase, wing.effort, wing.bank, side);
    const bones = wingSkeleton(pose);
    const origin = {
      x: spine[SHOULDER].x + normal.x * side * edge.width * 0.5,
      y: spine[SHOULDER].y + normal.y * side * edge.width * 0.5,
    };
    const place = ({ x, y }) => ({
      x: origin.x + normal.x * side * x * span + forward.x * y * span,
      y: origin.y + normal.y * side * x * span + forward.y * y * span,
    });
    const shoulder = place(bones.shoulder);
    const elbow = place(bones.elbow);
    const wrist = place(bones.wrist);
    const fingers = bones.fingers.map(({ tip, control }) => ({ tip: place(tip), control: place(control) }));
    // The membrane stops short of each finger tip, so the bones end in bare spikes.
    const corners = fingers.map(({ tip, control }) => along(wrist, control, tip, 0.88));
    // The membrane joins the body a set distance behind the shoulder, the same on both sides.
    const attach = place({ x: -0.02, y: -0.52 });
    const membrane = [shoulder, elbow, wrist, corners[0]];
    for (let index = 1; index < corners.length; index += 1) {
      membrane.push(...tornEdge(corners[index - 1], corners[index], wrist, 0.34, index * 7), corners[index]);
    }
    membrane.push(...tornEdge(corners[corners.length - 1], attach, wrist, 0.2, 50), attach);
    return { side, shoulder, elbow, wrist, fingers, corners, membrane, forward, normal: { x: normal.x * side, y: normal.y * side } };
  });
}

function trace(context, polygon) {
  context.beginPath();
  context.moveTo(polygon[0].x, polygon[0].y);
  for (const point of polygon.slice(1)) context.lineTo(point.x, point.y);
  context.closePath();
}

/** A soft shadow on the paper below the wings and body, so the dragon lifts off the page. */
function paintShadow(context, wings, body, colors, span) {
  const lift = 10 + span * 0.06;
  context.save();
  context.filter = `blur(${Math.round(6 + span * 0.03)}px)`;
  context.translate(lift * 0.7, lift);
  context.fillStyle = `rgba(${colors.inkRGB}, 0.13)`;
  for (const wing of wings) {
    trace(context, wing.membrane);
    context.fill();
  }
  fillShape(context, body);
  context.restore();
}

function paintWing(context, wing, colors, span, boneWidth) {
  const { shoulder, elbow, wrist, fingers, corners, membrane, forward, normal } = wing;

  // Ink pools dark against the body and thins out towards the edge.
  const wash = context.createRadialGradient(shoulder.x, shoulder.y, 0, shoulder.x, shoulder.y, span * 1.1);
  wash.addColorStop(0, `rgba(${colors.inkRGB}, 0.7)`);
  wash.addColorStop(0.45, `rgba(${colors.inkRGB}, 0.4)`);
  wash.addColorStop(1, `rgba(${colors.inkRGB}, 0.22)`);
  context.fillStyle = wash;
  trace(context, membrane);
  context.fill();

  context.save();
  trace(context, membrane);
  context.clip();
  // Dry-brush streaks fanning out from the wrist across each panel.
  context.lineCap = "round";
  const panels = [...corners, membrane[membrane.length - 1]];
  for (let panel = 0; panel < panels.length - 1; panel += 1) {
    for (let streak = 1; streak < 5; streak += 1) {
      const t = streak / 5;
      const to = {
        x: panels[panel].x + (panels[panel + 1].x - panels[panel].x) * t,
        y: panels[panel].y + (panels[panel + 1].y - panels[panel].y) * t,
      };
      const pale = noise(panel * 9.1 + streak * 2.3) > 0.5;
      context.strokeStyle = pale ? `rgba(${colors.paperRGB}, 0.14)` : `rgba(${colors.inkRGB}, 0.16)`;
      context.lineWidth = 0.6 + noise(panel * 4.7 + streak) * 1.2;
      context.beginPath();
      context.moveTo(wrist.x + (to.x - wrist.x) * 0.15, wrist.y + (to.y - wrist.y) * 0.15);
      context.lineTo(to.x, to.y);
      context.stroke();
    }
  }
  // Fine vermilion veins branching off every finger.
  context.strokeStyle = `rgba(${colors.accentRGB}, 0.4)`;
  context.lineWidth = 0.8;
  fingers.forEach(({ tip, control }, index) => {
    const next = panels[index + 1];
    for (const t of [0.35, 0.6, 0.8]) {
      const start = along(wrist, control, tip, t);
      context.beginPath();
      context.moveTo(start.x, start.y);
      context.quadraticCurveTo(
        start.x + (next.x - start.x) * 0.12,
        start.y + (next.y - start.y) * 0.12,
        start.x + (next.x - start.x) * 0.28 + (tip.x - wrist.x) * 0.06,
        start.y + (next.y - start.y) * 0.28 + (tip.y - wrist.y) * 0.06
      );
      context.stroke();
    }
  });
  context.restore();

  context.fillStyle = colors.ink;
  // The arm: a heavy stroke along the leading edge.
  fillShape(context, strokeOutline(curve(shoulder, elbow, wrist, 6), (t) => boneWidth * (1 - 0.4 * t)));
  for (const { tip, control } of fingers) {
    fillShape(context, strokeOutline(curve(wrist, control, tip, 8), (t) => boneWidth * 0.7 * (1 - 0.8 * t) + 0.5));
    // Each finger ends in a talon that hooks backwards.
    const length = Math.hypot(tip.x - control.x, tip.y - control.y) || 1;
    const direction = { x: (tip.x - control.x) / length, y: (tip.y - control.y) / length };
    const talon = {
      x: tip.x + direction.x * span * 0.07 - forward.x * span * 0.04,
      y: tip.y + direction.y * span * 0.07 - forward.y * span * 0.04,
    };
    const bend = { x: tip.x + direction.x * span * 0.05, y: tip.y + direction.y * span * 0.05 };
    fillShape(context, strokeOutline(curve(tip, bend, talon, 5), (t) => boneWidth * 0.32 * (1 - t) + 0.25));
  }
  // A hooked thumb claw at the wrist, curling forward.
  const hook = { x: wrist.x + normal.x * span * 0.05 + forward.x * span * 0.09, y: wrist.y + normal.y * span * 0.05 + forward.y * span * 0.09 };
  const curl = { x: wrist.x - normal.x * span * 0.02 + forward.x * span * 0.12, y: wrist.y - normal.y * span * 0.02 + forward.y * span * 0.12 };
  fillShape(context, strokeOutline(curve(wrist, hook, curl, 6), (t) => boneWidth * 0.75 * (1 - t) + 0.3));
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
  const { spine, outline, legs, colors, size, time, wing } = dragon;
  const span = size.width * 10 * size.wings;
  const wings = wingShapes(spine, outline, span, wing);
  paintShadow(context, wings, bodyShape(spine, outline, time), colors, span);
  for (const each of wings) paintWing(context, each, colors, span, Math.max(2, outline[SHOULDER].width * 0.32));
  paintLegs(context, legs, spine, outline, colors, size.reach, size.legs);
  paintMane(context, spine, outline, colors, size.mane, time);
  paintTail(context, spine, colors, size.growth);
  paintBody(context, spine, outline, colors, time);
  paintRidge(context, spine, outline, colors);
}
