const smoothstep = (edge0, edge1, x) => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

/**
 * Half-width of the body at `t`, where 0 is the head and 1 is the tail tip.
 * A thin neck swells into the chest, then the body tapers to a point.
 */
export function widthAt(t, maxWidth) {
  const neck = 0.45 + 0.55 * smoothstep(0.02, 0.16, t);
  const taper = Math.pow(1 - t, 1.2);
  return Math.max(0.6, maxWidth * neck * taper);
}

/** Left and right outline points of the body, offset from the spine along its normals. */
export function edges(spine, maxWidth) {
  const last = spine.length - 1;
  return spine.map((point, index) => {
    const before = spine[Math.max(0, index - 1)];
    const after = spine[Math.min(last, index + 1)];
    const dx = before.x - after.x;
    const dy = before.y - after.y;
    const length = Math.hypot(dx, dy) || 1;
    const nx = -dy / length;
    const ny = dx / length;
    const width = widthAt(index / last, maxWidth);
    return {
      left: { x: point.x + nx * width, y: point.y + ny * width },
      right: { x: point.x - nx * width, y: point.y - ny * width },
      nx,
      ny,
      width,
    };
  });
}

/** Mix two hex colours; `amount` 0 gives `from`, 1 gives `to`. */
export function mix(from, to, amount) {
  const a = parseInt(from.slice(1), 16);
  const b = parseInt(to.slice(1), 16);
  const channel = (shift) => {
    const start = (a >> shift) & 255;
    const end = (b >> shift) & 255;
    return Math.round(start + (end - start) * amount);
  };
  return `rgb(${channel(16)},${channel(8)},${channel(0)})`;
}
