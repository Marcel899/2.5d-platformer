// Hand-modelled scenery props, one set per world. Each builder returns a Group standing on y = 0,
// roughly `h` tall, plus its footprint radius. Built from simple primitives, soft toy-like shading.
const THREE = window.THREE;
const mats = new Map();
const std = (color, o = {}) => {
  const key = color + JSON.stringify(o);
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o }));
  return mats.get(key);
};
const glow = (color, k = 1) => std(color, { emissive: color, emissiveIntensity: k, roughness: 0.4 });
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; return m; };
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (r0, r1, h, n = 12) => new THREE.CylinderGeometry(r0, r1, h, n);
const ball = (r, a = 14, b = 10, ...rest) => new THREE.SphereGeometry(r, a, b, ...rest);
const add = (g, m) => (g.add(m), m); // returns the child, so it can be posed inline

const STONE = 0x9a98a6, STONE_D = 0x6e6c7a, WOOD = 0x9a5f34, WOOD_D = 0x6e3f20, MOSS = 0x5fa83a;

// ---------- shared pieces
function banner(color, emblem) { // pole with crossbar, hanging cloth with a notched tail and an emblem
  const g = new THREE.Group();
  add(g, mesh(cyl(0.06, 0.07, 2.6, 8), std(WOOD_D), 0, 1.3));
  add(g, mesh(ball(0.1), std(0xf0c040, { metalness: 0.5, roughness: 0.3 }), 0, 2.65));
  const bar = mesh(cyl(0.04, 0.04, 1.1, 6), std(WOOD_D), 0, 2.35); bar.rotation.z = Math.PI / 2; g.add(bar);
  const sh = new THREE.Shape(); sh.moveTo(-0.45, 0); sh.lineTo(0.45, 0); sh.lineTo(0.45, -1.2); sh.lineTo(0, -0.9); sh.lineTo(-0.45, -1.2); sh.closePath();
  const cloth = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false }), std(color, { side: THREE.DoubleSide }), 0, 2.32, 0.08); g.add(cloth);
  const trim = mesh(box(0.92, 0.08, 0.06), std(0xf0c040), 0, 2.3, 0.1); g.add(trim);
  const e = emblem(); e.position.set(0, 1.85, 0.14); g.add(e);
  return g;
}
const emblemStar = c => () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.1 : 0.22, a = i / 10 * Math.PI * 2 + Math.PI / 2; (i ? s.lineTo : s.moveTo).call(s, Math.cos(a) * r, Math.sin(a) * r); } return new THREE.Mesh(new THREE.ShapeGeometry(s), std(c, { side: THREE.DoubleSide })); };
const emblemFlame = c => () => { const s = new THREE.Shape(); s.moveTo(0, 0.25); s.quadraticCurveTo(0.22, 0, 0.12, -0.2); s.quadraticCurveTo(0, -0.28, -0.12, -0.2); s.quadraticCurveTo(-0.22, 0, 0, 0.25); return new THREE.Mesh(new THREE.ShapeGeometry(s), std(c, { side: THREE.DoubleSide })); };
const emblemFlake = c => () => { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(box(0.42, 0.05, 0.01), std(c)); b.rotation.z = i * Math.PI / 3; g.add(b); } return g; };
const emblemBlossom = c => () => { const g = new THREE.Group(); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, p = new THREE.Mesh(new THREE.CircleGeometry(0.09, 10), std(c)); p.position.set(Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0); g.add(p); } return g; };

