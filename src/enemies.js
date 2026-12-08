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
  // chubby little boar: round body, big pink snout, floppy ears, tusks, tufted crest, curly tail
  const skin = std(0xc8452e, { roughness: 0.7 }), belly = std(0xf3b07a), snoutM = std(0xff9a8a, { roughness: 0.4 }), dark = std(0x3a1810);
  const b = new THREE.Mesh(sphere(0.52, 24, 16), skin); b.scale.set(1.05, 0.88, 0.95); b.position.y = 0.48; b.castShadow = true; body.add(b);
  const bl = new THREE.Mesh(sphere(0.38, 16, 10), belly); bl.scale.set(1, 0.75, 0.6); bl.position.set(0, 0.3, 0.24); body.add(bl);
  const pupils = eyes(body, 0.66, 0.36, 0.17, 0.12, 0.35);
  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.14, 18), snoutM); snout.rotation.x = Math.PI / 2; snout.position.set(0, 0.45, 0.5); body.add(snout);
  for (const s of [-1, 1]) {
    const nos = new THREE.Mesh(sphere(0.035, 8, 6), dark); nos.scale.z = 0.4; nos.position.set(s * 0.055, 0.46, 0.575); body.add(nos);
    const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 8), std(0xfff6e0, { roughness: 0.3 }));
    tusk.position.set(s * 0.2, 0.42, 0.46); tusk.rotation.z = -s * 0.35; body.add(tusk);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 10), skin); ear.scale.z = 0.45;
    ear.position.set(s * 0.32, 0.9, 0.02); ear.rotation.z = -s * 0.7; body.add(ear);
    const cheek = new THREE.Mesh(sphere(0.07, 10, 8), std(0xff7a6a)); cheek.scale.z = 0.3; cheek.position.set(s * 0.33, 0.5, 0.4); body.add(cheek);
  }
  for (let i = 0; i < 4; i++) { // crest tufts along the back
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 7), dark); t.position.set(0, 0.92 - i * 0.04, -0.08 - i * 0.12); t.rotation.x = -0.4 - i * 0.25; body.add(t);
  }
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.025, 6, 12, Math.PI * 1.6), skin); tail.position.set(0, 0.55, -0.5); body.add(tail);
  const feet = [-1, 1].map(s => {
    const f = new THREE.Mesh(sphere(0.17, 12, 8), std(0x4a2418)); f.scale.set(1.2, 0.6, 1.5);
    f.position.set(s * 0.24, 0.08, 0.05); f.castShadow = true; g.add(f); return f;
  });
  Object.assign(g.userData, { body, feet, pupils, skin });
  return g;
}

function makeFlyer() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  // round, fuzzy-looking bee: painted stripes (vertex colours), stubby antennae, big soft wings on the back
  const skin = std(0xffffff, { vertexColors: true, roughness: 0.6 });
  const bg = sphere(0.44, 28, 20), bp = bg.attributes.position, bc = [];
  const yel = new THREE.Color(0xffc22a).convertSRGBToLinear(), dark = new THREE.Color(0x3a2418).convertSRGBToLinear();
  for (let i = 0; i < bp.count; i++) { const c = Math.sin(bp.getX(i) * 14) > 0.35 && bp.getX(i) < 0.05 ? dark : yel; bc.push(c.r, c.g, c.b); }
  bg.setAttribute('color', new THREE.Float32BufferAttribute(bc, 3));
  const b = new THREE.Mesh(bg, skin); b.scale.set(1.15, 0.95, 0.95); b.position.y = 0.45; b.castShadow = true; body.add(b);
  b.userData.skipConvert = true;
  const pupils = eyes(body, 0.55, 0.32, 0.14, 0.11, -0.3);
  const dk = std(0x3a2418);
  for (const s of [-1, 1]) {
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6), dk);
    ant.position.set(0.2, 0.92, s * 0.12); ant.rotation.set(s * 0.4, 0, -0.4); body.add(ant);
    const tip = new THREE.Mesh(sphere(0.06, 10, 8), dk); tip.position.set(0.27, 1.06, s * 0.18); body.add(tip);
  }
  const sting = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 10), dk);
  sting.rotation.z = Math.PI / 2; sting.position.set(-0.6, 0.42, 0); body.add(sting);
  const wm = std(0xeaf8ff, { emissive: 0x88aacc, emissiveIntensity: 0.25, roughness: 0.3 });
  const wings = [-1, 1].map(s => {
    const pivot = new THREE.Group(); pivot.position.set(-0.05, 0.82, s * 0.12);
    const w = new THREE.Mesh(sphere(0.3, 14, 10), wm); w.scale.set(0.75, 0.08, 1); w.position.z = s * 0.28; pivot.add(w);
    body.add(pivot); return pivot;
  });
  Object.assign(g.userData, { body, wings, pupils, skin });
  return g;
}

