// Level select + level-complete panels. Choosing a level reloads with ?level=N.
const KEY = 'lanternrun.progress';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const hex = n => '#' + n.toString(16).padStart(6, '0');

export function initMenu(levels, current, openAtStart) {
  const root = document.getElementById('menu');
  const done = document.getElementById('done');
  let open = false;

  // ---- world map: one island archipelago, each world a patch of land with its own landmarks,
  // a winding sand path linking the level spots in order. Hover a spot to preview, click to play.
  const POS = [[170, 610], [330, 505], [505, 420], [430, 690], [625, 640], [805, 735], [845, 525], [690, 360], [560, 185], [1035, 650], [1005, 420], [1185, 300], [1230, 735], [1385, 530], [1425, 175]];
  const SKYISLE = new Set(['Sky', 'Ruins']);
  const shade = (n, k) => { const r = Math.min(255, ((n >> 16) & 255) * k), g = Math.min(255, ((n >> 8) & 255) * k), b = Math.min(255, (n & 255) * k); return `rgb(${r | 0},${g | 0},${b | 0})`; };
  const blobPath = (cx, cy, r, seed) => { // wobbly closed island outline
    let d = '';
    for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI * 2, rr = r * (0.82 + 0.18 * Math.sin(a * 3 + seed) * Math.cos(a * 2 - seed));
      d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rr * 1.25).toFixed(1) + ',' + (cy + Math.sin(a) * rr * 0.8).toFixed(1); }
    return d + 'Z';
  };
  const ICON = { // little hand-drawn landmarks per world
    tree: (x, y, c = '#3fae44') => `<rect x="${x - 4}" y="${y - 4}" width="8" height="16" rx="3" fill="#7a4a2a"/><circle cx="${x}" cy="${y - 14}" r="17" fill="${c}"/><circle cx="${x - 6}" cy="${y - 20}" r="7" fill="#fff" opacity=".2"/>`,
    pine: (x, y, c = '#2f7a4a', snow) => `<rect x="${x - 3}" y="${y}" width="6" height="10" fill="#6a4028"/><path d="M${x} ${y - 38}L${x + 16} ${y + 2}H${x - 16}Z" fill="${c}"/>${snow ? `<path d="M${x} ${y - 38}L${x + 7} ${y - 20}H${x - 7}Z" fill="#fff"/>` : ''}`,
    cactus: (x, y) => `<rect x="${x - 6}" y="${y - 34}" width="12" height="40" rx="6" fill="#4caf50"/><rect x="${x - 20}" y="${y - 22}" width="8" height="16" rx="4" fill="#4caf50"/><rect x="${x + 12}" y="${y - 28}" width="8" height="14" rx="4" fill="#4caf50"/><rect x="${x - 14}" y="${y - 12}" width="10" height="6" fill="#4caf50"/><rect x="${x + 4}" y="${y - 18}" width="10" height="6" fill="#4caf50"/>`,
    dune: (x, y) => `<path d="M${x - 40} ${y}Q${x} ${y - 50} ${x + 40} ${y}Z" fill="#e8c27a"/><path d="M${x - 10} ${y}Q${x + 10} ${y - 36} ${x + 40} ${y}Z" fill="#d4a85a"/>`,
    palm: (x, y) => `<path d="M${x} ${y}Q${x + 6} ${y - 24} ${x + 2} ${y - 44}" stroke="#8a5a30" stroke-width="6" fill="none"/>${[-1, 1, -0.4, 0.4].map(k => `<path d="M${x + 2} ${y - 44}q${k * 26} -10 ${k * 34} 10" stroke="#3fae44" stroke-width="7" fill="none" stroke-linecap="round"/>`).join('')}`,
    reeds: (x, y) => [0, 8, 16].map(o => `<path d="M${x + o - 8} ${y}V${y - 28 - o}" stroke="#4a7a3a" stroke-width="3"/><rect x="${x + o - 11}" y="${y - 36 - o}" width="6" height="12" rx="3" fill="#7a4a2a"/>`).join(''),
    peak: (x, y) => `<path d="M${x - 44} ${y}L${x} ${y - 62}L${x + 44} ${y}Z" fill="#8a9ab8"/><path d="M${x} ${y - 62}L${x + 17} ${y - 38}L${x + 6} ${y - 42}L${x - 4} ${y - 34}L${x - 17} ${y - 38}Z" fill="#fff"/>`,
    lolly: (x, y) => `<rect x="${x - 2}" y="${y - 30}" width="4" height="30" fill="#fff"/><circle cx="${x}" cy="${y - 36}" r="13" fill="#ff7ab8"/><path d="M${x - 8} ${y - 36}a8 8 0 0 1 16 0" stroke="#fff" stroke-width="4" fill="none"/>`,
    moon: (x, y) => `<circle cx="${x}" cy="${y - 30}" r="14" fill="#fff6c0"/><circle cx="${x + 7}" cy="${y - 34}" r="12" fill="#27305a"/>`,
    cloud: (x, y) => `<g fill="#fff"><circle cx="${x - 14}" cy="${y}" r="12"/><circle cx="${x}" cy="${y - 8}" r="16"/><circle cx="${x + 16}" cy="${y}" r="12"/><rect x="${x - 26}" y="${y}" width="52" height="10" rx="5"/></g>`,
    volcano: (x, y) => `<path d="M${x - 56} ${y}L${x - 14} ${y - 64}H${x + 14}L${x + 56} ${y}Z" fill="#5a3a36"/><path d="M${x - 14} ${y - 64}H${x + 14}L${x + 6} ${y - 40}L${x} ${y - 52}L${x - 8} ${y - 36}Z" fill="#ff7a1a"/><ellipse cx="${x}" cy="${y - 66}" rx="16" ry="5" fill="#ffd040"/>`,
    blossom: (x, y) => `<rect x="${x - 4}" y="${y - 6}" width="8" height="18" rx="3" fill="#6a4a3a"/><circle cx="${x}" cy="${y - 18}" r="18" fill="#ffb0d0"/><circle cx="${x + 9}" cy="${y - 24}" r="9" fill="#ffd0e4"/>`,
    crystal: (x, y, c = '#b070ff') => `<path d="M${x} ${y - 40}L${x + 10} ${y - 12}L${x} ${y}L${x - 10} ${y - 12}Z" fill="${c}"/><path d="M${x + 14} ${y - 24}L${x + 21} ${y - 6}L${x + 14} ${y}L${x + 8} ${y - 8}Z" fill="${c}" opacity=".8"/><path d="M${x} ${y - 40}L${x + 10} ${y - 12}L${x} ${y}Z" fill="#fff" opacity=".25"/>`,
    coral: (x, y) => `<path d="M${x} ${y}V${y - 20}M${x} ${y - 12}l-10 -12M${x} ${y - 16}l10 -14M${x - 10} ${y - 24}v-8M${x + 10} ${y - 30}v-6" stroke="#ff7a5a" stroke-width="6" stroke-linecap="round" fill="none"/>`,
    tomb: (x, y) => `<path d="M${x - 11} ${y}V${y - 22}a11 11 0 0 1 22 0V${y}Z" fill="#8a88a8"/><path d="M${x} ${y - 24}v12M${x - 5} ${y - 19}h10" stroke="#4a4866" stroke-width="3"/>`,
    column: (x, y) => `<rect x="${x - 14}" y="${y - 4}" width="28" height="6" fill="#8a80c0"/><rect x="${x - 8}" y="${y - 38}" width="16" height="34" fill="#c8c0f0"/><rect x="${x - 13}" y="${y - 44}" width="26" height="7" fill="#8a80c0"/>`,
  };
  const LAND = { Meadow: ['tree', 'tree', 'tree'], Autumn: [['tree', '#e0802a'], ['tree', '#c84a2a'], ['tree', '#f0b030']], Desert: ['dune', 'cactus', 'cactus'], Beach: ['palm', 'palm', 'cloud'],
    Swamp: ['reeds', ['tree', '#4a6a3a'], 'reeds'], Snow: ['peak', ['pine', '#2f7a4a', 1], ['pine', '#2f7a4a', 1]], Candy: ['lolly', 'lolly', 'lolly'], Night: ['moon', ['pine', '#24405a'], ['pine', '#24405a']],
    Sky: ['cloud', 'cloud', 'cloud'], Volcano: ['volcano', ['crystal', '#ff6a2a'], 'tomb'], Blossom: ['blossom', 'blossom', 'blossom'], Void: [['crystal', '#b070ff'], ['crystal', '#7040ff'], ['crystal', '#ff70e0']],
    Reef: ['coral', 'coral', ['crystal', '#60d0ff']], Graveyard: ['tomb', 'tomb', ['tree', '#3a2e50']], Ruins: ['column', 'column', ['crystal', '#60d0ff']] };
  const OFF = [[-58, -24], [56, -30], [6, -62]];
  let sel = current;
  function render() {
    const prog = load(), N = levels.length;
    const P = levels.map((_, i) => POS[i] || [150 + (i % 8) * 180, 200 + Math.floor(i / 8) * 300]);
    let land = '', deco = '', path = '', nodes = '';
    // the continent: one big landmass behind everything (sky isles float separately)
    land += `<path d="M90 560Q120 380 330 400Q470 300 640 300Q820 260 960 330Q1150 220 1330 380Q1520 420 1500 640Q1480 830 1200 840Q900 870 640 820Q330 860 150 760Q60 690 90 560Z" fill="#3a8a4a"/>`;
    land += `<path d="M90 560Q120 380 330 400Q470 300 640 300Q820 260 960 330Q1150 220 1330 380Q1520 420 1500 640Q1480 830 1200 840Q900 870 640 820Q330 860 150 760Q60 690 90 560Z" fill="none" stroke="#8a5a34" stroke-width="22" transform="translate(0 16)" opacity=".85"/>`;
    levels.forEach((lv, i) => {
      const [x, y] = P[i], t = lv.theme, sky = SKYISLE.has(t.label), water = t.label === 'Reef';
      const g = t.label === 'Meadow' || i === 0 ? 0x6ac84a : t.grass;
      if (water) land += `<path d="${blobPath(x, y, 92, i)}" fill="#2a9ad0"/><path d="${blobPath(x, y, 70, i + 2)}" fill="#40b8e8"/>`;
      else {
        if (sky) land += `<path d="M${x - 70} ${y + 24}Q${x} ${y + 140} ${x + 70} ${y + 24}Z" fill="${shade(t.dirt, 0.8)}"/>`;
        land += `<path d="${blobPath(x, y + 14, sky ? 70 : 100, i)}" fill="${shade(t.dirt, 0.75)}"/><path d="${blobPath(x, y, sky ? 70 : 100, i)}" fill="${shade(g, 1)}"/><path d="${blobPath(x - 10, y - 8, sky ? 46 : 64, i + 1)}" fill="#fff" opacity=".1"/>`;
      }
      (LAND[t.label] || LAND.Meadow).forEach((ic, k) => { const [n, ...a] = Array.isArray(ic) ? ic : [ic]; deco += ICON[n](x + OFF[k][0], y + OFF[k][1], ...a); });
    });
    for (let i = 0; i < N - 1; i++) { const [x0, y0] = P[i], [x1, y1] = P[i + 1], mx = (x0 + x1) / 2 + (y1 - y0) * 0.2, my = (y0 + y1) / 2 - (x1 - x0) * 0.2;
      const unlocked = prog[i]; path += `<path d="M${x0} ${y0}Q${mx} ${my} ${x1} ${y1}" stroke="#a87a44" stroke-width="20" fill="none" stroke-linecap="round" opacity=".55"/><path d="M${x0} ${y0}Q${mx} ${my} ${x1} ${y1}" stroke="${unlocked ? '#f4d890' : '#e8d4a8'}" stroke-width="12" fill="none" stroke-linecap="round" stroke-dasharray="${unlocked ? '0' : '2 14'}"/>`; }
    levels.forEach((lv, i) => {
      const [x, y] = P[i], p = prog[i], stars = p ? 1 + (p.coins / p.total >= 0.5) + (p.coins >= p.total) : 0;
      nodes += `<g class="node${i === current ? ' cur' : ''}${p ? ' won' : ''}" data-i="${i}" transform="translate(${x} ${y})">
        <ellipse rx="34" ry="14" cy="8" fill="#000" opacity=".25"/><ellipse class="ring" rx="30" ry="17" fill="${p ? '#ffd24a' : '#e8e0d0'}" stroke="#8a5a1a" stroke-width="4"/><ellipse rx="19" ry="10" fill="#2a2030"/>
        <text y="-24" class="num">${i + 1}</text>${stars ? `<text y="34" class="st">${'★'.repeat(stars)}</text>` : ''}</g>`;
    });
    const [hx, hy] = P[current];
    const hero = `<g transform="translate(${hx} ${hy - 4})"><g class="hero"><rect x="-12" y="-46" width="24" height="42" rx="12" fill="#f08a2a"/><circle cx="-5" cy="-32" r="2.5" fill="#1a1020"/><circle cx="5" cy="-32" r="2.5" fill="#1a1020"/><circle cx="-8" cy="-26" r="3" fill="#ff6a6a" opacity=".6"/><circle cx="8" cy="-26" r="3" fill="#ff6a6a" opacity=".6"/></g></g>`;
    const clouds = [[60, 90, 1.4], [1500, 80, 1.2], [80, 860, 1.6], [1540, 860, 1.5], [800, 880, 1.3], [1320, 140, 0.9]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})" opacity=".95">${ICON.cloud(0, 0)}</g>`).join('');
    root.innerHTML = `<div class="wm"><svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet">
      <defs><linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7ad0ff"/><stop offset="1" stop-color="#2a8ad8"/></linearGradient></defs>
      <rect width="1600" height="900" fill="url(#sea)"/>${[...Array(14)].map((_, k) => `<path d="M${(k * 137) % 1600} ${(k * 251) % 900}q12 -8 24 0t24 0" stroke="#fff" stroke-width="3" fill="none" opacity=".35"/>`).join('')}
      ${land}${path}${deco}${nodes}${hero}${clouds}</svg>
      <div class="sign"><b class="sn"></b><span class="sname"></span><span class="sstars"></span></div>
      <div class="wbtns"><button class="close">Keep playing ✕</button></div>
      <div class="hint">Click a level to play · Esc / M toggles the map</div></div>`;
    showSign(sel);
  }
  function showSign(i) {
    const lv = levels[i], p = load()[i], st = p ? 1 + (p.coins / p.total >= 0.5) + (p.coins >= p.total) : 0;
    root.querySelector('.sn').textContent = 'Level ' + (i + 1);
    root.querySelector('.sname').textContent = lv.name;
    root.querySelector('.sstars').innerHTML = '★'.repeat(st) + `<i>${'★'.repeat(3 - st)}</i>` + (best(i) ? ` <small>⏱ ${fmt(best(i))}</small>` : '');
  }
  root.addEventListener('mouseover', e => { const n = e.target.closest('.node'); if (n) { sel = +n.dataset.i; showSign(sel); } });
  if (!document.getElementById('wmcss')) document.head.insertAdjacentHTML('beforeend', `<style id="wmcss">
    #menu.panel{padding:0;background:linear-gradient(#7ad0ff,#2a8ad8)}#menu .wm{position:absolute;inset:0;overflow:hidden}#menu svg{width:100%;height:100%;display:block}
    #menu .node{cursor:pointer;transition:transform .15s}#menu .node:hover .ring{fill:#fff4b0}#menu .node .num{font:900 26px system-ui,sans-serif;fill:#fff;stroke:#3a2410;stroke-width:6px;paint-order:stroke;text-anchor:middle}
    #menu .node .st{font:20px system-ui;fill:#ffd24a;stroke:#5a3a10;stroke-width:3px;paint-order:stroke;text-anchor:middle}
    #menu .node.cur .ring{animation:wmPulse 1.2s ease-in-out infinite}@keyframes wmPulse{50%{fill:#fff4b0;stroke-width:7px}}
    #menu .hero{animation:wmHop 1s ease-in-out infinite;pointer-events:none}@keyframes wmHop{50%{transform:translateY(-10px)}}
    #menu .sign{position:absolute;left:24px;top:20px;background:linear-gradient(#e8a85a,#c07a34);border:4px solid #7a4a1a;border-radius:16px;padding:10px 22px;color:#fff;box-shadow:0 6px 0 #5a3410,0 10px 20px #0004;font-family:system-ui,sans-serif;min-width:230px}
    #menu .sign .sn{display:block;font:900 34px system-ui;text-shadow:0 3px 0 #5a3410;-webkit-text-stroke:1px #5a3410}#menu .sign .sname{display:block;font-weight:800;font-size:18px}
    #menu .sign .sstars{color:#ffe040;font-size:22px;text-shadow:0 2px 0 #5a3410}#menu .sign .sstars i{color:#0003;font-style:normal}#menu .sign small{color:#fff;font-size:14px}
    #menu .wbtns{position:absolute;right:24px;top:20px}#menu .wbtns button{background:#2a3048cc;color:#fff;border:0;border-radius:999px;padding:12px 22px;font:800 18px system-ui;cursor:pointer}
    #menu .hint{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);background:#2a3048cc;color:#fff;border-radius:999px;padding:8px 20px;font:700 14px system-ui;white-space:nowrap}
  </style>`);  const best = i => parseFloat(localStorage.getItem('best_' + i)) || 0;
  const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const go = i => { location.search = '?level=' + (i + 1); };
  root.addEventListener('click', e => {
    const b = e.target.closest('.node'); if (b) go(+b.dataset.i);
    if (e.target.closest('.close')) api.close();
  });
  done.addEventListener('click', e => {
    if (e.target.closest('.next')) go(Math.min(levels.length - 1, current + 1));
    if (e.target.closest('.retry')) go(current);
    if (e.target.closest('.levels')) { done.hidden = true; api.open(); }
  });
  addEventListener('keydown', e => {
    if (e.code === 'Escape' || e.code === 'KeyM') { open ? api.close() : api.open(); }
  });
  document.getElementById('menuBtn').addEventListener('click', () => api.open());

  const api = {
    isOpen: () => open || !done.hidden,
    open() { render(); root.hidden = false; open = true; },
    close() { root.hidden = true; open = false; },
    complete(coins, total, deaths, time = 0, newBest = false) {
      const prog = load(), old = prog[current];
      prog[current] = { coins: Math.max(coins, old?.coins || 0), total };
      localStorage.setItem(KEY, JSON.stringify(prog));
      const st = 1 + (coins / total >= 0.5) + (coins >= total);
      done.querySelector('.bigstars').innerHTML = [0, 1, 2].map(k => `<span class="${k < st ? 'on' : ''}" style="animation-delay:${0.25 + k * 0.2}s">★</span>`).join('');
      done.querySelector('.stats').innerHTML =
        `<div><b>${coins}<small>/${total}</small></b>coins</div><div><b>${fmt(time)}</b>${newBest ? '<em>new best!</em>' : 'time'}</div><div><b>${deaths}</b>falls</div>`;
      done.querySelector('.next').hidden = current >= levels.length - 1;
      done.hidden = false;
    },
  };
  if (openAtStart) api.open();
  return api;
}