function stoneLantern(lit = 0xffc860) { // toro-style lantern: base, post, firebox with a glowing window, wide roof
  const g = new THREE.Group(), s = std(STONE);
  add(g, mesh(cyl(0.32, 0.38, 0.18, 8), s, 0, 0.09));
  add(g, mesh(cyl(0.12, 0.15, 0.7, 8), s, 0, 0.53));
  add(g, mesh(box(0.5, 0.1, 0.5), s, 0, 0.93));
  add(g, mesh(box(0.38, 0.36, 0.38), s, 0, 1.16));
  add(g, mesh(box(0.22, 0.2, 0.4), glow(lit, 1.2), 0, 1.16));
  const roof = mesh(new THREE.ConeGeometry(0.48, 0.3, 4), s, 0, 1.49); roof.rotation.y = Math.PI / 4; g.add(roof);
  add(g, mesh(ball(0.07), s, 0, 1.68));
  return g;
}
function crystals(colors, n = 5) { // cluster of faceted glowing gems
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const h = 0.5 + Math.random() * 0.9, c = colors[i % colors.length];
    const m = mesh(new THREE.OctahedronGeometry(0.22, 0), glow(c, 0.45), (Math.random() - 0.5) * 0.7, h / 2, (Math.random() - 0.5) * 0.5);
    m.scale.set(0.8, h / 0.44, 0.8); m.rotation.set((Math.random() - 0.5) * 0.6, Math.random() * 3, (Math.random() - 0.5) * 0.6); g.add(m);
  }
  add(g, mesh(ball(0.35, 8, 6), std(STONE_D), 0, 0.05)).scale.set(1.4, 0.4, 1);
  return g;
}
function ruinArch() { // crumbling stone arch with moss and a fallen block
  const g = new THREE.Group(), s = std(STONE), d = std(STONE_D);
  for (const x of [-0.9, 0.9]) for (let i = 0; i < 4; i++) add(g, mesh(box(0.5, 0.42, 0.5), i % 2 ? d : s, x + (Math.random() - 0.5) * 0.04, 0.21 + i * 0.43));
  for (let i = 0; i <= 6; i++) { const a = Math.PI - i / 6 * Math.PI, b = mesh(box(0.42, 0.36, 0.5), i % 2 ? d : s, Math.cos(a) * 0.9, 1.9 + Math.sin(a) * 0.75); b.rotation.z = a - Math.PI / 2; if (i !== 5) g.add(b); }
  add(g, mesh(box(0.4, 0.35, 0.45), s, 1.5, 0.17)).rotation.z = 0.4;
  for (let i = 0; i < 5; i++) add(g, mesh(ball(0.14, 8, 6), std(MOSS), -1 + Math.random() * 2, 0.3 + Math.random() * 2, 0.25)).scale.y = 0.5;
  return g;
}
function brokenColumn() {
  const g = new THREE.Group(), s = std(0xd8c8a8);
  add(g, mesh(box(0.7, 0.18, 0.7), s, 0, 0.09));
  const h = 0.9 + Math.random() * 1.1;
  add(g, mesh(cyl(0.24, 0.27, h, 10), s, 0, 0.18 + h / 2));
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(g, mesh(box(0.04, h, 0.04), std(0xb8a888), Math.cos(a) * 0.26, 0.18 + h / 2, Math.sin(a) * 0.26)); }
  const top = mesh(cyl(0.2, 0.26, 0.2, 10), s, 0.05, 0.28 + h, 0); top.rotation.z = 0.25; g.add(top);
  add(g, mesh(cyl(0.25, 0.25, 0.5, 10), s, 0.7, 0.24)).rotation.z = Math.PI / 2;
  return g;
}
function crate() {
  const g = new THREE.Group(), w = std(WOOD), d = std(WOOD_D);
  add(g, mesh(box(0.8, 0.8, 0.8), w, 0, 0.4));
  for (const y of [0.06, 0.74]) add(g, mesh(box(0.84, 0.1, 0.84), d, 0, y));
  const x1 = mesh(box(0.08, 1.05, 0.02), d, 0, 0.4, 0.41); x1.rotation.z = 0.78; g.add(x1);
  const x2 = mesh(box(0.08, 1.05, 0.02), d, 0, 0.4, 0.41); x2.rotation.z = -0.78; g.add(x2);
  return g;
}
function barrel() {
  const g = new THREE.Group();
  const b = mesh(cyl(0.32, 0.32, 0.85, 14), std(WOOD), 0, 0.43); g.add(b);
  add(g, mesh(ball(0.36, 14, 8), std(WOOD), 0, 0.43)).scale.y = 1.05;
  for (const y of [0.15, 0.71]) add(g, mesh(new THREE.TorusGeometry(0.355, 0.03, 6, 18), std(0x55555f, { metalness: 0.5 }), 0, y)).rotation.x = Math.PI / 2;
  return g;
}
function signpost(c = WOOD) {
  const g = new THREE.Group();
  add(g, mesh(cyl(0.06, 0.07, 1.4, 8), std(WOOD_D), 0, 0.7));
  const s = new THREE.Shape(); s.moveTo(-0.4, -0.15); s.lineTo(0.3, -0.15); s.lineTo(0.48, 0); s.lineTo(0.3, 0.15); s.lineTo(-0.4, 0.15); s.closePath();
  add(g, mesh(new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 }), std(c), 0, 1.15, 0.05));
  return g;
}

