import { knee } from "./legs.js";

function forwardAt(spine, index) {
  const ahead = spine[index - 1];
  const behind = spine[index + 1];
  const length = Math.hypot(ahead.x - behind.x, ahead.y - behind.y) || 1;
  return { x: (ahead.x - behind.x) / length, y: (ahead.y - behind.y) / length };
}

export function drawLegs(context, legs, spine, outline, colors, reach, amount) {
  if (amount <= 0) return;
  context.globalAlpha = amount;
  context.lineCap = "round";
  context.lineJoin = "round";
  for (const leg of legs) {
    const side = outline[leg.index];
    const point = spine[leg.index];
    const hip = { x: point.x + side.nx * side.width * 0.6 * leg.side, y: point.y + side.ny * side.width * 0.6 * leg.side };
    const forward = forwardAt(spine, leg.index);
    // Bend the knee towards the tail on both sides.
    const bend = leg.side * (forward.x * side.ny - forward.y * side.nx) > 0 ? 1 : -1;
    const joint = knee(hip, leg, reach * 0.55, bend);
    context.strokeStyle = colors.limb;
    context.lineWidth = side.width * 0.55;
    context.beginPath();
    context.moveTo(hip.x, hip.y);
    context.lineTo(joint.x, joint.y);
    context.lineTo(leg.x, leg.y);
    context.stroke();
    context.strokeStyle = colors.horn;
    context.lineWidth = 1.6;
    const toeAngle = Math.atan2(forward.y, forward.x);
    for (const spread of [-0.55, 0, 0.55]) {
      context.beginPath();
      context.moveTo(leg.x, leg.y);
      context.lineTo(leg.x + Math.cos(toeAngle + spread) * reach * 0.28, leg.y + Math.sin(toeAngle + spread) * reach * 0.28);
      context.stroke();
    }
  }
  context.globalAlpha = 1;
}

/** Two membrane wings at `index`, opening and closing with `flap` (-1 to 1). */
export function drawWings(context, spine, outline, index, colors, span, flap) {
  if (span <= 1) return;
  const point = spine[index];
  const side = outline[index];
  const forward = forwardAt(spine, index);
  const reach = span * (0.78 + 0.22 * flap);
  for (const direction of [-1, 1]) {
    const nx = side.nx * direction;
    const ny = side.ny * direction;
    const at = (out, back) => ({
      x: point.x + nx * out + forward.x * back,
      y: point.y + ny * out + forward.y * back,
    });
    const shoulder = at(side.width * 0.5, 0);
    const elbow = at(side.width + reach * 0.42, reach * 0.18);
    const tip = at(side.width + reach, -reach * 0.05);
    const fingers = [at(side.width + reach * 0.72, -reach * 0.5), at(side.width + reach * 0.38, -reach * 0.72)];
    const root = at(side.width * 0.5, -reach * 0.62);

    context.beginPath();
    context.moveTo(shoulder.x, shoulder.y);
    context.lineTo(elbow.x, elbow.y);
    context.lineTo(tip.x, tip.y);
    let from = tip;
    for (const finger of [...fingers, root]) {
      // Each edge of the membrane sags inward between two bones.
      const middleX = (from.x + finger.x) / 2;
      const middleY = (from.y + finger.y) / 2;
      context.quadraticCurveTo(
        middleX + (point.x - middleX) * 0.18,
        middleY + (point.y - middleY) * 0.18,
        finger.x,
        finger.y
      );
      from = finger;
    }
    context.closePath();
    context.fillStyle = colors.membrane;
    context.fill();

    context.strokeStyle = colors.limb;
    context.lineWidth = 2.2;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(shoulder.x, shoulder.y);
    context.lineTo(elbow.x, elbow.y);
    context.lineTo(tip.x, tip.y);
    for (const finger of fingers) {
      context.moveTo(elbow.x, elbow.y);
      context.lineTo(finger.x, finger.y);
    }
    context.stroke();
  }
}
