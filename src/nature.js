import { decorFor } from './decor.js';
import { bake } from './bake.js';
// Sunny-world scenery: KayKit Forest Nature Pack (Kay Lousberg, CC0) + simple sky dressing.
const THREE = window.THREE;
const BASE = 'assets/kaykit/';
const loader = new THREE.GLTFLoader();
const cache = new Map();
let MATS = null; // one material per foliage colour, shared by every prop (each gltf used to bring its own 1024 px texture)

// the pack's texture is three colour ramps stacked top to bottom: leaves, wood, rock. Paint them per world.
function palette(leaf, tint) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 1024; const x = c.getContext('2d');
  const ramp = (y, top, low) => { const g = x.createLinearGradient(0, y, 0, y + 256); g.addColorStop(0, '#' + top.getHexString()); g.addColorStop(1, '#' + low.getHexString()); x.fillStyle = g; x.fillRect(0, y, 4, 256); };
  const C = h => new THREE.Color(h), t = C(tint ?? 0xffffff), m = h => C(h).multiply(t);
  if (leaf) ramp(0, C(leaf).lerp(C(0xffffff), 0.2), C(leaf).multiplyScalar(0.65)); else ramp(0, m(0x8bc83f), m(0x006633));
  ramp(256, m(0xf47c36), m(0x7a2c24)); ramp(512, m(0xaab6bc), m(0x555c5e));
  const map = new THREE.CanvasTexture(c); map.flipY = false; map.encoding = THREE.sRGBEncoding; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.6 });
}

function load(name) {
  if (!cache.has(name)) {
    cache.set(name, new Promise((res, rej) => loader.load(BASE + name + '.gltf', g => {
      g.scene.traverse(o => {
        if (!o.isMesh) return;
        o.castShadow = o.receiveShadow = true;
      });
      const box = new THREE.Box3().setFromObject(g.scene);
      const c = box.getCenter(new THREE.Vector3());
      g.scene.position.set(-c.x, -box.min.y, -c.z);
      const wrap = new THREE.Group(); wrap.add(g.scene);
      wrap.userData.h = Math.max(0.001, box.max.y - box.min.y);
      res(wrap);
    }, undefined, rej)));
  }
  return cache.get(name);
}

let seed = 2024;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const pick = a => a[Math.floor(rnd() * a.length)];

async function place(scene, name, x, y, z, height, noShadow) {
  try {
    const src = await load(name);
    const m = src.clone();
    m.scale.setScalar(height / src.userData.h);
    m.position.set(x, y, z);
    m.rotation.y = rnd() * Math.PI * 2;
    const mat = MATS[Math.floor(Math.abs(x) * 7.3) % MATS.length];
    m.traverse(o => { if (o.isMesh) { o.material = mat; if (noShadow) o.castShadow = false; } });
    scene.add(m); m.userData.cull = true;
  } catch (e) { console.warn('model failed', name, e); }
}

const L = s => s.split(' ');
const TREES = L('Tree_1_A_Color1 Tree_1_B_Color1 Tree_1_C_Color1 Tree_2_A_Color1 Tree_2_B_Color1 Tree_2_C_Color1 Tree_2_D_Color1 Tree_3_A_Color1 Tree_3_B_Color1 Tree_4_A_Color1 Tree_4_B_Color1 Tree_4_C_Color1');
const BUSHES = L('Bush_1_A_Color1 Bush_1_B_Color1 Bush_1_C_Color1 Bush_2_A_Color1 Bush_2_B_Color1 Bush_2_C_Color1 Bush_3_A_Color1 Bush_3_B_Color1 Bush_4_A_Color1 Bush_4_B_Color1');
const ROCKS = L('Rock_1_A_Color1 Rock_1_C_Color1 Rock_1_E_Color1 Rock_2_A_Color1 Rock_2_C_Color1 Rock_3_A_Color1 Rock_3_D_Color1 Rock_3_G_Color1');
const GRASS = L('Grass_1_A_Color1 Grass_1_B_Color1 Grass_1_C_Color1 Grass_2_A_Color1 Grass_2_B_Color1 Grass_2_C_Color1');

