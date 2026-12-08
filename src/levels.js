// Level data + themes. Level 1 is hand-built; 2-10 are generated placeholders (seeded, always the same).
// Solids: [x, y, w, h, 'oneway'?]  Movers: [x, y, w, h, axis, range, speed]
// Enemies: ['walker', x, y, minX, maxX] | ['flyer', x, y]

export const THEMES = {
  meadow: { label: 'Meadow',  bg: 0x66d23e, fog: 0xa8dcf5, sky: 0xffffff, grass: 0x4fd41a, drip: 0x3cb814, dirt: 0xd98a4a, under: 0xb8693a, sun: 0xfff1d6, sunI: 1.45, hemiS: 0xbfe3ff, hemiG: 0x5a8a2a, hemiI: 0.75, trees: 'green' },
  autumn: { label: 'Autumn',  bg: 0xd98a3a, fog: 0xf3c99a, sky: 0xffcc99, grass: 0xe8902a, drip: 0xc8661c, dirt: 0x9a5a34, under: 0x7a4428, sun: 0xffd9a8, sunI: 1.4, hemiS: 0xffe0b8, hemiG: 0x804020, hemiI: 0.7, trees: 'mixed' },
  desert: { label: 'Desert',  bg: 0xe8c27a, fog: 0xf5ddb0, sky: 0xffe0b0, grass: 0xf0cf78, drip: 0xd9b056, dirt: 0xc9773e, under: 0xa85a30, sun: 0xfff0c8, sunI: 1.6, hemiS: 0xfff0d0, hemiG: 0xa07040, hemiI: 0.7, trees: 'bare' },
  beach:  { label: 'Beach',   bg: 0x5cc8e8, fog: 0xbfe8f5, sky: 0xe8fbff, grass: 0xf6e3a8, drip: 0xe6cc86, dirt: 0xe8b878, under: 0xc89858, sun: 0xfff6e0, sunI: 1.5, hemiS: 0xc8f0ff, hemiG: 0xc0a070, hemiI: 0.8, trees: 'green' },
  swamp:  { label: 'Swamp',   bg: 0x3e5a34, fog: 0x7a9a6a, sky: 0xa8c890, grass: 0x7a9a2a, drip: 0x56751a, dirt: 0x5a4a30, under: 0x3a3020, sun: 0xe0f0c0, sunI: 1.1, hemiS: 0xa0c090, hemiG: 0x303820, hemiI: 0.7, trees: 'mixed' },
  snow:   { label: 'Snow',    bg: 0xdbeaf5, fog: 0xe6f0fa, sky: 0xd8ecff, grass: 0xf4f8ff, drip: 0xd6e6f5, dirt: 0x7d8fa8, under: 0x5f6f88, sun: 0xf0f6ff, sunI: 1.3, hemiS: 0xe0f0ff, hemiG: 0x8090a8, hemiI: 0.85, trees: 'bare' },
  candy:  { label: 'Candy',   bg: 0xffc6e6, fog: 0xffe0f0, sky: 0xffd6f0, grass: 0xff8ac8, drip: 0xff62b0, dirt: 0xfff0e0, under: 0xe8c0a8, sun: 0xfff0f8, sunI: 1.4, hemiS: 0xffe0f0, hemiG: 0xc08aa0, hemiI: 0.8, trees: 'green' },
  night:  { label: 'Night',   bg: 0x1c2448, fog: 0x27305a, sky: 0x5866b0, grass: 0x3a9a5a, drip: 0x2c7a48, dirt: 0x6a4a5a, under: 0x4a3448, sun: 0x9fb4ff, sunI: 0.9, hemiS: 0x6070c0, hemiG: 0x202040, hemiI: 0.65, trees: 'green' },
  clouds: { label: 'Sky',     bg: 0x9fd6ff, fog: 0xcfeaff, sky: 0xeaf6ff, grass: 0xffffff, drip: 0xe8f2ff, dirt: 0xd8e6f5, under: 0xb8cce0, sun: 0xffffff, sunI: 1.4, hemiS: 0xe0f4ff, hemiG: 0x9ab0d0, hemiI: 0.85, trees: 'none' },
  lava:   { label: 'Volcano', bg: 0x3a1410, fog: 0x6a2410, sky: 0xff8a60, grass: 0x4a3a3a, drip: 0x2a2020, dirt: 0x6a3020, under: 0x8a2a10, underGlow: 0x6a1a00, sun: 0xffb080, sunI: 1.2, hemiS: 0xff9070, hemiG: 0x401010, hemiI: 0.7, trees: 'bare' },
};

