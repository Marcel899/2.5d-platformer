// Enemies.
//  walker ("Grumble"): round blob with angry brows and tusks. Patrols; when it spots you nearby it
//          stops, shakes, then charges toward you (still inside its patrol span). Stomp it from above.
//  flyer  ("Buzzle"): winged ball with a stinger. Hovers and drifts toward you, then bobs back home.
// Touching either from the side hurts. Invincible players knock them out on contact.
const THREE = window.THREE;

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...o });
const sphere = (r, ws = 16, hs = 12) => new THREE.SphereGeometry(r, ws, hs);

function eyes(g, y, z, spread, size, browTilt) {
  const white = std(0xffffff, { roughness: 0.25 }), black = new THREE.MeshBasicMaterial({ color: 0x150c18 });
  const brow = std(0x2a1420);
  const out = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(sphere(size, 14, 10), white); e.scale.set(0.85, 1.1, 0.55);
    e.position.set(s * spread, y, z); g.add(e);
    const p = new THREE.Mesh(sphere(size * 0.5, 10, 8), black); p.position.set(-s * size * 0.12, -size * 0.1, size * 0.75); e.add(p);
    const hl = new THREE.Mesh(sphere(size * 0.16, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    hl.position.set(size * 0.2, size * 0.25, size * 0.95); e.add(hl);
    const b = new THREE.Mesh(new THREE.BoxGeometry(size * 1.6, size * 0.35, size * 0.4), brow);
    b.position.set(s * spread, y + size * 1.05, z + size * 0.25); b.rotation.z = s * browTilt; g.add(b);
    out.push(p);
  }
  return out;
}

function makeWalker() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const skin = std(0xc8452e), belly = std(0xf0a070);
  const b = new THREE.Mesh(sphere(0.52, 20, 14), skin); b.scale.set(1, 0.85, 0.95); b.position.y = 0.48; b.castShadow = true; body.add(b);
  const bl = new THREE.Mesh(sphere(0.38, 16, 10), belly); bl.scale.set(1, 0.7, 0.6); bl.position.set(0, 0.32, 0.25); body.add(bl);
  const pupils = eyes(body, 0.62, 0.38, 0.17, 0.13, 0.35);
  for (const s of [-1, 1]) {
    const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 8), std(0xfff6e0));
    tusk.rotation.x = Math.PI; tusk.position.set(s * 0.12, 0.33, 0.46); body.add(tusk);
  }
  const feet = [-1, 1].map(s => {
    const f = new THREE.Mesh(sphere(0.17, 12, 8), std(0x4a2418)); f.scale.set(1.2, 0.6, 1.5);
    f.position.set(s * 0.24, 0.08, 0.05); f.castShadow = true; g.add(f); return f;
  });
  Object.assign(g.userData, { body, feet, pupils, skin });
  return g;
}

function makeFlyer() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const skin = std(0x8a4ee0);
  const b = new THREE.Mesh(sphere(0.42, 20, 14), skin); b.position.y = 0.45; b.castShadow = true; body.add(b);
  for (let i = 0; i < 3; i++) { // stripes
    const st = new THREE.Mesh(new THREE.TorusGeometry(0.4 - Math.abs(i - 1) * 0.06, 0.035, 6, 24), std(0xffd23a));
    st.rotation.y = Math.PI / 2; st.position.set(-0.12 + i * 0.12, 0.45, 0); st.scale.set(1, 1, 1); body.add(st);
  }
  const pupils = eyes(body, 0.55, 0.32, 0.14, 0.11, -0.3);
  const sting = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.25, 8), std(0x2a1420));
  sting.rotation.x = Math.PI; sting.position.set(0, 0.02, 0); body.add(sting);
  const wm = std(0xffffff, { transparent: true, opacity: 0.75, roughness: 0.2 });
  const wings = [-1, 1].map(s => {
    const pivot = new THREE.Group(); pivot.position.set(s * 0.25, 0.78, -0.05);
    const w = new THREE.Mesh(sphere(0.32, 12, 8), wm); w.scale.set(1, 0.18, 0.5); w.position.x = s * 0.3; pivot.add(w);
    body.add(pivot); return pivot;
  });
  Object.assign(g.userData, { body, wings, pupils, skin });
  return g;
}

