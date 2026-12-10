// Interactive blocks and collectibles, the toy box of every level:
//  brick   [x,y,1,1,'brick']        head-bump or ground-pound to smash (coins can hide inside: p = 'coin')
//  prize   [x,y,1,1,'prize', item]   lantern block: bump it and a coin or power-up pops out the top
//  hidden  [x,y,1,1,'hidden', item]  invisible until you jump into it from below
//  swA/swB [x,y,w,h,'swA'|'swB']     switch blocks: A is solid until the switch is pressed, B only while it is
//  switch  [x,y,1.2,0.5,'switch']    big button: land on it to flip A/B for a few seconds (ticking clock)
//  boost   [x,y,w,0.25,'boost', dir] speed pad: launches you along the arrows
//  iceblock[x,y,w,h,'iceblock']      frozen wall; only fire (Ember power) melts it
// plus Sun Gems (3 hidden per level), power-up items, and fireballs.
import { roundBox } from './platforms.js';
const THREE = window.THREE;

const canvasTex = (draw, size = 128) => {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
};
// shared painting helpers: bevelled edges (lit top-left, shaded bottom-right) and fine grain noise
const bevel = (g, x, y, w, h, b, hi, lo) => {
  g.fillStyle = hi; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w - b, y + b); g.lineTo(x + b, y + b); g.lineTo(x + b, y + h - b); g.lineTo(x, y + h); g.fill();
  g.fillStyle = lo; g.beginPath(); g.moveTo(x + w, y + h); g.lineTo(x, y + h); g.lineTo(x + b, y + h - b); g.lineTo(x + w - b, y + h - b); g.lineTo(x + w - b, y + b); g.lineTo(x + w, y); g.fill();
};
const grain = (g, S, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = Math.random() < 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; g.fillRect(Math.random() * S, Math.random() * S, 2, 2); } };
const rivets = (g, S, col, hi) => {
  for (const [px, py] of [[26, 26], [S - 26, 26], [26, S - 26], [S - 26, S - 26]]) {
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.arc(px + 2, py + 3, 10, 0, 7); g.fill();
    const r = g.createRadialGradient(px - 3, py - 3, 1, px, py, 10); r.addColorStop(0, hi); r.addColorStop(1, col);
    g.fillStyle = r; g.beginPath(); g.arc(px, py, 9, 0, 7); g.fill();
  }
};
// lantern-flame emblem for prize blocks (our own mark: a little flame inside a ring) on a bevelled gold plate
const PRIZE_TEX = canvasTex((g, S) => {
  const r = g.createLinearGradient(0, 0, S, S); r.addColorStop(0, '#ffe066'); r.addColorStop(0.55, '#ffbe1a'); r.addColorStop(1, '#e08a00');
  g.fillStyle = r; g.fillRect(0, 0, S, S);
  bevel(g, 0, 0, S, S, 16, '#fff2a8', '#a85e00');
  bevel(g, 40, 40, S - 80, S - 80, 8, '#c87a00', '#fff0a0'); // recessed centre panel
  const c = g.createRadialGradient(S / 2, S / 2, 6, S / 2, S / 2, S * 0.34); c.addColorStop(0, '#fff0a8'); c.addColorStop(1, '#f6aa10');
  g.fillStyle = c; g.fillRect(48, 48, S - 96, S - 96);
  g.save(); g.translate(4, 6); g.globalAlpha = 0.3; drawEmblem(g, S, '#7a3a00'); g.restore(); // drop shadow
  drawEmblem(g, S, '#fffdf0');
  rivets(g, S, '#b86a00', '#ffe9a0'); grain(g, S, 900, 0.05);
}, 256);
function drawEmblem(g, S, col) {
  g.fillStyle = g.strokeStyle = col;
  g.lineWidth = 16; g.beginPath(); g.arc(S / 2, S / 2, S * 0.27, 0, 7); g.stroke();
  g.beginPath(); g.moveTo(S / 2, S * 0.3); g.quadraticCurveTo(S * 0.66, S * 0.5, S * 0.59, S * 0.63);
  g.quadraticCurveTo(S / 2, S * 0.72, S * 0.41, S * 0.63); g.quadraticCurveTo(S * 0.34, S * 0.5, S / 2, S * 0.3); g.fill();
}
const USED_TEX = canvasTex((g, S) => {
  const r = g.createLinearGradient(0, 0, S, S); r.addColorStop(0, '#b8834c'); r.addColorStop(1, '#7e5228');
  g.fillStyle = r; g.fillRect(0, 0, S, S);
  bevel(g, 0, 0, S, S, 16, '#d6a36a', '#5a3818');
  bevel(g, 40, 40, S - 80, S - 80, 8, '#6a4420', '#c89460');
  rivets(g, S, '#5a3818', '#c8955a'); grain(g, S, 1400, 0.07);
}, 256);
const BRICK_TEX = canvasTex((g, S) => {
  g.fillStyle = '#5e2410'; g.fillRect(0, 0, S, S); // deep mortar
  const rowH = S / 4;
  for (let r = 0; r < 4; r++) for (let c = -1; c < 3; c++) {
    const x = c * S / 2 + (r % 2 ? S / 4 : 0) + 5, y = r * rowH + 5, w = S / 2 - 10, h = rowH - 10;
    const tone = 0.9 + Math.random() * 0.2;
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, `rgb(${236 * tone | 0},${128 * tone | 0},${80 * tone | 0})`); gr.addColorStop(1, `rgb(${196 * tone | 0},${88 * tone | 0},${46 * tone | 0})`);
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    bevel(g, x, y, w, h, 5, 'rgba(255,214,170,0.75)', 'rgba(70,20,6,0.6)');
    if (Math.random() < 0.3) { g.strokeStyle = 'rgba(70,20,6,0.5)'; g.lineWidth = 2; g.beginPath(); const cx = x + 10 + Math.random() * (w - 20); g.moveTo(cx, y + 5); g.lineTo(cx + 6, y + h / 2); g.lineTo(cx - 2, y + h - 5); g.stroke(); }
  }
  bevel(g, 0, 0, S, S, 6, 'rgba(255,220,180,0.35)', 'rgba(40,10,0,0.45)');
  grain(g, S, 1600, 0.08);
}, 256);
const SW_TEX = { swA: null, swB: null };
const swTex = (kind, col, dark) => SW_TEX[kind] || (SW_TEX[kind] = canvasTex((g, S) => {
  g.fillStyle = col; g.fillRect(0, 0, S, S);
  bevel(g, 0, 0, S, S, 14, 'rgba(255,255,255,0.6)', dark);
  g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); // A = round dot, B = diamond: readable without letters
  if (kind === 'swA') g.arc(S / 2, S / 2, S * 0.18, 0, 7); else { g.moveTo(S / 2, S * 0.3); g.lineTo(S * 0.7, S / 2); g.lineTo(S / 2, S * 0.7); g.lineTo(S * 0.3, S / 2); }
  g.fill(); grain(g, S, 500, 0.05);
}, 256));
const ICE_TEX = canvasTex((g, S) => {
  const r = g.createLinearGradient(0, 0, S, S); r.addColorStop(0, '#e8faff'); r.addColorStop(1, '#7ac8f0');
  g.fillStyle = r; g.fillRect(0, 0, S, S);
  g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 3;
  for (let i = 0; i < 6; i++) { g.beginPath(); let x = Math.random() * S, y = Math.random() * S; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (Math.random() - 0.5) * 70; y += (Math.random() - 0.5) * 70; g.lineTo(x, y); } g.stroke(); }
  bevel(g, 0, 0, S, S, 12, 'rgba(255,255,255,0.8)', 'rgba(30,90,140,0.5)');
}, 256);
const ARROW_TEX = canvasTex((g, S) => {
  g.fillStyle = '#20304a'; g.fillRect(0, 0, S, S);
  g.strokeStyle = '#5ef0ff'; g.lineWidth = 14; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const ox of [-22, 18]) { g.beginPath(); g.moveTo(S / 2 + ox - 14, S * 0.22); g.lineTo(S / 2 + ox + 14, S / 2); g.lineTo(S / 2 + ox - 14, S * 0.78); g.stroke(); }
});
const mat = (o) => new THREE.MeshStandardMaterial({ roughness: 0.45, ...o });
const cube = (w, h, d, m) => { const me = new THREE.Mesh(roundBox(w, h, d, 0.08), m); me.castShadow = true; me.receiveShadow = true; return me; };