const level1 = {
  solids: [
    [-10, -2, 30, 2], [24, -2, 14, 2], [42, -2, 22, 2], [70, -2, 40, 2],
    [-12, -2, 2, 30, 'invisible'], [108, 15, 2, 20, 'invisible'],
    [6, 2, 4, 1, 'oneway'], [12, 4, 4, 1, 'oneway'], [18, 6.5, 5, 1],
    [28, 0, 2, 7], [34, 0, 2, 9],
    [36, 9, 6, 1],
    [48, 0, 3, 3], [54, 0, 3, 5],
    [104, 0, 2, 14], [98, 3, 2, 14],
    [100, 15, 8, 1],
  ],
  movers: [[64, 2, 4, 0.6, 'x', 4, 1.2], [80, 1, 3, 0.6, 'y', 4, 1.0], [88, 5, 3, 0.6, 'x', 3, 1.6]],
  checkpoints: [[0, 0], [37, 10], [72, 0]],
  goal: [106, 16],
  coins: [[3, 1], [4.5, 1], [6, 1], [8, 4], [14, 6], [20.5, 8.5], [25, 1], [27, 1], [32, 3], [32, 6], [39, 11], [45, 1],
    [49.5, 4], [55.5, 6], [66, 4], [81.5, 4], [89.5, 7], [101, 8], [101, 12], [104, 17]],
  enemies: [['walker', 14, 0, 10, 19], ['walker', 60, 0, 57.2, 63.5], ['walker', 90, 0, 84, 96.5]],
};

// placeholder generator: ground sections joined by gaps or moving platforms, with blocks, ledges, coins, enemies
function generate(n) {
  let s = n * 7919 + 13;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const diff = n / 10;
  const solids = [[-10, -2, 20, 2], [-12, -2, 2, 30, 'invisible']], movers = [], coins = [[3, 1], [5, 1], [7, 1]], enemies = [], checkpoints = [[0, 0]];
  let x = 10;
  const sections = 6 + Math.floor(n / 2);
  for (let k = 0; k < sections; k++) {
    if (r() < 0.2 + diff * 0.25) { // moving-platform crossing
      const gap = 7 + r() * 2;
      movers.push([x + gap / 2 - 1.5, 0, 3, 0.6, 'x', gap / 2 - 2, 1 + r() * 0.6]);
      coins.push([x + gap / 2, 2.2]);
      x += gap;
    } else { // jumpable gap
      const gap = 2 + r() * (1.2 + diff * 1.8);
      coins.push([x + gap / 2, 2.6]);
      if (k > 1 && r() < diff * 0.15) enemies.push(['flyer', x + gap / 2, 3.2]);
      x += gap;
    }
    const w = 7 + Math.floor(r() * 8);
    solids.push([x, -2, w, 2]);
    const f = r();
    if (f < 0.35) {
      const bw = 2 + Math.floor(r() * 2), bh = 1.5 + Math.round(r() * 3) * 0.5, bx = x + 2 + r() * (w - bw - 3);
      solids.push([bx, 0, bw, bh]); coins.push([bx + bw / 2, bh + 1]);
    } else {
      if (f < 0.7) {
        const oy = 2.5 + r(), ox = x + 1 + r() * (w - 4);
        solids.push([ox, oy, 3, 1, 'oneway']); coins.push([ox + 1, oy + 2], [ox + 2, oy + 2]);
      }
      if (w >= 10 && k > 0 && r() < 0.2 + diff * 0.25) enemies.push(['walker', x + w / 2, 0, x + 1, x + w - 1]);
    }
    coins.push([x + 1.5, 1], [x + 3, 1]);
    if (k % 3 === 2) checkpoints.push([x + 1, 0]);
    x += w;
  }
  // finale: a wide raised goal plateau, with an invisible boundary past it
  solids.push([x, -2, 8, 3], [x + 8, -2, 2, 30, 'invisible']);
  coins.push([x + 2, 2.5], [x + 3.5, 2.5]);
  return { solids, movers, checkpoints, coins, enemies, goal: [x + 5.5, 1] };
}

const ORDER = [
  ['Green Hills', 'meadow'], ['Leafy Lane', 'autumn'], ['Dune Dash', 'desert'], ['Sunny Shore', 'beach'], ['Bog Hop', 'swamp'],
  ['Frost Peaks', 'snow'], ['Sugar Rush', 'candy'], ['Moonlit Run', 'night'], ['Cloud Climb', 'clouds'], ['Magma Core', 'lava'],
];
export const LEVELS = ORDER.map(([name, t], i) => ({ name, theme: THEMES[t], ...(i === 0 ? level1 : generate(i + 1)) }));