// defs: ['walker', x, y, minX, maxX] | ['flyer', x, y]
export function createEnemies(scene, fx, defs) {
  const list = defs.map(([kind, x, y, a, b]) => {
    const m = kind === 'walker' ? makeWalker() : makeFlyer(); scene.add(m);
    return { kind, x, y, x0: x, y0: y, a, b, dir: -1, w: 0.9, h: kind === 'walker' ? 0.85 : 0.85, alive: true, m,
      t: Math.random() * 6, squish: 0, state: 'patrol', stateT: 0, vy: 0, hop: 0 };
  });
  return {
    // p: player body; opts.invincible kills on touch. Returns 'stomp' | 'hit' | 'bonk' | null
    update(dt, p, opts = {}) {
      let res = null;
      const px = p.x + p.w / 2;
      for (const e of list) {
        e.t += dt;
        const ud = e.m.userData;
        if (!e.alive) {
          if (e.squish > 0) {
            e.squish -= dt;
            if (e.knock) { e.vy -= 40 * dt; e.y += e.vy * dt; e.m.rotation.z += dt * 10; e.m.position.set(e.x, e.y, 0); if (e.squish <= 0) e.m.visible = false; }
            else { e.m.scale.set(1.4, Math.max(0.05, e.squish * 0.6), 1.4); if (e.squish <= 0) e.m.visible = false; }
          }
          continue;
        }
        const near = Math.abs(px - e.x) < 6 && Math.abs(p.y - e.y) < 2.5;
        if (e.kind === 'walker') {
          let speed = 1.3;
          if (e.state === 'patrol' && near && px > e.a && px < e.b) { e.state = 'alert'; e.stateT = 0.45; e.hop = 1; }
          if (e.state === 'alert') {
            e.stateT -= dt; speed = 0; e.dir = px > e.x ? 1 : -1;
            ud.body.position.x = Math.sin(e.t * 60) * 0.03; // angry shake
            if (e.stateT <= 0) { e.state = 'charge'; e.stateT = 2.2; }
          } else if (e.state === 'charge') {
            e.stateT -= dt; speed = 3.4; e.dir = px > e.x ? 1 : -1;
            if (e.stateT <= 0 || !near) { e.state = 'patrol'; }
          }
          e.x += e.dir * speed * dt;
          if (e.x < e.a) { e.x = e.a; e.dir = 1; } if (e.x > e.b) { e.x = e.b; e.dir = -1; }
          // surprise hop
          e.hop = Math.max(0, e.hop - dt * 3);
          const hopY = Math.sin(e.hop * Math.PI) * 0.35;
          const step = speed > 0 ? e.t * (6 + speed * 3) : 0;
          ud.feet.forEach((f, i) => { f.position.y = 0.08 + Math.max(0, Math.sin(step + i * Math.PI)) * 0.1; });
          ud.body.position.y = hopY + (speed > 0 ? Math.abs(Math.sin(step)) * 0.04 : 0);
          ud.body.scale.set(1, 1 + Math.sin(e.t * 10) * 0.03, 1);
          e.m.rotation.y = e.dir > 0 ? 0.6 : -0.6;
          ud.skin.emissive.setHex(e.state === 'charge' ? 0x401000 : 0x000000);
        } else {
          // drift toward the player (bounded) and bob
          const target = near ? THREE.MathUtils.clamp(px, e.x0 - 3.5, e.x0 + 3.5) : e.x0;
          e.x += THREE.MathUtils.clamp(target - e.x, -1, 1) * 1.6 * dt;
          e.y = e.y0 + Math.sin(e.t * 1.8) * 1.2;
          ud.wings.forEach((w, i) => { w.rotation.z = Math.sin(e.t * 30) * 0.7 * (i ? -1 : 1); });
          e.m.rotation.y = THREE.MathUtils.clamp((px - e.x) * 0.2, -0.6, 0.6);
          ud.body.rotation.z = Math.sin(e.t * 2) * 0.1;
        }
        // eyes track the player
        ud.pupils.forEach(pu => { pu.position.x = THREE.MathUtils.clamp((px - e.x) * 0.02, -0.03, 0.03); });
        e.m.position.set(e.x, e.y, 0);

        // AABB vs player (enemy x is centre, y is bottom)
        const ex0 = e.x - e.w / 2;
        if (p.x < ex0 + e.w && p.x + p.w > ex0 && p.y < e.y + e.h && p.y + p.h > e.y) {
          if (opts.invincible) {
            e.alive = false; e.knock = true; e.vy = 9; e.squish = 1.2; res = res || 'bonk';
            fx.sparkle(e.x, e.y + 0.5, 12, 0xffffff);
          } else if (p.vy < 0 && p.y > e.y + e.h * 0.45) {
            e.alive = false; e.squish = 0.35; res = 'stomp';
            fx.poof(e.x, e.y + 0.4, e.kind === 'walker' ? 0xff8f73 : 0xc6a4ff);
          } else if (!res) res = 'hit';
        }
      }
      return res;
    },
    reset() {
      for (const e of list) {
        Object.assign(e, { x: e.x0, y: e.y0, alive: true, squish: 0, dir: -1, state: 'patrol', knock: false, vy: 0 });
        e.m.visible = true; e.m.scale.set(1, 1, 1); e.m.rotation.z = 0;
      }
    },
  };
}
