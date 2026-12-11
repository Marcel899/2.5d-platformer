// Level solver: proves a level can be finished using the real player physics.
// From every ledge it reaches it tries a fan of moves (runs, jumps of different
// lengths, dashes, mid-air steering, wall-jump chains) and follows where they land,
// until it touches the goal. Enemies are ignored; moving platforms are sampled at a
// few points along their path; crumble/blink/switch tiles count as standable.
import { PlayerController, Body, moveAndCollide, TUNING, derived } from '../src/physics.js';

const DT = 1 / 120;
const SWIM_T = { jumpHeight: 2.8, timeToApex: 0.44, fallGravityMult: 1.3, maxFall: 8.5, maxRun: 6.4, groundAccel: 80, airAccel: 38, airDecel: 18, dashSpeed: 15, wallJumpY: 12.5, wallJumpX: 8, wallSlideMax: 1.6 };

export function buildWorld(L, { melt = false } = {}) {
  const solids = [];
  for (const [x, y, w, h, k, p] of L.solids) {
    if (k === 'hidden') continue;                    // invisible until bumped
    if (k === 'iceblock' && melt) continue;          // fire melts these
    const s = { x, y, w, h, kind: k, p };
    s.oneWay = ['oneway', 'spring', 'crumble', 'blink', 'boost', 'switch', 'swA', 'swB'].includes(k);
    s.spring = k === 'spring'; s.boost = k === 'boost'; s.nowall = p === 'nowall';
    solids.push(s);
  }
  for (const [x, y, w, h, axis, range] of L.movers) {
    const pts = axis === 'x' ? [[-range, 0], [0, 0], [range, 0]] : axis === 'y' ? [[0, -range], [0, 0], [0, range]]
      : Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4) * range, Math.sin(i * Math.PI / 4) * range]);
    for (const [dx, dy] of pts) solids.push({ x: x + dx, y: y + dy, w, h, oneWay: true, kind: 'mover' });
  }
  // co-op levels: doors count as open (the team opens them), launch pads act as big springs
  if (L.coop) for (const p of L.coop.pads) solids.push({ x: p.x, y: p.y - 0.3, w: p.w, h: 0.3, oneWay: true, spring: true, vy: p.vy, kind: 'pad' });
  const t = L.theme || {};
  const hazardY = t.hazard ? (t.hazard === 'water' ? -1.3 : -2) : null;
  return { solids, spikes: (L.spikes || []).map(([x, y, w]) => ({ x, y, w })), zones: (L.zones || []).map(([x, y, w, h, fx, fy]) => ({ x, y, w, h, fx, fy })),
    portals: (L.portals || []).map(([ax, ay, bx, by]) => ({ ax, ay, bx, by })), hazardY, swim: !!t.underwater, goal: L.goal };
}

function sim(W, local, sx, sy, act) {
  const b = new Body(sx, sy); const pc = new PlayerController(b, W.swim ? { ...TUNING, ...SWIM_T } : TUNING);
  if (W.swim) { pc.d = derived(pc.t); pc.maxAirJumps = 1; }
  b.grounded = true; b.vx = act.run ? act.dir * pc.t.maxRun : 0; pc.facing = act.dir || 1; pc.airJumps = pc.maxAirJumps;
  let dir = act.dir, t = 0, wallCd = 0, held = act.jump, warpCool = 0, left = false;
  for (let i = 0; i < 480; i++) {
    t += DT;
    let jumpPressed = i === 0 && act.jump > 0, jumpHeld = t < held, dashPressed = act.dash > 0 && Math.abs(t - act.dash) < DT / 2;
    if (act.steer && Math.abs(t - act.steer) < DT / 2) dir = act.steerTo;
    if (act.wall && !b.grounded && b.wall && pc.wallStick > 0 && wallCd <= 0 && t > 0.05) { jumpPressed = true; held = t + 0.35; jumpHeld = true; wallCd = 0.15; }
    wallCd -= DT;
    if (act.wall && pc.lock > 0) dir = act.wall === 1 ? pc.facing : (pc.lock < 0.03 ? pc.lastWall : pc.facing);
    if (act.air && i === Math.round(act.air / DT)) jumpPressed = true; // second stroke (swim) / air jump
    for (const z of W.zones) if (b.x < z.x + z.w && b.x + b.w > z.x && b.y < z.y + z.h && b.y + b.h > z.y) {
      if (z.fy > 0) { b.vy += z.fy * DT; if (b.vy > 10) b.vy = 10; } else { b.x += z.fx * 0.03 * DT; b.y += z.fy * 0.03 * DT; }
    }
    warpCool -= DT;
    if (warpCool <= 0) for (const p of W.portals) if (b.x + b.w > p.ax - 0.5 && b.x < p.ax + 0.5 && b.y < p.ay + 2 && b.y + b.h > p.ay + 0.2) { b.x = p.bx - b.w / 2; b.y = p.by + 0.05; warpCool = 0.6; local = W.solids.filter(s => s.x < b.x + 30 && s.x + s.w > b.x - 30); break; }
    pc.step(DT, { x: dir, down: false, downPressed: false, jumpPressed, jumpHeld, dashPressed }, local);
    if (b.grounded && b.ground?.spring) { b.vy = b.ground.vy || 24; b.grounded = false; pc.jumping = false; pc.canDash = true; continue; }
    if (b.grounded && b.ground?.boost) { const d = b.ground.p < 0 ? -1 : 1; pc.facing = d; pc.boostDir = d; if (pc.boostT <= 0) pc.boostT = 0.7; pc.canDash = true; if (!left) { dir = d; } }
    // goal
    const [gx, gy] = W.goal;
    if (Math.abs(b.x + b.w / 2 - gx) < 2 && b.y > gy - 1 && b.y < gy + 4) return { goal: true };
    if (b.y < -5) return null;
    if (W.hazardY !== null && !b.grounded && b.y < W.hazardY - 0.1) return null;
    for (const s of W.spikes) if (b.x < s.x + s.w - 0.1 && b.x + b.w > s.x + 0.1 && b.y < s.y + 0.45 && b.y + b.h > s.y) return null;
    if (!b.grounded) left = true;
    if (left && b.grounded && !b.ground?.boost) return { x: b.x, y: b.y, g: b.ground };
    if (!left && t > 0.6) return null; // never left the ground
  }
  return null;
}

