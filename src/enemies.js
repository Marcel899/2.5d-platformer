// Placeholder enemies. Walkers patrol a span of ground; flyers bob up and down.
// Jump on them from above to stomp; touching them otherwise sends you to the checkpoint.
const THREE = window.THREE;

const DEFS = [ // kind, x, y, minX, maxX
  ['walker', 14, 0, 10, 19], ['flyer', 22, 3.5], ['walker', 45, 0, 42, 47.3],
  ['walker', 60, 0, 57.2, 63.5], ['walker', 76, 0, 71, 80], ['flyer', 84.5, 4],
  ['walker', 90, 0, 84, 96.5],
];

function makeMesh(kind) {
  const g = new THREE.Group();
  const col = kind === 'walker' ? 0xd23c5a : 0x8a4ee0;
  const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 });
  const bodyG = kind === 'walker' ? new THREE.SphereGeometry(0.5, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.62) : new THREE.SphereGeometry(0.42, 16, 12);
  const b = new THREE.Mesh(bodyG, mat); b.castShadow = true;
  b.scale.set(1, kind === 'walker' ? 1.05 : 1, 1); b.position.y = kind === 'walker' ? 0.2 : 0.45; g.add(b);
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
  const black = new THREE.MeshBasicMaterial({ color: 0x1a1020 });
  for (const sx of [-0.16, 0.16]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), white);
    e.position.set(sx, b.position.y + 0.18, 0.38); e.scale.z = 0.6;
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), black); p.position.z = 0.09; e.add(p);
    g.add(e);
  }
  if (kind === 'walker') {
    const foot = new THREE.MeshStandardMaterial({ color: 0x3a2030 });
    for (const sx of [-0.22, 0.22]) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 6), foot);
      f.scale.set(1.2, 0.6, 1.4); f.position.set(sx, 0.08, 0.05); f.castShadow = true; g.add(f); g.userData.feet = (g.userData.feet || []).concat(f);
    }
  } else {
    const wm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, transparent: true, opacity: 0.9 });
    for (const sx of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 6), wm);
      w.scale.set(1, 0.45, 0.25); w.position.set(sx * 0.5, 0.65, -0.1); g.add(w); g.userData.wings = (g.userData.wings || []).concat(w);
    }
  }
  return g;
}

export function createEnemies(scene, fx) {
  const list = DEFS.map(([kind, x, y, a, b]) => {
    const m = makeMesh(kind); scene.add(m);
    return { kind, x, y, x0: x, y0: y, a, b, dir: -1, w: 0.9, h: kind === 'walker' ? 0.75 : 0.85, alive: true, m, t: Math.random() * 6, squish: 0 };
  });
  return {
    // returns 'stomp' | 'hit' | null
    update(dt, p) {
      let res = null;
      for (const e of list) {
        e.t += dt;
        if (!e.alive) {
          if (e.squish > 0) { e.squish -= dt; e.m.scale.set(1.4, Math.max(0.05, e.squish * 0.6), 1.4); if (e.squish <= 0) e.m.visible = false; }
          continue;
        }
        if (e.kind === 'walker') {
          e.x += e.dir * 1.6 * dt;
          if (e.x < e.a) { e.x = e.a; e.dir = 1; } if (e.x > e.b) { e.x = e.b; e.dir = -1; }
          e.m.userData.feet.forEach((f, i) => { f.position.y = 0.08 + Math.max(0, Math.sin(e.t * 12 + i * Math.PI)) * 0.1; });
          e.m.rotation.y = e.dir > 0 ? 0.5 : -0.5;
          e.m.scale.set(1, 1 + Math.sin(e.t * 12) * 0.04, 1);
        } else {
          e.y = e.y0 + Math.sin(e.t * 1.6) * 1.5;
          e.m.userData.wings.forEach((w, i) => { w.rotation.z = Math.sin(e.t * 22) * 0.6 * (i ? -1 : 1); });
          e.m.rotation.y = Math.sin(e.t) * 0.4;
        }
        e.m.position.set(e.x, e.y, 0);
        // AABB vs player (enemy x is centre, y is bottom)
        const ex0 = e.x - e.w / 2, ey1 = e.y + e.h;
        if (p.x < ex0 + e.w && p.x + p.w > ex0 && p.y < ey1 && p.y + p.h > e.y) {
          if (p.vy < 0 && p.y > e.y + e.h * 0.45) {
            e.alive = false; e.squish = 0.35; res = 'stomp';
            fx.poof(e.x, e.y + 0.4, e.kind === 'walker' ? 0xff8fa3 : 0xc6a4ff);
          } else if (!res) res = 'hit';
        }
      }
      return res;
    },
    reset() {
      for (const e of list) { Object.assign(e, { x: e.x0, y: e.y0, alive: true, squish: 0, dir: -1 }); e.m.visible = true; e.m.scale.set(1, 1, 1); }
    },
  };
}
