// Level data + themes. Level 1 is hand-built; 2-10 are generated (seeded, always the same),
// each with its own mix of mechanics so the themes play differently.
// Solids: [x, y, w, h, kind?]  kind: 'oneway' | 'invisible' | 'spring'
// Movers: [x, y, w, h, axis, range, speed]   Enemies: ['walker', x, y, minX, maxX] | ['flyer', x, y]

// deco: which KayKit props appear, a tint for them, and flower colour (null = none)
export const THEMES = {
  meadow: { label: 'Meadow',  bg: 0x66d23e, fog: 0xa8dcf5, sky: 0xffffff, grass: 0x4fd41a, drip: 0x3cb814, dirt: 0xd98a4a, under: 0xb8693a, sun: 0xfff1d6, sunI: 1.45, hemiS: 0xbfe3ff, hemiG: 0x5a8a2a, hemiI: 0.75,
    trees: 'green', bushes: true, grassTufts: true, rocks: true, flower: 0xffffff },
  autumn: { label: 'Autumn', skyImg: 'sky-autumn.webp',  bg: 0xd98a3a, fog: 0xf3c99a, sky: 0xffa860, grass: 0xe8902a, drip: 0xc8661c, dirt: 0x9a5a34, under: 0x7a4428, sun: 0xffd9a8, sunI: 1.4, hemiS: 0xffe0b8, hemiG: 0x804020, hemiI: 0.7,
    trees: 'mixed', bushes: true, grassTufts: true, rocks: true, flower: 0xffd040, tint: 0xffa860 },
  desert: { label: 'Desert', skyImg: 'sky-desert.webp',  bg: 0xe8c27a, fog: 0xf5ddb0, sky: 0xffc080, grass: 0xf0cf78, drip: 0xd9b056, dirt: 0xc9773e, under: 0xa85a30, sun: 0xfff0c8, sunI: 1.6, hemiS: 0xfff0d0, hemiG: 0xa07040, hemiI: 0.7,
    trees: 'bare', bushes: false, grassTufts: false, rocks: true, flower: null, tint: 0xffd8a8 },
  beach:  { label: 'Beach', skyImg: 'sky-jungle.webp',   bg: 0x5cc8e8, fog: 0xbfe8f5, sky: 0xe8fbff, grass: 0xf6e3a8, drip: 0xe6cc86, dirt: 0xe8b878, under: 0xc89858, sun: 0xfff6e0, sunI: 1.5, hemiS: 0xc8f0ff, hemiG: 0xc0a070, hemiI: 0.8,
    trees: 'green', bushes: true, grassTufts: true, rocks: true, flower: 0xff8ab0, hazard: 'water' },
  swamp:  { label: 'Swamp', skyImg: 'sky-jungle.webp',   bg: 0x3e5a34, fog: 0x7a9a6a, sky: 0x88b070, grass: 0x7a9a2a, drip: 0x56751a, dirt: 0x5a4a30, under: 0x3a3020, sun: 0xe0f0c0, sunI: 1.1, hemiS: 0xa0c090, hemiG: 0x303820, hemiI: 0.7,
    trees: 'mixed', bushes: true, grassTufts: true, rocks: true, flower: null, tint: 0xa8b880, hazard: 'bog' },
  snow:   { label: 'Snow', skyImg: 'sky-snow.webp',    bg: 0xdbeaf5, fog: 0xe6f0fa, sky: 0xd0e8ff, grass: 0xf4f8ff, drip: 0xd6e6f5, dirt: 0x7d8fa8, under: 0x5f6f88, sun: 0xf0f6ff, sunI: 1.3, hemiS: 0xe0f0ff, hemiG: 0x8090a8, hemiI: 0.85,
    trees: 'bare', bushes: true, grassTufts: false, rocks: true, flower: null, tint: 0xe6f2ff },
  candy:  { label: 'Candy', skyImg: 'sky-candy.webp',   bg: 0xffc6e6, fog: 0xffe0f0, sky: 0xffa8dc, grass: 0xff8ac8, drip: 0xff62b0, dirt: 0xfff0e0, under: 0xe8c0a8, sun: 0xfff0f8, sunI: 1.4, hemiS: 0xffe0f0, hemiG: 0xc08aa0, hemiI: 0.8,
    trees: 'green', bushes: true, grassTufts: false, rocks: false, flower: 0xff62b0, tint: 0xffb8e0 },
  night:  { label: 'Night', skyImg: 'sky-night.webp',   bg: 0x1c2448, fog: 0x27305a, sky: 0x3040a0, grass: 0x3a9a5a, drip: 0x2c7a48, dirt: 0x6a4a5a, under: 0x4a3448, sun: 0x9fb4ff, sunI: 0.9, hemiS: 0x6070c0, hemiG: 0x202040, hemiI: 0.65,
    trees: 'green', bushes: true, grassTufts: true, rocks: true, flower: 0xbfd0ff, tint: 0x8898d8 },
  clouds: { label: 'Sky',     bg: 0xbfe2ff, fog: 0xd8edff, sky: 0xffffff, haze: 0.1, grass: 0xffffff, drip: 0xe8f2ff, dirt: 0xd8e6f5, under: 0xb8cce0, sun: 0xffffff, sunI: 1.4, hemiS: 0xe0f4ff, hemiG: 0x9ab0d0, hemiI: 0.85,
    trees: 'none', bushes: false, grassTufts: false, rocks: false, flower: 0xfff4a0 },
  lava:   { label: 'Volcano', skyImg: 'sky-lava.webp', bg: 0x3a1410, fog: 0x6a2410, sky: 0xff4a1c, grass: 0x3a3236, drip: 0xff6a1a, dripGlow: 0xd03a00, dirt: 0x5a2a22, under: 0x3a1a16, underGlow: 0x401000, sun: 0xffb080, sunI: 1.2, hemiS: 0xff9070, hemiG: 0x401010, hemiI: 0.7,
    trees: 'bare', bushes: false, grassTufts: false, rocks: true, flower: null, tint: 0x5a4446, hazard: 'lava' },
};