// shooter ("Spitter"): potted bulb plant with a snout. Stays put, swells up, then spits a glowing seed at you.
function makeShooter() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.45, 16), std(0xc8643a, { roughness: 0.8 })); pot.position.y = 0.22; pot.castShadow = true; g.add(pot);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 8, 20), std(0xa84e2a)); lip.rotation.x = Math.PI / 2; lip.position.y = 0.45; g.add(lip);
  const skin = std(0x4fbf4a, { roughness: 0.55 });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.35, 8), std(0x3a9a3a)); stem.position.y = 0.6; g.add(stem);
  const head = new THREE.Mesh(sphere(0.42, 22, 16), skin); head.position.y = 0.98; head.castShadow = true; body.add(head);
  for (let i = 0; i < 5; i++) { // pale spots
    const a = i * 1.3, sp = new THREE.Mesh(sphere(0.07, 8, 6), std(0xc8f0a0));
    sp.position.set(Math.cos(a) * 0.36, 0.98 + Math.sin(i * 2.1) * 0.2, Math.sin(a) * 0.36 - 0.05); body.add(sp);
  }
  const snout = new THREE.Group(); snout.position.set(0.32, 0.95, 0.12); body.add(snout);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.3, 14, 1, true), std(0x3a9a3a, { side: THREE.DoubleSide })); tube.rotation.z = -Math.PI / 2; tube.position.x = 0.1; snout.add(tube);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.12, 14), new THREE.MeshBasicMaterial({ color: 0x1a0a10 })); hole.rotation.y = Math.PI / 2; hole.position.x = 0.24; snout.add(hole);
  for (const s of [-1, 1]) { // leaves on the pot
    const leaf = new THREE.Mesh(sphere(0.18, 10, 6), std(0x3a9a3a)); leaf.scale.set(1.4, 0.25, 0.7); leaf.position.set(s * 0.3, 0.55, 0.1); leaf.rotation.z = s * 0.5; g.add(leaf);
  }
  const pupils = eyes(body, 1.12, 0.32, 0.15, 0.11, -0.25);
  Object.assign(g.userData, { body, pupils, skin, head, snout });
  return g;
}

