# Lantern Run — 2.5D platformer

Open `index.html` through any static server (`python3 -m http.server`). Three.js renders the 3D scene; gameplay runs on a 2D plane with fixed-step (120 Hz) physics in `src/physics.js`.

Movement: acceleration/turn/decel curves, jump defined by height + time-to-apex, variable jump height, heavier fall, apex hang, coyote time, jump buffer, wall slide, wall jump, air dash, one-way platforms (down+jump to drop), moving platforms that carry you. Tune everything in `TUNING`.

## Play together (iPads, phones, computers)

No server to run. Open the game (https://marcel899.github.io/2.5d-platformer/) on every device:

1. Tap **Online → Quick match** to land in a public room with whoever else is looking, or:
2. One player taps **Online → Host a room** and reads out the 4-letter code; everyone else types it in (or opens the game with `?join=CODE`). Up to 4 players.
3. The host picks a **Team level**, a **Chained** level or **Normal levels** (picture cards in the room screen); everyone sees what's up next and taps **I'm ready**. The host presses **Start** and the whole room comes along.

Emotes: tap one in the room screen, press **1–6** in game, or use the smiley button on touch screens; it pops up over your head for everyone.

Devices talk to each other directly (WebRTC via PeerJS); PeerJS's free public service only introduces them, so an internet connection is needed. When a direct link can't be made (some routers, mobile data, school Wi-Fi), the game falls back to relaying messages through a free public MQTT broker over a secure WebSocket (`src/net.js`). It's a little slower but gets through almost any network. If the host leaves, another player takes over the room automatically.

**Team levels** (`src/coop.js`) are built for 2+ players: pressure plates that only work while someone stands on them, weight plates that need two players, levers (some spring back after a few seconds), timer buttons, doors that need several of these at once, pound plates that launch a teammate off a pad, and smooth walls you can only get up by standing on a buddy's head. There are no checkpoints. If you die you turn into a bubble you can steer; a living teammate touches it to bring you back. If everyone is a bubble, the team restarts the level. Coins are shared, and the level ends when the whole team reaches the flag. **Q** (or the pin button on touch screens) drops a ping your teammates can see.

**Chained Mode** (also in `src/coop.js`, levels marked `chain`): everyone in the room is linked by a chain 4.2 units long. Hold ⬇ (or the pound button) on the ground to brace: a braced player can't be dragged, so a buddy can hang from them, be lowered into a pit, or be caught when they fall. Walk away from a hanging buddy to haul them up. Whoever is in the air swings from whoever is on the ground. The chain is drawn as a rope simulation whose links drape over ledges.

Wall jumps (all modes): two jumps off the same wall, then you must bounce to the other wall before that one works again, up to 20 in a row before you need to touch the ground.

## Checking every level is beatable

`tools/solver.js` plays each level with the real player physics (runs, jumps, dashes, wall-jump chains, springs, vents, portals) and reports any level it can't finish. Open the game in a browser served from this folder and run in the console:

```js
const { solve } = await import('/tools/solver.js'); const { LEVELS } = await import('/src/levels.js');
LEVELS.map(L => `${L.id + 1} ${L.name}: ${solve(L).ok ? 'OK' : 'STUCK'}`).join('\n')
```

For team levels pass `{ stack: true }` (doors count as open, and the solver may also jump off a teammate's head): `const { COOP_LEVELS } = await import('/src/coop.js'); COOP_LEVELS.map(L => solve(L, { stack: true }).ok)`.