const level1 = {
  solids: [
    [-10, -2, 30, 2], [24, -2, 14, 2], [42, -2, 22, 2], [70, -2, 44, 2],
    [-12, -2, 2, 30, 'invisible'], [114, -2, 2, 40, 'invisible'],
    [6, 2, 4, 1, 'oneway'], [12, 4, 4, 1, 'oneway'], [18, 6.5, 5, 1],
    [28, 0, 2, 7], [34, 0, 2, 9], [31.3, 0, 1.6, 4], // step block: climb out of the gap without wall jumps
    [36, 9, 6, 1],
    [48, 0, 3, 3], [54, 0, 3, 5],
    // staircase up to the goal plateau (each step +2)
    [96, 0, 3, 2], [99, 0, 3, 4], [102, 0, 3, 6], [105, 0, 9, 8], // goal plateau, top at 8
  ],
  movers: [[64, 2, 4, 0.6, 'x', 4, 1.2], [80, 1, 3, 0.6, 'y', 4, 1.0], [88, 5, 3, 0.6, 'x', 3, 1.6]],
  checkpoints: [[0, 0], [72, 0]],
  goal: [110, 8],
  coins: [[4.5, 1], [8, 4], [20.5, 8.5], [32, 4], [39, 11], [49.5, 4], [55.5, 6], [66, 4], [81.5, 4], [89.5, 7], [100.5, 6], [106, 10]],
  enemies: [['walker', 14, 0, 10, 19], ['walker', 60, 0, 57.2, 63.5], ['walker', 90, 0, 84, 96], ['shooter', 76, 0]],
  boxes: [[2.5, 3.3, 'double'], [44.5, 3.3, 'speed'], [74, 3.3, 'magnet'], [92, 3.3, 'star'], [26, 3.3, 'shield']],
};

