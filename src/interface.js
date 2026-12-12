import { STAGES } from "./evolution.js";

const NUMERALS = ["I", "II", "III", "IV"];
const INTRO_MS = 1400;

const find = (name) => document.querySelector(`[data-${name}]`);
const TOUCH = window.matchMedia("(pointer: coarse)").matches;
const RESTING_HINT = TOUCH ? "Drag to lead it. Hold to breathe fire." : "Move to lead it. Hold to breathe fire.";

export function createInterface() {
  const parts = {
    number: find("stage-number"),
    name: find("stage-name"),
    progress: find("stage-progress"),
    x: find("x"),
    y: find("y"),
    flown: find("flown"),
    count: find("count"),
    announceNumber: find("announce-number"),
    announceName: find("announce-name"),
  };
  const announce = document.querySelector(".announce");
  const cursor = document.querySelector(".cursor");
  const hint = find("hint");
  let shownStage = 0;
  hint.textContent = RESTING_HINT;

  function showStage(index) {
    parts.number.textContent = NUMERALS[index];
    parts.name.textContent = STAGES[index].name;
    parts.announceNumber.textContent = `Stage ${NUMERALS[index]}`;
    parts.announceName.textContent = STAGES[index].name;
    announce.classList.remove("is-showing");
    // Reading layout restarts the animation when two stages come close together.
    void announce.offsetWidth;
    announce.classList.add("is-showing");
  }

  return {
    /** Count up while the fonts load, then lift the curtain. */
    async intro(skip) {
      if (skip) {
        await document.fonts.ready;
        document.body.classList.remove("is-loading");
        return;
      }
      const started = performance.now();
      await new Promise((resolve) => {
        const step = (now) => {
          const done = Math.min(1, (now - started) / INTRO_MS);
          parts.count.textContent = String(Math.round(done * 100)).padStart(3, "0");
          if (done < 1) requestAnimationFrame(step);
          else resolve();
        };
        requestAnimationFrame(step);
      });
      await document.fonts.ready;
      document.body.classList.remove("is-loading");
    },

    moveCursor(x, y) {
      cursor.style.transform = `translate(${x}px, ${y}px)`;
    },

    update({ x, y, travelled, stage, progress }) {
      if (stage !== shownStage) {
        shownStage = stage;
        showStage(stage);
      }
      parts.progress.style.transform = `scaleX(${progress})`;
      parts.progress.style.width = "100%";
      parts.x.textContent = String(Math.max(0, Math.round(x))).padStart(4, "0");
      parts.y.textContent = String(Math.max(0, Math.round(y))).padStart(4, "0");
      parts.flown.textContent = travelled < 1000 ? `${Math.round(travelled)}px` : `${(travelled / 1000).toFixed(1)}k px`;
    },

    setBreathing(breathing) {
      document.body.classList.toggle("is-breathing", breathing);
      hint.textContent = breathing ? "Let go to stop." : RESTING_HINT;
    },

    setStage(index) {
      shownStage = index;
      parts.number.textContent = NUMERALS[index];
      parts.name.textContent = STAGES[index].name;
    },
  };
}
