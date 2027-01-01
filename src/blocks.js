// Interactive blocks and collectibles, the toy box of every level:
//  brick   [x,y,1,1,'brick']        solid and unbreakable; head-bump it and a hidden coin pops out (p = 'coin'), then it turns empty
//  prize   [x,y,1,1,'prize', item]   lantern block: bump it and a coin or power-up pops out the top
//  hidden  [x,y,1,1,'hidden', item]  invisible until you jump into it from below
//  swA/swB [x,y,w,h,'swA'|'swB']     switch blocks: A is solid until the switch is pressed, B only while it is
//  switch  [x,y,1.2,0.5,'switch']    big button: land on it to flip A/B for a few seconds (ticking clock)
//  boost   [x,y,w,0.25,'boost', dir] speed pad: launches you along the arrows
//  iceblock[x,y,w,h,'iceblock']      frozen wall; only fire (Ember power) melts it
// plus Sun Gems (3 hidden per level), power-up items, and fireballs.
import { roundBox } from './platforms.js';
import { shadeGradient } from './decor.js';
import { bake } from './bake.js';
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
  g.save(); g.globalAlpha = 0.35; drawEmblem(g, S, '#5a3818'); g.restore(); // faded, emptied emblem
  rivets(g, S, '#5a3818', '#c8955a'); grain(g, S, 1400, 0.07);
}, 256);
const BRICK_TEX = canvasTex((g, S) => {
  // flat cartoon bricks that tile seamlessly: 2 rows, mortar split in half at every edge so neighbours line up
  const M = 7, row = S / 2;
  g.fillStyle = '#7a2e14'; g.fillRect(0, 0, S, S); // mortar
  const brick = (x, y, w, h) => {
    g.fillStyle = '#e8743a'; g.beginPath(); g.roundRect(x, y, w, h, 6); g.fill();
    g.fillStyle = '#ff9a5a'; g.beginPath(); g.roundRect(x, y, w, h * 0.3, [6, 6, 3, 3]); g.fill();      // lit top
    g.fillStyle = '#c4532a'; g.beginPath(); g.roundRect(x, y + h * 0.78, w, h * 0.22, [3, 3, 6, 6]); g.fill(); // shaded bottom
    g.fillStyle = '#ffc8a0'; g.beginPath(); g.roundRect(x + 8, y + 6, w * 0.32, 6, 3); g.fill();         // small shine
  };
  for (let r = 0; r < 2; r++) {
    const off = r ? -S / 4 : 0;
    for (let c = 0; c < 3; c++) {
      const x = off + c * S / 2 + M / 2, y = r * row + M / 2;
      brick(x, y, S / 2 - M, row - M);
    }
  }
}, 256);
BRICK_TEX.wrapS = BRICK_TEX.wrapT = THREE.RepeatWrapping;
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