const BARE = L('Tree_Bare_1_A_Color1 Tree_Bare_1_B_Color1 Tree_Bare_1_C_Color1 Tree_Bare_2_A_Color1 Tree_Bare_2_B_Color1 Tree_Bare_2_C_Color1');

export function buildNature(scene, solids, depth, theme, terraces) {
  const treeSet = { green: TREES, bare: BARE, mixed: TREES.concat(BARE), none: [] }[theme.trees] || TREES;
  MATS = (theme.leaf || [null]).map(l => palette(l, theme.tint));
  const blockers = solids.filter(s => !s.hidden && !s.moving && !s.custom);
  const tall = blockers.filter(s => s.h > 2.5 || s.y > 1); // walls, pillars, high ledges
  const bushSet = (theme.bushes ? BUSHES : []).concat(theme.rocks ? ROCKS : []);
  const rockSet = theme.rocks ? ROCKS : bushSet;
  const taken = []; // {x, z, r} footprints already used
  // free if no other prop overlaps and no solid occupies this spot at this height
  function free(x, z, r, y, h) {
    if (taken.some(o => Math.hypot(o.x - x, o.z - z) < o.r + r)) return false;
    if (Math.abs(z) < depth / 2 + r + 0.2 && blockers.some(s => x + r > s.x && x - r < s.x + s.w && s.y < y + h && s.y + s.h > y + 0.05)) return false;
    return true;
  }
  function put(name, x, y, z, h, r, noShadow) {
    if (!free(x, z, r, y, h)) return false;
    taken.push({ x, z, r }); place(scene, name, x, y, z, h, noShadow); return true;
  }
  // hand-modelled world props first (they claim their spots before trees and bushes fill in)
  const decor = decorFor(theme.label);
  for (const t of terraces) {
    for (let x = t.x + 2 + rnd() * 3; x < t.x + t.w - 1.5; x += 9 + rnd() * 7) {
      const { obj, r: r0 } = decor(rnd), r = r0 * 1.4, z = t.z1 - 1.8 - rnd() * 2.2;
      obj.scale.setScalar(1.4);
      if (tall.some(s => x + r > s.x - 0.3 && x - r < s.x + s.w + 0.3 && s.y + s.h > t.top + 1)) continue;
      if (!free(x, z, r, t.top, 3)) continue;
      taken.push({ x, z, r }); obj.position.set(x, t.top, z); obj.rotation.y = (rnd() - 0.5) * 0.8; scene.add(obj);
    }
  }  // forest on the terraces: a back row of big round trees, bushes and flowers in front (no shadows: perf)
  for (const t of terraces) {
    for (let x = t.x + 1.5 + rnd() * 2; x < t.x + t.w - 1.5; x += 4.6 + rnd() * 3) {
      const h = 4 + rnd() * 2.5;
      // keep trees clear of walls / pillars / high platforms so canopies never poke through them
      if (tall.some(s => x + h * 0.4 > s.x - 0.5 && x - h * 0.4 < s.x + s.w + 0.5 && s.y + s.h > t.top + 1)) continue;
      if (treeSet.length) put(pick(treeSet), x, t.top, t.z0 + 1.5 + rnd() * 2, h, h * 0.35, true);
    }
    for (let x = t.x + 1 + rnd(); x < t.x + t.w - 1; x += 2.6 + rnd() * 2.2) {
      const h = 0.9 + rnd() * 0.7;
      if (bushSet.length) put(pick(rnd() < 0.8 ? bushSet : rockSet), x, t.top, t.z1 - 1 - rnd() * 2, h, h * 0.6, true);
    }
    if (theme.flower != null) flowers(scene, t, rnd, theme);
  }
  // small dressing on walkable tops (grass tufts in front, a few low bushes/rocks at the back edge)
  for (const s of solids) {
    if (s.hidden || s.custom || s.oneWay || s.moving || s.spring || s.w < 1.5) continue;
    const top = s.y + s.h, n = Math.max(1, Math.round(s.w * 0.1));
    for (let i = 0; i < n; i++) {
      const big = rnd() < 0.6, h = big ? 0.6 + rnd() * 0.3 : 0.4 + rnd() * 0.25;
      if (bushSet.length) put(pick(big ? bushSet : rockSet), s.x + 0.6 + rnd() * (s.w - 1.2), top, -depth / 2 + 0.6, h, h * 0.6);
    }
    if (theme.grassTufts) for (let i = 0; i < n + 1; i++)
      put(pick(GRASS), s.x + 0.3 + rnd() * (s.w - 0.6), top, depth / 2 - 0.5 - rnd() * 0.5, 0.35 + rnd() * 0.2, 0.25, true);
  }
  // start: little wooden fence + arrow sign
  const start = terraces[0];
  if (start && theme.trees !== 'none') startProps(scene, start.top + 0.9);
}

