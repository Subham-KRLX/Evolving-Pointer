import { edges, mix } from "./body.js";
import { createWhiskers, drawHead, headFrame, moveWhiskers } from "./head.js";
import { createSpine, follow, steer } from "./spine.js";

const SEGMENTS = 64;
const SPACING = 9;
const MAX_WIDTH = 22;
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
  background: "#0e0d0c",
};
const FLIGHT = { maxSpeed: 900, acceleration: 3.2, slowRadius: 260, orbit: 420 };
// A long pause between frames (a hidden tab, a slow phone) must not throw the dragon across the screen.
const MAX_STEP = 1 / 20;

const canvas = document.getElementById("stage");
const context = canvas.getContext("2d");
const view = { width: 0, height: 0 };
const pointer = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
const head = { x: -SPACING * SEGMENTS, y: window.innerHeight / 2, vx: 0, vy: 0 };
const spine = createSpine(SEGMENTS, SPACING, head.x, head.y);
const whiskers = createWhiskers(head.x, head.y);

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

function update(dt) {
  steer(head, pointer, dt, FLIGHT);
  spine[0].x = head.x;
  spine[0].y = head.y;
  follow(spine, SPACING);
  moveWhiskers(whiskers, headFrame(spine), 1);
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
  context.fillStyle = COLORS.background;
  context.fillRect(0, 0, view.width, view.height);
  const outline = edges(spine, MAX_WIDTH);
  drawRidge(outline);
  drawBody(outline);
  drawScales(outline);
  drawHead(context, headFrame(spine), whiskers, COLORS, 1);
}

function tick(time) {
  frame = requestAnimationFrame(tick);
  const dt = lastTime === null ? 1 / 60 : Math.min((time - lastTime) / 1000, MAX_STEP);
  lastTime = time;
  update(dt);
  draw();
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
});
document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));

resize();
start();
