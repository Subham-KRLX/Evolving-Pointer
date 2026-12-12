import { edges } from "./body.js";
import { STAGES, growthFor, grownIn, stageAt, stageProgress } from "./evolution.js";
import { breathe, burn, createFire, drawFire, puff, scorch } from "./fire.js";
import { createInterface } from "./interface.js";
import { createWhiskers, drawHead, headFrame, moveWhiskers, toScreen } from "./head.js";
import { paintPaper } from "./ink.js";
import { createLegs, moveLegs } from "./legs.js";
import { paintDragon, stain } from "./painter.js";
import { createSpine, follow, steer, wander } from "./spine.js";

const SEGMENTS = 64;
const SPACING = 9;
const MAX_WIDTH = 26;
const LEG_INDEXES = [12, 30];
const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const FLIGHT = REDUCED_MOTION
  ? { maxSpeed: 420, acceleration: 2, slowRadius: 260, orbit: 160 }
  : { maxSpeed: 900, acceleration: 3.2, slowRadius: 260, orbit: 420 };
// After this many seconds without input the dragon flies on its own.
const IDLE_AFTER = 4;
// A long pause between frames (a hidden tab, a slow phone) must not throw the dragon across the screen.
const MAX_STEP = 1 / 20;
// The ink trail dries in small steps; one big fade every so often avoids a grey film that never clears.
const DRY_EVERY = 0.4;
const DRY_AMOUNT = 0.1;

const paper = document.getElementById("paper");
const canvas = document.getElementById("stage");
const context = canvas.getContext("2d");
const wash = document.createElement("canvas");
const washContext = wash.getContext("2d");
const view = { width: 0, height: 0, ratio: 1 };
const pointer = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
const head = { x: -SPACING * SEGMENTS, y: window.innerHeight / 2, vx: 0, vy: 0 };
const spine = createSpine(SEGMENTS, SPACING, head.x, head.y);
const whiskers = createWhiskers(head.x, head.y);
const legs = createLegs(LEG_INDEXES);
const dragon = { travelled: 0, growth: 0, time: 0, flap: 0, effort: 0, bank: 0, heading: 0, drying: 0, breathing: false, breath: 0, lastInput: -Infinity };
const fire = createFire();
const colors = {
  paper: "#ece4d2",
  paperRGB: "236, 228, 210",
  ink: "#16130f",
  inkRGB: "22, 19, 15",
  accent: "#b8321f",
  accentRGB: "184, 50, 31",
  blotch: "rgba(160, 128, 88, 0.07)",
  fibreLight: "rgba(255, 255, 255, 0.22)",
  fibreDark: "rgba(90, 70, 50, 0.07)",
  edge: "rgba(70, 50, 30, 0.24)",
  // White-hot core, yellow, orange, deep red.
  fire: ["#fff4d6", "#ffc247", "#f2632a", "#b8261a"],
  fireLightRGB: "255, 150, 60",
  scorchRGB: "128, 62, 22",
};

// ?stage=drake starts the dragon at that stage, which helps when showing it to someone.
const startStage = STAGES.find(({ name }) => name.toLowerCase() === new URLSearchParams(location.search).get("stage"));
if (startStage) {
  dragon.travelled = startStage.at;
  dragon.growth = growthFor(startStage.at);
}

const ui = createInterface();
let flying = false;
let lastTime = null;
let frame = null;

function resize() {
  view.ratio = Math.min(window.devicePixelRatio || 1, 2);
  view.width = window.innerWidth;
  view.height = window.innerHeight;
  for (const layer of [canvas, wash]) {
    layer.width = Math.round(view.width * view.ratio);
    layer.height = Math.round(view.height * view.ratio);
  }
  context.setTransform(view.ratio, 0, 0, view.ratio, 0, 0);
  washContext.setTransform(view.ratio, 0, 0, view.ratio, 0, 0);
  paintPaper(paper, view.width, view.height, view.ratio, colors);
}

/** Everything that changes size as the dragon grows. */
function proportions() {
  const growth = dragon.growth;
  // A full-size dragon would fill a phone screen, so smaller screens get a smaller dragon.
  const fit = Math.min(1, Math.max(0.6, Math.min(view.width, view.height) / 800));
  return {
    growth,
    spacing: SPACING * (0.45 + 0.55 * growth) * fit,
    width: MAX_WIDTH * (0.5 + 0.5 * growth) * fit,
    headSize: (0.75 + 0.5 * growth) * fit,
    reach: 34 * (0.6 + 0.4 * growth) * fit,
    legs: grownIn(growth, 0.22, 0.4),
    mane: grownIn(growth, 0.5, 0.85),
    wings: grownIn(growth, 0.6, 0.9),
  };
}

function dry(dt) {
  dragon.drying += dt;
  if (dragon.drying < DRY_EVERY) return;
  dragon.drying = 0;
  washContext.save();
  washContext.globalCompositeOperation = "destination-out";
  washContext.fillStyle = `rgba(0, 0, 0, ${DRY_AMOUNT})`;
  washContext.fillRect(0, 0, view.width, view.height);
  washContext.restore();
}