// ---------- per-world sets
function torii() {
  const g = new THREE.Group(), red = std(0xd8322a), dark = std(0x2a2226);
  for (const x of [-0.85, 0.85]) { add(g, mesh(cyl(0.11, 0.13, 2.3, 10), red, x, 1.15)); add(g, mesh(cyl(0.16, 0.16, 0.16, 10), dark, x, 0.08)); }
  add(g, mesh(box(2.0, 0.14, 0.2), red, 0, 1.75));
  const top = mesh(box(2.6, 0.16, 0.26), dark, 0, 2.32); g.add(top);
  for (const x of [-1.25, 1.25]) { const tip = mesh(box(0.3, 0.12, 0.26), dark, x, 2.38); tip.rotation.z = x > 0 ? 0.3 : -0.3; g.add(tip); }
  add(g, mesh(box(0.14, 0.5, 0.16), red, 0, 2.02));
  return g;
}
function blossomTree() {
  const g = new THREE.Group(), bark = std(0x6a4030);
  const trunk = mesh(cyl(0.12, 0.2, 1.6, 8), bark, 0, 0.8); trunk.rotation.z = 0.15; g.add(trunk);
  const br = mesh(cyl(0.06, 0.1, 0.9, 6), bark, 0.35, 1.5); br.rotation.z = -0.7; g.add(br);
  const pink = [0xffb0d0, 0xff8ab8, 0xffd0e4];
  for (let i = 0; i < 7; i++) add(g, mesh(ball(0.45 + Math.random() * 0.25, 12, 8), std(pink[i % 3], { roughness: 0.8 }), (Math.random() - 0.5) * 1.6, 1.8 + Math.random() * 0.7, (Math.random() - 0.5) * 0.8));
  return g;
}
function lollipop() {
  const g = new THREE.Group();
  add(g, mesh(cyl(0.05, 0.05, 1.5, 6), std(0xffffff), 0, 0.75));
  const c = [0xff62b0, 0x6ad0ff, 0xffd040][Math.floor(Math.random() * 3)];
  const disc = mesh(cyl(0.45, 0.45, 0.14, 20), std(c, { roughness: 0.3 }), 0, 1.7); disc.rotation.x = Math.PI / 2; g.add(disc);
  const sw = mesh(new THREE.TorusGeometry(0.25, 0.06, 6, 20), std(0xffffff, { roughness: 0.3 }), 0, 1.7, 0.08); g.add(sw);
  return g;
}
function candyCane() {
  const g = new THREE.Group();
  const path = new THREE.CurvePath();
  path.add(new THREE.LineCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1.3, 0)));
  path.add(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 1.3, 0), new THREE.Vector3(0, 1.75, 0), new THREE.Vector3(0.38, 1.6, 0)));
  const tex = (() => { const c = document.createElement('canvas'); c.width = 16; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 16, 64); x.fillStyle = '#e8304a'; for (let i = 0; i < 64; i += 16) x.fillRect(0, i, 16, 8); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 6); t.encoding = THREE.sRGBEncoding; return t; })();
  add(g, mesh(new THREE.TubeGeometry(path, 30, 0.08, 8), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 })));
  return g;
}
function cactus() {
  const g = new THREE.Group(), m = std(0x4f9a46, { roughness: 0.7 });
  const h = 1.3 + Math.random() * 0.7;
  add(g, mesh(cyl(0.22, 0.25, h, 10), m, 0, h / 2)); add(g, mesh(ball(0.22, 10, 8), m, 0, h));
  for (const s of [-1, 1]) if (Math.random() < 0.8) {
    const y = h * (0.4 + Math.random() * 0.25);
    add(g, mesh(cyl(0.12, 0.12, 0.35, 8), m, s * 0.3, y)).rotation.z = Math.PI / 2;
    add(g, mesh(cyl(0.12, 0.12, 0.5, 8), m, s * 0.45, y + 0.25)); add(g, mesh(ball(0.12, 8, 6), m, s * 0.45, y + 0.5));
  }
  if (Math.random() < 0.5) add(g, mesh(ball(0.09, 8, 6), std(0xff7aa8), 0, h + 0.2));
  // ribs and spines: darker vertical ribs, and little pale needles sticking out all around
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; add(g, mesh(box(0.035, h * 0.92, 0.035), std(0x3a7a36), Math.cos(a) * 0.235, h / 2, Math.sin(a) * 0.235)); }
  const spots = [];
  for (let y = 0.2; y < h; y += 0.16) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + (y * 7 % 1) * 0.4; spots.push([Math.cos(a) * 0.25, y, Math.sin(a) * 0.25, a]); }
  g.traverse(o => { // spines on the arms too: anything slimmer than the trunk
    if (!o.isMesh || !o.geometry.parameters || o.geometry.parameters.radiusTop !== 0.12) return;
    for (let k = 0; k < 10; k++) { const a = Math.random() * Math.PI * 2; spots.push([o.position.x + Math.cos(a) * 0.12, o.position.y + (Math.random() - 0.5) * 0.3, Math.sin(a) * 0.12, a]); }
  });
  const im = new THREE.InstancedMesh(new THREE.ConeGeometry(0.018, 0.12, 4), std(0xfff4d8), spots.length), mx = new THREE.Matrix4(), q = new THREE.Quaternion();
  spots.forEach(([sx, sy, sz, a], i) => { // point outward from the stem
    q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a), 0.25, Math.sin(a)).normalize());
    im.setMatrixAt(i, mx.compose(new THREE.Vector3(sx + Math.cos(a) * 0.04, sy, sz + Math.sin(a) * 0.04), q, new THREE.Vector3(1, 1, 1)));
  });
  g.add(im);
  return g;
}
function palm() {
  const g = new THREE.Group(), bark = std(0x9a7448), leaf = std(0x3fae44, { side: THREE.DoubleSide });
  let x = 0, y = 0;
  for (let i = 0; i < 6; i++) { const seg = mesh(cyl(0.11, 0.14, 0.5, 8), bark, x, y + 0.25); seg.rotation.z = -0.1 - i * 0.03; g.add(seg); x += 0.04 + i * 0.02; y += 0.48; }
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2, lf = mesh(ball(0.5, 10, 6), leaf, x + Math.cos(a) * 0.5, y + 0.05, Math.sin(a) * 0.5);
    lf.scale.set(1.3, 0.08, 0.35); lf.rotation.y = -a; lf.rotation.z = -0.35; g.add(lf);
  }
  for (let i = 0; i < 3; i++) add(g, mesh(ball(0.1, 8, 6), std(0x6a4a2a), x + (i - 1) * 0.12, y - 0.1, 0.1));
  return g;
}
function starfishShell() {
  const g = new THREE.Group();
  const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.1 : 0.26, a = i / 10 * Math.PI * 2; (i ? s.lineTo : s.moveTo).call(s, Math.cos(a) * r, Math.sin(a) * r); }
  const st = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), std(0xff8a5a), 0, 0.05); st.rotation.x = -Math.PI / 2; g.add(st);
  const sh = mesh(new THREE.ConeGeometry(0.16, 0.3, 10), std(0xfff0e0), 0.45, 0.12, 0.1); sh.rotation.z = 1.2; g.add(sh);
  return g;
}
function coral(color) { // branching coral: forked tapering tubes with rounded tips
  const g = new THREE.Group(), m = std(color, { roughness: 0.55 });
  const grow = (x, y, z, ax, az, len, r, d) => {
    const seg = mesh(cyl(r * 0.7, r, len, 8), m); seg.position.set(x, y, z); seg.rotation.set(ax, 0, az); seg.translateY(len / 2); g.add(seg);
    const tip = new THREE.Vector3(0, len / 2, 0).applyEuler(seg.rotation).add(seg.position);
    if (d === 0) { add(g, mesh(ball(r * 0.8, 8, 6), m, tip.x, tip.y, tip.z)); return; }
    for (const s of [-1, 1]) grow(tip.x, tip.y, tip.z, ax + s * 0.25, az + s * (0.35 + d * 0.08), len * 0.75, r * 0.72, d - 1);
  };
  grow(0, 0, 0, 0, 0, 0.6, 0.11, 3);
  return g;
}
function kelp() { // tall swaying ribbons of seaweed with float bulbs
  const g = new THREE.Group(), m = std(0x3a8a4a, { side: THREE.DoubleSide, roughness: 0.6 });
  for (let k = 0; k < 3; k++) {
    const H = 2 + k * 0.5, geo = new THREE.PlaneGeometry(0.22, H, 1, 10), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) + H / 2; p.setX(i, p.getX(i) * (1 - y / H * 0.5) + Math.sin(y * 2 + k) * 0.18); }
    geo.computeVertexNormals();
    const s = mesh(geo, m, (k - 1) * 0.22, H / 2, (k % 2) * 0.1); s.rotation.y = k * 0.6; g.add(s);
    add(g, mesh(ball(0.07, 8, 6), std(0x8ab840), (k - 1) * 0.22 + Math.sin(H * 2 + k) * 0.18, H, (k % 2) * 0.1));
  }
  return g;
}
function anemone() { // soft rounded base with a crown of wiggly tentacles
  const g = new THREE.Group();
  add(g, mesh(cyl(0.22, 0.28, 0.3, 14), std(0xff6a8a), 0, 0.15));
  const tm = std(0xffb0d0, { emissive: 0xff80b0, emissiveIntensity: 0.25 });
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, rr = 0.1 + (i % 2) * 0.08;
    const tt = mesh(cyl(0.015, 0.035, 0.32, 5), tm, Math.cos(a) * rr, 0.44, Math.sin(a) * rr); tt.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); g.add(tt); }
  return g;
}
function giantClam() { // half-open ribbed shell with a pearl
  const g = new THREE.Group(), sm = std(0xb0a0d8, { roughness: 0.45 });
  const lo = mesh(ball(0.4, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), sm, 0, 0.25); lo.scale.set(1, 0.6, 0.8); g.add(lo);
  const hi = mesh(ball(0.4, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), sm, 0, 0.25); hi.scale.set(1, 0.6, 0.8); hi.rotation.x = -0.5; hi.position.z = -0.1; g.add(hi);
  add(g, mesh(ball(0.1, 12, 8), std(0xfff8f0, { roughness: 0.1, metalness: 0.3, emissive: 0x403840 }), 0, 0.3, 0.08));
  return g;
}
function tombstone(kind = 0) { // rounded headstone or stone cross, tilted, with a mossy base and a crack
  const g = new THREE.Group(), m = std(0x8a88a8, { roughness: 0.85 }), mo = std(0x4a7a5a, { roughness: 1 });
  if (kind === 0) {
    add(g, mesh(box(0.6, 0.6, 0.16), m, 0, 0.3));
    const top = add(g, mesh(cyl(0.3, 0.3, 0.16, 16, 1, false), m, 0, 0.6)); top.rotation.x = Math.PI / 2;
    add(g, mesh(box(0.06, 0.28, 0.02), std(0x4a4866), 0, 0.5, 0.09));
    add(g, mesh(box(0.18, 0.05, 0.02), std(0x4a4866), 0, 0.56, 0.09));
  } else {
    add(g, mesh(box(0.14, 0.95, 0.14), m, 0, 0.47)); add(g, mesh(box(0.55, 0.14, 0.14), m, 0, 0.7));
  }
  const base = add(g, mesh(box(0.8, 0.12, 0.4), m, 0, 0.06)); base.rotation.y = 0.1;
  add(g, mesh(ball(0.18, 8, 6), mo, -0.25, 0.1, 0.1)).scale.set(1.2, 0.5, 1);
  g.rotation.z = (Math.random() - 0.5) * 0.25;
  return g;
}
function ironFence() { // short run of spiked iron railings
  const g = new THREE.Group(), m = std(0x2a2638, { roughness: 0.5, metalness: 0.4 });
  for (let i = 0; i < 6; i++) { add(g, mesh(cyl(0.025, 0.025, 0.9, 6), m, -0.75 + i * 0.3, 0.45)); add(g, mesh(new THREE.ConeGeometry(0.05, 0.14, 6), m, -0.75 + i * 0.3, 0.96)); }
  add(g, mesh(box(1.7, 0.05, 0.05), m, 0, 0.75)); add(g, mesh(box(1.7, 0.05, 0.05), m, 0, 0.25));
  g.rotation.z = (Math.random() - 0.5) * 0.12;
  return g;
}
function soulBrazier() { // stone bowl with a ghostly blue flame
  const g = new THREE.Group(), s = std(0x5a5878, { roughness: 0.9 });
  add(g, mesh(cyl(0.12, 0.18, 0.5, 8), s, 0, 0.25)); add(g, mesh(cyl(0.3, 0.16, 0.18, 10), s, 0, 0.58));
  const f1 = add(g, mesh(new THREE.ConeGeometry(0.17, 0.5, 10), glow(0x4aa8ff, 1.6), 0, 0.9)); f1.castShadow = false;
  const f2 = add(g, mesh(new THREE.ConeGeometry(0.09, 0.32, 8), glow(0xd0f0ff, 2), 0, 0.85)); f2.castShadow = false;
  const l = new THREE.PointLight(0x5ab0ff, 1.2, 4); l.position.y = 1; g.add(l);
  return g;
}
function deadTree() { // gnarled bare trunk with crooked branches
  const g = new THREE.Group(), m = std(0x2e2440, { roughness: 0.9 });
  const limb = (x, y, z, rz, len, r, d) => {
    const s = mesh(cyl(r * 0.6, r, len, 6), m); s.position.set(x, y, z); s.rotation.z = rz; s.translateY(len / 2); g.add(s);
    const tip = new THREE.Vector3(0, len / 2, 0).applyEuler(s.rotation).add(s.position);
    if (d > 0) { limb(tip.x, tip.y, tip.z, rz + 0.6, len * 0.65, r * 0.6, d - 1); limb(tip.x, tip.y, tip.z, rz - 0.5, len * 0.7, r * 0.6, d - 1); }
  };
  limb(0, 0, 0, 0.1, 1.3, 0.16, 3);
  return g;
}
// ---------- Sky Ruins
const RSTONE = 0xb8b0e0, RSTONE_D = 0x8a80c0, VINE = 0x4ab08a;
function column(g, x, z, h, broken) { // base, fluted shaft, capital; broken ones end in a jagged stump
  const s = std(RSTONE, { roughness: 0.75 }), d = std(RSTONE_D, { roughness: 0.85 });
  add(g, mesh(box(0.5, 0.14, 0.5), d, x, 0.07, z)); add(g, mesh(cyl(0.22, 0.24, 0.1, 12), s, x, 0.19, z));
  add(g, mesh(cyl(0.17, 0.19, h, 12), s, x, 0.24 + h / 2, z));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; add(g, mesh(box(0.03, h * 0.96, 0.03), d, x + Math.cos(a) * 0.18, 0.24 + h / 2, z + Math.sin(a) * 0.18)); }
  if (broken) { const top = add(g, mesh(new THREE.ConeGeometry(0.17, 0.25, 7), s, x + 0.03, 0.36 + h, z)); top.rotation.z = 0.5; }
  else { add(g, mesh(cyl(0.26, 0.18, 0.12, 12), s, x, 0.3 + h, z)); add(g, mesh(box(0.56, 0.1, 0.56), d, x, 0.41 + h, z)); }
  const vm = std(VINE, { roughness: 0.9 }); // a vine winding down the shaft
  for (let i = 0; i < 7; i++) { const a = i * 0.9, y = 0.3 + h * (1 - i / 7); add(g, mesh(ball(0.06 + (i % 2) * 0.02, 6, 4), vm, x + Math.cos(a) * 0.2, y, z + Math.sin(a) * 0.2)).scale.y = 0.6; }
}
function ruinTemple() { // two columns carrying a cracked lintel, rubble and a hanging banner
  const g = new THREE.Group(), s = std(RSTONE, { roughness: 0.75 }), d = std(RSTONE_D);
  column(g, -0.8, 0, 1.8, false); column(g, 0.8, 0, 1.3 + Math.random() * 0.4, Math.random() < 0.5);
  const lin = add(g, mesh(box(2.3, 0.3, 0.55), s, -0.1, 2.36, 0)); lin.rotation.z = -0.06;
  add(g, mesh(box(2.4, 0.08, 0.6), d, -0.1, 2.54, 0)).rotation.z = -0.06;
  const cloth = add(g, mesh(box(0.5, 1.0, 0.03), std(0x7a3aa8, { roughness: 0.7 }), -0.3, 1.7, 0.22));
  add(g, mesh(new THREE.OctahedronGeometry(0.1, 0), glow(0xe0c0ff, 0.8), -0.3, 1.7, 0.25)).scale.z = 0.3;
  cloth.rotation.z = 0.04;
  for (let i = 0; i < 4; i++) add(g, mesh(box(0.28, 0.22, 0.28), i % 2 ? s : d, -1.3 + Math.random() * 2.6, 0.11, 0.35 + Math.random() * 0.2)).rotation.y = Math.random() * 3;
  return g;
}
function crystalShrine() { // stepped pedestal holding a big floating crystal, halo ring and drifting shards
  const g = new THREE.Group(), s = std(RSTONE), d = std(RSTONE_D);
  add(g, mesh(cyl(0.55, 0.62, 0.18, 8), d, 0, 0.09)); add(g, mesh(cyl(0.4, 0.46, 0.16, 8), s, 0, 0.26)); add(g, mesh(cyl(0.18, 0.26, 0.5, 8), s, 0, 0.58));
  const c = add(g, mesh(new THREE.OctahedronGeometry(0.32, 0), glow(0x70d8ff, 1.1), 0, 1.35, 0)); c.scale.y = 1.7;
  add(g, mesh(new THREE.OctahedronGeometry(0.2, 0), glow(0xe0f8ff, 1.6), 0, 1.35, 0)).scale.y = 1.7;
  const ring = add(g, mesh(new THREE.TorusGeometry(0.55, 0.025, 6, 30), glow(0xa080ff, 1.2), 0, 1.35, 0)); ring.rotation.x = 1.2;
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; add(g, mesh(new THREE.OctahedronGeometry(0.07, 0), glow(0x9ae8ff, 1), Math.cos(a) * 0.6, 1.1 + (i % 2) * 0.5, Math.sin(a) * 0.4)).scale.y = 1.6; }
  const l = new THREE.PointLight(0x60c0ff, 1.2, 5); l.position.y = 1.4; g.add(l);
  return g;
}
function runeObelisk() { // tall tapered stone with glowing runes and a mossy foot
  const g = new THREE.Group(), s = std(RSTONE_D, { roughness: 0.8, flatShading: true });
  add(g, mesh(box(0.7, 0.2, 0.7), std(RSTONE), 0, 0.1));
  add(g, mesh(cyl(0.18, 0.3, 2.2, 4), s, 0, 1.3)).rotation.y = Math.PI / 4;
  add(g, mesh(new THREE.ConeGeometry(0.18, 0.35, 4), s, 0, 2.57)).rotation.y = Math.PI / 4;
  const rm = glow(0x8ae0ff, 1.4);
  for (let i = 0; i < 4; i++) { add(g, mesh(box(0.12, 0.04, 0.02), rm, 0, 0.7 + i * 0.4, 0.24 - i * 0.02)); add(g, mesh(box(0.04, 0.12, 0.02), rm, (i % 2 ? 0.05 : -0.05), 0.8 + i * 0.4, 0.24 - i * 0.02)); }
  for (let i = 0; i < 4; i++) add(g, mesh(ball(0.13, 8, 6), std(VINE), Math.cos(i * 1.6) * 0.35, 0.22, Math.sin(i * 1.6) * 0.35)).scale.y = 0.5;
  return g;
}
function mushroomCluster() { // generic toadstools: tan stems, spotted caps
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const h = 0.35 + Math.random() * 0.5, x = (i - 1) * 0.35, c = [0xd8442e, 0xe8a030, 0xb86ad8][i % 3];
    add(g, mesh(cyl(0.07, 0.09, h, 8), std(0xf3e6cc), x, h / 2));
    const cap = mesh(ball(0.22 + h * 0.15, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(c), x, h); cap.scale.y = 0.7; g.add(cap);
    for (let k = 0; k < 4; k++) { const a = Math.random() * 6; add(g, mesh(ball(0.035, 6, 4), std(0xffffff), x + Math.cos(a) * 0.15, h + 0.1, Math.sin(a) * 0.15)); }
  }
  return g;
}
function cattails() {
  const g = new THREE.Group(), stem = std(0x6a8a2a), head = std(0x6a3a1a);
  for (let i = 0; i < 5; i++) {
    const h = 0.9 + Math.random() * 0.6, x = (Math.random() - 0.5) * 0.6, z = (Math.random() - 0.5) * 0.4;
    const s = mesh(cyl(0.02, 0.025, h, 5), stem, x, h / 2, z); s.rotation.z = (Math.random() - 0.5) * 0.2; g.add(s);
    add(g, mesh(cyl(0.06, 0.06, 0.25, 8), head, x, h - 0.1, z));
  }
  for (let i = 0; i < 4; i++) { const b = mesh(ball(0.3, 8, 4), std(0x4a7a2a), (Math.random() - 0.5) * 0.6, 0.1, 0); b.scale.set(0.15, 1.6, 0.6); b.rotation.z = (Math.random() - 0.5) * 0.8; g.add(b); }
  return g;
}
function iceRock() { // blue-grey boulder with a snow cap and icicles under its brow
  const g = new THREE.Group();
  const r = mesh(new THREE.DodecahedronGeometry(0.6, 0), std(0x8aa8c8, { roughness: 0.5 }), 0, 0.5); r.scale.set(1.2, 0.9, 1); g.add(r);
  const cap = mesh(ball(0.6, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2.4), std(0xf8fbff), 0, 0.72); cap.scale.set(1.15, 0.5, 0.95); g.add(cap);
  for (let i = 0; i < 5; i++) { const ic = mesh(new THREE.ConeGeometry(0.06, 0.3 + Math.random() * 0.2, 6), std(0xcfeaff, { roughness: 0.15, transparent: true, opacity: 0.85 }), -0.45 + i * 0.22, 0.5, 0.52); ic.rotation.x = Math.PI; g.add(ic); }
  return g;
}
function snowman() {
  const g = new THREE.Group(), w = std(0xf8fbff, { roughness: 0.9 });
  add(g, mesh(ball(0.45), w, 0, 0.42)); add(g, mesh(ball(0.32), w, 0, 1.05)); add(g, mesh(ball(0.22), w, 0, 1.5));
  const n = mesh(new THREE.ConeGeometry(0.05, 0.25, 8), std(0xff8a2a), 0, 1.5, 0.3); n.rotation.x = Math.PI / 2; g.add(n);
  for (const x of [-0.08, 0.08]) add(g, mesh(ball(0.03), std(0x222222), x, 1.58, 0.19));
  add(g, mesh(new THREE.TorusGeometry(0.24, 0.06, 6, 16), std(0xd8322a), 0, 1.3)).rotation.x = Math.PI / 2;
  return g;
}
function obsidianSpires() { // dark glassy shards with glowing lava cracks at the base
  const g = new THREE.Group(), ob = std(0x2a2230, { roughness: 0.25, metalness: 0.2 });
  for (let i = 0; i < 4; i++) {
    const h = 0.7 + Math.random() * 1.1, m = mesh(new THREE.ConeGeometry(0.22, h, 5), ob, (i - 1.5) * 0.3, h / 2, (Math.random() - 0.5) * 0.3);
    m.rotation.z = (Math.random() - 0.5) * 0.4; g.add(m);
  }
  const pool = mesh(cyl(0.6, 0.6, 0.04, 16), glow(0xff5a10, 1.4), 0, 0.03); g.add(pool);
  return g;
}
function lavaBrazier() { // stone bowl on a stand holding a flickering flame
  const g = new THREE.Group(), s = std(0x4a4048);
  add(g, mesh(cyl(0.25, 0.35, 0.2, 8), s, 0, 0.1)); add(g, mesh(cyl(0.1, 0.12, 0.8, 8), s, 0, 0.6));
  add(g, mesh(cyl(0.38, 0.2, 0.25, 10), s, 0, 1.1));
  const f1 = mesh(new THREE.ConeGeometry(0.22, 0.6, 8), glow(0xff7a1a, 1.5), 0, 1.5); g.add(f1);
  const f2 = mesh(new THREE.ConeGeometry(0.12, 0.4, 8), glow(0xffe066, 1.5), 0, 1.45); g.add(f2);
  g.userData.flame = [f1, f2];
  return g;
}
function cloudPuff() {
  const g = new THREE.Group(), w = std(0xffffff, { roughness: 0.95 });
  for (let i = 0; i < 5; i++) add(g, mesh(ball(0.35 + Math.random() * 0.25, 12, 8), w, (i - 2) * 0.35, 0.3 + Math.random() * 0.2, (Math.random() - 0.5) * 0.3));
  return g;
}
function pumpkin() {
  const g = new THREE.Group(), o = std(0xf08a2a);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, s = mesh(ball(0.26, 12, 8), o, Math.cos(a) * 0.14, 0.26, Math.sin(a) * 0.14); s.scale.set(0.7, 0.9, 0.7); g.add(s); }
  add(g, mesh(cyl(0.04, 0.05, 0.16, 6), std(0x5a7a2a), 0, 0.55));
  return g;
}

