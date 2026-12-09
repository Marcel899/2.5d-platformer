// Level data + themes. Level 1 is hand-built; 2-10 are generated (seeded, always the same),
// each with its own mix of mechanics so the themes play differently.
// Solids: [x, y, w, h, kind?]  kind: 'oneway' | 'invisible' | 'spring'
// Movers: [x, y, w, h, axis, range, speed]   Enemies: ['walker', x, y, minX, maxX] | ['flyer', x, y]

// deco: which KayKit props appear, a tint for them, and flower colour (null = none)
export const THEMES = {
  meadow: { label: 'Meadow', skyImg: 'sky-mush1.webp', skyImg2: 'sky-mush2.webp', skyK: 0.6, bg: 0x66d23e, fog: 0xa8dcf5, sky: 0xffffff, grass: 0x4fd41a, drip: 0x3cb814, dirt: 0xd98a4a, under: 0xb8693a, sun: 0xfff1d6, sunI: 1.45, hemiS: 0xbfe3ff, hemiG: 0x5a8a2a, hemiI: 0.75,
    trees: 'green', bushes: true, grassTufts: true, rocks: true, flower: 0xffffff },
  autumn: { label: 'Autumn', skyImg: 'sky-autumn.webp',  bg: 0xd98a3a, fog: 0xf3c99a, sky: 0xffa860, grass: 0xe8902a, drip: 0xc8661c, dirt: 0x9a5a34, under: 0x7a4428, sun: 0xffd9a8, sunI: 1.4, hemiS: 0xffe0b8, hemiG: 0x804020, hemiI: 0.7,
    trees: 'mixed', bushes: true, grassTufts: true, rocks: true, flower: 0xffd040, tint: 0xffa860 },
  desert: { label: 'Desert', skyImg: 'sky-desert.webp',  bg: 0xe8c27a, fog: 0xf5ddb0, sky: 0xffc080, grass: 0xf0cf78, drip: 0xd9b056, dirt: 0xc9773e, under: 0xa85a30, sun: 0xfff0c8, sunI: 1.6, hemiS: 0xfff0d0, hemiG: 0xa07040, hemiI: 0.7,
    trees: 'bare', bushes: false, grassTufts: false, rocks: true, flower: null, tint: 0xffd8a8 },
  beach:  { label: 'Beach', skyImg: 'sky-jungle.webp',   bg: 0x5cc8e8, fog: 0xbfe8f5, sky: 0xe8fbff, grass: 0xf6e3a8, drip: 0xe6cc86, dirt: 0xe8b878, under: 0xc89858, sun: 0xfff6e0, sunI: 1.5, hemiS: 0xc8f0ff, hemiG: 0xc0a070, hemiI: 0.8,
    trees: 'green', bushes: true, grassTufts: true, rocks: true, flower: 0xff8ab0, hazard: 'water' },
  swamp:  { label: 'Swamp', skyImg: 'sky-swamp4k.webp', skyImg2: 'sky-swamp4k-2.webp', skyK: 0.58, bg: 0x1e5a5a, fog: 0x3a8a80, sky: 0x88b070, grass: 0x7a9a2a, drip: 0x56751a, dirt: 0x5a4a30, under: 0x3a3020, sun: 0xe0f0c0, sunI: 1.1, hemiS: 0xa0c090, hemiG: 0x303820, hemiI: 0.7,
    trees: 'mixed', bushes: true, grassTufts: true, rocks: true, flower: null, tint: 0xa8b880, hazard: 'bog' },
  snow:   { label: 'Snow', skyImg: 'sky-snow.webp',    bg: 0xdbeaf5, fog: 0xe6f0fa, sky: 0xd0e8ff, grass: 0xf4f8ff, drip: 0xd6e6f5, dirt: 0x7d8fa8, under: 0x5f6f88, sun: 0xf0f6ff, sunI: 1.3, hemiS: 0xe0f0ff, hemiG: 0x8090a8, hemiI: 0.85,
    trees: 'bare', bushes: true, grassTufts: false, rocks: true, flower: null, tint: 0xe6f2ff },
  candy:  { label: 'Candy', skyImg: 'sky-candy.webp',   bg: 0xffc6e6, fog: 0xffe0f0, sky: 0xffa8dc, grass: 0xff8ac8, drip: 0xff62b0, dirt: 0xfff0e0, under: 0xe8c0a8, sun: 0xfff0f8, sunI: 1.4, hemiS: 0xffe0f0, hemiG: 0xc08aa0, hemiI: 0.8,
    trees: 'green', bushes: true, grassTufts: false, rocks: false, flower: 0xff62b0, tint: 0xffb8e0 },
  night:  { label: 'Night', skyImg: 'sky-night.webp',   bg: 0x1c2448, fog: 0x27305a, sky: 0x3040a0, grass: 0x3a9a5a, drip: 0x2c7a48, dirt: 0x6a4a5a, under: 0x4a3448, sun: 0x9fb4ff, sunI: 0.9, hemiS: 0x6070c0, hemiG: 0x202040, hemiI: 0.65,
    trees: 'green', bushes: true, grassTufts: true, rocks: true, flower: 0xbfd0ff, tint: 0x8898d8 },
  clouds: { label: 'Sky', skyImg: 'sky-clouds4k.webp', skyK: 0.6, bg: 0xbfe2ff, fog: 0xb8d8ff, sky: 0xffffff, grass: 0xffffff, drip: 0xe8f2ff, dirt: 0xd8e6f5, under: 0xb8cce0, sun: 0xffffff, sunI: 1.4, hemiS: 0xe0f4ff, hemiG: 0x9ab0d0, hemiI: 0.85,
    trees: 'none', bushes: false, grassTufts: false, rocks: false, flower: 0xfff4a0 },
  lava:   { label: 'Volcano', skyImg: 'sky-lava.webp', bg: 0x3a1410, fog: 0x6a2410, sky: 0xff4a1c, grass: 0x3a3236, drip: 0xff6a1a, dripGlow: 0xd03a00, dirt: 0x5a2a22, under: 0x3a1a16, underGlow: 0x401000, sun: 0xffb080, sunI: 1.2, hemiS: 0xff9070, hemiG: 0x401010, hemiI: 0.7,
    trees: 'bare', bushes: false, grassTufts: false, rocks: true, flower: null, tint: 0x5a4446, hazard: 'lava' },
  blossom: { label: 'Blossom', skyImg: 'sky-blossom.webp', skyK: 0.7, bg: 0xb8a8f0, fog: 0xe8d8ff, sky: 0xffffff, grass: 0x8ac86a, drip: 0x6aa84a, dirt: 0xc89a7a, under: 0x9a7068, sun: 0xfff0f8, sunI: 1.4, hemiS: 0xffe0f4, hemiG: 0x806a8a, hemiI: 0.8,
    trees: 'green', bushes: true, grassTufts: true, rocks: true, flower: 0xffb0d0, tint: 0xffd0e8 },
  void:   { label: 'Void', skyImg: 'sky-void.webp', skyImg2: 'sky-void2.webp', skyK: 0.7, bg: 0x1a0a30, fog: 0x2a1450, sky: 0x8040ff, grass: 0xb08af0, drip: 0xc88aff, dripGlow: 0x8a40e0, dirt: 0x6a5498, under: 0x24183a, underGlow: 0x30104a, sun: 0xd0b0ff, sunI: 1.1, hemiS: 0xa080ff, hemiG: 0x200a40, hemiI: 0.75,
    trees: 'none', bushes: false, grassTufts: false, rocks: true, flower: null, tint: 0x8a70c0 },
  grave:  { label: 'Graveyard', skyImg: 'sky-grave4k.webp', skyImg2: 'sky-grave2.webp', skyK: 0.5, bg: 0x1a1440, fog: 0x2a2060, sky: 0x5040c0, grass: 0x4a6a7a, drip: 0x3a5a6a, dirt: 0x4a3e66, under: 0x2a2244, sun: 0xb0a8ff, sunI: 0.95, hemiS: 0x7060d0, hemiG: 0x201840, hemiI: 0.7,
    trees: 'none', bushes: false, grassTufts: true, rocks: true, flower: null, tint: 0x8a80c8 },
  ruins:  { label: 'Ruins', skyImg: 'sky-ruins4k.webp', skyK: 0.55, bg: 0x5a60d0, fog: 0x8a90e8, sky: 0xffffff, grass: 0x4aa88a, drip: 0x3a8a7a, dirt: 0x7a6ab0, under: 0x5a4a90, sun: 0xe8e0ff, sunI: 1.3, hemiS: 0xc0c8ff, hemiG: 0x40306a, hemiI: 0.8,
    trees: 'none', bushes: true, grassTufts: true, rocks: true, flower: 0xc080ff, tint: 0xa8a0e0 },
  reef:   { label: 'Reef', underwater: true, skyImg: 'sky-reef.webp', skyK: 0.6, bg: 0x0a4a6a, fog: 0x0e5a7a, sky: 0x40b0d0, grass: 0x3aa890, drip: 0x2a8a78, dirt: 0xc8b088, under: 0x5a6a6a, sun: 0xc0f0ff, sunI: 1.2, hemiS: 0x80e0ff, hemiG: 0x0a3050, hemiI: 0.85,
    trees: 'none', bushes: false, grassTufts: false, rocks: true, flower: null, tint: 0x8ad0d0 },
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
  enemies: [['walker', 14, 0, 10, 19], ['shooter', 76, 0]],
  boxes: [[2.5, 3.3, 'double'], [44.5, 3.3, 'speed'], [74, 3.3, 'magnet'], [92, 3.3, 'star'], [26, 3.3, 'shield']],
};

