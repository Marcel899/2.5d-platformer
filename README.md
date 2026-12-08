# Lantern Run — 2.5D platformer

Open `index.html` through any static server (`python3 -m http.server`). Three.js renders the 3D scene; gameplay runs on a 2D plane with fixed-step (120 Hz) physics in `src/physics.js`.

Movement: acceleration/turn/decel curves, jump defined by height + time-to-apex, variable jump height, heavier fall, apex hang, coyote time, jump buffer, wall slide, wall jump, air dash, one-way platforms (down+jump to drop), moving platforms that carry you. Tune everything in `TUNING`.