// ---------- city rooftops: neon sign boards, antenna masts, water tanks
function neonSign(col = 0xff4ad8) {
  const g = new THREE.Group(), metal = std(0x3a3a6a, { metalness: 0.5, roughness: 0.4 });
  for (const x of [-0.5, 0.5]) add(g, mesh(cyl(0.05, 0.06, 1.4, 6), metal, x, 0.7));
  add(g, mesh(box(1.5, 0.95, 0.12), std(0x1a1840, { roughness: 0.5 }), 0, 1.75));
  const frame = glow(col, 1.4);
  for (const [w, h, x, y] of [[1.6, 0.07, 0, 2.25], [1.6, 0.07, 0, 1.25], [0.07, 1.0, -0.78, 1.75], [0.07, 1.0, 0.78, 1.75]]) add(g, mesh(box(w, h, 0.1), frame, x, y, 0.04));
  const e = emblemStar(0x5af0ff)(); e.material = glow(0x5af0ff, 1.5); e.scale.setScalar(1.5); e.position.set(0, 1.75, 0.08); g.add(e);
  return g;
}
function antenna() {
  const g = new THREE.Group(), metal = std(0x6a6a90, { metalness: 0.6, roughness: 0.35 });
  add(g, mesh(box(0.6, 0.25, 0.6), std(0x2a2a50), 0, 0.12));
  for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) { const l = mesh(cyl(0.025, 0.03, 2.6, 5), metal, x * 0.6, 1.5, z * 0.6); l.rotation.set(z * 0.12, 0, -x * 0.12); g.add(l); }
  for (let y = 0.6; y < 2.6; y += 0.5) add(g, mesh(box(0.34 - y * 0.06, 0.03, 0.34 - y * 0.06), metal, 0, y));
  add(g, mesh(cyl(0.015, 0.015, 0.9, 4), metal, 0, 3.1));
  add(g, mesh(ball(0.08, 8, 6), glow(0xff3a5a, 2), 0, 3.58));
  return g;
}
function waterTank() {
  const g = new THREE.Group(), wood = std(0x5a4a8a, { roughness: 0.7 }), metal = std(0x30305a, { metalness: 0.5, roughness: 0.4 });
  for (const [x, z] of [[-0.4, -0.3], [0.4, -0.3], [-0.4, 0.3], [0.4, 0.3]]) add(g, mesh(cyl(0.04, 0.04, 1, 5), metal, x, 0.5, z));
  add(g, mesh(cyl(0.6, 0.6, 1.1, 14), wood, 0, 1.55));
  for (const y of [1.15, 1.55, 1.95]) add(g, mesh(cyl(0.62, 0.62, 0.05, 14), metal, 0, y));
  add(g, mesh(new THREE.ConeGeometry(0.68, 0.45, 14), std(0x24244a), 0, 2.32));
  add(g, mesh(box(0.3, 0.12, 0.02), glow(0xffd84a, 1.2), 0, 1.55, 0.6));
  return g;
}
// ---------- crystal caves: stalagmites and glow-cap mushrooms around the crystals
function stalagmite() {
  const g = new THREE.Group(), r = std(0x4a5a9a, { roughness: 0.85, flatShading: true });
  add(g, mesh(new THREE.ConeGeometry(0.42, 1.8, 7), r, 0, 0.9));
  add(g, mesh(new THREE.ConeGeometry(0.24, 0.9, 6), r, 0.42, 0.45, 0.1));
  add(g, mesh(new THREE.ConeGeometry(0.18, 0.6, 6), r, -0.36, 0.3, -0.1));
  add(g, mesh(ball(0.5, 8, 5), std(0x3a4a80, { flatShading: true }), 0, 0)).scale.set(1.2, 0.3, 1);
  return g;
}
function glowShrooms() {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const h = 0.3 + Math.random() * 0.45, x = (Math.random() - 0.5) * 0.8, z = (Math.random() - 0.5) * 0.5, c = i % 2 ? 0x5af0ff : 0xb070ff;
    add(g, mesh(cyl(0.04, 0.06, h, 6), std(0xd8e8ff), x, h / 2, z));
    add(g, mesh(ball(0.12 + h * 0.18, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), glow(c, 0.9), x, h, z));
  }
  return g;
}

