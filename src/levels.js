// Level data + themes. Level 1 is hand-built; the rest are generated (seeded, always the same),
// each with its own mix of mechanics so the themes play differently.
// Solids: [x, y, w, h, kind?]  kind: 'oneway' | 'invisible' | 'spring'
// Movers: [x, y, w, h, axis, range, speed]   Enemies: ['walker', x, y, minX, maxX] | ['flyer', x, y]

// deco: which KayKit props appear, a tint for them, and flower colour (null = none)
export const THEMES = {
  meadow: { label: 'Meadow', bg: 0x66d23e, fog: 0xa8dcf5, sky: 0xffffff, grass: 0x4fd41a, drip: 0x3cb814, dirt: 0xd98a4a, under: 0xb8693a, sun: 0xfff1d6, sunI: 1.45, hemiS: 0xbfe3ff, hemiG: 0x5a8a2a, hemiI: 0.75,
    trees: 'green', bushes: true, grassTufts: true, rocks: true, flower: 0xffffff },
  autumn: { label: 'Autumn', skyImg: 'sky-autumn.webp',  bg: 0xd98a3a, fog: 0xf3c99a, sky: 0xffa860, grass: 0xe8902a, drip: 0xc8661c, dirt: 0x9a5a34, under: 0x7a4428, sun: 0xffd9a8, sunI: 1.4, hemiS: 0xffe0b8, hemiG: 0x804020, hemiI: 0.7,
    trees: 'mixed', bushes: true, grassTufts: true, rocks: true, flower: 0xffd040, tint: 0xffc890, leaf: [0xf08420, 0xd8452a, 0xf2b630] },
  desert: { label: 'Desert', skyImg: 'sky-desert.webp',  bg: 0xe8c27a, fog: 0xf5ddb0, sky: 0xffc080, grass: 0xf0cf78, drip: 0xd9b056, dirt: 0xc9773e, under: 0xa85a30, sun: 0xfff0c8, sunI: 1.6, hemiS: 0xfff0d0, hemiG: 0xa07040, hemiI: 0.7,
    trees: 'bare', bushes: false, grassTufts: false, rocks: true, flower: null, tint: 0xffd8a8 },
  beach:  { label: 'Beach', skyImg: 'sky-beach.webp',   bg: 0x5cc8e8, fog: 0xbfe8f5, sky: 0xe8fbff, grass: 0xf6e3a8, drip: 0xe6cc86, dirt: 0xe8b878, under: 0xc89858, sun: 0xfff6e0, sunI: 1.5, hemiS: 0xc8f0ff, hemiG: 0xc0a070, hemiI: 0.8,
    trees: 'none', bushes: true, grassTufts: true, rocks: true, flower: 0xff8ab0, hazard: 'water' },
  swamp:  { label: 'Swamp', skyImg: 'sky-swamp.webp', skyK: 0.58, bg: 0x4a5a24, fog: 0x94a85c, sky: 0x88b070, grass: 0x7a9a2a, drip: 0x56751a, dirt: 0x5a4a30, under: 0x3a3020, sun: 0xe0f0c0, sunI: 1.1, hemiS: 0xa0c090, hemiG: 0x303820, hemiI: 0.7,
    trees: 'mixed', bushes: true, grassTufts: true, rocks: true, flower: null, tint: 0xa8b880, leaf: [0x96a832, 0x7a9440], hazard: 'bog' },
  snow:   { label: 'Snow', skyImg: 'sky-snow.webp',    bg: 0xdbeaf5, fog: 0xe6f0fa, sky: 0xd0e8ff, grass: 0xf4f8ff, drip: 0xd6e6f5, dirt: 0x7d8fa8, under: 0x5f6f88, sun: 0xf0f6ff, sunI: 1.3, hemiS: 0xe0f0ff, hemiG: 0x8090a8, hemiI: 0.85,
    trees: 'bare', bushes: true, grassTufts: false, rocks: true, flower: null, tint: 0xe6f2ff, leaf: [0xd4e8f8, 0xb4d4ea] },
  candy:  { label: 'Candy', skyImg: 'sky-candy.webp',   bg: 0xffc6e6, fog: 0xffe0f0, sky: 0xffa8dc, grass: 0xff8ac8, drip: 0xff62b0, dirt: 0xfff0e0, under: 0xe8c0a8, sun: 0xfff0f8, sunI: 1.4, hemiS: 0xffe0f0, hemiG: 0xc08aa0, hemiI: 0.8,
    trees: 'green', bushes: true, grassTufts: false, rocks: false, flower: 0xff62b0, tint: 0xffd8ec, leaf: [0xff86c0, 0x8ee0d0, 0xc49cff] },
  night:  { label: 'Night', skyImg: 'sky-night.webp',   bg: 0x1c2448, fog: 0x27305a, sky: 0x3040a0, grass: 0x3a9a5a, drip: 0x2c7a48, dirt: 0x6a4a5a, under: 0x4a3448, sun: 0x9fb4ff, sunI: 0.9, hemiS: 0x6070c0, hemiG: 0x202040, hemiI: 0.65,
    trees: 'green', bushes: true, grassTufts: true, rocks: true, flower: 0xbfd0ff, tint: 0x8898d8, leaf: [0x3c64b8, 0x2f8a98] },
  clouds: { label: 'Sky', skyImg: 'sky-clouds.webp', skyK: 0.6, bg: 0xbfe2ff, fog: 0xb8d8ff, sky: 0xffffff, grass: 0xffffff, drip: 0xe8f2ff, dirt: 0xd8e6f5, under: 0xb8cce0, sun: 0xffffff, sunI: 1.4, hemiS: 0xe0f4ff, hemiG: 0x9ab0d0, hemiI: 0.85,
    trees: 'none', bushes: false, grassTufts: false, rocks: false, flower: 0xfff4a0 },
  lava:   { label: 'Volcano', skyImg: 'sky-lava.webp', bg: 0x3a1410, fog: 0x6a2410, sky: 0xff4a1c, grass: 0x3a3236, drip: 0xff6a1a, dripGlow: 0xd03a00, dirt: 0x5a2a22, under: 0x3a1a16, underGlow: 0x401000, sun: 0xffb080, sunI: 1.2, hemiS: 0xff9070, hemiG: 0x401010, hemiI: 0.7,
    trees: 'bare', bushes: false, grassTufts: false, rocks: true, flower: null, tint: 0x5a4446, hazard: 'lava' },
  blossom: { label: 'Blossom', skyImg: 'sky-blossom.webp', skyK: 0.7, bg: 0xb8a8f0, fog: 0xe8d8ff, sky: 0xffffff, grass: 0x8ac86a, drip: 0x6aa84a, dirt: 0xc89a7a, under: 0x9a7068, sun: 0xfff0f8, sunI: 1.4, hemiS: 0xffe0f4, hemiG: 0x806a8a, hemiI: 0.8,
    trees: 'green', bushes: true, grassTufts: true, rocks: true, flower: 0xffb0d0, tint: 0xffd0e8, leaf: [0xff9cc4, 0xffc2dc, 0xf57fb0] },
  void:   { label: 'Void', skyImg: 'sky-void.webp', skyK: 0.7, bg: 0x1a0a30, fog: 0x2a1450, sky: 0x8040ff, grass: 0xb08af0, drip: 0xc88aff, dripGlow: 0x8a40e0, dirt: 0x6a5498, under: 0x24183a, underGlow: 0x30104a, sun: 0xd0b0ff, sunI: 1.1, hemiS: 0xa080ff, hemiG: 0x200a40, hemiI: 0.75,
    trees: 'none', bushes: false, grassTufts: false, rocks: true, flower: null, tint: 0x8a70c0 },
  grave:  { label: 'Graveyard', skyImg: 'sky-grave.webp', skyK: 0.7, bg: 0x1a1440, fog: 0x2a2060, sky: 0x5040c0, grass: 0x4a6a7a, drip: 0x3a5a6a, dirt: 0x4a3e66, under: 0x2a2244, sun: 0xb0a8ff, sunI: 0.95, hemiS: 0x7060d0, hemiG: 0x201840, hemiI: 0.7,
    trees: 'none', bushes: false, grassTufts: true, rocks: true, flower: null, tint: 0x8a80c8 },
  ruins:  { label: 'Ruins', skyImg: 'sky-ruins.webp', skyK: 0.55, bg: 0x5a60d0, fog: 0x8a90e8, sky: 0xffffff, grass: 0x4aa88a, drip: 0x3a8a7a, dirt: 0x7a6ab0, under: 0x5a4a90, sun: 0xe8e0ff, sunI: 1.3, hemiS: 0xc0c8ff, hemiG: 0x40306a, hemiI: 0.8,
    trees: 'none', bushes: true, grassTufts: true, rocks: true, flower: 0xc080ff, tint: 0xa8a0e0, leaf: [0x4ab89a, 0x9a78e0] },
  reef:   { label: 'Reef', underwater: true, skyImg: 'sky-reef.webp', skyK: 0.6, bg: 0x0a4a6a, fog: 0x0e5a7a, sky: 0x40b0d0, grass: 0x3aa890, drip: 0x2a8a78, dirt: 0xc8b088, under: 0x5a6a6a, sun: 0xc0f0ff, sunI: 1.2, hemiS: 0x80e0ff, hemiG: 0x0a3050, hemiI: 0.85,
    trees: 'none', bushes: false, grassTufts: false, rocks: true, flower: null, tint: 0x8ad0d0 },
  city:   { label: 'City', skyImg: 'sky-city.webp', skyK: 0.6, bg: 0x1a1a5a, fog: 0x2c2a88, sky: 0xffffff, grass: 0x6a62d8, drip: 0x4a44b8, dripGlow: 0xff4ad8, dirt: 0x3a3a86, under: 0x221f52, underGlow: 0x3a1060, sun: 0xd0c0ff, sunI: 1.05, hemiS: 0x8a80ff, hemiG: 0x2a1050, hemiI: 0.8,
    trees: 'none', bushes: false, grassTufts: false, rocks: false, flower: null, tint: 0x9a90e8 },
  cave:   { label: 'Cave', skyImg: 'sky-cave.webp', skyK: 0.66, bg: 0x0e2050, fog: 0x1a3a80, sky: 0xffffff, grass: 0x3fae94, drip: 0x2c8a7a, dirt: 0x4a5aa0, under: 0x2a3066, underGlow: 0x1a3090, sun: 0xa8d8ff, sunI: 1.05, hemiS: 0x80b8ff, hemiG: 0x101a48, hemiI: 0.85,
    trees: 'none', bushes: false, grassTufts: true, rocks: true, flower: null, tint: 0x8aa8e8 },
  haunt:  { label: 'Haunted', skyImg: 'sky-haunt.webp', skyK: 0.62, bg: 0x1a1448, fog: 0x241a5a, sky: 0xffffff, grass: 0x8a2470, drip: 0xb8963a, dirt: 0x3e3470, under: 0x241c48, sun: 0xffc890, sunI: 0.95, hemiS: 0x8a7ae0, hemiG: 0x2a1640, hemiI: 0.8,
    trees: 'none', bushes: false, grassTufts: false, rocks: false, flower: null, tint: 0x9a88d8, interior: true },
  mush:   { label: 'Mushroom', skyImg: 'sky-mush.webp', skyK: 0.6, bg: 0x7ab8f0, fog: 0xc8d8ff, sky: 0xffffff, grass: 0x6ad03a, drip: 0x4aa82a, dirt: 0xe8d0b0, under: 0xa88a90, sun: 0xfff4e0, sunI: 1.45, hemiS: 0xd0e0ff, hemiG: 0x806a8a, hemiI: 0.8,
    trees: 'none', bushes: true, grassTufts: true, rocks: true, flower: 0xff6a6a, leaf: [0x5cc24a, 0x38b8a8] },
  mist:   { label: 'Mistwood', skyImg: 'sky-mist.webp', skyK: 0.6, bg: 0x0e4a4a, fog: 0x2a8a78, sky: 0xffffff, grass: 0x2f9a78, drip: 0x1f7a60, dirt: 0x3e5a5a, under: 0x24383c, sun: 0xc8ffe8, sunI: 1.1, hemiS: 0x80d8c0, hemiG: 0x183838, hemiI: 0.8,
    trees: 'mixed', bushes: true, grassTufts: true, rocks: true, flower: 0xff9ad0, tint: 0x80c0a8, leaf: [0x2fa088, 0x3a7c9a], hazard: 'bog' },
};
for (const k in THEMES) THEMES[k].key = k;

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
    [1, 3.2, 1, 1, 'brick', 'coin'], [2, 3.2, 1, 1, 'prize', 'double'], [3, 3.2, 1, 1, 'brick', 0], [4, 3.2, 1, 1, 'prize', 'coin'],
    [19, 10, 1, 1, 'hidden', 'coin'], [20, 11.5, 3, 0.6, 'oneway'],
    [44, 3.2, 1, 1, 'brick', 0], [45, 3.2, 1, 1, 'prize', 'glide'], [46, 3.2, 1, 1, 'brick', 'coin'],
    [72, 3.2, 1, 1, 'prize', 'coins'], [86, 7, 1, 1, 'hidden', 'coin'], [37.5, 12.5, 3, 0.6, 'oneway'],
    [100, 9, 1, 1, 'brick', 'coin'], [101, 9, 1, 1, 'brick', 'coin'], [106, 11.4, 3, 0.6, 'oneway'],
  ],
  movers: [[64, 2, 4, 0.6, 'x', 4, 1.2], [80, 1, 3, 0.6, 'y', 4, 1.0], [88, 5, 3, 0.6, 'x', 3, 1.6]],
  checkpoints: [[0, 0], [72, 0]],
  goal: [110, 8],
  gems: [[21, 12.5], [39, 14], [107, 13]],
  coins: [[4.5, 1], [8, 4], [20.5, 8.5], [32, 4], [39, 11], [49.5, 4], [55.5, 6], [66, 4], [81.5, 4], [89.5, 7], [100.5, 6], [106, 10]],
  enemies: [['walker', 14, 0, 10, 19], ['shooter', 76, 0]],
  boxes: [],
};

