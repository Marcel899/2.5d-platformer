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
  // glazed clay pot with a rim band, curved stalk, round bulb head with leafy petal collar,
  // a puckered lipped snout that spits, big eyes with angry brows
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const clay = std(0xd8743e, { roughness: 0.6 }), clayDark = std(0xa8522a, { roughness: 0.7 });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.3, 0.42, 20), clay); pot.position.y = 0.21; pot.castShadow = true; g.add(pot);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 20), clayDark); band.position.y = 0.44; band.castShadow = true; g.add(band);
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.04, 16), std(0x4a2c1a, { roughness: 1 })); soil.position.y = 0.5; g.add(soil);
  for (const s of [-1, 1]) { // two broad leaves flopping over the rim
    const leaf = new THREE.Mesh(sphere(0.22, 12, 8), std(0x3fae44, { roughness: 0.5 }));
    leaf.scale.set(1.6, 0.18, 0.75); leaf.position.set(s * 0.38, 0.56, 0.08); leaf.rotation.z = s * -0.45; leaf.castShadow = true; g.add(leaf);
  }
  // curved stalk from three tapered segments
  const stalkM = std(0x3a9a3a, { roughness: 0.5 });
  [[0, 0.62, 0.11], [0.03, 0.76, 0.1], [0.02, 0.88, 0.1]].forEach(([x, y, r]) => {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.9, r, 0.16, 10), stalkM); seg.position.set(x, y, 0); body.add(seg);
  });
  const skin = std(0x5ccf52, { roughness: 0.45 });
  const head = new THREE.Mesh(sphere(0.4, 28, 20), skin); head.scale.set(1, 0.92, 0.95); head.position.y = 1.18; head.castShadow = true; body.add(head);
  // lighter belly patch and a few freckles
  const belly = new THREE.Mesh(sphere(0.3, 18, 12), std(0xb8f08a, { roughness: 0.5 })); belly.scale.set(0.9, 0.7, 0.45); belly.position.set(0, 1.08, 0.2); body.add(belly);
  for (let i = 0; i < 6; i++) {
    const a = -1.2 + i * 0.5, sp = new THREE.Mesh(sphere(0.045, 8, 6), std(0x3a9a3a));
    sp.position.set(Math.sin(a) * 0.36, 1.36 + Math.cos(i * 1.9) * 0.06, Math.cos(a) * 0.3 - 0.12); body.add(sp);
  }
  // petal collar where head meets stalk
  const petalM = std(0xff7a9a, { roughness: 0.5 });
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2, pe = new THREE.Mesh(sphere(0.13, 10, 6), petalM);
    pe.scale.set(1, 0.3, 1.7); pe.position.set(Math.cos(a) * 0.3, 0.86, Math.sin(a) * 0.3); pe.rotation.y = -a + Math.PI / 2; pe.rotation.x = 0.35; body.add(pe);
  }
  // leaf crown on top
  for (const s of [-1, 0, 1]) {
    const c = new THREE.Mesh(sphere(0.1, 10, 6), stalkM); c.scale.set(0.6, 1.5, 0.35);
    c.position.set(s * 0.12, 1.58 - Math.abs(s) * 0.05, -0.02); c.rotation.z = -s * 0.5; body.add(c);
  }
  // snout: lipped barrel pointing forward (x+), dark mouth
  const snout = new THREE.Group(); snout.position.set(0.33, 1.12, 0.1); body.add(snout);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.26, 16), skin); tube.rotation.z = -Math.PI / 2; tube.position.x = 0.08; snout.add(tube);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.05, 10, 20), std(0xff9ab0, { roughness: 0.4 })); lip.rotation.y = Math.PI / 2; lip.position.x = 0.22; snout.add(lip);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.1, 16), new THREE.MeshBasicMaterial({ color: 0x2a0a14 })); hole.rotation.y = Math.PI / 2; hole.position.x = 0.215; snout.add(hole);
  const pupils = eyes(body, 1.28, 0.3, 0.14, 0.11, -0.3);
  Object.assign(g.userData, { body, pupils, skin, head, snout });
  return g;
}

// defs: ['walker', x, y, minX, maxX] | ['flyer', x, y] | ['shooter', x, y]
export function createEnemies(scene, fx, defs, sfx) {
  const list = defs.map(([kind, x, y, a, b]) => {
    const m = kind === 'walker' ? makeWalker() : kind === 'shooter' ? makeShooter() : makeFlyer(); scene.add(m);
    return { kind, x, y, x0: x, y0: y, a, b, dir: -1, w: 0.9, h: kind === 'shooter' ? 1.55 : 0.85, alive: true, m,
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
    fx.poof(x, y, 0x9be07a); sfx && sfx('monster');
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
          if (e.state === 'patrol' && near && px > e.a && px < e.b) { e.state = 'alert'; e.stateT = 0.45; e.hop = 1; sfx && sfx('monster'); }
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
          // anticipation: lean back, puff up and squash; fire: lunge forward with a snout stretch,
          // muzzle burst, then a springy wobble back to rest
          const W = 0.6, warn = inRange && e.cool < W;
          const k = warn ? 1 - Math.max(0, e.cool) / W : 0, ease = k * k;
          if (e.cool <= 0) {
            if (inRange) {
              const mx = e.x + face * 0.62, my = e.y + 1.12;
              fire(mx, my, px, p.y + p.h / 2);
              fx.sparkle(mx + face * 0.1, my, 10, 0xfff3a0);
            }
            e.cool = 2.4; e.shot = 0;
          }
          e.shot = (e.shot ?? 9) + dt;
          const s = e.shot, spring = s < 0.9 ? Math.exp(-s * 6) * Math.cos(s * 22) : 0; // damped wobble after the shot
          ud.body.rotation.z = ease * 0.32 - spring * 0.35;           // + leans back, - lunges forward
          ud.body.position.x = -ease * 0.08 + spring * 0.12;
          const puff = 1 + ease * 0.28 + Math.sin(e.t * 3) * 0.02;
          ud.head.scale.set(puff - spring * 0.12, puff * (1 - ease * 0.1) + spring * 0.15, puff - spring * 0.12);
          ud.skin.emissive.setHex(warn && Math.floor(e.t * (8 + k * 16)) % 2 ? 0x603000 : 0x000000);
          ud.snout.scale.set(1 - ease * 0.35 + Math.max(0, spring) * 0.9, 1 + ease * 0.25 - Math.max(0, spring) * 0.3, 1 + ease * 0.25 - Math.max(0, spring) * 0.3);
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
