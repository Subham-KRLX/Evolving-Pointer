import { brush, fillShape, strokeOutline } from "./ink.js";
import { follow } from "./spine.js";

const WHISKER_LINKS = 20;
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

function paintWhiskers(context, whiskers, colors, size) {
  context.fillStyle = colors.ink;
  for (const whisker of whiskers) {
    fillShape(context, strokeOutline(whisker, (t) => 2 * size * Math.pow(1 - t, 1.3) + 0.25));
  }
}

/** Antlers sweep back from the brow, each with one tine. Drawn in head space. */
function paintAntlers(context, colors, growth) {
  const reach = 0.6 + 0.4 * growth;
  for (const side of [-1, 1]) {
    const beam = [
      { x: 6, y: side * 6 },
      { x: -8 * reach, y: side * 17 * reach },
      { x: -26 * reach, y: side * 24 * reach },
      { x: -42 * reach, y: side * 22 * reach },
    ];
    brush(context, beam, 3.4, colors.ink);
    brush(context, [{ x: -12 * reach, y: side * 19 * reach }, { x: -14 * reach, y: side * 28 * reach }, { x: -20 * reach, y: side * 36 * reach }], 2.4, colors.ink);
  }
}

function paintCheeks(context, colors) {
  for (const side of [-1, 1]) {
    for (const [from, to, width] of [[4, -34, 3.2], [0, -26, 2.4]]) {
      brush(
        context,
        [{ x: from, y: side * 10 }, { x: from - 12, y: side * 16 }, { x: to, y: side * (to === -34 ? 22 : 14) }],
        width,
        colors.ink
      );
    }
  }
}

function paintSkull(context, colors) {
  context.beginPath();
  context.moveTo(-8, -10);
  context.bezierCurveTo(2, -15, 16, -14, 22, -9);
  context.bezierCurveTo(30, -7, 38, -6, 42, -2);
  context.quadraticCurveTo(44, 0, 42, 2);
  context.bezierCurveTo(38, 6, 30, 7, 22, 9);
  context.bezierCurveTo(16, 14, 2, 15, -8, 10);
  context.closePath();
  context.fillStyle = colors.ink;
  context.fill();
  // A pale brow and nostrils, left as unpainted paper.
  context.strokeStyle = `rgba(${colors.paperRGB}, 0.55)`;
  context.lineWidth = 1.2;
  context.beginPath();
  context.moveTo(4, -8);
  context.quadraticCurveTo(17, 0, 4, 8);
  context.stroke();
  context.fillStyle = `rgba(${colors.paperRGB}, 0.75)`;
  for (const side of [-1, 1]) {
    context.beginPath();
    context.ellipse(37, side * 2.6, 1.8, 0.8, side * 0.4, 0, Math.PI * 2);
    context.fill();
  }
}

function paintEyes(context, colors) {
  for (const side of [-1, 1]) {
    context.save();
    context.translate(15, side * 8.5);
    context.rotate(side * 0.3);
    context.fillStyle = colors.paper;
    context.beginPath();
    context.moveTo(-4.5, 0);
    context.quadraticCurveTo(0, -3.6, 4.5, 0);
    context.quadraticCurveTo(0, 3.6, -4.5, 0);
    context.fill();
    context.fillStyle = colors.accent;
    context.beginPath();
    context.arc(0.8, 0, 1.7, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }
}

export function drawHead(context, frame, whiskers, colors, size, growth) {
  paintWhiskers(context, whiskers, colors, size);
  context.save();
  context.translate(frame.x, frame.y);
  context.rotate(frame.angle);
  context.scale(size, size);
  paintAntlers(context, colors, growth);
  paintCheeks(context, colors);
  paintSkull(context, colors);
  paintEyes(context, colors);
  context.restore();
}