// procedural daisies (instanced): white petals + yellow centre on a stem
function flowers(scene, t, rnd, theme) {
  const n = Math.floor(t.w * 0.3);
  const petal = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshStandardMaterial({ color: theme.flower || 0xffffff }), n);
  const mid = new THREE.InstancedMesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffc928 }), n);
  const m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    const x = t.x + 0.5 + rnd() * (t.w - 1), z = t.z1 - 0.4 - rnd() * 1.2, y = t.top + 0.25 + rnd() * 0.1;
    petal.setMatrixAt(i, m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(1, 0.35, 1)));
    mid.setMatrixAt(i, m.makeTranslation(x, y + 0.05, z + 0.02));
  }
  scene.add(petal, mid);
}

function startProps(scene, groundY) {
  // cartoon picket fence (pointed pickets, two rails, light/dark wood) + a rounded painted signboard
  const y0 = groundY - 0.9;
  const light = new THREE.MeshStandardMaterial({ color: 0xe0a464, roughness: 0.75 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x9a5e32, roughness: 0.85 });
  const g = new THREE.Group();
  const picket = new THREE.CylinderGeometry(0.13, 0.15, 1, 6), cap = new THREE.ConeGeometry(0.15, 0.25, 6);
  for (let i = 0; i < 7; i++) {
    const x = -8.6 + i * 0.6, h = 0.95 + (i % 2) * 0.12;
    const p = new THREE.Mesh(picket, light); p.scale.y = h; p.position.set(x, y0 + h / 2, -2.6); p.rotation.z = (i % 3 - 1) * 0.04; g.add(p);
    const c = new THREE.Mesh(cap, light); c.position.set(x, y0 + h + 0.12, -2.6); g.add(c);
  }
  for (const y of [0.3, 0.7]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.13, 0.1), dark); r.position.set(-6.8, y0 + y, -2.45); r.rotation.z = (y - 0.5) * 0.03; g.add(r);
  }
  // signpost: chunky post + board with a dark frame, painted face (canvas texture)
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.9, 8), dark); post.position.set(-3, y0 + 0.95, -2.6); g.add(post);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.9, 0.16), dark); frame.position.set(-3, y0 + 1.6, -2.5); g.add(frame);
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const x = cv.getContext('2d');
  x.fillStyle = '#f2c07a'; x.fillRect(0, 0, 256, 128);
  x.strokeStyle = '#d9a05a'; x.lineWidth = 3; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(0, 18 + i * 20 + Math.sin(i) * 4); x.bezierCurveTo(80, 10 + i * 20, 170, 26 + i * 20, 256, 16 + i * 20); x.stroke(); }
  x.fillStyle = '#fff'; x.strokeStyle = '#7a4220'; x.lineWidth = 8; x.lineJoin = 'round';
  x.font = '700 56px Fredoka, sans-serif'; x.textBaseline = 'middle'; x.strokeText('GO', 34, 66); x.fillText('GO', 34, 66);
  x.beginPath(); x.moveTo(140, 50); x.lineTo(185, 50); x.lineTo(185, 30); x.lineTo(228, 64); x.lineTo(185, 98); x.lineTo(185, 78); x.lineTo(140, 78); x.closePath(); x.stroke(); x.fill();
  const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.72), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }));
  face.position.set(-3, y0 + 1.6, -2.41); g.add(face);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  scene.add(g);
}