// connector weights + terrain style per theme
// Each theme introduces its own hazard mechanic (crumble pads, blink blocks, spikes, fire jets, ice),
// first in a safe spot, then more often and in combination as the level goes on.
const STYLES = {
  autumn: { conn: { gap: 5, moverX: 2, pads: 2, crumble: 2 }, hills: 0.5, feature: { block: 3, ledge: 3 } },
  desert: { conn: { gap: 6, moverX: 1, crumble: 2 }, hills: 0.7, feature: { stairs: 4, block: 2, spikes: 3 }, gapMul: 0.9 },
  beach:  { conn: { gap: 3, moverX: 3, pads: 2, crumble: 2 }, hills: 0.2, feature: { ledge: 3, block: 1 } },
  swamp:  { conn: { pads: 4, gap: 2, moverX: 1, crumble: 3 }, hills: 0.3, feature: { ledge: 2, block: 1, spikes: 1 } },
  snow:   { conn: { gap: 3, lift: 3, moverX: 1 }, hills: 0.8, feature: { block: 3, stairs: 2, spikes: 2 }, ice: true },
  candy:  { conn: { spring: 4, gap: 3, pads: 1, blink: 3 }, hills: 0.6, feature: { ledge: 3, spring: 2 } },
  night:  { conn: { moverX: 3, lift: 2, gap: 2, blink: 3 }, hills: 0.5, feature: { ledge: 2, block: 2, spikes: 2 } },
  clouds: { conn: { gap: 3, moverX: 2, spring: 2, blink: 2, crumble: 2 }, hills: 1, feature: { ledge: 2 }, islands: true },
  lava:   { conn: { moverX: 3, gap: 2, lift: 2, crumble: 2, blink: 1 }, hills: 0.6, feature: { block: 1, fire: 4, spikes: 2 }, gapMul: 1.1 },
};
const TRAPS = new Set(['crumble', 'blink', 'spikes', 'fire']);

