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
  // One continent painted pixel by pixel: every point belongs to the nearest level spot (warped by noise
  // so borders wander naturally), coloured by that world's ground, with soft lighting, grain, darker
  // zone borders, a sandy shore and a cliff face dropping into the sea.
  const ZONE = { Meadow: 0x6ac84a, Autumn: 0xd88a3a, Desert: 0xe8c27a, Beach: 0xf0d898, Swamp: 0x6a8a4a, Snow: 0xeef4ff, Candy: 0xffa8d0, Night: 0x3a6a6a,
    Sky: 0xdcecff, Volcano: 0x5a4246, Blossom: 0x9ad07a, Void: 0x7a5ac0, Reef: 0x38b0e0, Graveyard: 0x5a5a80, Ruins: 0x9a90e0 };
  let mapURL = null;
  function paintMap(P) {
    if (mapURL) return mapURL;
    const W = 800, H = 450, S = 2, c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'), img = x.createImageData(W, H), d = img.data;
    const nz = (a, b) => Math.sin(a * 0.021 + Math.sin(b * 0.017) * 2) * Math.cos(b * 0.019 + Math.sin(a * 0.013) * 2) + 0.5 * Math.sin(a * 0.061 + b * 0.043) * Math.cos(b * 0.057 - a * 0.031);
    const land = (px, py) => { const X = px * S, Y = py * S, e = ((X - 800) / 740) ** 2 + ((Y - 470) / 400) ** 2; return e < 1 + nz(X, Y) * 0.13; };
    const cols = levels.map(lv => { const n = ZONE[lv.theme.label] ?? lv.theme.grass; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; });
    const isWater = levels.map(lv => lv.theme.label === 'Reef');
    for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
      const o = (py * W + px) * 4, X = px * S, Y = py * S;
      let r, g, b;
      if (land(px, py)) {
        const wx = X + Math.sin(Y * 0.012 + Math.sin(X * 0.01) * 2) * 38, wy = Y + Math.cos(X * 0.011 + Math.sin(Y * 0.013) * 2) * 38;
        let b1 = 1e9, b2 = 1e9, zi = 0;
        for (let i = 0; i < P.length; i++) { const dd = Math.hypot(wx - P[i][0], (wy - P[i][1]) * 1.15); if (dd < b1) { b2 = b1; b1 = dd; zi = i; } else if (dd < b2) b2 = dd; }
        [r, g, b] = cols[zi];
        const light = 1.08 - (X / 1600) * 0.12 - (Y / 900) * 0.1 + nz(X * 3, Y * 3) * 0.05 + (Math.random() - 0.5) * 0.04;
        r *= light; g *= light; b *= light;
        const edge = b2 - b1; // blend neighbouring zones softly, with a faint darker seam
        if (edge < 10) { const k = 0.85 + edge * 0.015; r *= k; g *= k; b *= k; }
        if (isWater[zi]) { const ripple = Math.sin(X * 0.08 + Y * 0.05) > 0.92 ? 40 : 0; r += ripple; g += ripple; b += ripple; }
        // shoreline: a thin sandy rim where the land meets the sea
        if (!land(px, py + 4) || !land(px - 4, py) || !land(px + 4, py) || !land(px, py - 4)) { r = 240; g = 220; b = 160; }
      } else {
        let cliff = 0; for (let k = 1; k <= 14; k++) if (land(px, py - k)) { cliff = k; break; }
        if (cliff) { const k = 1 - cliff / 20, band = Math.sin(Y * 0.4) > 0.6 ? 0.85 : 1; r = 150 * k * band; g = 100 * k * band; b = 70 * k * band; }
        else { const dep = Y / 900, foam = (() => { for (let k = 1; k <= 6; k++) if (land(px, py - k - 14) || land(px - k, py) || land(px + k, py)) return 1; return 0; })();
          r = 110 - dep * 70; g = 200 - dep * 60; b = 255 - dep * 30; if (foam) { r = 220; g = 245; b = 255; }
          if (Math.sin(X * 0.05 + Math.sin(Y * 0.03) * 4) > 0.97) { r += 30; g += 30; b += 20; } }
      }
      d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    return (mapURL = c.toDataURL());
  }
  // painted world map: the art already carries the land, paths and numbered spots; we overlay
  // clickable spots, earned stars, a pulse on the current level, the hero and the sign.
  const MP = [[155, 580], [388, 670], [315, 492], [500, 420], [618, 620], [787, 715], [835, 492], [693, 325], [549, 208], [1025, 600], [998, 385], [1162, 312], [1236, 705], [1363, 500], [1388, 225]];
  function render() {
    const prog = load();
    const nodes = levels.map((lv, i) => {
      const [x, y] = MP[i] || [100 + i * 60, 900], p = prog[i], stars = p ? 1 + (p.coins / p.total >= 0.5) + (p.coins >= p.total) : 0;
      return `<g class="node${i === current ? ' cur' : ''}" data-i="${i}" transform="translate(${x} ${y})">
        <ellipse class="hit" rx="44" ry="30" cy="-6" fill="#fff" opacity="0"/><ellipse class="ring" rx="36" ry="20" fill="none" stroke="#fff8c0" stroke-width="5"/>
        ${stars ? `<text y="40" class="st">${'★'.repeat(stars)}<tspan fill="#0005">${'★'.repeat(3 - stars)}</tspan></text>` : ''}${p ? '<circle cx="30" cy="-30" r="11" fill="#3fbf5a" stroke="#fff" stroke-width="3"/><path d="M24 -30l4 4l8 -8" stroke="#fff" stroke-width="3" fill="none"/>' : ''}</g>`;
    }).join('');
    const [hx, hy] = MP[current] || [0, 0];
    const hero = `<g transform="translate(${hx} ${hy - 10})"><g class="hero"><ellipse cy="4" rx="16" ry="5" fill="#0004"/><rect x="-13" y="-48" width="26" height="46" rx="13" fill="#f08a2a" stroke="#8a4a10" stroke-width="3"/><circle cx="-5" cy="-33" r="3" fill="#1a1020"/><circle cx="5" cy="-33" r="3" fill="#1a1020"/><circle cx="-9" cy="-25" r="3" fill="#ff6a6a" opacity=".6"/><circle cx="9" cy="-25" r="3" fill="#ff6a6a" opacity=".6"/></g></g>`;
    root.innerHTML = `<div class="wm"><svg viewBox="0 0 1525 1031" preserveAspectRatio="xMidYMid meet">
      <image href="assets/worldmap.webp" width="1525" height="1031"/>
      ${nodes}${hero}
      <g class="signg"><rect x="34" y="20" width="338" height="156" rx="20" fill="#c58a4a" stroke="#6a3e16" stroke-width="6"/><rect x="46" y="32" width="314" height="132" rx="14" fill="#d9a060"/>
        <text x="100" y="74" class="sn"></text><text x="100" y="110" class="sname"></text><text x="100" y="150" class="sstars"></text></g>
      <g class="close"><rect x="1262" y="20" width="242" height="60" rx="30" fill="#2a3a6a"/><text x="1383" y="59" class="kp">Keep playing ✕</text></g>
    </svg><div class="hint">Click a level to play · Esc / M toggles the map</div></div>`;
    showSign(sel);
  }  function showSign(i) {
    const lv = levels[i], p = load()[i], st = p ? 1 + (p.coins / p.total >= 0.5) + (p.coins >= p.total) : 0;
    root.querySelector('.sn').textContent = 'Level ' + (i + 1);
    root.querySelector('.sname').textContent = lv.name + (best(i) ? '  ⏱ ' + fmt(best(i)) : '');
    root.querySelector('.sstars').innerHTML = `<tspan fill="#ffd030">${'★'.repeat(st)}</tspan><tspan fill="#5a3410">${'★'.repeat(3 - st)}</tspan>`;
  }  root.addEventListener('mouseover', e => { const n = e.target.closest('.node'); if (n) { sel = +n.dataset.i; showSign(sel); } });
  if (!document.getElementById('wmcss')) document.head.insertAdjacentHTML('beforeend', `<style id="wmcss">
    #menu.panel{padding:0;background:#3aa8e8}#menu .wm{position:absolute;inset:0;overflow:hidden}#menu svg{width:100%;height:100%;display:block}
    #menu .node{cursor:pointer;transition:transform .15s}#menu .node .ring{opacity:0;transition:opacity .15s}#menu .node:hover .ring{opacity:1}#menu .node.cur .ring{opacity:1}#menu .close{cursor:pointer}#menu .close:hover rect{fill:#3a4a8a}
    #menu .node .st{font:20px system-ui;fill:#ffd24a;stroke:#5a3a10;stroke-width:3px;paint-order:stroke;text-anchor:middle}
    #menu .node.cur .ring{animation:wmPulse 1.2s ease-in-out infinite}@keyframes wmPulse{50%{stroke-width:9px;stroke:#ffe060}}#menu .sn{font:900 44px system-ui;fill:#fff;stroke:#5a3410;stroke-width:7px;paint-order:stroke}#menu .sname{font:800 26px system-ui;fill:#fff;stroke:#5a3410;stroke-width:5px;paint-order:stroke}#menu .sstars{font:36px system-ui;stroke:#5a3410;stroke-width:2px}#menu .kp{font:800 26px system-ui;fill:#fff;text-anchor:middle}#menu .node .st{font:26px system-ui;fill:#ffd24a;stroke:#5a3a10;stroke-width:3px;paint-order:stroke;text-anchor:middle}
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