// which props each world uses (weights by repetition)
const SETS = {
  Meadow:  [ruinArch, signpost, crate, mushroomCluster, () => banner(0x3a8ae8, emblemStar(0xffe066))],
  Autumn:  [pumpkin, pumpkin, barrel, crate, signpost, ruinArch, () => banner(0xd86a2a, emblemStar(0xfff0c0))],
  Desert:  [cactus, cactus, brokenColumn, brokenColumn, () => banner(0xc83a2a, emblemFlame(0xffe066))],
  Beach:   [palm, palm, starfishShell, barrel, crate, () => banner(0x2aa8c8, emblemStar(0xffffff))],
  Swamp:   [cattails, cattails, mushroomCluster, mushroomCluster, stoneLantern],
  Snow:    [iceRock, iceRock, snowman, () => crystals([0x9ad8ff, 0xd8f0ff]), () => banner(0x3a7ae8, emblemFlake(0xffffff))],
  Candy:   [torii, blossomTree, blossomTree, stoneLantern, lollipop, candyCane, () => banner(0xb05ad8, emblemBlossom(0xffd0ec))],
  Night:   [() => crystals([0xa060ff, 0x60a0ff, 0xff70e0]), () => crystals([0xa060ff, 0x60a0ff]), stoneLantern, ruinArch, () => banner(0x5a3aa8, emblemStar(0xd0c0ff))],
  Sky:     [cloudPuff, cloudPuff, () => banner(0xffffff, emblemStar(0xffc928))],
  Blossom: [torii, blossomTree, blossomTree, blossomTree, stoneLantern, stoneLantern, () => banner(0xd8322a, emblemBlossom(0xffd0ec))],
  Graveyard: [() => tombstone(0), () => tombstone(1), () => tombstone(0), ironFence, ironFence, soulBrazier, deadTree],
  Ruins:   [ruinTemple, ruinTemple, crystalShrine, runeObelisk, brokenColumn, () => crystals([0x60d0ff, 0x8a7aff, 0xc0f0ff])],
  Reef:    [() => coral(0xff7a5a), () => coral(0xb070e0), () => coral(0xffb04a), kelp, kelp, anemone, giantClam, starfishShell],
  Void:    [() => crystals([0xa060ff, 0xff70e0, 0x7040ff]), obsidianSpires],
  City:    [neonSign, () => neonSign(0x5af0ff), antenna, waterTank],
  Cave:    [() => crystals([0x5ad8ff, 0xb070ff, 0x8ae8ff]), () => crystals([0x6ac8ff, 0xd080ff]), stalagmite, glowShrooms],
  Volcano: [obsidianSpires, obsidianSpires, lavaBrazier, brokenColumn, () => banner(0xc8301a, emblemFlame(0xffa020))],
};
// rough footprint radius of each builder for spacing
const R = new Map([[ruinArch, 1.4], [torii, 1.5], [blossomTree, 1.2], [palm, 1.1]]);