// power-up items: our own designs, coloured to match the HUD. Layered parts, bevels and a painted
// top-to-bottom shade (shadeGradient) so they read as solid little toys, each with a friendly face.
export const ITEM_COLORS = { fire: 0xff5a2a, glide: 0x5ccf4a, copter: 0x4fc3ff, mini: 0xb07aff, double: 0x4f8cff, speed: 0xffd23a, shield: 0x2fbf98, magnet: 0xff5a7a, star: 0xffb000 };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const M = (c, o = {}) => mat({ color: c, ...o });
const G = (c, k = 0.45, o = {}) => mat({ color: c, emissive: c, emissiveIntensity: k, ...o });
const shape = (pts) => { const sh = new THREE.Shape(); sh.moveTo(...pts[0]); for (let i = 1; i < pts.length; i += 2) sh.quadraticCurveTo(...pts[i], ...pts[i + 1]); return sh; };
const extrude = (sh, depth, bev = 0.03) => { const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 10 }); g.translate(0, 0, -depth / 2); return g; };
const addS = (g, m, k) => { m.scale.setScalar(k); g.add(m); return m; };
const at = (m, x, y, z, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; };
const PETAL = shape([[0, 0], [0.16, 0.1], [0.1, 0.3], [0, 0.4], [0, 0.4], [-0.1, 0.3], [-0.16, 0.1], [0, 0], [0, 0]]);
const LEAF = shape([[0, 0], [0.3, 0.22], [0.22, 0.56], [0, 0.8], [0, 0.8], [-0.22, 0.56], [-0.3, 0.22], [0, 0], [0, 0]]);
function face(g, y, z, k = 1) { // two tall glossy eyes and a tiny smile
  const eyeM = new THREE.MeshBasicMaterial({ color: 0x1a1330 }), shineM = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const ex of [-0.075, 0.075]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.045 * k, 10, 8), eyeM); e.scale.set(0.8, 1.6, 0.5); e.position.set(ex * k, y, z); g.add(e);
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.017 * k, 6, 4), shineM); sh.position.set(ex * k + 0.013 * k, y + 0.035 * k, z + 0.02); g.add(sh);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.035 * k, 0.009 * k, 4, 10, Math.PI), eyeM); smile.rotation.z = Math.PI; smile.position.set(0, y - 0.085 * k, z); g.add(smile);
}
function halo(g, c, y, r = 0.55) { // soft glow disc behind the item (plain opacity, no texture)
  for (const [rr, o] of [[r, 0.16], [r * 0.7, 0.18]]) {
    const h = new THREE.Mesh(new THREE.CircleGeometry(rr, 28), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false }));
    h.position.set(0, y, -0.32); g.add(h);
  }
}
export function makeItem(type) {
  const g = new THREE.Group(), c = ITEM_COLORS[type] || 0xffffff;
  if (type === 'fire') { // ember flower: two rings of petals, a glowing face core, leafy stem and a flame wisp
    const stem = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V3(0, 0, 0), V3(0.08, 0.2, 0), V3(0, 0.42, 0)), 8, 0.04, 6), M(0x3a9a3a)); g.add(stem);
    for (const sx of [-1, 1]) addS(g, at(new THREE.Mesh(extrude(LEAF, 0.02, 0.015), M(0x4cc04a)), 0.02 * sx, 0.12, 0, 0.3, 0, -sx * 1.1), 0.32);
    const outer = G(0xff4a1a, 0.5), inner = G(0xffa020, 0.6);
    for (let i = 0; i < 7; i++) addS(g, at(new THREE.Mesh(extrude(PETAL, 0.04), outer), 0, 0.58, -0.04, 0, 0, i / 7 * Math.PI * 2), 0.85);
    for (let i = 0; i < 7; i++) addS(g, at(new THREE.Mesh(extrude(PETAL, 0.04), inner), 0, 0.58, 0.02, 0, 0, (i + 0.5) / 7 * Math.PI * 2), 0.55);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), G(0xfff0a0, 0.7)); core.scale.z = 0.7; core.position.set(0, 0.58, 0.07); g.add(core);
    face(g, 0.6, 0.18, 0.8);
    const wisp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), G(0xffd040, 1)); wisp.scale.set(0.8, 1.5, 0.8); wisp.position.set(0, 0.98, 0); g.add(wisp); g.userData.flick = wisp;
  } else if (type === 'glide') { // broad leaf with midrib and veins, curling in the breeze
    const leaf = new THREE.Mesh(extrude(LEAF, 0.05, 0.03), G(0x5ccf4a, 0.25)); at(leaf, 0, 0.12, 0, 0, 0, -0.25); g.add(leaf);
    const vein = M(0x2f8a2a);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.72, 0.03), vein); rib.position.set(0, 0.36, 0.05); leaf.add(rib);
    for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.2, 0.03), vein); at(v, sx * 0.07, 0.2 + i * 0.16, 0.05, 0, 0, -sx * 0.8); leaf.add(v); }
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.22, 6), vein); st.position.set(0.03, 0.04, 0); st.rotation.z = -0.25; g.add(st);
    face(leaf, 0.42, 0.06, 0.9);
    g.userData.sway = leaf;
  } else if (type === 'copter') { // striped cap with a brim, button hub and a three-blade propeller
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), G(0x4fc3ff, 0.2)); cap.position.y = 0.2; g.add(cap);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.035, 8, 28), M(0xffffff)); band.rotation.x = Math.PI / 2; band.position.y = 0.26; g.add(band);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.42, 0.05, 24), M(0x2a8ad8)); brim.position.y = 0.2; g.add(brim);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.16, 10), M(0xffd23a, { metalness: 0.4, roughness: 0.3 })); hub.position.y = 0.6; g.add(hub);
    const prop = new THREE.Group(); prop.position.y = 0.68; g.add(prop);
    for (let i = 0; i < 3; i++) {
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.025, 0.12), M(0xffffff)); bl.position.x = 0.24; bl.rotation.x = 0.25;
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), M(0xff5a7a)); tip.scale.y = 0.4; tip.position.x = 0.45;
      const arm = new THREE.Group(); arm.rotation.y = i / 3 * Math.PI * 2; arm.add(bl, tip); prop.add(arm);
    }
    g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), M(0xffd23a, { metalness: 0.4, roughness: 0.3 })), 0, 0.77, 0));
    face(g, 0.36, 0.3, 0.9); g.userData.spin = prop;
  } else if (type === 'mini') { // tiny seed: glossy shell, pale belly and a two-leaf sprout
    const seed = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), G(0xb07aff, 0.25, { roughness: 0.25 })); seed.scale.set(0.95, 1.2, 0.9); seed.position.y = 0.32; g.add(seed);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), M(0xe8d8ff)); belly.scale.set(1, 1.1, 0.4); belly.position.set(0, 0.26, 0.17); g.add(belly);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.16, 6), M(0x3a9a3a)); st.position.y = 0.66; g.add(st);
    for (const sx of [-1, 1]) addS(g, at(new THREE.Mesh(extrude(LEAF, 0.02, 0.012), M(0x6adf5a)), 0, 0.72, 0, 0, 0, -sx * 1.0), 0.26);
    face(g, 0.36, 0.21, 0.85);
  } else if (type === 'star') { // chunky bevelled star with a lighter inlay
    const pts = r0 => { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, l = i % 2 ? r0 * 0.45 : r0; i ? sh.lineTo(Math.cos(a) * l, Math.sin(a) * l) : sh.moveTo(Math.cos(a) * l, Math.sin(a) * l); } return sh; };
    const st = new THREE.Mesh(new THREE.ExtrudeGeometry(pts(0.42), { depth: 0.14, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3 }), G(0xffb000, 0.55)); st.geometry.center(); st.position.y = 0.5; g.add(st);
    const inl = new THREE.Mesh(new THREE.ExtrudeGeometry(pts(0.26), { depth: 0.04, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }), G(0xffe680, 0.6)); inl.geometry.center(); inl.position.set(0, 0.5, 0.12); g.add(inl);
    face(g, 0.52, 0.16, 0.9);
  } else { // glossy orb with a raised emblem for the classic powers
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16), G(c, 0.35, { roughness: 0.2, metalness: 0.1 })); orb.position.y = 0.45; g.add(orb);
    const gloss = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })); gloss.scale.set(1.3, 0.7, 0.4); gloss.position.set(-0.12, 0.6, 0.24); g.add(gloss);
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.035, 8, 32), M(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.3 })); r.position.y = 0.45; r.rotation.x = 1.42; g.add(r); g.userData.spin = r;
    const W = M(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.25 });
    if (type === 'double') for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) { // feathered wings on both sides
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 6), W); f.scale.set(1.8 - i * 0.3, 0.45, 0.3); at(f, sx * (0.38 + i * 0.03), 0.52 - i * 0.07, -0.05, 0, 0, sx * (0.5 - i * 0.35)); g.add(f);
    }
    if (type === 'speed') { const bolt = new THREE.Mesh(extrude(new THREE.Shape([new THREE.Vector2(0.04, 0.2), new THREE.Vector2(-0.1, -0.02), new THREE.Vector2(0, -0.02), new THREE.Vector2(-0.05, -0.2), new THREE.Vector2(0.11, 0.04), new THREE.Vector2(0.01, 0.04)]), 0.04, 0.015), W); bolt.position.set(0.24, 0.3, 0.2); bolt.scale.setScalar(0.85); bolt.rotation.y = 0.6; g.add(bolt); }
    if (type === 'shield') { const sh = new THREE.Mesh(extrude(shape([[0, -0.2], [0.18, -0.1], [0.17, 0.14], [0, 0.17], [0, 0.17], [-0.17, 0.14], [-0.18, -0.1], [0, -0.2], [0, -0.2]]), 0.04, 0.015), W); sh.position.set(0.24, 0.3, 0.2); sh.scale.setScalar(0.7); sh.rotation.y = 0.6; g.add(sh); }
    if (type === 'magnet') { const mg = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.035, 8, 14, Math.PI), M(0xff3a4a)); mg.rotation.set(0, 0.6, Math.PI); mg.position.set(0.24, 0.33, 0.21); mg.scale.setScalar(1.25); g.add(mg); for (const sx of [-1, 1]) g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.07), M(0xe0e0f0, { metalness: 0.6 })), 0.24 + sx * 0.085, 0.37, 0.21)); }
    face(g, 0.47, 0.29, 1);
  }
  halo(g, c, 0.5);
  g.traverse(o => { if (o.isMesh && !(o.material.transparent)) o.castShadow = true; });
  shadeGradient(g, g.children.filter(o => o.material?.transparent || o.material?.isMeshBasicMaterial).map(o => o.material));
  return g;
}