// power-up items: our own designs, coloured to match the HUD
export const ITEM_COLORS = { fire: 0xff5a2a, glide: 0x5ccf4a, copter: 0x4fc3ff, mini: 0xb07aff, double: 0x4f8cff, speed: 0xffd23a, shield: 0x2fbf98, magnet: 0xff5a7a, star: 0xffb000 };
function makeItem(type) {
  const g = new THREE.Group(), c = ITEM_COLORS[type] || 0xffffff;
  const glow = mat({ color: c, emissive: c, emissiveIntensity: 0.45 });
  if (type === 'fire') { // ember flower: petals round a hot core
    for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), glow); const a = i / 5 * Math.PI * 2; p.position.set(Math.cos(a) * 0.22, 0.55 + Math.sin(a) * 0.22, 0); p.scale.z = 0.5; g.add(p); }
    g.add(Object.assign(new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), mat({ color: 0xfff0a0, emissive: 0xffd040, emissiveIntensity: 0.8 })), { position: new THREE.Vector3(0, 0.55, 0.06) }));
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.35, 6), mat({ color: 0x3a9a3a })); st.position.y = 0.18; g.add(st);
  } else if (type === 'glide') { // big leaf
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 10), glow); leaf.scale.set(1, 0.45, 0.18); leaf.position.y = 0.5; leaf.rotation.z = 0.5; g.add(leaf);
    const vein = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.1), mat({ color: 0x2a7a2a })); vein.position.y = 0.5; vein.rotation.z = 0.5; g.add(vein);
  } else if (type === 'copter') { // cap with propeller
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), glow); cap.position.y = 0.3; g.add(cap);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.14), mat({ color: 0xffffff })); blade.position.y = 0.68; g.add(blade); g.userData.spin = blade;
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.12, 6), mat({ color: 0xffffff })); pin.position.y = 0.62; g.add(pin);
  } else if (type === 'mini') { // tiny seed sprout
    const seed = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), glow); seed.scale.y = 1.25; seed.position.y = 0.32; g.add(seed);
    const lf = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), mat({ color: 0x6adf5a })); lf.scale.set(1.4, 0.4, 0.5); lf.position.set(0.1, 0.66, 0); g.add(lf);
  } else if (type === 'star') {
    const sh = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, l = i % 2 ? 0.17 : 0.4; i ? sh.lineTo(Math.cos(a) * l, Math.sin(a) * l) : sh.moveTo(Math.cos(a) * l, Math.sin(a) * l); }
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 }), glow);
    m.geometry.center(); m.position.y = 0.5; g.add(m);
  } else { // orb with a ring for the classic powers
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), glow); o.position.y = 0.45; g.add(o);
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.04, 6, 24), mat({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.3 })); r.position.y = 0.45; g.add(r); g.userData.spin = r;
  }
  // friendly face: two tall glossy eyes on the front, like the rest of the cast
  const eyeY = { fire: 0.56, glide: 0.52, copter: 0.24, mini: 0.34, star: 0.52 }[type] ?? 0.47, eyeZ = { fire: 0.14, glide: 0.1, copter: 0.3, mini: 0.2, star: 0.12 }[type] ?? 0.29;
  const eyeM = new THREE.MeshBasicMaterial({ color: 0x1a1330 }), shineM = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const ex of [-0.08, 0.08]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), eyeM); e.scale.set(0.8, 1.6, 0.5); e.position.set(ex, eyeY, eyeZ); g.add(e);
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 4), shineM); sh.position.set(ex + 0.012, eyeY + 0.035, eyeZ + 0.02); g.add(sh);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