// Each theme draws from its own deck of challenge set-pieces, so levels play differently.
// A level is: rest ground -> challenge -> rest ground -> challenge ... -> summit finale.
// Challenges test platforming (precise gaps, wall jumps, timing), not enemy spam.
// Every crumbling / blinking tile hangs over a pit (void or liquid), so a slip costs something.
const STYLES = {
  autumn: { foes: 'autumn', deck: { upper: 2, pillars: 3, mover: 2, crumble: 2, chimney: 1, spikes: 2 } },
  desert: { foes: 'desert', deck: { upper: 2, pillars: 2, spikes: 3, chimney: 2, crumble: 2, dash: 1 }, stone: true },
  beach:  { foes: 'beach', deck: { upper: 2, mover: 3, pillars: 2, crumble: 2, spring: 2 } },
  swamp:  { foes: 'swamp', deck: { upper: 2, crumble: 3, pillars: 2, mover: 2, lift: 2, spikes: 1 } },
  snow:   { foes: 'snow', deck: { upper: 2, chimney: 2, lift: 1, pillars: 2, spikes: 2, crumble: 2, mover: 2, spring: 1, dash: 1 }, stone: true, ice: true },
  candy:  { foes: 'candy', deck: { upper: 2, spring: 3, blink: 3, pillars: 1, chimney: 2 } },
  night:  { foes: 'night', deck: { upper: 2, blink: 2, mover: 3, lift: 2, chimney: 2, dash: 1 }, stone: true },
  clouds: { foes: 'clouds', deck: { pillars: 2, mover: 2, crumble: 2, blink: 2, spring: 1, dash: 1 }, islands: true },
  blossom: { foes: 'blossom', deck: { upper: 2, pillars: 2, chimney: 2, mover: 2, crumble: 2, blink: 1, spring: 2, lift: 1, dash: 1 }, stone: true, hard: 1.1 },
  grave:  { foes: 'grave', deck: { chimney: 2, crumble: 3, blink: 2, spikes: 2, mover: 2, upper: 2, lift: 1, pillars: 2, dash: 1 }, stone: true, hard: 1.4 },
  ruins:  { foes: 'ruins', deck: { portal: 2, orbit: 2, pillars: 2, mover: 2, crumble: 2, blink: 2, spring: 2, spinner: 1, dash: 1 }, islands: true, hard: 1.45 },
  reef:   { foes: 'reef', deck: { vent: 3, current: 3, pillars: 2, mover: 2, crumble: 2, upper: 1, spikes: 1 }, stone: true, hard: 1.35 },
  void:   { foes: 'void', deck: { orbit: 3, spinner: 3, portal: 3, blink: 1, crumble: 1 }, islands: true, hard: 1.3 },
  lava:   { foes: 'lava', deck: { upper: 2, fire: 3, mover: 2, crumble: 2, lift: 1, chimney: 2, dash: 1 }, stone: true },
};
// each world's enemy roster: ground patrollers and flyers
const FOES = {
  autumn: { ground: ['walker', 'slime'], air: ['crow'] },
  desert: { ground: ['golem', 'walker'], air: ['crow'] },
  beach:  { ground: ['slime'], air: ['jelly'] },
  swamp:  { ground: ['slime', 'walker'], air: ['bat'] },
  snow:   { ground: ['golem'], air: ['crow', 'ghost'] },
  candy:  { ground: ['slime'], air: ['bat', 'ghost'] },
  night:  { ground: ['golem', 'walker'], air: ['ghost', 'bat'] },
  clouds: { ground: ['slime'], air: ['crow'] },
  lava:   { ground: ['golem'], air: ['bat'] },
  blossom:{ ground: ['walker', 'slime'], air: ['crow'] },
  void:   { ground: ['slime', 'golem'], air: ['jelly', 'ghost'] },
  reef:   { ground: ['slime'], air: ['puffer', 'puffer', 'jelly'] },
  grave:  { ground: ['golem', 'walker'], air: ['ghost', 'ghost', 'bat'] },
  ruins:  { ground: ['golem', 'slime'], air: ['crow', 'ghost'] },
};// how demanding each set-piece is to introduce: easy ones may open a level, hard ones wait
const EASY = new Set(['vent', 'orbit', 'spinner', 'portal', 'upper', 'pillars', 'mover', 'spring', 'lift', 'spikes']);

