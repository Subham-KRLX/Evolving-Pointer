import { edges } from "./body.js";
import { STAGES, growthFor, grownIn, stageAt, stageProgress } from "./evolution.js";
import { createInterface } from "./interface.js";
import { createWhiskers, drawHead, headFrame, moveWhiskers } from "./head.js";
import { paintPaper } from "./ink.js";
import { createLegs, moveLegs } from "./legs.js";
import { paintDragon, stain } from "./painter.js";
import { createSpine, follow, steer } from "./spine.js";

const SEGMENTS = 64;
const SPACING = 9;
const MAX_WIDTH = 26;
const LEG_INDEXES = [12, 30];
const FLIGHT = { maxSpeed: 900, acceleration: 3.2, slowRadius: 260, orbit: 420 };
// A long pause between frames (a hidden tab, a slow phone) must not throw the dragon across the screen.
const MAX_STEP = 1 / 20;
// The ink trail dries in small steps; one big fade every so often avoids a grey film that never clears.
const DRY_EVERY = 0.4;
const DRY_AMOUNT = 0.1;
const COLORS = {
  paper: "#ece4d2",
  paperRGB: "236, 228, 210",
  ink: "#16130f",
  inkRGB: "22, 19, 15",
  accent: "#b8321f",
  blotch: "rgba(160, 128, 88, 0.07)",
  fibreLight: "rgba(255, 255, 255, 0.22)",
  fibreDark: "rgba(90, 70, 50, 0.07)",
  edge: "rgba(70, 50, 30, 0.24)",
};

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
const dragon = { travelled: 0, growth: 0, time: 0, drying: 0 };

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
  paintPaper(paper, view.width, view.height, view.ratio, COLORS);
}

/** Everything that changes size as the dragon grows. */
function proportions() {
  const growth = dragon.growth;
  return {
    growth,
    spacing: SPACING * (0.45 + 0.55 * growth),
    width: MAX_WIDTH * (0.5 + 0.5 * growth),
    headSize: 0.75 + 0.5 * growth,
    reach: 34 * (0.6 + 0.4 * growth),
    legs: grownIn(growth, 0.22, 0.4),
    mane: grownIn(growth, 0.5, 0.85),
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
  if (flying) steer(head, pointer, dt, FLIGHT);
  dragon.travelled += Math.hypot(head.x - before.x, head.y - before.y);
  // Ease towards the target size, so a new stage grows in rather than popping.
  dragon.growth += (growthFor(dragon.travelled) - dragon.growth) * (1 - Math.exp(-dt * 1.5));
  dragon.time += dt;

  const size = proportions();
  spine[0].x = head.x;
  spine[0].y = head.y;
  follow(spine, size.spacing);
  moveWhiskers(whiskers, headFrame(spine), size.headSize);
  const outline = edges(spine, size.width);
  moveLegs(legs, spine, outline, dt, size.reach);

  dry(dt);
  stain(washContext, spine, outline, COLORS);
}

function draw() {
  const size = proportions();
  const outline = edges(spine, size.width);
  context.clearRect(0, 0, view.width, view.height);
  context.drawImage(wash, 0, 0, view.width, view.height);
  paintDragon(context, { spine, outline, legs, colors: COLORS, size, time: dragon.time });
  drawHead(context, headFrame(spine), whiskers, COLORS, size.headSize, size.growth);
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
  ui.moveCursor(event.clientX, event.clientY);
});
document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));

resize();
ui.setStage(stageAt(dragon.travelled));
start();
ui.intro().then(() => {
  flying = true;
});