function generate(n, style) {
  let s = n * 7919 + 13;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const weighted = obj => { const e = Object.entries(obj), t = e.reduce((a, [, w]) => a + w, 0); let v = r() * t; for (const [k, w] of e) if ((v -= w) < 0) return k; return e[0][0]; };
  const diff = Math.min(1, 0.15 + n * 0.11); // harder curve
  const solids = [[-10, -2, 20, 2], [-12, -2, 2, 40, 'invisible']], movers = [], enemies = [], checkpoints = [[0, 0]];
  const coins = [[5, 1]];
  let x = 10, top = 0, enemyCount = 0;
  const sections = 10 + Math.floor(n / 2);
  const boxes = [], spikes = [], fires = [], ice = !!style.ice;
  const spd = 1 + diff * 0.8; // movers get faster in later levels
  const introduced = new Set(); let sinceCp = 0, shooters = 0;
  // Introduce -> teach -> challenge: a trap mechanic is rare early in the level and common late,
  // and its very first appearance is built over a safe floor.
  const allowTrap = (k, kind) => k >= 2 && r() < 0.3 + (k / sections) * 0.7 + diff * 0.2;

  for (let k = 0; k < sections; k++) {
    // terrain height of the next section (steps up/down keep it lively)
    let next = top;
    if (r() < style.hills) next = Math.max(style.islands ? -1 : 0, Math.min(4, top + [-2, -1, 1, 1, 2][Math.floor(r() * 5)]));
    let conn = k === 0 ? 'gap' : weighted(style.conn);
    if (TRAPS.has(conn) && !allowTrap(k, conn)) conn = 'gap';
    if (conn === 'crumble' || conn === 'blink') {
      const lo = Math.min(top, next), count = conn === 'blink' ? 3 + Math.floor(diff * 2) : 2 + Math.floor(r() * 2);
      const pw = conn === 'blink' ? 2 : Math.max(1.6, 2.4 - diff * 0.6), step = pw + 1.4;
      const len = 1.2 + count * step;
      if (!introduced.has(conn)) { // first time: a floor underneath, so a mistake only costs a climb
        introduced.add(conn);
        const f = Math.max(-0.2, lo - 2); // stays above the liquid line
        solids.push([x, -2, len, f + 2]);
      }
      for (let i = 0; i < count; i++) {
        const py = lo + 0.3 + (conn === 'blink' ? i * 0.5 : Math.sin(i * 1.7 + n) * 0.5);
        solids.push(conn === 'blink' ? [x + 1.2 + i * step, py, pw, 0.7, 'blink', i % 2] : [x + 1.2 + i * step, py, pw, 0.6, 'crumble']);
        if (i % 2) coins.push([x + 1.2 + i * step + pw / 2, py + 1.8]);
      }
      x += len + 0.6;
      if (conn === 'blink') next = Math.min(next, lo + count * 0.5 + 1.2);
      conn = 'trapDone';
    }
    // later levels swap some plain gaps for a two-platform moving crossing
    if (k > 1 && conn === 'gap' && r() < 0.1 + diff * 0.4) conn = 'double';
    if (conn === 'double') {
      const lo = Math.min(top, next);
      movers.push([x + 1.2, lo - 0.3, 2.6, 0.6, 'y', 1.2, 1.2 + r() * 0.4]);
      movers.push([x + 6, lo + 0.3, 2.6, 0.6, 'x', 1.2, 1.1 + r() * 0.5]);
      coins.push([x + 7.3, lo + 2.2]);
      x += 10;
      next = Math.min(next, lo + 1);
    }
    const low = Math.min(top, next);
    if (conn === 'double' || conn === 'trapDone') { /* built above */ } else if (conn === 'moverX') {
      const gap = 7 + r() * 2;
      movers.push([x + gap / 2 - 1.5, low - 0.4, 3, 0.6, 'x', gap / 2 - 2, (1 + r() * 0.5) * spd]);
      coins.push([x + gap / 2, low + 1.6]);
      x += gap;
    } else if (conn === 'lift') { // elevator up to a higher section
      next = Math.min(5, top + 2 + Math.floor(r() * 2));
      movers.push([x + 0.7, top + 0.6, 3, 0.6, 'y', 1.8, 1.1]);
      coins.push([x + 2.2, top + 3], [x + 2.2, top + 4.2]);
      x += 4.4;
    } else if (conn === 'pads') { // chain of small floating one-way pads
      const count = 2 + Math.floor(r() * 2);
      for (let i = 0; i < count; i++) {
        const py = low + 0.2 + Math.sin(i * 2 + n) * 0.8;
        solids.push([x + 1.4 + i * 3.1, py, 1.8, 0.6, 'oneway']);
        coins.push([x + 2.3 + i * 3.1, py + 1.6]);
      }
      x += 1.4 + count * 3.1 + 0.8;
    } else if (conn === 'spring') { // bounce pad launches over a wide gap
      solids.push([x - 2.2, top, 1.3, 0.45, 'spring']);
      const gap = 5.5 + r() * 1.5;
      coins.push([x + gap * 0.3, top + 5], [x + gap * 0.5, top + 5.8], [x + gap * 0.7, top + 5]);
      x += gap;
    } else { // jumpable gap (shorter when climbing)
      const prog = k / sections; // gaps widen as the level goes on
      const gap = (next > top ? 2 + r() : 2 + r() * (1.4 + diff * 2.0 * (0.55 + 0.45 * prog))) * (style.gapMul || 1);
      const yb = Math.max(top, next); // coins trace the jump arc: they show where to go
      if (k % 3 === 0) coins.push([x + gap * 0.2, yb + 1.7], [x + gap * 0.5, yb + 2.5], [x + gap * 0.8, yb + 1.7]);
      else coins.push([x + gap / 2, yb + 2.4]);
      if (k > 1 && enemyCount < 3 + Math.round(diff * 2) && r() < diff * 0.3) { enemies.push(['flyer', x + gap / 2, Math.max(top, next) + 3]); enemyCount++; }
      x += gap;
    }

    // sections get narrower in later levels
    const w = style.islands ? Math.max(3, Math.round((4 + r() * 4) * (1 - diff * 0.25)))
      : Math.max(k > 0 && k % 3 === 2 ? 10 : 6, Math.round((7 + r() * 7) * (1 - diff * 0.25)));
    const sec = style.islands ? [x, next - 1, w, 1] : [x, -2, w, 2 + next];
    if (ice && k > 1) sec.push('ice'); // first sections stay grippy so you learn the level first
    solids.push(sec);
    let f = w >= 6 ? weighted(style.feature) : 'none';
    if (TRAPS.has(f) && !allowTrap(k, f)) f = 'none';
    if (!style.islands && k > 0 && k % 3 === 2 && ['block', 'stairs', 'spring', 'ledge'].includes(f)) f = 'none'; // island-route section
    let blocked = false;
    if (f === 'spikes') { // a strip of spikes to hop over; a coin arcs above it as the hint
      // keep the landing (x..x+2.5, checkpoint spot) and the far edge clear
      const sw = Math.min(3, 1.2 + r() * (1 + diff * 1.5), w - 3.5), sx = x + Math.max(2.5, (w - sw) / 2);
      if (sw >= 1) { spikes.push([sx, next, sw]); coins.push([sx + sw / 2, next + 2.6]); blocked = 'trap'; }
    } else if (f === 'fire') { // flame jet that fires on a timer
      fires.push([x + Math.max(3, w / 2), next, r() * 3]); blocked = 'trap';
    } else if (f === 'block') {
      const bw = 2 + Math.floor(r() * 2), bh = 1.5 + Math.round(r() * 3) * 0.5, bx = x + 2 + r() * (w - bw - 3);
      solids.push([bx, next, bw, bh]); coins.push([bx + bw / 2, next + bh + 1]); blocked = true;
    } else if (f === 'stairs') {
      const sx = x + 1.5;
      for (let i = 0; i < 3; i++) solids.push([sx + i * 1.6, next, 1.6, 1 + i]);
      coins.push([sx + 4.0, next + 5]); blocked = true;
    } else if (f === 'ledge') {
      const oy = next + 2.5 + r(), ox = x + 1 + r() * (w - 4);
      solids.push([ox, oy, 3, 0.8, 'oneway']); coins.push([ox + 1, oy + 1.8], [ox + 2, oy + 1.8]);
    } else if (f === 'spring') {
      solids.push([x + w / 2, next, 1.3, 0.45, 'spring']); coins.push([x + w / 2 + 0.6, next + 6.5]); blocked = true;
    }
    // checkpoint decided before enemies: the section you respawn on is always calm
    const cpEvery = diff > 0.6 ? 6 : 5; // fewer checkpoints in hard levels
    sinceCp++;
    const lastCp = checkpoints[checkpoints.length - 1][0];
    const cpHere = (sinceCp >= cpEvery || x - lastCp > 90) && (blocked !== 'trap' || x - lastCp > 110) && w >= 6 && k < sections - 1;
    if (cpHere) { checkpoints.push([x + 1.2, next]); sinceCp = 0; }
    if (!blocked && !cpHere && w >= 7 && k > 0 && enemyCount < 3 + Math.round(diff * 3) && r() < 0.2 + diff * 0.45) {
      enemies.push(['walker', x + w / 2, next, x + 1, x + w - 1]); enemyCount++;
    }
    if (blocked !== true && blocked !== 'trap' && !cpHere && w >= 7 && k > 1 && shooters < 3 && r() < 0.35 + diff * 0.3) { shooters++;
      enemies.push(['shooter', x + w - 1.6, next]); // guards the far end of the section
    }
    if (!blocked && w >= 8 && k % 4 === 2) for (let i = -1; i <= 1; i++) coins.push([x + w / 2 + i * 0.9, next + 1]); // short row on open ground
    // upper route: a step ledge, then a chain of floating islands above the ground route, with coins
    let upper = false;
    if (!style.islands && w >= 7 && k > 0 && k % 3 === 2 && blocked !== true && f !== 'ledge') {
      upper = true;
      solids.push([x + 0.8, next + 2.6, 2.4, 0.6, 'oneway']);
      for (let ix = x + 3.6; ix + 2.4 <= x + w + 1.5; ix += 3.6) {
        solids.push([ix, next + 5.2, 2.4, 0.7, 'oneway']); coins.push([ix + 0.8, next + 6.6], [ix + 1.6, next + 6.6]);
      }
    }
    if (blocked === 'trap' || upper) { /* no gift box on a trap or island section */ }
    else if (k % 3 === 1 && !style.islands) boxes.push([x + w * 0.6, next + 3.3]);
    else if (k % 3 === 1) boxes.push([x + w / 2, next + 3.3]);
    x += w; top = next;
  }
  // finale: a raised goal plateau, invisible boundary beyond it
  // the end reads as a summit: a short climb up to a raised goal plateau
  let goal;
  if (style.islands) {
    solids.push([x + 2.5, top + 1.5, 2.4, 1], [x + 6, top + 3, 2.4, 1], [x + 9.5, top + 4.5, 8, 1]);
    solids.push([x + 17.5, -2, 2, 40, 'invisible']);
    coins.push([x + 1.25, top + 2.6], [x + 4.8, top + 4.4], [x + 8.3, top + 5.9]);
    goal = [x + 14, top + 5.5];
  } else {
    solids.push([x + 2.5, -2, 2.4, 3.5 + top], [x + 4.9, -2, 2.4, 5 + top], [x + 7.3, -2, 9, 6.5 + top]);
    solids.push([x + 16.3, -2, 2, 40, 'invisible']);
    coins.push([x + 1.25, top + 2.6], [x + 3.7, top + 3.6], [x + 6.1, top + 5.1], [x + 8.5, top + 6.6]);
    goal = [x + 12.5, top + 4.5];
  }
  // keep coins sparse: every other one, so each feels like a small reward
  return { solids, movers, checkpoints, coins, enemies, boxes, spikes, fires, goal };
}