// painterly vertical shading on a whole prop: cool and darker at the foot, warm and bright at the top,
// baked into vertex colours (materials multiply by them)
const vc = new Map();
export function shadeGradient(g, skip = []) {
  g.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(g), y0 = box.min.y, H = Math.max(0.3, box.max.y - y0);
  const v = new THREE.Vector3(), lo = new THREE.Color(0.42, 0.42, 0.6), hi = new THREE.Color(1.2, 1.13, 1.0), c = new THREE.Color();
  g.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || skip.includes(o.material)) return; // spines, animated parts keep their own colour
    o.geometry = o.geometry.clone();
    const p = o.geometry.attributes.position, cols = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      const k = THREE.MathUtils.clamp((v.y - y0) / H, 0, 1);
      c.copy(lo).lerp(hi, k * k * (3 - 2 * k)); cols.set([c.r, c.g, c.b], i * 3);
    }
    o.geometry.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    const ms = [].concat(o.material).map(m => { // vertex-coloured twin of each shared material
      if (!vc.has(m)) { const m2 = m.clone(); m2.vertexColors = true; vc.set(m, m2); }
      return vc.get(m);
    });
    o.material = Array.isArray(o.material) ? ms : ms[0];
  });
}

export function decorFor(label) {
  const set = SETS[label] || SETS.Meadow;
  return rnd => {
    const fn = set[Math.floor(rnd() * set.length)];
    const g = fn();
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    shadeGradient(g);
    return { obj: g, r: R.get(fn) || 0.7 };
  };
}
