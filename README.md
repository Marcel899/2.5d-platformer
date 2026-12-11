# Lantern Run — 2.5D platformer

Open `index.html` through any static server (`python3 -m http.server`). Three.js renders the 3D scene; gameplay runs on a 2D plane with fixed-step (120 Hz) physics in `src/physics.js`.

Movement: acceleration/turn/decel curves, jump defined by height + time-to-apex, variable jump height, heavier fall, apex hang, coyote time, jump buffer, wall slide, wall jump, air dash, one-way platforms (down+jump to drop), moving platforms that carry you. Tune everything in `TUNING`.

## Play together on the same Wi-Fi

1. On one computer run `python server.py` in this folder (no installs needed).
2. It prints an address like `http://192.168.1.20:8123`. Everyone on the same Wi-Fi opens it.
3. Pick the same level and you see each other (name tags, dots on the progress bar). The home screen's **Online** button lists who is connected and lets you jump straight into a friend's level.

Windows may ask to allow Python through the firewall the first time: allow it on private networks.

## Checking every level is beatable

`tools/solver.js` plays each level with the real player physics (runs, jumps, dashes, wall-jump chains, springs, vents, portals) and reports any level it can't finish. Open the game in a browser served from this folder and run in the console:

```js
const { solve } = await import('/tools/solver.js'); const { LEVELS } = await import('/src/levels.js');
LEVELS.map(L => `${L.id + 1} ${L.name}: ${solve(L).ok ? 'OK' : 'STUCK'}`).join('\n')
```