export function makeGem() { // Sun Coin: thick gold medallion with an embossed smiling sun on both faces and a turning sunburst
  const g = new THREE.Group();
  const gold = M(0xffcc2a, { emissive: 0xe08a00, emissiveIntensity: 0.45, metalness: 0.35, roughness: 0.28 });
  const deep = M(0xf0a010, { emissive: 0xb86a00, emissiveIntensity: 0.4, metalness: 0.3, roughness: 0.35 });
  const pale = M(0xfff0a0, { emissive: 0xffc040, emissiveIntensity: 0.55, metalness: 0.2, roughness: 0.25 });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.16, 40), deep); disc.rotation.x = Math.PI / 2; g.add(disc);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.075, 12, 40), gold); g.add(rim);
  for (const side of [1, -1]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.028, 8, 36), gold); ring.position.z = side * 0.08; g.add(ring);
    for (let i = 0; i < 12; i++) { // sun rays: alternating long and short, embossed
      const l = i % 2 ? 0.1 : 0.15, a = i / 12 * Math.PI * 2;
      const ray = new THREE.Mesh(new THREE.ConeGeometry(0.045, l, 4), pale); ray.scale.z = 0.5;
      ray.position.set(Math.cos(a) * (0.23 + l / 2), Math.sin(a) * (0.23 + l / 2), side * 0.085); ray.rotation.z = a - Math.PI / 2; g.add(ray);
    }
    const sun = new THREE.Mesh(new THREE.SphereGeometry(0.19, 20, 14), pale); sun.scale.z = 0.4; sun.position.z = side * 0.08; g.add(sun);
    const f = new THREE.Group(); face(f, 0.02, 0, 1.05); f.position.z = side * 0.165; if (side < 0) f.rotation.y = Math.PI; g.add(f);
  }
  const burst = new THREE.Group(); g.add(burst); g.userData.burst = burst;
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2, l = i % 2 ? 0.16 : 0.26;
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.05, l, 4), i % 2 ? pale : gold); sp.scale.z = 0.35;
    sp.position.set(Math.cos(a) * (0.7 + l / 2), Math.sin(a) * (0.7 + l / 2), 0); sp.rotation.z = a - Math.PI / 2; burst.add(sp);
  }
  halo(g, 0xffc040, 0, 1.05); g.children.filter(o => o.material?.transparent).forEach(o => (o.position.z = -0.3));
  g.add(new THREE.PointLight(0xffc040, 0.8, 4));
  g.traverse(o => { if (o.isMesh && !o.material.transparent) o.castShadow = true; });
  bake(burst); return bake(g, [burst]);
}