function generate(n, style) {
  let s = n * 7919 + 13;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pick = (a, b) => a + r() * (b - a);
  const diff = Math.min(1, 0.15 + n * 0.11);
  const solids = [[-12, -2, 2, 40, 'invisible']], movers = [], enemies = [], checkpoints = [[0, 0]];
  const coins = [], boxes = [], spikes = [], fires = [], orbs = [], portals = [], zones = [];
  const isl = !!style.islands;
  let x = -10, top = 0, enemyCount = 0, airCount = 0, shooters = 0, k = 0;
  const ground = (gx, w, y, ice = false) => {
    const sec = isl ? [gx, y - 1, w, 1] : [gx, -2, w, y + 2];
    if (ice) sec.push('ice');
    solids.push(sec);
  };
  const arc = (x0, x1, y, h = 1.6) => { // coins tracing a jump between two points
    coins.push([x0 + (x1 - x0) * 0.25, y + h], [x0 + (x1 - x0) * 0.5, y + h + 0.7], [x0 + (x1 - x0) * 0.75, y + h]);
  };

  // ---- challenge set-pieces. Each starts at the edge of the current ground (x, top) and
  // ends where the next rest ground begins (sets x, top).
  const P = {
    // narrow pillars at changing heights over a pit: precise hops, wider and thinner later
    pillars(d) {
      const count = 2 + Math.floor(r() * (2 + d * 2)), wBase = Math.max(1.1, 1.9 - d * 0.7);
      for (let i = 0; i < count; i++) {
        const w = wBase * (0.7 + r() * 0.9);
        const up = [-1.5, -0.5, 0.5, 1.5, 2][Math.floor(r() * 5)];
        const ny = Math.max(isl ? -1 : 0.5, Math.min(5, top + up));
        const gap = (ny > top ? 3.0 : 3.4) + r() * (0.8 + d * 1.4);
        arc(x, x + gap, Math.max(top, ny));
        const st = style.stone || r() < 0.35;
        if (st && !isl && r() < 0.45) solids.push([x + gap, ny - 0.8, w + 0.4, 0.8, 'stone']); // floating stone slab
        else if (st && !isl) solids.push([x + gap, -2, w, ny + 2, 'stone']);                  // stone column
        else ground(x + gap, w, ny);
        x += gap + w; top = ny;
      }
      x += 2.6 + r() * (1 + d);
    },
    // one long moving platform carries you across a wide pit; later a second, vertical one joins in
    mover(d) {
      const span = 11 + d * 8, spd = 0.9 + d * 0.7;
      if (d > 0.55 && r() < 0.6) {
        const half = span / 2;
        movers.push([x + half / 2 - 1.4, top - 0.4, 2.8, 0.6, 'x', half / 2 - 1.6, spd]);
        movers.push([x + half + 1.2, top + 1.2, 2.6, 0.6, 'y', 1.6 + d, spd * 1.1]);
        movers.push([x + half + 4.6 + (half - 6) / 2 - 1.4, top + 0.4, 2.8, 0.6, 'x', Math.max(0.5, (half - 6) / 2 - 1), spd * 1.2]);
        coins.push([x + half + 2.5, top + 4.5]);
        x += span + 6;
      } else {
        movers.push([x + span / 2 - 1.5, top - 0.4, 3, 0.6, 'x', span / 2 - 2.2, spd]);
        for (let i = 1; i < 4; i++) coins.push([x + span * i / 4, top + 1.8]);
        x += span;
      }
    },
    // chain of crumbling planks over a pit: they give way faster in later levels
    crumble(d) {
      const count = 3 + Math.round(r() * (1 + d)), pw = Math.max(1.3, 2.2 - d * 0.7), step = pw + 3.3 + d * 0.8; // gaps wide enough that no plank can be skipped
      const shake = Math.max(0.22, 0.5 - d * 0.28);
      for (let i = 0; i < count; i++) {
        const py = top + 0.2 + Math.sin(i * 1.3 + n) * (0.4 + d * 0.8);
        solids.push([x + 1.4 + i * step, py, pw, 0.6, 'crumble', shake]);
        if (i % 2) coins.push([x + 1.4 + i * step + pw / 2, py + 1.8]);
      }
      x += 1.4 + count * step + 0.6;
    },
    // blink tiles on a beat over a pit, climbing or dropping
    blink(d) {
      const count = 3 + Math.round(r() * (1 + d)), dir = r() < 0.5 ? 1 : -1, bs = 5.3; // 2-wide tiles, 3.3 gaps
      let py = top + 0.3;
      for (let i = 0; i < count; i++) {
        solids.push([x + 1.3 + i * bs, py, 2, 0.7, 'blink', i % 2]);
        if (i % 2) coins.push([x + 2.3 + i * bs, py + 1.8]);
        py = Math.max(isl ? -0.5 : 0.3, py + dir * 0.7);
      }
      x += 1.3 + count * bs - 3.3 + 3.3; top = Math.max(isl ? -1 : 0, Math.min(5, Math.round(py)));
    },
    // wall-jump shaft: a hanging wall and a tall pillar face each other; the only way on is up
    chimney(d) {
      const H = pick(5.5, 7 + d * 3), gapW = pick(2.4, 2.9);
      ground(x, 4, top); // run-up floor
      const lx = x + 4, rx = lx + 1.2 + gapW;
      ground(lx, rx - lx, top);                                   // shaft floor
      solids.push([lx, top + 2.3, 1.2, H - 2.3, 'stone']);                  // hanging wall: walk under it into the shaft
      if (isl) solids.push([rx, top - 1, 2.4, H + 1]); else solids.push([rx, -2, 2.4, top + H + 2, 'stone']); // tall stone pillar
      for (let y = top + 2; y < top + H; y += 1.6) coins.push([lx + 1.2 + gapW / 2, y]);
      coins.push([rx + 1.2, top + H + 1]);
      x = rx + 2.4 + 2.5 + r() * 1.5; top = Math.max(isl ? -1 : 0, Math.min(5, top + H - 4));
    },
    // bounce pad launches you over a wide pit up to a high ledge
    spring(d) {
      ground(x, 4, top); solids.push([x + 2.2, top, 1.3, 0.45, 'spring']);
      const gap = 4.5 + d * 1.5, ny = Math.min(5, top + 3 + Math.round(r() * 2));
      coins.push([x + 4 + gap * 0.3, top + 6], [x + 4 + gap * 0.6, top + 7], [x + 4 + gap * 0.9, ny + 2]);
      x += 4 + gap; top = ny;
    },
    // elevators: ride one or two vertical lifts up to a high ledge
    lift(d) {
      const two = r() < 0.3 + d * 0.4;
      movers.push([x + 0.8, top + 0.4, 2.6, 0.6, 'y', 1.8, 1 + d * 0.5]);
      coins.push([x + 2.1, top + 3.5]);
      let ny = top + 3;
      if (two) { movers.push([x + 5, top + 3.2, 2.6, 0.6, 'y', 1.8, 1.2 + d * 0.5]); coins.push([x + 6.3, top + 6.2]); ny = top + 5.5; x += 4.2; }
      x += 4.4; top = Math.min(6, ny);
    },
    // a floor of spikes with small pads to hop across: land on the pads, never on the floor
    spikes(d) {
      const L = 8 + d * 6;
      ground(x, L + 4, top);
      spikes.push([x + 2, top, L]);
      // few pads, set high: big hops between them, no easy stepping stones in the middle
      const pads = Math.max(2, Math.round(L / 5.5));
      for (let i = 0; i < pads; i++) {
        const px = x + 2 + (i + 0.5) * L / pads - 0.7, edge = i === 0 || i === pads - 1;
        const py = top + (edge ? 2.9 + d * 0.4 : 2.2);
        solids.push([px, py, 1.4, 0.5, 'oneway']);
        coins.push([px + 0.7, py + 1.8]);
      }
      x += L + 4 + 2.5 + r(); // then a normal gap
    },
    // flame jets in a row, staggered: read the rhythm and run through the openings
    fire(d) {
      const count = 3 + Math.round(d * 2), L = count * 3.4 + 4;
      ground(x, L, top);
      for (let i = 0; i < count; i++) fires.push([x + 3 + i * 3.4, top, i * (0.55 - d * 0.15)]);
      coins.push([x + L / 2, top + 4]);
      x += L + 2.8 + r() * d * 2;
    },
    // two routes: floating islands up top (coins), or the ground below with spike strips to hop
    upper(d) {
      const L = 14 + Math.round(d * 4);
      ground(x, L, top);
      solids.push([x + 0.8, top + 2.6, 2.4, 0.6, 'oneway']);
      for (let ix = x + 3.8; ix + 2.4 <= x + L + 0.5; ix += 3.4 + d * 0.6) {
        solids.push([ix, top + 5.2, 2.4, 0.7, 'oneway']); coins.push([ix + 0.8, top + 6.6], [ix + 1.6, top + 6.6]);
      }
      const sw = 1.4 + d * 0.8; // ground route: two spike strips with a safe spot between
      spikes.push([x + 4.5, top, sw], [x + 4.5 + sw + 2.2, top, sw]);
      x += L;
    },
    // ---- Void Rift pieces
    // orbiters: platforms circling a point over the void; ride one round to the far side
    orbit(d) {
      const two = d > 0.5 && r() < 0.7, rad = 2 + d * 0.8, spd = (1 + d * 0.5) * (r() < 0.5 ? 1 : -1);
      const step = 2 * rad + 4.6;
      for (let i = 0; i < (two ? 2 : 1); i++) {
        const cx = x + rad + 2.6 + i * step;
        movers.push([cx - 1.3, top + 0.3, 2.6, 0.6, 'c', rad, i ? -spd : spd]);
        coins.push([cx, top + 1.6]);
      }
      x += (two ? 2 : 1) * step + 0.6;
    },
    // spinner: an arm of spiked void orbs sweeping round a pivot on a narrow island: time your run
    spinner(d) {
      const L = 9 + Math.round(d * 3);
      ground(x, L, top);
      orbs.push([x + L / 2, top + 2.2, 2.6 + d * 0.6, (1.5 + d * 0.9) * (r() < 0.5 ? 1 : -1), d > 1.1 ? 3 : d > 0.55 ? 2 : 1]);
      coins.push([x + 1.6, top + 1.4], [x + L - 1.6, top + 1.4]); // either side of the sweep
      x += L + 3 + r() * (1 + d);
    },
    // rift portals: the gap ahead is far too wide; step into the rift and come out on a far ledge
    portal(d) {
      ground(x, 4, top);
      const gap = 11 + d * 5, ny = Math.max(-1, Math.min(5, top + Math.round(pick(-1, 3))));
      portals.push([x + 2.6, top, x + 4 + gap + 1.2, ny]);
      coins.push([x + 4 + gap * 0.5, top + 2]);
      x += 4 + gap; top = ny;
    },
    // ---- Deep Reef pieces (swim physics)
    // bubble vent: a column of rising water over a pit lifts you to a ledge far too high to swim to
    vent(d) {
      ground(x, 3.5, top);
      const vw = 2.2, gapR = 2.4 + d * 1.2, ny = Math.min(7.5, top + 5.5 + Math.round(r() * (1 + d)));
      zones.push([x + 3.5 + 0.6, top - 6, vw, ny - top + 8.2, 0, 80]);
      for (let y = top + 1.5; y < ny + 1; y += 1.8) coins.push([x + 3.5 + 0.6 + vw / 2, y]);
      x += 3.5 + 0.6 + vw + gapR; top = ny;
    },
    // undertow: a wide trench whose current drags you back and down; stroke hard and keep moving
    current(d) {
      const gap = 6 + d * 1.2, mid = d > 0.6 && r() < 0.6;
      zones.push([x, top - 6, gap, 12, -(26 + d * 16), -(14 + d * 8)]);
      if (mid) { solids.push([x + gap / 2 - 0.8, top + 0.4, 1.6, 0.6, 'crumble', 0.35]); coins.push([x + gap / 2, top + 2]); }
      for (let i = 1; i < 4; i++) coins.push([x + gap * i / 4, top + 3.2]);
      x += gap;
    },
    // a gap too wide to jump: dash at the top of the jump (the coin line shows the route)
    dash(d) {
      const gap = 7 + d * 0.8;
      for (let i = 1; i < 6; i++) coins.push([x + gap * i / 6, top + 2.4]);
      x += gap;
    },
  };

  // ---- build: warm-up, then a run of set-pieces that never repeats back to back
  ground(x, 20, 0); x += 20; coins.push([5, 1.2]);
  const count = 7 + Math.floor(n / 2) + (style.hard ? 2 : 0);
  const deck = Object.entries(style.deck);
  const recent = [], uses = {}, seq = [], pairs = new Set(); let sinceCp = 0;
  for (k = 0; k < count; k++) {
    const prog = k / (count - 1), d = Math.min(style.hard || 1, diff * (style.hard || 1) * (0.6 + 0.5 * prog)); // ramps up within the level
    let kind;
    for (let tries = 0; tries < 30; tries++) {
      // pieces used often lose weight, so a level keeps mixing instead of settling into a loop
      const wt = deck.map(([kk, w]) => [kk, w / (1 + 1.5 * (uses[kk] || 0))]);
      const t = wt.reduce((a, [, w]) => a + w, 0); let v = r() * t;
      kind = wt.find(([, w]) => (v -= w) < 0)[0];
      // never reuse a transition (A then B) already seen in this level: that is what made levels loop
      if (!recent.includes(kind) && (k > 0 || EASY.has(kind)) && !(kind === 'dash' && diff < 0.5) && (tries > 20 || !pairs.has(seq[seq.length - 1] + '>' + kind))) break;
    }
    if (isl && kind === 'chimney') kind = 'pillars';
    recent.push(kind); if (recent.length > 3) recent.shift(); uses[kind] = (uses[kind] || 0) + 1;
    if (seq.length) pairs.add(seq[seq.length - 1] + '>' + kind);
    P[kind](d); seq.push(kind);
    // rest ground: a breather; checkpoints here, the odd box, rarely a single enemy
    const w = Math.round(r() < 0.3 ? pick(3, 4) : pick(5, 10));
    const ice = style.ice && k > 0 && r() < 0.6;
    ground(x, w, top, ice);
    sinceCp++;
    if (sinceCp >= 3 && k < count - 1) { checkpoints.push([x + 1.2, top]); sinceCp = 0; }
    else if (w >= 7 && enemyCount < 2 && k > 1 && r() < 0.4) { // ground foe from this world's roster
      const g = FOES[style.foes]?.ground || ['walker'];
      enemies.push([g[Math.floor(r() * g.length)], x + w / 2, top, x + 1.5, x + w - 0.5]); enemyCount++;
    }
    else if (airCount < 2 + Math.round(diff) && k > 1 && FOES[style.foes]?.air && r() < 0.45) { // flying foe above the rest area
      const a = FOES[style.foes].air, kind = a[Math.floor(r() * a.length)];
      const y = kind === 'crow' ? top + 4.2 : kind === 'puffer' ? top + 2.4 : kind === 'bat' ? top + 3.6 : kind === 'jelly' ? top + 2.6 : top + 1.6;
      enemies.push([kind, x + w / 2, y, x - 1, x + w + 1]); airCount++;
    }
    else if (diff > 0.5 && shooters < 1 && k > 2 && r() < 0.3) { enemies.push(['shooter', x + w - 1.2, top]); shooters++; }
    if (k % 3 === 1) boxes.push([x + w / 2, top + 3.3]);
    x += w;
    // the gap into the next set-piece varies: some are a plain step, some a proper jump
    const g = r() < 0.4 ? 0 : pick(2.4, 3.2 + diff * 2);
    if (g) { arc(x, x + g, top); x += g; ground(x, 2.5, top); x += 2.5; }
  }

  // the end reads as a summit: a short climb up to a raised goal plateau
  x += 2.5;
  let goal;
  if (isl) {
    solids.push([x, top + 1.5, 2.4, 1], [x + 3.5, top + 3, 2.4, 1], [x + 7, top + 4.5, 8, 1]);
    solids.push([x + 15, -2, 2, 40, 'invisible']);
    coins.push([x + 2.3, top + 4.4], [x + 5.8, top + 5.9]);
    goal = [x + 11.5, top + 5.5];
  } else {
    solids.push([x, -2, 2.4, 3.5 + top], [x + 2.4, -2, 2.4, 5 + top], [x + 4.8, -2, 9, 6.5 + top]);
    solids.push([x + 13.8, -2, 2, 40, 'invisible']);
    coins.push([x + 1.2, top + 3.6], [x + 3.6, top + 5.1], [x + 6, top + 6.6]);
    goal = [x + 10, top + 4.5];
  }
  // merge plain ground blocks that touch side by side at the same height: no seam (and no grass drip) between them
  solids.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < solids.length; i++) {
    const a = solids[i]; if (a[4]) continue;
    for (let j = i + 1; j < solids.length; j++) {
      const b = solids[j]; if (b[4] || Math.abs(b[1] - a[1]) > 1e-6 || Math.abs(b[3] - a[3]) > 1e-6) continue;
      if (b[0] <= a[0] + a[2] + 0.01 && b[0] >= a[0] - 0.01) { a[2] = Math.max(a[2], b[0] + b[2] - a[0]); solids.splice(j, 1); j = i; }
    }
  }
  return { solids, movers, checkpoints, coins, enemies, boxes, spikes, fires, orbs, portals, zones, goal, seq };
}