// spinning gold coins; returns an updater(dt, body) -> number collected this frame
export function buildCoins(scene, spots, groundAt) {
  // chunky coin: thick bevelled rim, recessed face, raised star emblem on both sides, soft glow
  const R = 0.38;
  const rimGeo = new THREE.TorusGeometry(R - 0.05, 0.07, 10, 28);
  const faceGeo = new THREE.CylinderGeometry(R - 0.06, R - 0.06, 0.09, 28); faceGeo.rotateX(Math.PI / 2);
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + i * Math.PI / 5, l = i % 2 ? 0.09 : 0.2;
    i ? star.lineTo(Math.cos(a) * l, Math.sin(a) * l) : star.moveTo(Math.cos(a) * l, Math.sin(a) * l);
  }
  const starGeo = new THREE.ExtrudeGeometry(star, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 });
  starGeo.translate(0, 0, 0.04);
  // low metalness + strong emissive: without an environment map, metal reads dark, so keep it glowing gold
  const coinMat = color => new THREE.MeshStandardMaterial({ color, metalness: 0.15, roughness: 0.3, emissive: 0xd99a00, emissiveIntensity: 0.55 });
  const coin = new THREE.Group(); // one baked mesh, shared by every coin
  coin.add(new THREE.Mesh(rimGeo, coinMat(0xffd23a)), new THREE.Mesh(faceGeo, coinMat(0xffa814)));
  const s1 = new THREE.Mesh(starGeo, coinMat(0xfff6c8)), s2 = s1.clone(); s2.rotation.y = Math.PI; coin.add(s1, s2); bake(coin);
  // soft round blob shadow on the ground under each coin (reads better than a thin shadow-map sliver)
  const blobTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(0.6, 'rgba(0,0,0,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
  })();
  const blobGeo = new THREE.PlaneGeometry(1, 1); blobGeo.rotateX(-Math.PI / 2);
  const coins = spots.map(([x, y]) => {
    const m = coin.clone();
    const gy = groundAt ? groundAt(x, y) : null;
    let blob = null;
    if (gy != null && y - gy < 6) {
      blob = new THREE.Mesh(blobGeo, new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
      blob.position.set(x, gy + 0.03, 0); blob.renderOrder = 1; blob.userData.gy = gy; blob.userData.cull = true; scene.add(blob);
    }
    m.userData.blob = blob;
    m.position.set(x, y, 0); scene.add(m); m.userData.cull = true;
    return { m, x, y, got: false };
  });
  let t = 0;
  coins.forEach((c, i) => { c.i = i; });
  return {
    total: coins.length,
    picked: [], // indices collected in the last update (shared with teammates)
    gotList() { return coins.filter(c => c.got).map(c => c.i); },
    take(i) { const c = coins[i]; if (!c || c.got) return false; c.got = true; return true; }, // a teammate grabbed it
    update(dt, b, magnet) {
      t += dt; let n = 0; this.picked.length = 0;
      const bx = b.x + b.w / 2, by = b.y + b.h / 2;
      for (const c of coins) {
        if (magnet && !c.got) { // pull nearby coins toward the player
          const dx = bx - c.x, dy = by - c.y, d = Math.hypot(dx, dy);
          if (d < 6) { const s = Math.min(d, dt * (8 + (6 - d) * 3)); c.x += dx / d * s; c.y += dy / d * s; c.m.position.x = c.x; }
        }
        if (c.got) {
          if (c.m.userData.blob) c.m.userData.blob.visible = false;
          if (c.m.visible) { c.m.position.y += dt * 6; c.m.scale.multiplyScalar(0.9); if (c.m.scale.x < 0.05) c.m.visible = false; }
          continue;
        }
        c.m.rotation.y = t * 2.4 + c.x * 0.7;
        c.m.position.y = c.y + Math.sin(t * 3 + c.x) * 0.1;
        const bl = c.m.userData.blob;
        if (bl) { const k = Math.max(0.3, 1 - (c.m.position.y - bl.userData.gy) * 0.12); bl.scale.setScalar(0.75 * k); bl.material.opacity = k; bl.position.x = c.x; }
        if (Math.abs(b.x + b.w / 2 - c.x) < b.w / 2 + 0.35 && c.y > b.y - 0.35 && c.y < b.y + b.h + 0.35) { c.got = true; n++; this.picked.push(c.i); }
      }
      return n;
    },
    reset() { coins.forEach(c => { c.got = false; c.m.visible = true; if (c.m.userData.blob) c.m.userData.blob.visible = true; c.m.scale.setScalar(1); }); },
  };
}
