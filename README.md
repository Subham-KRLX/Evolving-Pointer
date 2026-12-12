# Evolving Pointer

An ink dragon, painted in code. It follows your pointer, grows the longer you lead it, and leaves its trail on the paper.

**[Open it live](https://subham-krlx.github.io/Evolving-Pointer/)**

<p align="center">
  <img src="docs/day.jpg" alt="A black ink dragon with clawed, torn wings flying over a trail of ink on paper" width="480">
</p>

## What it does

- **It grows as it flies.** The dragon starts as a small Hatchling. As its head travels it becomes a Wyrm and grows legs, then a Drake with a mane and wings, then an Elder. Each new stage is announced on screen.
- **It is painted, not drawn.** The body is a brush stroke with rough edges, dry-brush streaks and crescent scales.
- **Its wings are built like a real dragon's.** An arm and four curved finger bones hold a torn membrane that joins the body along its side. The bones end in talons, with a hooked claw at each wrist. The wings beat harder the faster it flies, glide when it is slow, and the inner wing tucks in on a turn. A soft shadow falls on the paper below.
- **It paints the paper.** Wherever it flies it leaves diluted ink that slowly dries away, so every visit ends as a different picture.
- **It breathes fire.** Hold the mouse button, or a finger, and a jet of fire pours from its mouth: white-hot at the lips, cooling through yellow and orange to deep red, throwing sparks and lighting up the paper. Where it burns out it leaves faint scorch marks, and a puff of smoke when it stops.
- **It never stands still.** Leave it alone for a few seconds and it flies on its own.

## Controls

| Action | Mouse | Touch |
| --- | --- | --- |
| Lead the dragon | Move | Drag |
| Breathe fire | Hold the button | Hold a finger down |

Add `?stage=hatchling`, `?stage=wyrm`, `?stage=drake` or `?stage=elder` to the address to start at that stage.

## How it works

- **Flight.** The head steers toward the pointer with a top speed and a turning limit, slows as it arrives and circles instead of stopping. The body is a chain of points, each held a fixed distance behind the one before it.
- **Wings.** The bones are laid out in their own space, with the span and how far the fingers fold back worked out from the wingbeat, the flying speed and the turn. That layout is then turned to sit on each shoulder.
- **Legs.** Each foot stays planted until the body moves too far from it, then steps forward. Feet in a pair never lift together. The knee is placed with two-bone inverse kinematics.
- **Ink.** The body outline is pushed in and out with smooth noise so its edges look hand painted. The trail is drawn on a second canvas that fades in small steps.
- **Speed.** Movement uses the real time between frames, so the dragon flies the same at 30 and 120 frames per second. Rendering stops while the tab is hidden.
- **Accessibility.** With reduced motion turned on, the intro is skipped, the paper grain stops moving and the dragon flies more gently.

Plain JavaScript modules on a 2D canvas. No libraries and no build step.

## Run it locally

```bash
git clone https://github.com/Subham-KRLX/Evolving-Pointer.git
cd Evolving-Pointer
python3 -m http.server 4173
```

Then open <http://localhost:4173>. The files are ES modules, so open the page through a server rather than as a file.

## Tests

The flight, growth, legs, ink shapes and fire are tested with Node's built-in test runner (Node 20 or newer):

```bash
npm test
```

## Project structure

```text
index.html          Page layout and text
style.css           Typography, layout and the intro
src/main.js         Animation loop, input and layers
src/spine.js        Steering, the body chain and idle wandering
src/body.js         Body width along its length
src/evolution.js    Growth stages
src/legs.js         Foot planting and knee placement
src/head.js         Head, antlers, eyes and whiskers
src/wings.js        Wing bones and the wingbeat
src/painter.js      Body, wings, mane, tail and legs in ink
src/ink.js          Noise, brush strokes and the paper texture
src/fire.js         Flames, sparks, smoke and scorch marks
src/interface.js    Stage meter, readouts and the intro counter
tests/              Unit tests
```

## Credits

Fonts: [Fraunces](https://fonts.google.com/specimen/Fraunces) and [JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono) from Google Fonts.
