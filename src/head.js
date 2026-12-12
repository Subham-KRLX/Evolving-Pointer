import { follow } from "./spine.js";

const WHISKER_LINKS = 14;
const WHISKER_SPACING = 5;

/** The head's position and the direction it faces, taken from the first two spine points. */
export function headFrame(spine) {
  const [head, neck] = spine;
  return { x: head.x, y: head.y, angle: Math.atan2(head.y - neck.y, head.x - neck.x) };
}

/** Turn a point given in head space (x forward, y to the right) into screen space. */
export function toScreen(frame, x, y) {
  const cos = Math.cos(frame.angle);
  const sin = Math.sin(frame.angle);
  return { x: frame.x + x * cos - y * sin, y: frame.y + x * sin + y * cos };
}

export function createWhiskers(x, y) {
  return [-1, 1].map(() =>
    Array.from({ length: WHISKER_LINKS }, (_, index) => ({ x: x - index * WHISKER_SPACING, y }))
  );
}

/** Pin each whisker to its side of the snout and let the rest trail behind. */
export function moveWhiskers(whiskers, frame, size) {
  whiskers.forEach((whisker, side) => {
    const root = toScreen(frame, 30 * size, (side === 0 ? -5 : 5) * size);
    whisker[0].x = root.x;
    whisker[0].y = root.y;
    follow(whisker, WHISKER_SPACING * size);
  });
}

function drawWhiskers(context, whiskers, color, size) {
  context.strokeStyle = color;
  context.lineCap = "round";
  for (const whisker of whiskers) {
    for (let index = 1; index < whisker.length; index += 1) {
      context.lineWidth = Math.max(0.4, 2.2 * size * (1 - index / whisker.length));
      context.beginPath();
      context.moveTo(whisker[index - 1].x, whisker[index - 1].y);
      context.lineTo(whisker[index].x, whisker[index].y);
      context.stroke();
    }
  }
}

function drawHorns(context, colors) {
  context.fillStyle = colors.horn;
  for (const side of [-1, 1]) {
    context.beginPath();
    context.moveTo(12, side * 7);
    context.quadraticCurveTo(-4, side * 30, -30, side * 30);
    context.quadraticCurveTo(-10, side * 22, 2, side * 9);
    context.closePath();
    context.fill();
  }
}

function drawSkull(context, colors) {
  context.beginPath();
  context.moveTo(-8, -10);
  context.bezierCurveTo(2, -15, 16, -14, 22, -9);
  context.bezierCurveTo(30, -7, 38, -6, 42, -2);
  context.quadraticCurveTo(44, 0, 42, 2);
  context.bezierCurveTo(38, 6, 30, 7, 22, 9);
  context.bezierCurveTo(16, 14, 2, 15, -8, 10);
  context.closePath();
  context.fillStyle = colors.back;
  context.fill();
  // A darker brow line gives the skull a top and a snout.
  context.strokeStyle = colors.shade;
  context.lineWidth = 1.4;
  context.beginPath();
  context.moveTo(6, -9);
  context.quadraticCurveTo(20, 0, 6, 9);
  context.stroke();
  context.fillStyle = colors.shade;
  for (const side of [-1, 1]) {
    context.beginPath();
    context.ellipse(37, side * 2.6, 1.8, 0.9, side * 0.4, 0, Math.PI * 2);
    context.fill();
  }
}

function drawEyes(context, colors) {
  for (const side of [-1, 1]) {
    context.save();
    context.translate(14, side * 9.5);
    context.shadowColor = colors.eye;
    context.shadowBlur = 14;
    context.fillStyle = colors.eye;
    context.beginPath();
    context.ellipse(0, 0, 4.4, 2.6, side * 0.25, 0, Math.PI * 2);
    context.fill();
    context.shadowBlur = 0;
    context.fillStyle = colors.pupil;
    context.beginPath();
    context.ellipse(0.6, 0, 0.9, 2.2, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }
}

export function drawHead(context, frame, whiskers, colors, size) {
  drawWhiskers(context, whiskers, colors.whisker, size);
  context.save();
  context.translate(frame.x, frame.y);
  context.rotate(frame.angle);
  context.scale(size, size);
  drawHorns(context, colors);
  drawSkull(context, colors);
  drawEyes(context, colors);
  context.restore();
}