const ORDER = [
  ['Green Hills', 'meadow'], ['Leafy Lane', 'autumn'], ['Dune Dash', 'desert'], ['Sunny Shore', 'beach'], ['Bog Hop', 'swamp'],
  ['Frost Peaks', 'snow'], ['Sugar Rush', 'candy'], ['Moonlit Run', 'night'], ['Cloud Climb', 'clouds'], ['Magma Core', 'lava'],
];
// Cleanup pass: nothing may spawn inside anything else.
function sanitize(lv) {
  const box = ([x, y, w, h, k, p]) => ({ x, y, w, h, k, p });
  const hit = (a, b, pad = 0) => a.x < b.x + b.w + pad && a.x + a.w > b.x - pad && a.y < b.y + b.h + pad && a.y + a.h > b.y - pad;
  let solids = lv.solids.map(box);
  const real = () => solids.filter(s => s.k !== 'invisible');
  // movers sweep their whole range
  const moverZones = lv.movers.map(([x, y, w, h, axis, range]) => axis === 'x'
    ? { x: x - range, y, w: w + range * 2, h } : { x, y: y - range, w, h: h + range * 2 });
  // drop springs / ledges / blocks that intersect another solid or a mover's path
  solids = solids.filter((s, i) => {
    if (s.k === 'invisible' || s.y <= -1.9) return true;
    const others = solids.filter((o, j) => j !== i && o.k !== 'invisible');
    const pad = s.k === 'oneway' ? 0.3 : 0;
    return !others.some(o => hit(s, o, pad)) && !moverZones.some(z => hit(s, z, 0.2));
  });
  // coins: lift out of any solid, and out of a mover path's body
  const coins = lv.coins.map(([cx, cy]) => {
    for (let n = 0; n < 8; n++) {
      const c = { x: cx - 0.35, y: cy - 0.35, w: 0.7, h: 0.7 };
      const s = real().find(o => hit(c, o));
      if (!s) break;
      cy = s.y + s.h + 1;
    }
    return [cx, cy];
  });
  // checkpoints: slide along until the flag pole has clear air
  const checkpoints = lv.checkpoints.map(([x, y]) => {
    for (let n = 0; n < 24; n++) {
      const f = { x, y: y + 0.05, w: 1.2, h: 2.2 };
      if (!real().some(o => hit(f, o))) break;
      x += 0.5;
    }
    return [x, y];
  });
  // walkers: clip patrol so they never walk into a block
  const enemies = lv.enemies.map(e => {
    if (e[0] !== 'walker') return e;
    let [, x, y, a, b] = e;
    for (const o of real()) {
      if (o.y >= y + 0.9 || o.y + o.h <= y + 0.05) continue;
      if (o.x + o.w <= x) a = Math.max(a, o.x + o.w + 0.6);
      else if (o.x >= x) b = Math.min(b, o.x - 0.6);
    }
    return b - a < 1.5 ? null : ['walker', THREE_clamp(x, a, b), y, a, b];
  }).filter(Boolean);
  // power-up boxes: drop any that would sit inside a solid or a mover's path
  const boxes = (lv.boxes || []).filter(([bx, by]) => {
    const c = { x: bx - 0.5, y: by - 0.5, w: 1, h: 1 };
    return !real().some(o => hit(c, o, 0.3)) && !moverZones.some(z => hit(c, z, 0.3));
  });
  return { ...lv, boxes, solids: solids.map(s => [s.x, s.y, s.w, s.h, s.k, s.p].filter(v => v !== undefined)), coins, checkpoints, enemies };
}
const THREE_clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const LEVELS = ORDER.map(([name, t], i) => ({ name, theme: THEMES[t], ...sanitize(i === 0 ? level1 : generate(i + 1, STYLES[t])) }));
