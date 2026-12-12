import { createSpine, follow, steer } from "./spine.js";

const SEGMENTS = 64;
const SPACING = 9;
const FLIGHT = { maxSpeed: 900, acceleration: 3.2, slowRadius: 260, orbit: 420 };
// A long pause between frames (a hidden tab, a slow phone) must not throw the dragon across the screen.
const MAX_STEP = 1 / 20;

const canvas = document.getElementById("stage");
const context = canvas.getContext("2d");
const view = { width: 0, height: 0 };
const pointer = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
const head = { x: -SPACING * SEGMENTS, y: window.innerHeight / 2, vx: 0, vy: 0 };
const spine = createSpine(SEGMENTS, SPACING, head.x, head.y);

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
}

function draw() {
  context.clearRect(0, 0, view.width, view.height);
  context.beginPath();
  context.moveTo(spine[0].x, spine[0].y);
  for (const point of spine) context.lineTo(point.x, point.y);
  context.strokeStyle = "#1b1a17";
  context.lineWidth = 3;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.stroke();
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