export function createBlocks(scene, solids, LV, fx, sfx, enemies) {
  const list = solids.filter(s => s.kind && ['brick', 'prize', 'hidden', 'swA', 'swB', 'switch', 'boost', 'iceblock'].includes(s.kind));
  const prizeM = mat({ map: PRIZE_TEX, color: 0xffffff, metalness: 0.25, roughness: 0.32, emissive: 0xffa000, emissiveIntensity: 0.12 }), usedM = mat({ map: USED_TEX, color: 0xffffff, roughness: 0.7 }), brickM = mat({ map: BRICK_TEX, color: 0xffffff, roughness: 0.85 });
  const swCol = { swA: 0xff5a8a, swB: 0x4fd0ff };
  for (const s of list) {
    let m;
    if (s.kind === 'brick') { m = new THREE.Mesh(roundBox(s.w, s.h, 1, 0.025), brickM); m.castShadow = m.receiveShadow = true; }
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
    s.mesh = m; m.position.set(s.x, s.y, 0); scene.add(m); m.userData.cull = true;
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
    if (s.kind === 'brick') { // bricks never break: they wobble, knock out foes on top, and give up any hidden coin once
      sfx('bump'); fx.dust(s.x + s.w / 2, s.y, 4, 1.5, 0xd0603a); enemies.smash?.(s.x + s.w / 2, s.y + s.h + 0.3, 0.9);
      if (s.p && !s.used) { s.used = true; s.mesh.traverse(o => { if (o.isMesh) o.material = usedM; }); release(s, s.p); }
      return;
    }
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
        for (const s of under) bumpBlock(s, b);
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
        it.m.rotation.y = Math.sin(t * 2) * 0.5; const ud = it.m.userData; if (ud.spin) ud.spin.rotation.y = t * 14;
        if (ud.flick) ud.flick.scale.set(1, 0.8 + Math.sin(t * 23) * 0.25, 1); if (ud.sway) ud.sway.rotation.z = -0.25 + Math.sin(t * 3) * 0.15;
        if (magnet) { it.x += (b.x + b.w / 2 - it.x) * dt * 3; it.y += (b.y + 0.4 - it.y) * dt * 3; }
        if (it.rise > 0.5 && Math.abs(b.x + b.w / 2 - it.x) < 0.75 && b.y < it.y + 1 && b.y + b.h > it.y - 0.4) {
          it.done = true; scene.remove(it.m); gotItem = it.type;
        }
      }
      for (const g of gems) {
        if (g.taken) continue;
        const t = performance.now() / 1000; g.m.rotation.y = Math.sin(t * 1.4) * 0.9; if (g.m.userData.burst) g.m.userData.burst.rotation.z = -t * 0.8; g.m.position.y = g.y + Math.sin(t * 2 + g.i) * 0.12;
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