// Each theme draws from its own deck of challenge set-pieces, so levels play differently.
// A level is: rest ground -> challenge -> rest ground -> challenge ... -> summit finale.
// Challenges test platforming (precise gaps, wall jumps, timing), not enemy spam.
// Every crumbling / blinking tile hangs over a pit (void or liquid), so a slip costs something.
const STYLES = {
  meadow: { foes: 'meadow', deck: {} },
  autumn: { foes: 'autumn', deck: { upper: 2, pillars: 3, mover: 2, crumble: 2, chimney: 1, spikes: 2 } },
  desert: { foes: 'desert', deck: { upper: 2, pillars: 2, spikes: 3, chimney: 2, crumble: 2, dash: 1 }, stone: true },
  beach:  { foes: 'beach', deck: { upper: 2, mover: 3, pillars: 2, crumble: 2, spring: 2 } },
  swamp:  { foes: 'swamp', deck: { upper: 2, crumble: 3, pillars: 2, mover: 2, lift: 2, spikes: 1 } },
  snow:   { foes: 'snow', deck: { upper: 2, chimney: 2, lift: 1, pillars: 2, spikes: 2, crumble: 2, mover: 2, spring: 1, dash: 1 }, stone: true, ice: true },
  candy:  { foes: 'candy', deck: { upper: 2, spring: 3, blink: 3, pillars: 1, chimney: 2 } },
  night:  { foes: 'night', deck: { upper: 2, blink: 2, mover: 3, lift: 2, chimney: 2, dash: 1 }, stone: true },
  clouds: { foes: 'clouds', deck: { pillars: 2, mover: 2, crumble: 2, blink: 2, spring: 1, dash: 1 }, islands: true },
  blossom: { foes: 'blossom', deck: { upper: 2, pillars: 2, chimney: 2, mover: 2, crumble: 2, blink: 1, spring: 2, lift: 1, dash: 1 }, stone: true, hard: 1.1 },
  grave:  { foes: 'grave', deck: { chimney: 2, crumble: 3, blink: 2, spikes: 2, mover: 2, upper: 2, lift: 1, pillars: 2, dash: 1 }, stone: true, hard: 1.15 },
  ruins:  { foes: 'ruins', deck: { portal: 2, orbit: 2, pillars: 2, mover: 2, crumble: 2, blink: 2, spring: 2, spinner: 1, dash: 1 }, islands: true, hard: 1.2 },
  reef:   { foes: 'reef', deck: { vent: 3, current: 3, pillars: 2, mover: 2, crumble: 2, upper: 1, spikes: 1 }, stone: true, hard: 1.1 },
  void:   { foes: 'void', deck: { orbit: 3, spinner: 3, portal: 3, blink: 1, crumble: 1 }, islands: true, hard: 1.15 },
  city:   { foes: 'city', deck: {} },
  cave:   { foes: 'cave', deck: {}, stone: true },
  haunt:  { foes: 'haunt', deck: {}, stone: true, hard: 1.3 },
  mush:   { foes: 'mush', deck: {} },
  mist:   { foes: 'mist', deck: {}, stone: true, hard: 1.1 },
  lava:   { foes: 'lava', deck: { upper: 2, fire: 3, mover: 2, crumble: 2, lift: 1, chimney: 2, dash: 1 }, stone: true },
};
// each world's enemy roster: ground patrollers and flyers
const FOES = {
  meadow: { ground: ['walker', 'slime'], air: ['crow'] },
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
  city:   { ground: ['golem', 'walker'], air: ['bat', 'ghost'] },
  cave:   { ground: ['slime', 'golem'], air: ['bat', 'bat'] },
  haunt:  { ground: ['walker', 'golem'], air: ['ghost', 'ghost', 'bat'] },
  mush:   { ground: ['slime', 'walker'], air: ['crow', 'bat'] },
  mist:   { ground: ['slime', 'golem'], air: ['ghost', 'jelly'] },
};
// how demanding each set-piece is to introduce: easy ones may open a level, hard ones wait
const EASY = new Set(['vent', 'orbit', 'spinner', 'portal', 'upper', 'pillars', 'mover', 'spring', 'lift', 'spikes']);

