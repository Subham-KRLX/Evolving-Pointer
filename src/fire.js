const MAX_PARTICLES = 1400;
// How quickly each kind of particle slows down, and how much it wobbles.
const DRAG = { flame: 2.6, spark: 1.1, smoke: 1.6 };
const SWIRL = { flame: 520, spark: 120, smoke: 70 };

export function createFire() {
  return [];
}

function add(particles, particle) {
  if (particles.length >= MAX_PARTICLES) particles.shift();
  particles.push(particle);
}

function smoke(x, y, vx, vy, size, random) {
  return { kind: "smoke", x, y, vx, vy, life: 0.9 + random() * 0.7, age: 0, size, seed: random() * 100 };
}

/**
 * Breathe `count` flames from (x, y) in the direction `angle`. Some of them throw off sparks.
 * `carry` is the dragon's own velocity, so the fire leaves the mouth instead of trailing behind it.
 */
export function breathe(particles, x, y, angle, count, power, random = Math.random, carry = { vx: 0, vy: 0 }) {
  for (let index = 0; index < count; index += 1) {
    const spread = (random() - 0.5) * 0.3;
    const speed = power * (0.7 + random() * 0.5);
    add(particles, {
      kind: "flame",
      x,
      y,
      vx: Math.cos(angle + spread) * speed + carry.vx * 0.6,
      vy: Math.sin(angle + spread) * speed + carry.vy * 0.6,
      life: 0.32 + random() * 0.26,
      age: 0,
      size: 3 + random() * 4,
      seed: random() * 100,
    });
    if (random() < 0.22) {
      const fling = (random() - 0.5) * 0.9;
      const fast = power * (1 + random() * 0.7);
      add(particles, {
        kind: "spark",
        x,
        y,
        vx: Math.cos(angle + fling) * fast + carry.vx * 0.6,
        vy: Math.sin(angle + fling) * fast + carry.vy * 0.6,
        life: 0.5 + random() * 0.6,
        age: 0,
        size: 1 + random() * 1.4,
        seed: random() * 100,
      });
    }
  }
}

/** A puff of ink smoke, as the dragon closes its mouth. */
export function puff(particles, x, y, angle, count, random = Math.random) {
  for (let index = 0; index < count; index += 1) {
    const spread = (random() - 0.5) * 1.2;
    const speed = 40 + random() * 90;
    add(particles, smoke(x, y, Math.cos(angle + spread) * speed, Math.sin(angle + spread) * speed, 8 + random() * 8, random));
  }
}

/** Move every particle on and remove it once it has burnt out. A dying flame leaves smoke behind. */
export function burn(particles, dt, random = Math.random) {
  const born = [];
  let kept = 0;
  for (const particle of particles) {
    particle.age += dt;
    if (particle.age >= particle.life) {
      if (particle.kind === "flame" && random() < 0.08) {
        born.push(smoke(particle.x, particle.y, particle.vx * 0.4, particle.vy * 0.4, particle.size * 1.4, random));
      }
      continue;
    }
    const slow = Math.exp(-DRAG[particle.kind] * dt);
    // A little turbulence, so the flames lick and curl instead of flying in straight lines.
    const swirl = SWIRL[particle.kind] * dt;
    particle.vx = particle.vx * slow + Math.sin(particle.seed + particle.age * 13) * swirl;
    particle.vy = particle.vy * slow + Math.cos(particle.seed * 1.3 + particle.age * 11) * swirl;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particles[kept] = particle;
    kept += 1;
  }
  particles.length = kept;
  for (const particle of born) add(particles, particle);
}

/** A soft round glow in one colour, drawn once and reused for every particle. */
function glow(color) {
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 64;
  const context = sprite.getContext("2d");
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, color);
  gradient.addColorStop(0.4, color);
  gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  return sprite;
}

let sprites = null;

/**
 * Each flame is drawn in layers: a wide dark red body, an orange middle and a white-hot core
 * that only lasts close to the mouth. Every layer is stretched along the way the flame flies.
 */
const LAYERS = [
  { color: 3, scale: 1.55, until: 1, strength: 0.55 },
  { color: 2, scale: 1.05, until: 0.8, strength: 0.75 },
  { color: 1, scale: 0.7, until: 0.5, strength: 0.85 },
  { color: 0, scale: 0.42, until: 0.28, strength: 0.95 },
];

