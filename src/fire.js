const MAX_PARTICLES = 600;
const DRAG = 2.4;

export function createFire() {
  return [];
}

/** Breathe `count` particles from (x, y) in the direction `angle`, fanning out a little. */
export function breathe(particles, x, y, angle, count, power, random = Math.random) {
  for (let index = 0; index < count; index += 1) {
    if (particles.length >= MAX_PARTICLES) particles.shift();
    const spread = (random() - 0.5) * 0.5;
    const speed = power * (0.6 + random() * 0.6);
    const life = 0.35 + random() * 0.35;
    particles.push({
      x,
      y,
      vx: Math.cos(angle + spread) * speed,
      vy: Math.sin(angle + spread) * speed,
      life,
      age: 0,
      size: 4 + random() * 6,
    });
  }
}

/** Move every particle on, slow it down and remove it once it has burnt out. */
export function burn(particles, dt) {
  const slow = Math.exp(-DRAG * dt);
  let kept = 0;
  for (const particle of particles) {
    particle.age += dt;
    if (particle.age >= particle.life) continue;
    particle.vx *= slow;
    particle.vy *= slow;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particles[kept] = particle;
    kept += 1;
  }
  particles.length = kept;
}

/** A soft round glow in one colour, drawn once and reused for every particle. */
function glow(color) {
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 64;
  const context = sprite.getContext("2d");
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  return sprite;
}

// Fire is drawn at under half strength, so the dragon still shows through it.
const STRENGTH = 0.45;
let sprites = null;

export function drawFire(context, particles, colors) {
  sprites ??= colors.fire.map(glow);
  const [core, flame, ember] = sprites;
  context.save();
  for (const particle of particles) {
    const burnt = particle.age / particle.life;
    const sprite = burnt < 0.2 ? core : burnt < 0.55 ? flame : ember;
    // Fire swells as it cools, then fades away.
    const size = particle.size * (1 + burnt * 1.6);
    context.globalAlpha = (1 - burnt) * STRENGTH;
    context.drawImage(sprite, particle.x - size, particle.y - size, size * 2, size * 2);
  }
  context.restore();
}

/** Some of the fire lands on the paper as drops of vermilion ink, which then dry with the rest. */
export function splatter(context, particles, colors, random = Math.random) {
  context.fillStyle = `rgba(${colors.accentRGB}, 0.28)`;
  for (const particle of particles) {
    if (random() > 0.012) continue;
    const radius = 0.6 + random() * particle.size * 0.22;
    context.beginPath();
    context.arc(particle.x, particle.y, radius, 0, Math.PI * 2);
    context.fill();
  }
}
