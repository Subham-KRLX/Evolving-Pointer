import { edges, mix } from "./body.js";
import { STAGES, growthFor, grownIn, stageAt, stageProgress } from "./evolution.js";
import { createInterface } from "./interface.js";
import { createWhiskers, drawHead, headFrame, moveWhiskers } from "./head.js";
import { createLegs, moveLegs } from "./legs.js";
import { drawLegs, drawWings } from "./limbs.js";
import { createSpine, follow, steer } from "./spine.js";

const SEGMENTS = 64;
const SPACING = 9;
const MAX_WIDTH = 22;
const LEG_INDEXES = [12, 30];
const WING_INDEX = 10;
const FLIGHT = { maxSpeed: 900, acceleration: 3.2, slowRadius: 260, orbit: 420 };
// A long pause between frames (a hidden tab, a slow phone) must not throw the dragon across the screen.
const MAX_STEP = 1 / 20;
const COLORS = {
  back: "#d9c7a3",
  tail: "#7a2e1d",
  belly: "#f3e7cf",
  ridge: "#1b1a17",
  shade: "#6b5a42",
  horn: "#f3e7cf",
  eye: "#ffb547",
  pupil: "#140c05",
  whisker: "#d9c7a3",
  limb: "#8a5a3c",
  membrane: "rgba(122, 46, 29, 0.55)",
};

const canvas = document.getElementById("stage");
const context = canvas.getContext("2d");
const view = { width: 0, height: 0 };
const pointer = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
const head = { x: -SPACING * SEGMENTS, y: window.innerHeight / 2, vx: 0, vy: 0 };
const spine = createSpine(SEGMENTS, SPACING, head.x, head.y);
const whiskers = createWhiskers(head.x, head.y);
const legs = createLegs(LEG_INDEXES);
const dragon = { travelled: 0, growth: 0, flap: 0, time: 0 };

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
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  view.width = window.innerWidth;
  view.height = window.innerHeight;
  canvas.width = Math.round(view.width * ratio);
  canvas.height = Math.round(view.height * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
}

/** Everything that changes size as the dragon grows. */
function proportions() {
  const growth = dragon.growth;
  return {
    spacing: SPACING * (0.45 + 0.55 * growth),
    width: MAX_WIDTH * (0.5 + 0.5 * growth),
    headSize: 0.75 + 0.55 * growth,
    reach: 34 * (0.6 + 0.4 * growth),
    legs: grownIn(growth, 0.22, 0.4),
    wings: grownIn(growth, 0.55, 0.8),
  };
}

function update(dt) {
  const before = { x: head.x, y: head.y };
  if (flying) steer(head, pointer, dt, FLIGHT);
  dragon.travelled += Math.hypot(head.x - before.x, head.y - before.y);
  // Ease towards the target size, so a new stage grows in rather than popping.
  dragon.growth += (growthFor(dragon.travelled) - dragon.growth) * (1 - Math.exp(-dt * 1.5));
  dragon.time += dt;
  const speed = Math.hypot(head.vx, head.vy) / FLIGHT.maxSpeed;
  dragon.flap += dt * (2.2 + 7 * speed);

  const size = proportions();
  spine[0].x = head.x;
  spine[0].y = head.y;
  follow(spine, size.spacing);
  moveWhiskers(whiskers, headFrame(spine), size.headSize);
  moveLegs(legs, spine, edges(spine, size.width), dt, size.reach);
}

function drawBody(outline) {
  const last = outline.length - 1;
  for (let index = last; index > 0; index -= 1) {
    const front = outline[index - 1];
    const back = outline[index];
    context.beginPath();
    context.moveTo(front.left.x, front.left.y);
    context.lineTo(back.left.x, back.left.y);
    context.lineTo(back.right.x, back.right.y);
    context.lineTo(front.right.x, front.right.y);
    context.closePath();
    const color = mix(COLORS.back, COLORS.tail, index / last);
    context.fillStyle = color;
    context.strokeStyle = color;
    context.lineWidth = 1;
    context.fill();
    context.stroke();
  }
}

function drawScales(outline) {
  // Belly plates run along one side, scales cross the back like chevrons.
  context.lineCap = "round";
  for (let index = 3; index < outline.length - 2; index += 2) {
    const side = outline[index];
    const point = spine[index];
    const fade = 1 - index / outline.length;
    context.strokeStyle = `rgba(14, 13, 12, ${0.35 * fade})`;
    context.lineWidth = 1.2;
    context.beginPath();
    context.moveTo(side.left.x, side.left.y);
    context.quadraticCurveTo(
      point.x + (spine[index - 1].x - point.x) * 1.6,
      point.y + (spine[index - 1].y - point.y) * 1.6,
      side.right.x,
      side.right.y
    );
    context.stroke();
    context.fillStyle = `rgba(243, 231, 207, ${0.5 * fade})`;
    context.beginPath();
    context.arc(
      point.x - side.nx * side.width * 0.55,
      point.y - side.ny * side.width * 0.55,
      side.width * 0.28,
      0,
      Math.PI * 2
    );
    context.fill();
  }
}

function drawRidge(outline) {
  context.fillStyle = COLORS.ridge;
  for (let index = 4; index < outline.length - 4; index += 3) {
    const side = outline[index];
    const ahead = spine[index - 1];
    const point = spine[index];
    const spike = side.width * 0.8;
    context.beginPath();
    context.moveTo(side.left.x, side.left.y);
    context.lineTo(
      side.left.x + side.nx * spike + (ahead.x - point.x) * 0.6,
      side.left.y + side.ny * spike + (ahead.y - point.y) * 0.6
    );
    context.lineTo(
      point.x + side.nx * side.width * 0.6 + (ahead.x - point.x) * 1.4,
      point.y + side.ny * side.width * 0.6 + (ahead.y - point.y) * 1.4
    );
    context.closePath();
    context.fill();
  }
}

function draw() {
  const size = proportions();
  context.clearRect(0, 0, view.width, view.height);
  const outline = edges(spine, size.width);
  drawLegs(context, legs, spine, outline, COLORS, size.reach, size.legs);
  drawWings(context, spine, outline, WING_INDEX, COLORS, size.width * 5.5 * size.wings, Math.sin(dragon.flap));
  drawRidge(outline);
  drawBody(outline);
  drawScales(outline);
  drawHead(context, headFrame(spine), whiskers, COLORS, size.headSize);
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