function update(dt) {
  const before = { x: head.x, y: head.y };
  const idle = dragon.time - dragon.lastInput > IDLE_AFTER;
  if (flying) steer(head, idle ? wander(dragon.time, view.width, view.height) : pointer, dt, FLIGHT);
  dragon.travelled += Math.hypot(head.x - before.x, head.y - before.y);
  // Ease towards the target size, so a new stage grows in rather than popping.
  dragon.growth += (growthFor(dragon.travelled) - dragon.growth) * (1 - Math.exp(-dt * 1.5));
  dragon.time += dt;
  // Wings beat harder and faster the faster the dragon flies, and it glides when slow.
  const speed = Math.hypot(head.vx, head.vy);
  const smooth = 1 - Math.exp(-dt * 3);
  dragon.effort += (Math.min(1, speed / FLIGHT.maxSpeed) - dragon.effort) * smooth;
  dragon.flap += dt * (1.4 + 5 * dragon.effort);
  if (speed > 40) {
    const heading = Math.atan2(head.vy, head.vx);
    const turn = Math.atan2(Math.sin(heading - dragon.heading), Math.cos(heading - dragon.heading)) / dt;
    dragon.heading = heading;
    dragon.bank += (Math.max(-1, Math.min(1, turn / 2.5)) - dragon.bank) * smooth;
  }

  const size = proportions();
  spine[0].x = head.x;
  spine[0].y = head.y;
  follow(spine, size.spacing);
  moveWhiskers(whiskers, headFrame(spine), size.headSize);
  const outline = edges(spine, size.width);
  moveLegs(legs, spine, outline, dt, size.reach);

  if (dragon.breathing) {
    const frame = headFrame(spine);
    const mouth = toScreen(frame, 44 * size.headSize, 0);
    const speed = Math.hypot(head.vx, head.vy);
    // The breath builds up over a moment instead of starting at full blast.
    dragon.breath = Math.min(1, dragon.breath + dt * 4);
    const power = (300 + speed * 0.4 + 140 * dragon.growth) * (0.55 + 0.45 * dragon.breath);
    breathe(fire, mouth.x, mouth.y, frame.angle, Math.round(420 * dt * dragon.breath) || 1, power, Math.random, head);
  } else {
    dragon.breath = 0;
  }
  burn(fire, dt);

  dry(dt);
  stain(washContext, spine, outline, colors);
  scorch(washContext, fire, colors);
}

function draw() {
  const size = proportions();
  const outline = edges(spine, size.width);
  context.clearRect(0, 0, view.width, view.height);
  context.drawImage(wash, 0, 0, view.width, view.height);
  paintDragon(context, {
    spine,
    outline,
    legs,
    colors,
    size,
    time: dragon.time,
    wing: { phase: dragon.flap, effort: dragon.effort, bank: dragon.bank },
  });
  drawHead(context, headFrame(spine), whiskers, colors, size.headSize, size.growth);
  let mouth = null;
  if (dragon.breathing) {
    const frame = headFrame(spine);
    mouth = { ...toScreen(frame, 44 * size.headSize, 0), strength: dragon.breath * (0.7 + 0.3 * size.growth) };
  }
  drawFire(context, fire, colors, mouth);
}

function tick(time) {
  frame = requestAnimationFrame(tick);
  const dt = lastTime === null ? 1 / 60 : Math.min((time - lastTime) / 1000, MAX_STEP);
  lastTime = time;
  update(dt);
  draw();
  ui.update({
    x: head.x,
    y: head.y,
    travelled: dragon.travelled,
    stage: stageAt(dragon.travelled),
    progress: stageProgress(dragon.travelled),
  });
}

function start() {
  if (frame !== null) return;
  lastTime = null;
  frame = requestAnimationFrame(tick);
}

function stop() {
  cancelAnimationFrame(frame);
  frame = null;
}

window.addEventListener("resize", resize);
window.addEventListener("pointermove", (event) => {
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  dragon.lastInput = dragon.time;
  ui.moveCursor(event.clientX, event.clientY);
});
function setBreathing(breathing) {
  if (dragon.breathing && !breathing) {
    const frame = headFrame(spine);
    const mouth = toScreen(frame, 44 * proportions().headSize, 0);
    puff(fire, mouth.x, mouth.y, frame.angle, 10);
  }
  dragon.breathing = breathing;
  ui.setBreathing(breathing);
}

window.addEventListener("pointerdown", (event) => {
  if (event.target instanceof Element && event.target.closest("button")) return;
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  dragon.lastInput = dragon.time;
  setBreathing(true);
});
for (const type of ["pointerup", "pointercancel", "blur"]) window.addEventListener(type, () => setBreathing(false));

document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));

resize();
ui.setStage(stageAt(dragon.travelled));
start();
ui.intro(REDUCED_MOTION).then(() => {
  flying = true;
});