function generate(n, style, plan) {
  let s = n * 7919 + 13;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pick = (a, b) => a + r() * (b - a);
  const diff = Math.min(1, 0.12 + 0.88 * (n - 1) / 35); // 36 levels: a steady curve
  const solids = [[-12, -2, 2, 40, 'invisible']], movers = [], enemies = [], checkpoints = [[0, 0]];
  const coins = [], boxes = [], spikes = [], fires = [], orbs = [], portals = [], zones = [], gems = [], rocks = [];
  const powers = plan.powers || ['double'];
  let pw = 0; const nextPower = () => powers[pw++ % powers.length];
  const isl = !!style.islands;
  let x = -10, top = 0, enemyCount = 0, airCount = 0, shooters = 0, k = 0;
  const ground = (gx, w, y, ice = false) => {
    const sec = isl ? [gx, y - 1, w, 1] : [gx, -2, w, y + 2];
    if (ice) sec.push('ice');
    solids.push(sec);
  };
  const usedV = {};
  const vari = (kind, nv) => { const u = usedV[kind] || (usedV[kind] = []); let v = Math.floor(r() * nv); for (let t = 0; t < nv && u.includes(v); t++) v = (v + 1) % nv; u.push(v); return v; };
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
        const ny = Math.max(isl ? -1 : 0.5, Math.min(Math.max(5, top), top + up));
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
      const span = 11 + d * 8 + r() * 3, spd = (0.9 + d * 0.7) * pick(0.85, 1.15), v = vari('mover', 3);
      if (v === 2) { // two short ferries with a stone post between them, the second one faster
        const s1 = 7.5 + d * 2 + r() * 2, s2 = 7.5 + d * 3 + r() * 2;
        movers.push([x + s1 / 2 - 1.4, top - 0.4, 2.8, 0.6, 'x', s1 / 2 - 2, spd]);
        x += s1; solids.push([x, -2, 1.8, top + 3, 'stone']); coins.push([x + 0.9, top + 2.4]); x += 1.8; top += 1;
        movers.push([x + s2 / 2 - 1.3, top - 0.4, 2.6, 0.6, 'x', s2 / 2 - 2, spd * 1.25]);
        coins.push([x + s2 / 2, top + 1.8]);
        x += s2;
      } else if (v === 1 && d > 0.4) {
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
      const shake = Math.max(0.38, 0.6 - d * 0.2); // always long enough to react
      const v = vari('crumble', 4), lo = isl ? -0.8 : 0.4;
      for (let i = 0; i < count; i++) {
        const py = Math.max(lo, v === 0 ? top + 0.2 + Math.sin(i * 1.3 + n) * (0.4 + d * 0.8)
          : v === 1 ? top + 0.2 + i * 0.7 : v === 2 ? top + 0.2 - i * 0.6 : top + 0.2 + (i % 2 ? 1.1 : -0.3));
        solids.push([x + 1.4 + i * step, py, pw * pick(0.85, 1.2), 0.6, 'crumble', shake]);
        if (i % 2) coins.push([x + 1.4 + i * step + pw / 2, py + 1.8]);
      }
      x += 1.4 + count * step + 0.6;
      if (v === 1) top = Math.min(Math.max(5, top), Math.round(top + (count - 1) * 0.7 - 0.5));
    },
    // blink tiles on a beat over a pit, climbing or dropping
    blink(d) {
      const count = 3 + Math.round(r() * (1 + d)), dir = r() < 0.5 ? 1 : -1, bs = 5.3, zig = vari('blink', 2) === 1; // 2-wide tiles, 3.3 gaps
      let py = top + 0.3;
      for (let i = 0; i < count; i++) {
        solids.push([x + 1.3 + i * bs, py, 2, 0.7, 'blink', i % 2]);
        if (i % 2) coins.push([x + 2.3 + i * bs, py + 1.8]);
        py = Math.max(isl ? -0.5 : 0.3, zig ? top + 0.3 + (i % 2 ? 0 : 1.2) : py + dir * 0.7);
      }
      x += 1.3 + count * bs - 3.3 + 3.3; top = Math.max(isl ? -1 : 0, Math.min(Math.max(5, top), Math.round(py)));
    },
    // wall-jump shaft: a hanging wall and a tall pillar face each other; the only way on is up
    chimney(d) {
      const H = pick(5.5, Math.min(7.6, 6.6 + d * 2)), gapW = pick(2.4, 2.9); // taller shafts are beyond a reliable climb
      ground(x, 4, top); // run-up floor
      const lx = x + 4, rx = lx + 1.2 + gapW;
      ground(lx, rx - lx, top);                                   // shaft floor
      solids.push([lx, top + 2.3, 1.2, H - 2.3, 'stone']);                  // hanging wall: walk under it into the shaft
      if (isl) solids.push([rx, top - 1, 2.4, H + 1]); else solids.push([rx, -2, 2.4, top + H + 2, 'stone']); // tall stone pillar
      for (let y = top + 2; y < top + H; y += 1.6) coins.push([lx + 1.2 + gapW / 2, y]);
      coins.push([rx + 1.2, top + H + 1]);
      x = rx + 2.4 + 2.5 + r() * 1.5; top = Math.max(isl ? -1 : 0, Math.min(Math.max(5, top), top + H - 4));
    },
    // bounce pad launches you over a wide pit up to a high ledge
    spring(d) {
      ground(x, 4, top); solids.push([x + 2.2, top, 1.3, 0.45, 'spring']);
      const gap = 4.5 + d * 1.5, ny = Math.min(Math.max(5, top), top + 3 + Math.round(r() * 2));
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
      x += 4.4; top = Math.min(Math.max(6, top), ny);
    },
    // a floor of spikes with small pads to hop across: land on the pads, never on the floor
    spikes(d) {
      const L = 8 + d * 6 + r() * 3, v = vari('spikes', 3);
      ground(x, L + 4, top);
      if (v === 1) { // a raft slides back and forth over the spike bed
        spikes.push([x + 2, top, L]);
        movers.push([x + 2 + L / 2 - 1.3, top + 0.9, 2.6, 0.5, 'x', L / 2 - 1.6, 1 + d * 0.6]);
        for (let i = 1; i < 4; i++) coins.push([x + 2 + L * i / 4, top + 2.6]);
        x += L + 4 + 2.5 + r(); return;
      }
      if (v === 2) { // short spike strips in a row: hop, land, hop
        let sx = x + 2;
        while (sx < x + L) { const sw = 1.3 + r() * (0.6 + d * 0.8); spikes.push([sx, top, sw]); coins.push([sx + sw / 2, top + 2]); sx += sw + 1.8 + r() * 1.4; }
        x += L + 4 + 2.5 + r(); return;
      }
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
      const count = 3 + Math.round(d * 2 + r()), sp = pick(3, 3.9), L = count * sp + 4, v = vari('fire', 3);
      ground(x, L, top);
      for (let i = 0; i < count; i++) fires.push([x + 3 + i * sp, top, v === 0 ? i * (0.55 - d * 0.15) : v === 1 ? (i % 2) * 0.8 : (count - i) * 0.4]);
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
      const gap = 11 + d * 5, ny = Math.max(-1, Math.min(Math.max(5, top), top + Math.round(pick(-1, 3))));
      portals.push([x + 2.6, top, x + 4 + gap + 1.2, ny]);
      coins.push([x + 4 + gap * 0.5, top + 2]);
      x += 4 + gap; top = ny;
    },
    // ---- Deep Reef pieces (swim physics)
    // bubble vent: a column of rising water over a pit lifts you to a ledge far too high to swim to
    vent(d) {
      ground(x, 3.5, top);
      const vw = 2.2, gapR = 2.4 + d * 1.2, ny = Math.min(Math.max(7.5, top), top + 5.5 + Math.round(r() * (1 + d)));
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


  Object.assign(P, {
    // block row over open ground: bricks (some hide coins), a prize block with this world's power-up
    bricks(d) {
      const L = 12 + Math.round(r() * 4);
      ground(x, L, top);
      const bx = x + 3 + Math.floor(r() * 2), by = top + 3.2, n = 4 + Math.floor(r() * 2), pi = 1 + Math.floor(r() * (n - 2));
      for (let i = 0; i < n; i++) {
        if (i === pi) solids.push([bx + i, by, 1, 1, 'prize', nextPower()]);
        else if (i === n - 1 && r() < 0.5) solids.push([bx + i, by, 1, 1, 'prize', 'coin']);
        else solids.push([bx + i, by, 1, 1, 'brick', r() < 0.35 ? 'coin' : 0]);
      }
      if (r() < 0.6) { const hy = by + 3.4; solids.push([bx + n + 1.5, hy - 0.2, 1, 1, 'brick', 'coin'], [bx + n + 2.5, hy - 0.2, 1, 1, 'prize', 'coins']); }
      for (let i = 0; i < n; i++) coins.push([bx + i + 0.5, by + 1.7]);
      if (k > 0) { const g = FOES[style.foes]?.ground || ['walker']; enemies.push([g[0], x + L - 3, top, x + 2, x + L - 1]); }
      x += L;
    },
    // vertical climb: zig-zag ledges up a tall cliff, flyers on the way, a Sun Gem tucked off the route
    climb(d) {
      const H = Math.round(10 + r() * 4 + d * 4), steps = Math.ceil(H / 2.4), W = 9;
      ground(x, W + 2, top);
      for (let i = 1; i <= steps; i++) {
        const lx = x + (i % 2 ? 1.2 : W - 3.4), ly = top + i * (H / steps);
        solids.push([lx, ly - 0.6, 3.2, 0.6, 'oneway']); coins.push([lx + 1.6, ly + 1.2]);
        if (i === Math.floor(steps / 2) && FOES[style.foes]?.air) { const a = FOES[style.foes].air; enemies.push([a[0], x + W / 2 + 1, ly + 1.2, x + 1, x + W]); }
      }
      solids.push([x + W + 2, -2, 3.5, top + H + 2, style.stone ? 'stone' : undefined].filter(v => v !== undefined)); // cliff top
      const gx0 = x - 0.5; solids.push([gx0, top + H + 1.2, 2, 0.6, 'oneway']); gems.push([gx0 + 1, top + H + 2.6]);
      x += W + 2 + 3.5; top = top + H;
    },
    // cave: a long low stone ceiling; a narrow skylight (reached from a ledge) leads up to a secret on the roof
    cave(d) {
      const L = 18 + Math.round(d * 6), ch = top + 3.6, hole = x + 6 + Math.floor(r() * (L - 12));
      ground(x, L, top);
      solids.push([x, ch, hole - x, 1.4, 'stone'], [hole + 1.8, ch, x + L - hole - 1.8, 1.4, 'stone']); // open skylight: hop up through it
      solids.push([hole + 0.1, top + 1.7, 1.6, 0.5, 'oneway']); coins.push([hole + 0.9, ch + 1]);
      for (let i = 0; i < 5; i++) coins.push([hole + 2.8 + i * 1.2, ch + 3]);
      gems.push([x + L - 1.5, ch + 3.2]);
      coins.push([hole + 0.5, top + 1.8]);
      const g = FOES[style.foes]?.ground || ['walker'];
      enemies.push([g[Math.floor(r() * g.length)], x + L * 0.35, top, x + 1, hole - 1], [g[0], x + L * 0.75, top, hole + 2, x + L - 1]);
      solids.push([x + 3, top + 2.1, 1, 1, 'hidden', 'coins']);
      x += L;
    },
    // timed switch bridge: press the button, race across a bridge that only exists for a few seconds
    switchBridge(d) {
      ground(x, 5, top); solids.push([x + 2, top, 1.3, 0.45, 'switch']);
      const G = Math.round(7 + d * 3);
      solids.push([x + 5, top - 0.5, G, 0.5, 'swB']);
      for (let i = 1; i < 4; i++) coins.push([x + 5 + G * i / 4, top + 1.2]);
      x += 5 + G;
      // gem cage made of A-blocks, which vanish while the switch is on
      const L = 9; ground(x, L, top);
      const cx = x + 5; solids.push([cx, top, 0.6, 2.2, 'swA'], [cx + 2.4, top, 0.6, 2.2, 'swA'], [cx, top + 2.2, 3, 0.6, 'swA']); gems.push([cx + 1.5, top + 1]);
      x += L;
    },
    // speedway: speed pads fling you across a chain of gaps; a gem floats over the last, widest one
    speedway(d) {
      const segs = 3 + Math.round(r() + d);
      for (let i = 0; i < segs; i++) {
        const w = 6 + Math.round(r() * 3); ground(x, w, top); solids.push([x + 1, top, 2, 0.25, 'boost', 1]);
        for (let j = 0; j < 4; j++) coins.push([x + 3 + j * 1.2, top + 1]);
        x += w;
        const g = i === segs - 1 ? 8.5 : 4 + r() * (2 + d * 2);
        if (i === segs - 1) gems.push([x + g / 2, top + 3.6]); else arc(x, x + g, top);
        x += g;
      }
    },
    // enemy gauntlet: a wide arena with a mixed crowd from this world, and a star block to turn the tables
    gauntlet(d) {
      const L = 18 + Math.round(d * 4); ground(x, L, top);
      const f = FOES[style.foes] || { ground: ['walker'] };
      for (let i = 0; i < 2 + Math.round(d); i++) enemies.push([f.ground[i % f.ground.length], x + 4 + i * 5, top, x + 1, x + L - 1]);
      if (f.air) enemies.push([f.air[0], x + L / 2, top + 3.2, x + 2, x + L - 2]);
      solids.push([x + 2.5, top + 3.2, 1, 1, 'prize', 'star'], [x + 3.5, top + 3.2, 1, 1, 'brick', 'coin']);
      coins.push([x + L - 3, top + 1.2], [x + L - 2, top + 1.2]);
      x += L;
    },
    // secret sky: invisible blocks lead up to a coin cloud with a gem (one stray coin hints at the first)
    secretSky(d) {
      const L = 11; ground(x, L, top);
      solids.push([x + 3, top + 3.2, 1, 1, 'hidden', 'coin'], [x + 6, top + 5.6, 1, 1, 'hidden', 'coin']);
      coins.push([x + 3.5, top + 2.1]);
      solids.push([x + 7.5, top + 8.4, 4, 0.6, 'oneway']);
      for (let i = 0; i < 4; i++) coins.push([x + 8 + i, top + 9.8]);
      gems.push([x + 11, top + 10]);
      x += L;
    },
    // ice vault: a gem sealed in a little stone hut behind an ice wall; the Ember power nearby melts it
    iceVault(d) {
      const L = 14; ground(x, L, top); solids.push([x + 2.5, top + 3.2, 1, 1, 'prize', 'fire']);
      const hx = x + 7;
      solids.push([hx, top, 0.8, 2, 'iceblock'], [hx + 3.2, top, 0.8, 2, 'stone'], [hx, top + 2, 4, 0.6, 'stone']);
      gems.push([hx + 2, top + 0.9]); coins.push([hx + 2, top + 3.4]);
      x += L;
    },
    // sky gap: a wide chasm crossed on floating islands; some bob, some drop away under your feet
    islands(d) {
      const n = 3 + Math.round(r() + d * 1.5), v = vari('islands', 4); let iy = top;
      for (let i = 0; i < n; i++) {
        const gap = 2.6 + r() * (1 + d * 1.3), w = Math.max(2.2, 4.2 - d * 1.4 + r() * 1.5);
        const step = v === 0 ? [-1, 0, 1, 1.5][Math.floor(r() * 4)] : v === 1 ? 1 : v === 2 ? (i < n / 2 ? -1.2 : 1.2) : (i % 2 ? -1.4 : 1.4);
        const ny = Math.max(isl ? -1 : 0.5, Math.min(Math.max(5, top + 2), iy + step));
        arc(x, x + gap, Math.max(iy, ny)); x += gap;
        const roll = i === n - 1 ? 0 : r();
        if (roll > 0.72 && d > 0.3) movers.push([x, ny - 0.6, w, 0.6, 'y', 0.8 + d * 0.6, 0.7 + d * 0.5]);            // bobbing island
        else if (roll > 0.5) solids.push([x, ny - 0.6, w, 0.6, 'crumble', Math.max(0.45, 0.75 - d * 0.25)]);        // falls when you land
        else solids.push([x, ny - 1.6, w, 1.6]);                                                                    // solid floating island
        if (i === 1 && r() < 0.5) coins.push([x + w / 2, ny + 3]);
        x += w; iy = ny;
      }
      top = iy; x += 2.6 + r() * (1 + d);
    },
    // rockfall: a passage under an overhang where rocks shake loose and drop as you pass; keep moving
    rockfall(d) {
      const L = 14 + Math.round(d * 6 + r() * 5), cy = top + pick(5.2, 7), v = vari('rockfall', 4);
      if (v === 2) { // broken bridge: a gap in the middle of the passage, rocks dropping on both banks
        const a = Math.round(L * pick(0.35, 0.55)), gap = 2.6 + r() * (0.6 + d);
        ground(x, a, top); ground(x + a + gap, L - a, top);
        solids.push([x + 1, cy, a - 1.5, 1.4, 'stone'], [x + a + gap + 0.5, cy, L - a - 1.5, 1.4, 'stone']);
        for (const [s0, s1] of [[x + 2.5, x + a - 1.2], [x + a + gap + 2, x + L + gap - 2]]) for (let rx = s0; rx < s1; rx += 2.4 + r() * 1.8) rocks.push([rx, cy, top]);
        arc(x + a, x + a + gap, top);
        x += L + gap; return;
      }
      ground(x, L, top);
      if (v === 3) { // low hall then a tall one: the low rocks land fast, the high ones take a while
        const m = x + L * pick(0.4, 0.6), lowY = top + 4.4;
        solids.push([x + 1, lowY, m - x - 1, 1.4, 'stone'], [m, cy + 0.8, x + L - 1 - m, 1.4, 'stone']);
        for (let rx = x + 3; rx < m - 1; rx += 2.2 + r() * 1.5) rocks.push([rx, lowY, top]);
        for (let rx = m + 1.5; rx < x + L - 2.5; rx += 2.8 + r() * 1.5) { rocks.push([rx, cy + 0.8, top]); coins.push([rx + 1.3, top + 1.3]); }
        x += L; return;
      }
      solids.push([x + 1, cy, L - 2, 1.4, 'stone']);
      if (v === 1) { // rocks hang in clusters; the coins mark the safe pockets between them
        let rx = x + 3.2 + r();
        while (rx < x + L - 3) {
          const c = 2 + (r() < 0.4 ? 1 : 0);
          for (let i = 0; i < c && rx + i * 0.9 < x + L - 2; i++) rocks.push([rx + i * 0.9, cy, top]);
          coins.push([rx + c * 0.9 + 1.2, top + 1.3]);
          rx += c * 0.9 + 3.2 + r() * 2;
        }
      } else {
        for (let rx = x + 3 + r() * 1.5; rx < x + L - 2.5; rx += 2.2 + r() * (2.4 - d)) { rocks.push([rx, cy, top]); if (r() < 0.6) coins.push([rx, top + 1.3]); }
        const g = FOES[style.foes]?.ground; if (g && r() < 0.5) enemies.push([g[Math.floor(r() * g.length)], x + L * 0.6, top, x + 2, x + L - 2]);
      }
      x += L;
    },
    // descent: hop down a stair of floating ledges to lower ground (crows on the way in later worlds)
    descent(d) {
      const steps = 3 + Math.round(r() * 2), drop = Math.min(top - (isl ? -1 : 0.5), steps * 1.3);
      const per = drop / steps;
      for (let i = 1; i <= steps; i++) {
        const gap = 2.4 + r() * (1 + d), w = 2.6 + r() * 1.6, ny = top - per * i;
        arc(x, x + gap, top - per * (i - 1)); x += gap;
        solids.push([x, ny - 0.6, w, 0.6, i % 2 && r() < 0.4 + d * 0.3 ? 'crumble' : 'oneway', 0.6]);
        x += w;
      }
      const a = FOES[style.foes]?.air; if (a && d > 0.4) enemies.push([a[0], x - 4, top + 1.5, x - 10, x]);
      top = Math.round((top - drop) * 2) / 2; x += 2 + r() * 1.5;
    },
    // spring chain: bounce pads on little posts over a run of pits
    springs(d) {
      const c = 2 + Math.round(r() + d);
      for (let i = 0; i < c; i++) {
        ground(x, 2.6, top); solids.push([x + 0.6, top, 1.3, 0.45, 'spring']);
        const gap = 4 + r() * (1 + d * 1.5);
        coins.push([x + 2.6 + gap * 0.3, top + 5.5], [x + 2.6 + gap * 0.6, top + 6.2]);
        x += 2.6 + gap; top = Math.max(isl ? -1 : 0.5, Math.min(Math.max(5, top), top + [-1, 0, 1, 2][Math.floor(r() * 4)]));
      }
    },
    // bonus rift: an optional gate up on a ledge warps you to a coin room in the sky; walk off its end to drop back down
    bonusRift(d) {
      const L = 20, ry = top + 11;
      ground(x, L, top);
      solids.push([x + 3, top + 2.4, 4, 0.6, 'oneway'], [x + 3, ry - 0.7, 12, 0.7, 'oneway'], [x + 8, ry + 2.3, 5, 0.6, 'oneway']);
      portals.push([x + 5.6, top + 3, x + 4.2, ry]);
      for (let i = 0; i < 8; i++) coins.push([x + 6 + i * 1.1, ry + 1]);
      for (let i = 0; i < 4; i++) coins.push([x + 8.8 + i * 1.1, ry + 4]);
      gems.push([x + 14.2, ry + 1.2]);
      enemies.push([(FOES[style.foes]?.ground || ['walker'])[0], x + 13, top, x + 9, x + L - 1]);
      x += L;
    },
    // spring tower: bounce from ledge to ledge up a cliff face
    springTower(d) {
      const W = 11, floors = 2 + Math.round(r() * 0.6 + d * 0.6);
      ground(x, W, top); solids.push([x + 6.5, top, 1.3, 0.45, 'spring']);
      for (let i = 1; i <= floors; i++) {
        const left = i % 2, ly = top + i * 5, lx = left ? x + 1 : x + 5.5;
        solids.push([lx, ly - 0.6, 4, 0.6, 'oneway']);
        if (i < floors) solids.push([left ? lx + 0.4 : lx + 2.3, ly, 1.3, 0.45, 'spring']);
        coins.push([lx + 1, ly + 1.2], [lx + 3, ly + 1.2], [x + W / 2, ly - 2]);
      }
      solids.push([x + W, -2, 4, top + floors * 5 + 2, style.stone ? 'stone' : undefined].filter(v => v !== undefined));
      x += W + 4; top += floors * 5;
    },
    // fork: crumbling planks up high (coins and a gem), or a ferry down low
    fork(d) {
      const S = 15 + Math.round(d * 4), n = 4, st = S / n;
      ground(x, 5, top); solids.push([x + 1.6, top + 2.4, 2.4, 0.6, 'oneway']);
      x += 5;
      for (let i = 0; i < n; i++) { solids.push([x + 0.4 + i * st, top + 4.4, 1.9, 0.6, 'crumble', Math.max(0.42, 0.65 - d * 0.2)]); coins.push([x + 1.3 + i * st, top + 6.2]); }
      gems.push([x + S - 1, top + 7.6]);
      movers.push([x + S / 2 - 1.5, top - 0.5, 3, 0.6, 'x', S / 2 - 2.2, 0.9 + d * 0.5]);
      coins.push([x + S / 3, top + 1.5], [x + S * 2 / 3, top + 1.5]);
      x += S;
    },
    // orb field: short islands with a spiked orb sweeping each gap; jump when it swings away
    orbField(d) {
      const n = 2 + Math.round(d), gap = 3.4 + d * 0.6;
      for (let i = 0; i < n; i++) {
        orbs.push([x + gap / 2, top + 1.6, 2, (1.3 + d * 0.6) * (i % 2 ? 1 : -1), 1]);
        arc(x, x + gap, top, 2); x += gap;
        ground(x, 5, top); x += 5;
      }
      x += 2.4;
    },
    // pistons: a row of platforms bobbing up and down at different speeds
    pistons(d) {
      const n = 3 + Math.round(r() + d);
      x += 2;
      for (let i = 0; i < n; i++) {
        movers.push([x, top + 0.2, 2.3, 0.6, 'y', 1.1 + d * 0.4, 0.9 + d * 0.4 + (i % 3) * 0.3]);
        coins.push([x + 1.15, top + 3.6]); x += 2.3 + 2.2 + d * 0.5;
      }
    },
    // headwind: reversed speed pads fling you back toward spikes; hop over them
    headwind(d) {
      const n = 2 + Math.round(d);
      for (let i = 0; i < n; i++) {
        ground(x, 10, top);
        spikes.push([x + 2.5, top, 1.5]); solids.push([x + 6, top, 2, 0.25, 'boost', -1]);
        arc(x + 5.5, x + 8.5, top, 2); x += 10;
      }
    },
    // joyride: no danger, just speed: a long boosted run through waves of coins
    joyride(d) {
      const L = 34; ground(x, L, top);
      for (const o of [1, 12, 23]) solids.push([x + o, top, 2, 0.25, 'boost', 1]);
      for (let i = 0; i < 24; i++) coins.push([x + 4 + i * 1.2, top + 1.3 + Math.max(0, Math.sin(i * 0.55)) * 1.6]);
      x += L;
    },
    // ---- Haunted pieces
    // ghost gallery: a long low-ceilinged hall; chandeliers drop from the ceiling while ghosts drift after you
    hauntHall(d) {
      const L = 22 + Math.round(d * 6), cy = top + 5;
      ground(x, L, top);
      solids.push([x + 1, cy, L - 2, 1.4, 'stone']);
      for (let rx = x + 4; rx < x + L - 3; rx += 4.2 - d * 0.8 + r() * 0.8) { rocks.push([rx, cy, top]); coins.push([rx + 1.4, top + 1.3]); }
      for (let i = 0; i < 1 + Math.round(d * 1.5); i++) enemies.push(['ghost', x + 8 + i * 7, top + 1.8, x + 2, x + L - 2]);
      spikes.push([x + L * 0.45, top, 1.6 + d * 0.6]);
      x += L;
    },
    // grand staircase: crumbling steps climb over a pit, a bat guards the landing; then a drop down the far side
    grandStairs(d) {
      const steps = 4 + Math.round(d * 2), rise = 1.1, run = 2.7 + d * 0.5, sw = Math.max(1.4, 2 - d * 0.5);
      for (let i = 0; i < steps; i++) {
        const py = top + 0.4 + i * rise;
        solids.push([x + 1.6 + i * run, py, sw, 0.5, 'crumble', Math.max(0.4, 0.62 - d * 0.18)]);
        if (i % 2) coins.push([x + 1.6 + i * run + sw / 2, py + 1.6]);
      }
      const ly = top + 0.4 + steps * rise - 0.3, lx = x + 1.6 + steps * run;
      solids.push([lx, ly - 0.6, 3.4, 0.6, 'oneway']);
      enemies.push(['bat', lx + 1.7, ly + 2.4, lx - 3, lx + 5]);
      coins.push([lx + 1.7, ly + 1.2]);
      x = lx + 3.4 + 3 + d; top = Math.min(Math.max(5, top), top + 1);
    },
    // trapdoor floor: the hall floor is rotten planks over a pit; they fall away under you, so keep running
    trapdoors(d) {
      const n = 6 + Math.round(d * 4), pw = 1.7, gap = 0.5 + d * 0.5;
      ground(x, 3, top); x += 3;
      for (let i = 0; i < n; i++) {
        solids.push([x + i * (pw + gap), top - 0.5, pw, 0.5, 'crumble', Math.max(0.28, 0.42 - d * 0.12)]);
        if (i % 3 === 1) coins.push([x + i * (pw + gap) + pw / 2, top + 1.2]);
      }
      if (d > 0.5) enemies.push(['ghost', x + n * (pw + gap) * 0.6, top + 2.2, x, x + n * (pw + gap)]);
      x += n * (pw + gap) + 0.3;
    },
    // mini tunnel: a crawlspace only a Tiny Seed fits through; everyone else climbs over
    tunnelMini(d) {
      ground(x, 4, top); solids.push([x + 1.2, top + 3.2, 1, 1, 'prize', 'mini']);
      x += 4; const L = 8;
      ground(x, L, top);
      solids.push([x, top + 2.2, 1.6, 0.6, 'oneway']);
      solids.push([x + 2, top + 1.05, L - 2, 3.2, 'stone']);
      gems.push([x + L / 2 + 1, top + 0.5]); coins.push([x + 3, top + 0.5], [x + L - 1, top + 0.5]);
      x += L;
    },
  });

  // ---- build: warm-up, then a run of set-pieces that never repeats back to back
  ground(x, 20, 0); x += 20; coins.push([5, 1.2]);
  // each level follows its own hand-written script of set-pieces (see PLANS): no two levels share a structure
  const script = plan.script.map(k => isl && ['chimney', 'climb', 'cave', 'tunnelMini', 'iceVault'].includes(k) ? 'pillars' : k);
  // plus three wildcard beats drawn at random (two in the opening worlds), so levels run longer and no two share the same extras
  const swim = style.foes === 'reef';
  const pool = ['islands', 'rockfall', 'descent', 'springs', 'bonusRift', 'springTower', 'fork', 'orbField', 'pistons', 'headwind', 'joyride', 'fire', 'spinner', 'orbit']
    .filter(k => !script.includes(k) && !(isl && ['rockfall', 'springTower'].includes(k)) && !(swim && ['fire', 'springs', 'springTower', 'headwind', 'joyride'].includes(k)) && !(n < 7 && ['orbField', 'fire', 'spinner', 'orbit', 'headwind'].includes(k)));
  for (let i = n < 5 ? 2 : 3; i > 0 && pool.length; i--) {
    const w = pool.splice(Math.floor(r() * pool.length), 1)[0];
    script.splice(1 + Math.floor(r() * (script.length - 1)), 0, w);
  }
  const count = script.length;
  const seq = []; let sinceCp = 0;
  for (k = 0; k < count; k++) {
    const prog = k / (count - 1), d = Math.min(style.hard || 1, diff * (style.hard || 1) * (0.6 - diff * 0.05 + (0.5 + diff * 0.2) * prog)); // ramps up within the level, steeper in later worlds
    const kind = script[k];
    P[kind](d); seq.push(kind);
    if (style.wet) top = Math.min(top, 1); // liquid worlds come back down to the waterline, so the pits stay full
    // rest ground: a breather; checkpoints here, the odd box, rarely a single enemy
    const w = Math.round(r() < 0.3 + diff * 0.2 ? pick(3, 4) : pick(5, 10 - diff * 3)); // later worlds give shorter breathers
    const ice = style.ice && k > 0 && r() < 0.6;
    ground(x, w, top, ice);
    sinceCp++;
    if (sinceCp >= (diff > 0.6 ? 5 : 4) && k < count - 2) { /* checkpoints are rare: a few per level */ checkpoints.push([x + 1.2, top]); sinceCp = 0; }
    else if (w >= 6 && enemyCount < 2 + Math.floor(diff * 3) && k > 1 && r() < 0.4 + diff * 0.25) { // ground foe from this world's roster
      const g = FOES[style.foes]?.ground || ['walker'];
      enemies.push([g[Math.floor(r() * g.length)], x + w / 2, top, x + 1.5, x + w - 0.5]); enemyCount++;
    }
    else if (airCount < 2 + Math.round(diff) && k > 1 && FOES[style.foes]?.air && r() < 0.45) { // flying foe above the rest area
      const a = FOES[style.foes].air, kind = a[Math.floor(r() * a.length)];
      const y = kind === 'crow' ? top + 4.2 : kind === 'puffer' ? top + 2.4 : kind === 'bat' ? top + 3.6 : kind === 'jelly' ? top + 2.6 : top + 1.6;
      // never inside a block: drop lower until clear of every solid (skip if no clear spot above the floor)
      const blocked = yy => solids.some(b => b[4] !== 'invisible' && x + w / 2 > b[0] - 0.6 && x + w / 2 < b[0] + b[2] + 0.6 && yy + 1.2 > b[1] && yy - 0.2 < b[1] + b[3]);
      let yy = y; while (yy > top + 1.4 && blocked(yy)) yy -= 0.5;
      if (!blocked(yy)) { enemies.push([kind, x + w / 2, yy, x - 1, x + w + 1]); airCount++; }
    }
    else if (diff > 0.45 && shooters < (diff > 0.8 ? 2 : 1) && k > 2 && r() < 0.3 + diff * 0.15) { enemies.push(['shooter', x + w - 1.2, top]); shooters++; }
    if (w >= 5 && k > 0 && r() < 0.28) { // prize block over the rest area; shift it aside if a flyer hovers there
      const busy = enemies.some(e => Math.abs(e[1] - (x + w / 2)) < 1.6 && Math.abs(e[2] - (top + 3.4)) < 1.6);
      solids.push([busy ? x + 0.6 : x + w / 2 - 0.5, top + 3.2, 1, 1, 'prize', r() < 0.5 ? nextPower() : 'coins']);
    }
    x += w;
    // the gap into the next set-piece varies: some are a plain step, some a proper jump
    const g = r() < 0.4 ? 0 : pick(2.4, 3.2 + diff * 2);
    if (g) { arc(x, x + g, top); x += g; ground(x, 2.5, top); x += 2.5; }
  }

  // the end reads as a summit: a short climb up to a raised goal plateau
  x += 2.5;
  let goal;
  const fin = Math.floor(r() * 4);
  if (isl && fin % 2) { // a bounce pad on the last island launches you up to the goal cloud
    solids.push([x, top - 1, 4, 1], [x + 1.4, top, 1.3, 0.45, 'spring'], [x + 8, top + 5, 9, 1]);
    solids.push([x + 17, -2, 2, 40, 'invisible']);
    coins.push([x + 4.5, top + 7], [x + 6.5, top + 7.5]);
    goal = [x + 13, top + 6];
  } else if (isl) {
    solids.push([x, top + 1.5, 2.4, 1], [x + 3.5, top + 3, 2.4, 1], [x + 7, top + 4.5, 8, 1]);
    solids.push([x + 15, -2, 2, 40, 'invisible']);
    coins.push([x + 2.3, top + 4.4], [x + 5.8, top + 5.9]);
    goal = [x + 11.5, top + 5.5];
  } else if (fin === 1) { // cliff: zig-zag ledges up the face to a high plateau
    solids.push([x + 6, -2, 10, top + 8.5, 'stone'], [x + 3.6, top + 2.4, 2.4, 0.6, 'oneway'], [x + 0.6, top + 4.6, 2.4, 0.6, 'oneway'], [x + 3.6, top + 6.6, 2.4, 0.6, 'oneway']);
    ground(x - 2.5, 8.5, top);
    solids.push([x + 16, -2, 2, 40, 'invisible']);
    coins.push([x + 4.8, top + 4], [x + 1.8, top + 6.2], [x + 4.8, top + 8.2]);
    goal = [x + 11.5, top + 6.5];
  } else if (fin === 2) { // a lift rises out of the last pit to the goal ledge
    ground(x - 2.5, 5, top);
    movers.push([x + 3.2, top + 1.6, 2.6, 0.6, 'y', 2, 1.1]);
    solids.push([x + 7.4, -2, 9, top + 7, 'stone'], [x + 16.4, -2, 2, 40, 'invisible']);
    coins.push([x + 4.5, top + 4.5], [x + 4.5, top + 6]);
    goal = [x + 12, top + 5];
  } else if (fin === 3) { // bounce pad over a wide moat to a raised fort
    ground(x - 2.5, 6, top); solids.push([x + 1, top, 1.3, 0.45, 'spring']);
    solids.push([x + 8.5, -2, 10, top + 7.5], [x + 18.5, -2, 2, 40, 'invisible']);
    coins.push([x + 4, top + 6], [x + 6, top + 7.5], [x + 8, top + 7.5]);
    goal = [x + 14, top + 5.5];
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
    // every level hides exactly three Sun Gems: top up from the highest coins if the script placed fewer
  const extra = coins.filter(c => c[1] > top + 3).sort((a, b) => b[1] - a[1]);
  while (gems.length < 3 && extra.length) { const c = extra.shift(); gems.push([c[0], c[1] + 1.4]); }
  while (gems.length < 3) gems.push([x - 6 - gems.length * 3, top + 9]);
  return { solids, movers, checkpoints, coins, enemies, boxes, spikes, fires, orbs, portals, zones, rocks, goal, seq, gems: gems.slice(0, 3) };
}

// 40 levels, two per world. Each has its own script (the order of set-pieces), power-ups and finale,
// so the pair from one world shares a look but never a structure.
const PLANS = [
  ['Green Hills', 'meadow', null],
  ['Clover Climb', 'meadow', { powers: ['glide', 'double'], script: ['bricks', 'climb', 'upper', 'secretSky', 'mover', 'gauntlet', 'speedway', 'pillars'] }],
  ['Leafy Lane', 'autumn', { powers: ['glide', 'speed'], script: ['bricks', 'pillars', 'climb', 'secretSky', 'mover', 'upper', 'crumble', 'gauntlet'] }],
  ['Acorn Hollow', 'autumn', { powers: ['double', 'shield'], script: ['bricks', 'switchBridge', 'chimney', 'cave', 'spikes', 'mover', 'secretSky', 'crumble', 'pillars'] }],
  ['Dune Dash', 'desert', { powers: ['speed', 'double'], script: ['speedway', 'spikes', 'cave', 'pillars', 'switchBridge', 'chimney', 'speedway', 'crumble'] }],
  ['Pyramid Depths', 'desert', { powers: ['fire', 'mini'], script: ['bricks', 'cave', 'crumble', 'tunnelMini', 'spikes', 'gauntlet', 'iceVault', 'dash', 'pillars'] }],
  ['Sunny Shore', 'beach', { powers: ['glide', 'magnet'], script: ['mover', 'spring', 'bricks', 'secretSky', 'pillars', 'upper', 'speedway', 'crumble'] }],
  ['Coral Cove', 'beach', { powers: ['mini', 'double'], script: ['bricks', 'switchBridge', 'mover', 'spring', 'gauntlet', 'tunnelMini', 'pillars', 'mover', 'secretSky'] }],
  ['Bog Hop', 'swamp', { powers: ['mini', 'shield'], script: ['bricks', 'crumble', 'tunnelMini', 'lift', 'spikes', 'gauntlet', 'pillars', 'switchBridge', 'mover'] }],
  ['Mire Maze', 'swamp', { powers: ['double', 'glide'], script: ['lift', 'cave', 'crumble', 'upper', 'secretSky', 'mover', 'gauntlet', 'pillars', 'crumble'] }],
  ['Frost Peaks', 'snow', { powers: ['fire', 'double'], script: ['bricks', 'climb', 'iceVault', 'chimney', 'crumble', 'speedway', 'spring', 'pillars'] }],
  ['Glacier Gate', 'snow', { powers: ['fire', 'speed'], script: ['iceVault', 'cave', 'dash', 'mover', 'gauntlet', 'climb', 'crumble', 'iceVault'] }],
  ['Sugar Rush', 'candy', { powers: ['copter', 'double'], script: ['bricks', 'switchBridge', 'spring', 'blink', 'secretSky', 'chimney', 'blink', 'switchBridge'] }],
  ['Gumdrop Tower', 'candy', { powers: ['copter', 'glide'], script: ['spring', 'climb', 'blink', 'gauntlet', 'switchBridge', 'climb', 'speedway', 'pillars', 'spring'] }],
  ['Moonlit Run', 'night', { powers: ['fire', 'shield'], script: ['bricks', 'cave', 'mover', 'blink', 'gauntlet', 'lift', 'cave', 'secretSky', 'dash'] }],
  ['Owl Woods', 'night', { powers: ['mini', 'glide'], script: ['chimney', 'switchBridge', 'blink', 'mover', 'tunnelMini', 'climb', 'gauntlet', 'lift'] }],
  ['Cloud Climb', 'clouds', { powers: ['copter', 'glide'], script: ['bricks', 'vent', 'mover', 'pillars', 'blink', 'spring', 'secretSky', 'vent', 'crumble'] }],
  ['Breezy Bridges', 'clouds', { powers: ['glide', 'double'], script: ['spring', 'crumble', 'vent', 'switchBridge', 'mover', 'speedway', 'blink', 'secretSky', 'vent'] }],
  ['Magma Core', 'lava', { powers: ['fire', 'shield'], script: ['bricks', 'fire', 'cave', 'iceVault', 'crumble', 'chimney', 'gauntlet', 'lift', 'fire', 'mover'] }],
  ['Cinder Keep', 'lava', { powers: ['fire', 'mini'], script: ['fire', 'mover', 'tunnelMini', 'cave', 'switchBridge', 'fire', 'crumble', 'chimney', 'dash'] }],
  ['Blossom Peaks', 'blossom', { powers: ['glide', 'copter'], script: ['bricks', 'climb', 'upper', 'spring', 'secretSky', 'pillars', 'blink', 'climb', 'crumble'] }],
  ['Petal Pass', 'blossom', { powers: ['speed', 'double'], script: ['switchBridge', 'chimney', 'mover', 'speedway', 'lift', 'gauntlet', 'pillars', 'secretSky', 'spring'] }],
  ['Void Rift', 'void', { powers: ['double', 'star'], script: ['portal', 'orbit', 'blink', 'spinner', 'secretSky', 'crumble', 'orbit', 'switchBridge', 'portal'] }],
  ['Star Abyss', 'void', { powers: ['copter', 'shield'], script: ['spinner', 'switchBridge', 'orbit', 'portal', 'blink', 'bricks', 'spinner', 'crumble', 'orbit', 'portal'] }],
  ['Deep Reef', 'reef', { powers: ['mini', 'shield'], script: ['vent', 'current', 'tunnelMini', 'cave', 'mover', 'secretSky', 'pillars', 'vent'] }],
  ['Sunken Temple', 'reef', { powers: ['mini', 'double'], script: ['bricks', 'vent', 'current', 'spikes', 'cave', 'crumble', 'mover', 'tunnelMini', 'vent'] }],
  ['Haunted Hollow', 'grave', { powers: ['fire', 'shield'], script: ['bricks', 'cave', 'switchBridge', 'blink', 'gauntlet', 'chimney', 'secretSky', 'crumble', 'lift'] }],
  ['Crypt Crawl', 'grave', { powers: ['mini', 'fire'], script: ['crumble', 'spikes', 'cave', 'mover', 'tunnelMini', 'blink', 'switchBridge', 'chimney', 'gauntlet'] }],
  ['Neon Heights', 'city', { powers: ['copter', 'fire'], script: ['bricks', 'lift', 'speedway', 'chimney', 'switchBridge', 'mover', 'secretSky', 'climb', 'gauntlet'] }],
  ['Skyline Sprint', 'city', { powers: ['speed', 'glide'], script: ['speedway', 'mover', 'dash', 'blink', 'bricks', 'lift', 'speedway', 'spring', 'gauntlet'] }],
  ['Crystal Caverns', 'cave', { powers: ['fire', 'mini'], script: ['cave', 'rockfall', 'iceVault', 'pillars', 'tunnelMini', 'crumble', 'secretSky', 'rockfall', 'climb'] }],
  ['Geode Depths', 'cave', { powers: ['double', 'shield'], script: ['bricks', 'rockfall', 'chimney', 'cave', 'spikes', 'lift', 'switchBridge', 'crumble', 'rockfall', 'gauntlet'] }],
  ['Haunted Halls', 'haunt', { powers: ['fire', 'glide'], script: ['hauntHall', 'blink', 'grandStairs', 'spikes', 'islands', 'trapdoors', 'secretSky', 'spinner', 'hauntHall', 'chimney', 'gauntlet', 'portal', 'trapdoors'] }],
  ['Phantom Gallery', 'haunt', { powers: ['copter', 'mini'], script: ['trapdoors', 'spinner', 'tunnelMini', 'grandStairs', 'hauntHall', 'blink', 'portal', 'islands', 'spikes', 'chimney', 'trapdoors', 'spinner', 'hauntHall', 'gauntlet'] }],
  ['Sky Ruins', 'ruins', { powers: ['copter', 'glide'], script: ['spinner', 'portal', 'vent', 'mover', 'switchBridge', 'orbit', 'secretSky', 'spring', 'crumble'] }],
  ['Last Light', 'ruins', { powers: ['copter', 'star', 'double'], script: ['portal', 'spinner', 'orbit', 'switchBridge', 'blink', 'mover', 'secretSky', 'spring', 'crumble', 'dash', 'vent', 'gauntlet'] }],
  ['Toadstool Glen', 'mush', { powers: ['double', 'copter'], script: ['bricks', 'springs', 'springTower', 'bonusRift', 'pistons', 'descent', 'fork', 'gauntlet', 'joyride', 'spring', 'pillars'] }],
  ['Spore Summit', 'mush', { powers: ['glide', 'mini'], script: ['springTower', 'islands', 'tunnelMini', 'headwind', 'blink', 'descent', 'springs', 'bonusRift', 'orbField', 'mover', 'climb'] }],
  ['Mistwood Marsh', 'mist', { powers: ['shield', 'magnet'], script: ['pistons', 'cave', 'orbField', 'crumble', 'bonusRift', 'fork', 'rockfall', 'switchBridge', 'trapdoors', 'lift', 'gauntlet'] }],
  ['Lantern\u2019s End', 'mist', { powers: ['star', 'copter', 'fire'], script: ['headwind', 'grandStairs', 'pistons', 'spinner', 'fork', 'portal', 'springTower', 'hauntHall', 'orbField', 'blink', 'joyride', 'dash', 'trapdoors'] }],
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
    return !others.some(o => hit(s, o, pad) && !(o.k === 'spring' && Math.abs(o.y - s.y - s.h) < 0.01)) && /* a spring may stand on a ledge */ !moverZones.some(z => hit(s, z, 0.2));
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

export const LEVELS = PLANS.map(([name, t, plan], i) => ({ id: i, name, theme: THEMES[t], world: Math.floor(i / 2) + 1, ...sanitize(i === 0 ? level1 : generate(i + 1, { ...STYLES[t], deck: STYLES[t]?.deck || {}, wet: !!THEMES[t].hazard }, plan)) }));