const ORDER = [
  ['Green Hills', 'meadow'], ['Leafy Lane', 'autumn'], ['Dune Dash', 'desert'], ['Sunny Shore', 'beach'], ['Bog Hop', 'swamp'],
  ['Frost Peaks', 'snow'], ['Sugar Rush', 'candy'], ['Moonlit Run', 'night'], ['Cloud Climb', 'clouds'], ['Magma Core', 'lava'], ['Blossom Peaks', 'blossom'], ['Void Rift', 'void'], ['Deep Reef', 'reef'], ['Haunted Hollow', 'grave'], ['Sky Ruins', 'ruins'],
];
// Cleanup pass: nothing may spawn inside anything else.
function sanitize(lv) {
  const box = ([x, y, w, h, k, p]) => ({ x, y, w, h, k, p });
  const hit = (a, b, pad = 0) => a.x < b.x + b.w + pad && a.x + a.w > b.x - pad && a.y < b.y + b.h + pad && a.y + a.h > b.y - pad;
  let solids = lv.solids.map(box);
  const real = () => solids.filter(s => s.k !== 'invisible');
  // movers sweep their whole range
  const moverZones = lv.movers.map(([x, y, w, h, axis, range]) => axis === 'c' ? { x: x - range, y: y - range, w: w + range * 2, h: h + range * 2 } : axis === 'x'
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
