// Sunny-world scenery: KayKit Forest Nature Pack (Kay Lousberg, CC0) + simple sky dressing.
const THREE = window.THREE;
const BASE = 'assets/kaykit/';
const loader = new THREE.GLTFLoader();
const cache = new Map();

function load(name) {
  if (!cache.has(name)) {
    cache.set(name, new Promise((res, rej) => loader.load(BASE + name + '.gltf', g => {
      g.scene.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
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
    if (noShadow) m.traverse(o => { if (o.isMesh) o.castShadow = false; });
    scene.add(m);
  } catch (e) { console.warn('model failed', name, e); }
}

const L = s => s.split(' ');
const TREES = L('Tree_1_A_Color1 Tree_1_B_Color1 Tree_1_C_Color1 Tree_2_A_Color1 Tree_2_B_Color1 Tree_2_C_Color1 Tree_2_D_Color1 Tree_3_A_Color1 Tree_3_B_Color1 Tree_4_A_Color1 Tree_4_B_Color1 Tree_4_C_Color1');
const BUSHES = L('Bush_1_A_Color1 Bush_1_B_Color1 Bush_1_C_Color1 Bush_2_A_Color1 Bush_2_B_Color1 Bush_2_C_Color1 Bush_3_A_Color1 Bush_3_B_Color1 Bush_4_A_Color1 Bush_4_B_Color1');
const ROCKS = L('Rock_1_A_Color1 Rock_1_C_Color1 Rock_1_E_Color1 Rock_2_A_Color1 Rock_2_C_Color1 Rock_3_A_Color1 Rock_3_D_Color1 Rock_3_G_Color1');
const GRASS = L('Grass_1_A_Color1 Grass_1_B_Color1 Grass_1_C_Color1 Grass_2_A_Color1 Grass_2_B_Color1 Grass_2_C_Color1');

export function buildNature(scene, solids, depth) {
  // puffy clouds
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true });
  const sph = new THREE.IcosahedronGeometry(1, 1);
  for (let i = 0; i < 24; i++) {
    const c = new THREE.Group();
    const n = 3 + Math.floor(rnd() * 3);
    for (let k = 0; k < n; k++) {
      const p = new THREE.Mesh(sph, cloudMat);
      const r = 1.2 + rnd() * 1.1 - Math.abs(k - n / 2) * 0.25;
      p.scale.setScalar(r); p.position.set(k * 1.5 - n * 0.75, rnd() * 0.4, 0);
      c.add(p);
    }
    c.position.set(-25 + i * 6 + rnd() * 4, 12 + rnd() * 10, -28 - rnd() * 14);
    scene.add(c);
  }
  // meadow floor behind the stage, so scenery stands on something
  const GROUND_Y = -1.2;
  const meadow = new THREE.Mesh(new THREE.PlaneGeometry(220, 60), new THREE.MeshStandardMaterial({ color: 0x6bc83a, roughness: 1 }));
  meadow.rotation.x = -Math.PI / 2; meadow.position.set(45, GROUND_Y, -34); meadow.receiveShadow = true;
  scene.add(meadow);
  // rolling hills resting on the meadow, two layers
  const hillGeo = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  [[0x8fdc5a, -40, 10], [0x5cbf3e, -28, 6]].forEach(([col, z, r0]) => {
    const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 1 });
    for (let x = -30; x < 130; x += r0 * 1.4 + rnd() * 6) {
      const h = new THREE.Mesh(hillGeo, mat);
      const r = r0 + rnd() * r0 * 0.6;
      h.scale.set(r, r * (0.7 + rnd() * 0.6), r * 0.6);
      h.position.set(x, GROUND_Y, z - rnd() * 3);
      scene.add(h);
    }
  });
  // trees planted on the meadow (no shadow casting: big perf win)
  for (let i = 0; i < 28; i++) {
    const x = -22 + i * 5 + rnd() * 3, z = -8 - rnd() * 12;
    place(scene, pick(TREES), x, GROUND_Y, z, 4 + rnd() * 3.5, true);
  }
  // dress the top of static platforms
  for (const s of solids) {
    if (s.oneWay || s.dx !== undefined || s.w < 1.5) continue;
    const top = s.y + s.h, n = Math.max(1, Math.round(s.w * 0.45));
    for (let i = 0; i < n; i++) {
      const big = rnd() < 0.6;
      place(scene, pick(big ? BUSHES : ROCKS), s.x + 0.4 + rnd() * (s.w - 0.8), top,
        -depth / 2 + 0.4 + rnd() * 0.7, big ? 0.9 + rnd() * 0.6 : 0.5 + rnd() * 0.4);
    }
    for (let i = 0; i < n + 1; i++)
      place(scene, pick(GRASS), s.x + 0.2 + rnd() * (s.w - 0.4), top, depth / 2 - 0.3 - rnd() * 0.7, 0.35 + rnd() * 0.2, true);
  }
}

// spinning gold coins; returns an updater(dt, body) -> number collected this frame
export function buildCoins(scene, spots) {
  const geo = new THREE.CylinderGeometry(0.35, 0.35, 0.08, 20);
  geo.rotateX(Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffd23a, metalness: 0.6, roughness: 0.25, emissive: 0x6a4a00 });
  const coins = spots.map(([x, y]) => {
    const m = new THREE.Mesh(geo, mat); m.castShadow = true;
    m.position.set(x, y, 0); scene.add(m);
    return { m, x, y, got: false };
  });
  let t = 0;
  return {
    total: coins.length,
    update(dt, b) {
      t += dt; let n = 0;
      for (const c of coins) {
        if (c.got) {
          if (c.m.visible) { c.m.position.y += dt * 6; c.m.scale.multiplyScalar(0.9); if (c.m.scale.x < 0.05) c.m.visible = false; }
          continue;
        }
        c.m.rotation.y = t * 3 + c.x;
        c.m.position.y = c.y + Math.sin(t * 3 + c.x) * 0.1;
        if (Math.abs(b.x + b.w / 2 - c.x) < b.w / 2 + 0.35 && c.y > b.y - 0.35 && c.y < b.y + b.h + 0.35) { c.got = true; n++; }
      }
      return n;
    },
    reset() { coins.forEach(c => { c.got = false; c.m.visible = true; c.m.scale.setScalar(1); }); },
  };
}