function makeGem() { // Sun Gem: faceted gold gem in a sunburst ring
  const g = new THREE.Group();
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), mat({ color: 0xffd23a, emissive: 0xff9a00, emissiveIntensity: 0.6, metalness: 0.4, roughness: 0.2, flatShading: true }));
  gem.scale.set(0.9, 1.15, 0.55); g.add(gem);
  for (let i = 0; i < 8; i++) {
    const ray = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 5), mat({ color: 0xfff0a0, emissive: 0xffc040, emissiveIntensity: 0.6 }));
    const a = i / 8 * Math.PI * 2; ray.position.set(Math.cos(a) * 0.68, Math.sin(a) * 0.68, 0); ray.rotation.z = a - Math.PI / 2; g.add(ray);
  }
  const light = new THREE.PointLight(0xffc040, 0.8, 4); g.add(light);
  return g;
}

export function createBlocks(scene, solids, LV, fx, sfx, enemies) {
  const list = solids.filter(s => s.kind && ['brick', 'prize', 'hidden', 'swA', 'swB', 'switch', 'boost', 'iceblock'].includes(s.kind));
  const prizeM = mat({ map: PRIZE_TEX, color: 0xffffff, metalness: 0.25, roughness: 0.32, emissive: 0xffa000, emissiveIntensity: 0.12 }), usedM = mat({ map: USED_TEX, color: 0xffffff, roughness: 0.7 }), brickM = mat({ map: BRICK_TEX, color: 0xffffff, roughness: 0.85 });
  const swCol = { swA: 0xff5a8a, swB: 0x4fd0ff };
  for (const s of list) {
    let m;
    if (s.kind === 'brick') m = cube(s.w, s.h, 1, brickM);
    else if (s.kind === 'prize' || s.kind === 'hidden') m = cube(s.w, s.h, 1, prizeM);
    else if (s.kind === 'iceblock') m = cube(s.w, s.h, 1.6, mat({ map: ICE_TEX, color: 0xffffff, transparent: true, opacity: 0.78, roughness: 0.1, metalness: 0.1, emissive: 0x2a6a9a, emissiveIntensity: 0.25 }));
    else if (s.kind === 'swA' || s.kind === 'swB') {
      m = new THREE.Group();
      const solid = cube(s.w, s.h, 1, mat({ map: swTex(s.kind, s.kind === 'swA' ? '#ff6a96' : '#5ad6ff', s.kind === 'swA' ? 'rgba(120,10,50,0.55)' : 'rgba(10,60,120,0.55)'), color: 0xffffff, emissive: swCol[s.kind], emissiveIntensity: 0.18 }));
      const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(s.w, s.h, 1)), new THREE.LineDashedMaterial({ color: swCol[s.kind], dashSize: 0.15, gapSize: 0.1 }));
      frame.computeLineDistances(); frame.position.set(s.w / 2, s.h / 2, 0);
      m.add(solid, frame); m.userData.solid = solid; m.userData.frame = frame;
    } else if (s.kind === 'switch') {
      m = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.16, 20), mat({ color: 0x6a6a7a })); base.position.set(s.w / 2, 0.08, 0); m.add(base);
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.52, 0.3, 20), mat({ color: 0x4fd0ff, emissive: 0x1a6a9a, emissiveIntensity: 0.5 })); btn.position.set(s.w / 2, 0.3, 0); m.add(btn);
      m.userData.btn = btn;
    } else if (s.kind === 'boost') {
      m = new THREE.Mesh(new THREE.BoxGeometry(s.w, s.h, 1.4), mat({ map: ARROW_TEX, color: 0xffffff, emissive: 0x2ad0ff, emissiveIntensity: 0.35 }));
      m.geometry.translate(s.w / 2, s.h / 2, 0); if ((s.p || 1) < 0) m.scale.x = -1, m.position.x += s.w;
      ARROW_TEX.wrapS = THREE.RepeatWrapping;
    }
    m.traverse(o => { if (o.isMesh) o.castShadow = true; });
    s.mesh = m; m.position.set(s.x, s.y, 0); scene.add(m);
    s.home = s.y; s.bump = 0; s.used = false;
    if (s.kind === 'hidden') { s.off = true; m.visible = false; }
    if (s.kind === 'swB') s.off = true;
  }
  // gems
  const got = JSON.parse(localStorage.getItem('gems_' + LV.id) || '[]');
  const gems = (LV.gems || []).map(([x, y], i) => { const m = makeGem(); m.position.set(x, y, 0); scene.add(m); return { x, y, m, i, taken: false, old: got.includes(i) }; });
  for (const g of gems) if (g.old) g.m.traverse(o => { if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.35; } });

  const items = [], fireballs = [];
  let switchT = 0;
  const setSwitch = on => {
    for (const s of list) {
      if (s.kind === 'swA') { s.off = on; s.mesh.userData.solid.visible = !on; }
      if (s.kind === 'swB') { s.off = !on; s.mesh.userData.solid.visible = on; }
    }
  };
  setSwitch(false);
  const ov = (b, s, pad = 0) => b.x < s.x + s.w + pad && b.x + b.w > s.x - pad && b.y < s.y + s.h + pad && b.y + b.h > s.y - pad;

  function smash(s) {
    s.off = true; s.broken = true; s.mesh.visible = false; sfx('brick');
    for (let i = 0; i < 6; i++) fx.dust(s.x + Math.random() * s.w, s.y + Math.random() * s.h, 1, 4, 0xd0603a);
    fx.ring(s.x + s.w / 2, s.y + s.h / 2, 0xffb080, 1.8);
    if (s.p === 'coin') { api.coins++; sfx('coin'); fx.sparkle(s.x + s.w / 2, s.y + s.h + 0.5, 8); }
    enemies.smash?.(s.x + s.w / 2, s.y + s.h + 0.3, 0.9);
  }
  function release(s, item) {
    if (!item || item === 'coin') { api.coins++; sfx('coin'); fx.sparkle(s.x + s.w / 2, s.y + s.h + 1.2, 10, 0xffd23a); return; }
    if (item === 'coins') { api.coins += 3; sfx('bonus'); for (let i = 0; i < 3; i++) fx.sparkle(s.x + s.w / 2 + i - 1, s.y + s.h + 1.2, 8, 0xffd23a); return; }
    const m = makeItem(item); m.position.set(s.x + s.w / 2, s.y + 0.2, 0); scene.add(m); sfx('sprout');
    items.push({ type: item, m, x: s.x + s.w / 2, y: s.y + s.h, rise: 0, src: s });
  }
  function bumpBlock(s, b) {
    s.bump = 0.18;
    if (s.kind === 'brick') { if (b.h < 1.2 && !s.p) { sfx('bump'); return; } smash(s); return; }
    if ((s.kind === 'prize' || s.kind === 'hidden') && !s.used) {
      s.used = true; s.mesh.traverse(o => { if (o.isMesh) o.material = usedM; }); release(s, s.p); sfx('bump');
      enemies.smash?.(s.x + s.w / 2, s.y + s.h + 0.3, 0.9);
      return;
    }
    sfx('bump');
  }

  const api = {
    coins: 0, gems, gemCount: 0,
    // before physics: hidden blocks appear when you jump up into them
    preStep(b) {
      if (b.vy <= 0) return;
      for (const s of list) if (s.kind === 'hidden' && s.off && !s.used && b.x + b.w > s.x + 0.1 && b.x < s.x + s.w - 0.1 && b.y + b.h <= s.y + 0.02 && b.y + b.h + b.vy / 120 >= s.y) {
        s.off = false; s.mesh.visible = true; s.revealed = true;
      }
    },
    // after physics: head bumps, ground pounds, switches, boost pads
    afterStep(b, pc, prevVy) {
      if (prevVy > 0 && b.vy === 0 && !b.grounded) {
        let best = null, bestO = 0;
        for (const s of list) {
          if (s.off || !['brick', 'prize', 'hidden'].includes(s.kind) || Math.abs(s.y - (b.y + b.h)) > 0.06) continue;
          const o = Math.min(b.x + b.w, s.x + s.w) - Math.max(b.x, s.x); if (o > bestO) { bestO = o; best = s; }
        }
        if (best) bumpBlock(best, b);
      }
      if (pc.events.includes('poundland')) {
        api.pounded = true;
        const under = list.filter(s => !s.off && (s.kind === 'brick' || s.kind === 'prize') && Math.abs(s.y + s.h - b.y) < 0.06 && b.x + b.w > s.x && b.x < s.x + s.w);
        if (under.some(s => s.kind === 'brick')) { for (const s of under) s.kind === 'brick' ? smash(s) : bumpBlock(s, b); b.grounded = false; pc.pound = 'fall'; }
        else for (const s of under) bumpBlock(s, b);
      }
      const g = b.grounded && b.ground;
      if (g && g.kind === 'switch' && switchT <= 0) {
        switchT = 9; setSwitch(true); sfx('switch'); g.mesh.userData.btn.scale.y = 0.25;
        fx.ring(g.x + g.w / 2, g.y + 0.3, 0x4fd0ff, 3);
        for (const s of list) if (s.kind === 'swB') fx.sparkle(s.x + s.w / 2, s.y + s.h / 2, 3, 0x4fd0ff);
      }
      if (g && g.kind === 'boost') {
        const dir = g.p < 0 ? -1 : 1; if (pc.boostT <= 0) api.boosted = true; pc.facing = dir; pc.boostDir = dir; pc.boostT = 0.7; pc.canDash = true;
      }
    },
    throwFire(x, y, dir) {
      if (fireballs.filter(f => f.live).length >= 2) return false;
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), mat({ color: 0xffb040, emissive: 0xff6010, emissiveIntensity: 1 }));
      scene.add(m); fireballs.push({ x, y, vx: dir * 12, vy: -2, m, live: true, t: 2.2 }); sfx('fireball'); return true;
    },
    // returns a power type when you grab an item, else null
    update(dt, b, solidsNow, magnet) {
      let gotItem = null;
      prizeM.emissiveIntensity = 0.1 + Math.max(0, Math.sin(performance.now() / 380)) * 0.14; // prize blocks breathe a warm glow
      for (const s of list) {
        if (s.bump > 0) { s.bump = Math.max(0, s.bump - dt); s.mesh.position.y = s.home + Math.sin((s.bump / 0.18) * Math.PI) * 0.28; }
        if (s.kind === 'boost') s.mesh.material.map.offset.x -= dt * 1.5;
      }
      if (switchT > 0) {
        const before = Math.ceil(switchT); switchT -= dt;
        if (Math.ceil(switchT) !== before && switchT > 0) sfx('tick');
        const flash = switchT < 2.5 && Math.floor(switchT * 8) % 2;
        for (const s of list) if (s.kind === 'swB') s.mesh.userData.solid.visible = !flash;
        if (switchT <= 0) { setSwitch(false); sfx('switchoff'); for (const s of list) if (s.kind === 'switch') s.mesh.userData.btn.scale.y = 1; }
      }
      api.switchT = switchT;
      for (const it of items) {
        if (it.done) continue;
        const t = performance.now() / 1000;
        if (it.rise < 1) { // sprout out of the top of the block
          it.rise = Math.min(1, it.rise + dt * 2.2); it.m.position.set(it.x, it.y - 0.8 + it.rise * 0.85, 0);
          if (it.rise >= 1) { it.y += 0.05; it.vx = (b.x + b.w / 2 > it.x ? 1 : -1) * 2.6; it.vy = 3; }
        } else { // then hop off and slide along the ground toward you, turning at walls
          const py = it.y;
          it.vy = Math.max(-16, it.vy - 20 * dt); it.x += it.vx * dt; it.y += it.vy * dt;
          if (it.vy <= 0) for (const s of solidsNow) { // swept landing so fast falls / low frame rates never tunnel
            if (s.hidden || s.off || it.x < s.x || it.x > s.x + s.w) continue;
            const top = s.y + s.h;
            if (py >= top - 0.05 && it.y <= top) { it.y = top; it.vy = it.type === 'star' ? 9 : 0; }
          }
          for (const s of solidsNow) if (!s.hidden && !s.off && !s.oneWay && it.y + 0.3 > s.y && it.y + 0.3 < s.y + s.h && Math.abs(it.x - (it.vx > 0 ? s.x : s.x + s.w)) < 0.25) it.vx = -it.vx;
          if (it.y < -6) { it.done = true; scene.remove(it.m); continue; }
          it.m.position.set(it.x, it.y + Math.sin(t * 6) * 0.04, 0);
        }
        it.m.rotation.y = Math.sin(t * 2) * 0.5; if (it.m.userData.spin) it.m.userData.spin.rotation.y = t * 14;
        if (magnet) { it.x += (b.x + b.w / 2 - it.x) * dt * 3; it.y += (b.y + 0.4 - it.y) * dt * 3; }
        if (it.rise > 0.5 && Math.abs(b.x + b.w / 2 - it.x) < 0.75 && b.y < it.y + 1 && b.y + b.h > it.y - 0.4) {
          it.done = true; scene.remove(it.m); gotItem = it.type;
        }
      }
      for (const g of gems) {
        if (g.taken) continue;
        const t = performance.now() / 1000; g.m.rotation.y = t * 1.8; g.m.position.y = g.y + Math.sin(t * 2 + g.i) * 0.12;
        if (Math.abs(b.x + b.w / 2 - g.x) < 0.9 && b.y < g.y + 0.6 && b.y + b.h > g.y - 0.6) {
          g.taken = true; scene.remove(g.m); api.gemCount++; sfx('gem');
          fx.ring(g.x, g.y, 0xffd23a, 4); fx.sparkle(g.x, g.y, 24, 0xffe066); api.gemFlash = 1;
        }
      }
      for (const f of fireballs) {
        if (!f.live) continue;
        f.t -= dt; f.vy -= 32 * dt; f.x += f.vx * dt; f.y += f.vy * dt;
        const fb = { x: f.x - 0.2, y: f.y - 0.2, w: 0.4, h: 0.4 };
        for (const s of solidsNow) {
          if (s.hidden || !ov(fb, s)) continue;
          if (s.kind === 'iceblock') { s.off = true; s.mesh.visible = false; sfx('melt'); fx.poof(s.x + s.w / 2, s.y + s.h / 2, 0xbfeaff); for (let i = 0; i < 6; i++) fx.dust(s.x + Math.random() * s.w, s.y + Math.random() * s.h, 1, 2, 0xdff6ff); f.live = false; break; }
          if (f.vy < 0 && f.y - f.vy * dt >= s.y + s.h - 0.05) { f.y = s.y + s.h + 0.2; f.vy = 8; } // bounce along the floor
          else if (!s.oneWay) { f.live = false; fx.poof(f.x, f.y, 0xffb040); break; }
        }
        if (f.live && enemies.smash?.(f.x, f.y, 0.7)) { f.live = false; fx.ring(f.x, f.y, 0xff8040, 1.6); }
        if (f.t <= 0 || f.y < -6) f.live = false;
        f.m.visible = f.live; f.m.position.set(f.x, f.y, 0.2);
        if (f.live && Math.random() < 0.6) fx.ember(f.x, f.y);
      }
      return gotItem;
    },
    // respawn: switches off, uncollected power items vanish, power blocks refill so a retry is fair
    reset() {
      switchT = 0; setSwitch(false);
      for (const s of list) if (s.kind === 'switch') s.mesh.userData.btn.scale.y = 1;
      for (const it of items) if (!it.done) { it.done = true; scene.remove(it.m); }
      for (const s of list) if ((s.kind === 'prize' || s.kind === 'hidden') && s.used && s.p && s.p !== 'coin' && s.p !== 'coins') {
        s.used = false; s.mesh.traverse(o => { if (o.isMesh) o.material = prizeM; });
      }
      for (const f of fireballs) { f.live = false; f.m.visible = false; }
    },
    saveGems() {
      const all = new Set([...got, ...gems.filter(g => g.taken).map(g => g.i)]);
      localStorage.setItem('gems_' + LV.id, JSON.stringify([...all]));
      return all.size;
    },
  };
  api.items = items;
  return api;
}