// walkable span on a surface from x, stopping at walls
function span(W, s, x) {
  const top = s.y + s.h, w = 0.8;
  const wall = o => !o.oneWay && o !== s && o.y < top + 1.4 && o.y + o.h > top + 0.05;
  let a = s.x, b = s.x + s.w - w;
  for (const o of W.solids) if (wall(o)) {
    if (o.x + o.w <= x + 0.01 && o.x + o.w > a) a = o.x + o.w + 0.01;
    if (o.x >= x + w - 0.01 && o.x - w < b) b = o.x - w - 0.01;
  }
  return [Math.min(a, x), Math.max(b, x)];
}

const ACTS = (() => {
  const A = [];
  for (const dir of [1, -1]) {
    for (const run of [true, false]) for (const jump of [0.06, 0.16, 0.5]) for (const dash of [0, 0.12, 0.3, 0.45]) A.push({ dir, run, jump, dash });
    for (const jump of [0.16, 0.5]) for (const steerTo of [-dir, 0]) A.push({ dir, run: true, jump, steer: 0.25, steerTo });
    for (const run of [true, false]) for (const wall of [1, 2]) for (const dash of [0, 0.3]) A.push({ dir, run, jump: 0.5, wall, dash });
    for (const air of [0.3, 0.5]) A.push({ dir, run: true, jump: 0.5, air }, { dir, run: true, jump: 0.5, air, dash: air + 0.15 });
    A.push({ dir, run: true, jump: 0, edge: true }, { dir, run: true, jump: 0, edge: true, dash: 0.1 });
  }
  A.push({ dir: 0, jump: 0.5 }, { dir: 0, jump: 0.5, air: 0.4 });
  return A;
})();

export function solve(L, opts = {}) {
  const W = buildWorld(L, opts);
  const seen = new Map(); // surface -> list of covered spans
  const queue = [];
  let best = -1e9, bestAt = null;
  const visit = (s, x) => {
    const [a, b] = span(W, s, x);
    const list = seen.get(s) || [];
    if (list.some(([p, q]) => a >= p - 0.3 && b <= q + 0.3)) return;
    list.push([a, b]); seen.set(s, list);
    const pts = new Set([a, b]);
    for (let p = a + 1.5; p < b - 0.5; p += 2) pts.add(p);
    for (const p of pts) queue.push([s, p]);
    if (b > best) { best = b; bestAt = [b, s.y + s.h]; }
  };
  const [cx, cy] = L.checkpoints[0];
  const start = W.solids.filter(s => !s.oneWay && cx + 0.4 >= s.x && cx + 0.4 <= s.x + s.w && Math.abs(s.y + s.h - cy) < 0.6)[0]
    || W.solids.reduce((m, s) => (cx >= s.x && cx <= s.x + s.w && s.y + s.h <= cy + 0.6 && (!m || s.y + s.h > m.y + m.h)) ? s : m, null);
  visit(start, cx);
  let sims = 0;
  while (queue.length) {
    const [s, x] = queue.shift();
    const top = s.y + s.h, [a, b] = span(W, s, x);
    const local = W.solids.filter(o => o.x < x + 32 && o.x + o.w > x - 32);
    for (const act of ACTS) {
      let sx = x;
      if (act.edge) { if (act.dir > 0 && Math.abs(x - b) > 0.05) continue; if (act.dir < 0 && Math.abs(x - a) > 0.05) continue; }
      for (const lift of opts.stack ? [0, 1.5] : [0]) { // stack: also jump off a teammate's head
      sims++;
      const r = sim(W, local, sx, top + lift, act);
      if (!r) continue;
      if (r.goal) return { ok: true, sims, best };
      if (r.g && !r.g.kind?.startsWith?.('mover')) visit(r.g, r.x);
      else if (r.g) { // landed on a sampled mover: stand on it like a surface
        visit(r.g, r.x);
      }
      }
    }
  }
  return { ok: false, sims, best, bestAt };
}
