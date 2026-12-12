/** A repeatable pseudo-random number in [0, 1) for a whole number seed. */
export function hash(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Smooth noise in [0, 1): random values at whole numbers, eased in between. */
export function noise(x) {
  const whole = Math.floor(x);
  const part = x - whole;
  const ease = part * part * (3 - 2 * part);
  return hash(whole) + (hash(whole + 1) - hash(whole)) * ease;
}

/**
 * The outline of a brush stroke along `points`, `widthAt(t)` wide at each
 * point (t runs from 0 at the start to 1 at the end). Returns one closed
 * polygon: down the left side, then back up the right.
 */
export function strokeOutline(points, widthAt) {
  const last = points.length - 1;
  const left = [];
  const right = [];
  points.forEach((point, index) => {
    const before = points[Math.max(0, index - 1)];
    const after = points[Math.min(last, index + 1)];
    const dx = after.x - before.x;
    const dy = after.y - before.y;
    const length = Math.hypot(dx, dy) || 1;
    const width = widthAt(last === 0 ? 0 : index / last);
    left.push({ x: point.x - (dy / length) * width, y: point.y + (dx / length) * width });
    right.push({ x: point.x + (dy / length) * width, y: point.y - (dx / length) * width });
  });
  return [...left, ...right.reverse()];
}

/** Fill a polygon with soft corners, the way a loaded brush rounds them off. */
export function fillShape(context, polygon) {
  context.beginPath();
  context.moveTo(polygon[0].x, polygon[0].y);
  for (let index = 1; index < polygon.length; index += 1) {
    const point = polygon[index];
    const next = polygon[(index + 1) % polygon.length];
    context.quadraticCurveTo(point.x, point.y, (point.x + next.x) / 2, (point.y + next.y) / 2);
  }
  context.closePath();
  context.fill();
}

/** A tapered brush stroke: thick in the middle of `points`, fine at both ends. */
export function brush(context, points, width, color) {
  context.fillStyle = color;
  fillShape(context, strokeOutline(points, (t) => width * Math.sin(Math.PI * (0.08 + t * 0.92))));
}

/** Paint a sheet of handmade paper: fibres, soft blotches and darker edges. */
export function paintPaper(canvas, width, height, ratio, colors) {
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const context = canvas.getContext("2d");
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.fillStyle = colors.paper;
  context.fillRect(0, 0, width, height);

  for (let index = 0; index < 14; index += 1) {
    const x = hash(index * 3.1) * width;
    const y = hash(index * 7.7) * height;
    const radius = 120 + hash(index * 1.3) * 380;
    const blotch = context.createRadialGradient(x, y, 0, x, y, radius);
    blotch.addColorStop(0, colors.blotch);
    blotch.addColorStop(1, "rgba(0, 0, 0, 0)");
    context.fillStyle = blotch;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  const fibres = Math.round((width * height) / 420);
  context.lineCap = "round";
  for (let index = 0; index < fibres; index += 1) {
    const x = hash(index * 1.7 + 0.3) * width;
    const y = hash(index * 2.9 + 0.7) * height;
    const angle = hash(index * 4.3) * Math.PI;
    const length = 2 + hash(index * 5.1) * 8;
    const bend = (hash(index * 9.1) - 0.5) * length;
    context.strokeStyle = hash(index * 6.7) > 0.5 ? colors.fibreLight : colors.fibreDark;
    context.lineWidth = 0.4 + hash(index * 8.3) * 0.5;
    context.beginPath();
    context.moveTo(x, y);
    context.quadraticCurveTo(
      x + Math.cos(angle) * length * 0.5 - Math.sin(angle) * bend,
      y + Math.sin(angle) * length * 0.5 + Math.cos(angle) * bend,
      x + Math.cos(angle) * length,
      y + Math.sin(angle) * length
    );
    context.stroke();
  }

  const edge = context.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.35, width / 2, height / 2, Math.hypot(width, height) * 0.6);
  edge.addColorStop(0, "rgba(0, 0, 0, 0)");
  edge.addColorStop(1, colors.edge);
  context.fillStyle = edge;
  context.fillRect(0, 0, width, height);
}