// defs: ['walker', x, y, minX, maxX] | ['flyer', x, y] | ['shooter', x, y]
export function createEnemies(scene, fx, defs, sfx) {
  const list = defs.map(([kind, x, y, a, b]) => {
    const m = kind === 'walker' ? makeWalker() : kind === 'shooter' ? makeShooter() : makeFlyer(); scene.add(m);
    return { kind, x, y, x0: x, y0: y, a, b, dir: -1, w: 0.9, h: kind === 'shooter' ? 1.35 : 0.85, alive: true, m,
      t: Math.random() * 6, squish: 0, state: 'patrol', stateT: 0, vy: 0, hop: 0, cool: 1.5 + Math.random() };
  });
  // seed projectiles (pooled)
  const seedGeo = new THREE.SphereGeometry(0.16, 12, 8), seedMat = new THREE.MeshBasicMaterial({ color: 0xffb02e });
  const seeds = Array.from({ length: 12 }, () => {
    const m = new THREE.Mesh(seedGeo, seedMat); m.visible = false; scene.add(m);
    const glow = new THREE.Mesh(seedGeo, new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.35, depthWrite: false })); glow.scale.setScalar(1.8); m.add(glow);
    return { m, live: false, x: 0, y: 0, vx: 0, vy: 0, t: 0 };
  });
  const fire = (x, y, tx, ty) => {
    const s = seeds.find(q => !q.live); if (!s) return;
    const dx = tx - x, dy = ty - y, d = Math.hypot(dx, dy) || 1, v = 6.5;
    Object.assign(s, { live: true, x, y, vx: dx / d * v, vy: dy / d * v, t: 3.5 }); s.m.visible = true;
    fx.poof(x, y, 0x9be07a); sfx && sfx('dash');
  };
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
        } else if (e.kind === 'shooter') {
          // face the player; when in range: swell up (warning), then spit a seed
          const face = px > e.x ? 1 : -1; e.m.scale.x = face; e.m.rotation.y = 0.25 * face;
          const inRange = Math.abs(px - e.x) < 13 && Math.abs(p.y - e.y) < 6;
          e.cool -= dt;
          const warn = inRange && e.cool < 0.45;
          const sw = warn ? 1 + (0.45 - Math.max(0, e.cool)) * 0.5 : 1;
          ud.head.scale.set(sw, sw * (1 + Math.sin(e.t * 3) * 0.03), sw);
          ud.skin.emissive.setHex(warn && Math.floor(e.t * 16) % 2 ? 0x502000 : 0x000000);
          if (e.cool <= 0) {
            if (inRange) fire(e.x + face * 0.6, e.y + 0.97, px, p.y + p.h / 2);
            e.cool = 2.4;
          }
          ud.snout.scale.x = 1 + Math.max(0, e.cool - 2.2) * 2; // recoil puff
        } else {
          // drift toward the player (bounded) and bob
          const target = near ? THREE.MathUtils.clamp(px, e.x0 - 3.5, e.x0 + 3.5) : e.x0;
          e.x += THREE.MathUtils.clamp(target - e.x, -1, 1) * 1.6 * dt;
          e.y = e.y0 + Math.sin(e.t * 1.8) * 1.2;
          ud.wings.forEach((w, i) => { w.rotation.x = Math.sin(e.t * 45) * 0.45 * (i ? 1 : -1); });
          const face = px > e.x ? 1 : -1;
          e.face = (e.face ?? face) + (face - (e.face ?? face)) * Math.min(1, dt * 6);
          e.m.scale.x = e.face >= 0 ? 1 : -1; e.m.rotation.y = 0.3 * e.face; // tail points away from you
          ud.body.rotation.z = Math.sin(e.t * 3) * 0.08;
          ud.body.position.y = Math.sin(e.t * 9) * 0.04;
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
      // seeds fly straight; touching one hurts (invincible players shatter them)
      for (const s of seeds) {
        if (!s.live) continue;
        s.t -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.m.position.set(s.x, s.y, 0); s.m.rotation.z += dt * 8;
        if (Math.random() < dt * 20) fx.ember(s.x, s.y);
        const hitP = Math.abs(s.x - px) < p.w / 2 + 0.15 && s.y > p.y - 0.15 && s.y < p.y + p.h + 0.15;
        if (hitP) { s.live = false; s.m.visible = false; fx.poof(s.x, s.y, 0xffb02e); if (!opts.invincible && !res) res = 'hit'; }
        else if (s.t <= 0) { s.live = false; s.m.visible = false; fx.poof(s.x, s.y, 0xffe27a); }
      }
      return res;
    },
    reset() {
      for (const s of seeds) { s.live = false; s.m.visible = false; }
      for (const e of list) {
        Object.assign(e, { x: e.x0, y: e.y0, alive: true, squish: 0, dir: -1, state: 'patrol', knock: false, vy: 0 });
        e.m.visible = true; e.m.scale.set(1, 1, 1); e.m.rotation.z = 0;
      }
    },
  };
}