export function drawFire(context, particles, colors, mouth = null) {
  sprites ??= { flame: colors.fire.map(glow), smoke: glow(`rgb(${colors.inkRGB})`) };
  context.save();
  // The canvas is already scaled for sharp screens; every flame is placed on top of that.
  const base = context.getTransform();

  // Ink smoke underneath everything.
  for (const particle of particles) {
    if (particle.kind !== "smoke") continue;
    const burnt = particle.age / particle.life;
    const size = particle.size * (1 + burnt * 1.6);
    context.globalAlpha = 0.09 * Math.sin(Math.PI * Math.min(1, burnt * 1.4 + 0.15));
    context.drawImage(sprites.smoke, particle.x - size, particle.y - size, size * 2, size * 2);
  }

  // Warm firelight thrown onto the paper around the flames.
  let weight = 0;
  let centerX = 0;
  let centerY = 0;
  for (const particle of particles) {
    if (particle.kind !== "flame") continue;
    const heat = 1 - particle.age / particle.life;
    weight += heat;
    centerX += particle.x * heat;
    centerY += particle.y * heat;
  }
  if (weight > 1) {
    centerX /= weight;
    centerY /= weight;
    const radius = 120 + Math.min(200, weight * 4);
    const light = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius);
    light.addColorStop(0, `rgba(${colors.fireLightRGB}, ${Math.min(0.22, weight * 0.006)})`);
    light.addColorStop(1, `rgba(${colors.fireLightRGB}, 0)`);
    context.globalAlpha = 1;
    context.fillStyle = light;
    context.fillRect(centerX - radius, centerY - radius, radius * 2, radius * 2);
  }

  for (const layer of LAYERS) {
    const sprite = sprites.flame[layer.color];
    for (const particle of particles) {
      if (particle.kind !== "flame") continue;
      const burnt = particle.age / particle.life;
      if (burnt >= layer.until) continue;
      const speed = Math.hypot(particle.vx, particle.vy) || 1;
      // Flames swell as they cool, and stretch into tongues while they are fast.
      const size = particle.size * layer.scale * (0.6 + burnt * 3.2);
      const stretch = 1 + Math.min(3, speed / 200);
      const cos = particle.vx / speed;
      const sin = particle.vy / speed;
      context.globalAlpha = (1 - burnt / layer.until) * layer.strength;
      context.setTransform(base);
      context.transform(cos * stretch, sin * stretch, -sin, cos, particle.x, particle.y);
      context.drawImage(sprite, -size, -size, size * 2, size * 2);
    }
  }
  context.setTransform(base);

  // A white-hot flare right at the mouth while the dragon is breathing.
  if (mouth) {
    const flicker = 0.85 + Math.random() * 0.3;
    const radius = 14 * mouth.strength * flicker;
    context.globalAlpha = 0.9 * mouth.strength;
    context.drawImage(sprites.flame[2], mouth.x - radius * 1.6, mouth.y - radius * 1.6, radius * 3.2, radius * 3.2);
    context.drawImage(sprites.flame[0], mouth.x - radius * 0.7, mouth.y - radius * 0.7, radius * 1.4, radius * 1.4);
  }

  // Sparks: short bright streaks that flicker as they fly.
  context.lineCap = "round";
  context.strokeStyle = colors.fire[1];
  for (const particle of particles) {
    if (particle.kind !== "spark") continue;
    const burnt = particle.age / particle.life;
    context.globalAlpha = (1 - burnt) * (0.55 + 0.45 * Math.sin(particle.seed + particle.age * 45));
    context.lineWidth = particle.size;
    context.beginPath();
    context.moveTo(particle.x - particle.vx * 0.025, particle.y - particle.vy * 0.025);
    context.lineTo(particle.x, particle.y);
    context.stroke();
  }
  context.restore();
}

/** Where the fire burns out it scorches the paper brown, with the odd black fleck of ash. */
export function scorch(context, particles, colors, random = Math.random) {
  context.save();
  for (const particle of particles) {
    if (particle.kind !== "flame" || particle.age / particle.life < 0.7 || random() > 0.006) continue;
    const radius = particle.size * (1.2 + random() * 1.2);
    const mark = context.createRadialGradient(particle.x, particle.y, 0, particle.x, particle.y, radius);
    mark.addColorStop(0, `rgba(${colors.scorchRGB}, 0.07)`);
    mark.addColorStop(0.7, `rgba(${colors.scorchRGB}, 0.035)`);
    mark.addColorStop(1, `rgba(${colors.scorchRGB}, 0)`);
    context.fillStyle = mark;
    context.fillRect(particle.x - radius, particle.y - radius, radius * 2, radius * 2);
    if (random() < 0.1) {
      context.fillStyle = `rgba(${colors.inkRGB}, 0.35)`;
      context.beginPath();
      context.arc(particle.x + (random() - 0.5) * radius, particle.y + (random() - 0.5) * radius, 0.6 + random() * 1.2, 0, Math.PI * 2);
      context.fill();
    }
  }
  context.restore();
}
