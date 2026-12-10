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
  const out = [], balls = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(sphere(size, 14, 10), white); e.scale.set(0.85, 1.1, 0.55);
    e.position.set(s * spread, y, z); g.add(e);
    const p = new THREE.Mesh(sphere(size * 0.5, 10, 8), black); p.position.set(-s * size * 0.12, -size * 0.1, size * 0.75); e.add(p);
    const hl = new THREE.Mesh(sphere(size * 0.16, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    hl.position.set(size * 0.2, size * 0.25, size * 0.95); e.add(hl);
    const b = new THREE.Mesh(new THREE.BoxGeometry(size * 1.6, size * 0.35, size * 0.4), brow);
    b.position.set(s * spread, y + size * 1.05, z + size * 0.25); b.rotation.z = s * browTilt; g.add(b);
    out.push(p); balls.push(e);
  }
  out.balls = balls;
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

// ---- more enemies
// slime: wobbly see-through jelly cube with glowing eyes; hops along its patrol
function makeSlime() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const skin = std(0x3aa8ff, { transparent: true, opacity: 0.82, roughness: 0.15, emissive: 0x0a3a80, emissiveIntensity: 0.4 });
  const geo = new THREE.BoxGeometry(0.9, 0.75, 0.8, 6, 6, 6), p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().normalize(); v.lerp(n.multiplyScalar(0.55), 0.35); p.setXYZ(i, v.x, v.y, v.z); } // soften into a rounded cube
  geo.computeVertexNormals(); geo.translate(0, 0.38, 0);
  const b = new THREE.Mesh(geo, skin); b.castShadow = true; body.add(b);
  const core = new THREE.Mesh(sphere(0.18, 12, 8), std(0x9ae0ff, { emissive: 0x4ab0ff, emissiveIntensity: 0.6 })); core.position.set(-0.1, 0.3, -0.05); body.add(core);
  const pupils = eyes(body, 0.48, 0.4, 0.15, 0.1, -0.15);
  const gloss = new THREE.Mesh(sphere(0.14, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 })); gloss.scale.set(1.4, 0.6, 0.3); gloss.position.set(-0.2, 0.68, 0.3); gloss.rotation.z = 0.5; body.add(gloss);
  for (let i = 0; i < 3; i++) { const d = new THREE.Mesh(sphere(0.06 + i * 0.02, 8, 6), skin); d.position.set(-0.3 + i * 0.3, 0.85 + (i % 2) * 0.08, 0); body.add(d); }
  Object.assign(g.userData, { body, pupils, skin, core });
  return g;
}
// rock golem: lumpy boulders stacked into a hunched body with glowing eyes; slow, takes two stomps
function makeGolem() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const rock = std(0x7a7884, { roughness: 0.85, flatShading: true }), rockD = std(0x5a5866, { roughness: 0.9, flatShading: true });
  const blob = (r, x, y, z, m = rock) => { const b = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), m); b.position.set(x, y, z); b.rotation.set(x * 3, y * 2, z); b.castShadow = true; body.add(b); return b; };
  blob(0.5, 0, 0.62, 0); blob(0.36, 0, 1.08, 0.05);                     // torso, head-boulder
  const arms = [-1, 1].map(s => { // shoulder pivots so the arms swing with each step
    const a = new THREE.Group(); a.position.set(s * 0.52, 0.8, 0.05); body.add(a);
    const up = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), rockD); up.position.y = -0.2; up.castShadow = true; a.add(up);
    const fist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.23, 0), rock); fist.position.set(s * 0.06, -0.55, 0.06); fist.castShadow = true; a.add(fist);
    return a;
  });
  for (const s of [-1, 1]) blob(0.2, s * 0.22, 0.15, 0, rockD); // feet
  const moss = std(0x5a9a3a, { roughness: 1, flatShading: true });
  const cap = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), moss); cap.scale.set(1.1, 0.35, 1); cap.position.set(0, 1.36, 0); body.add(cap);
  const crack = new THREE.MeshBasicMaterial({ color: 0xffa030 });
  for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.02), crack); c.position.set(-0.15 + i * 0.14, 0.6 + (i % 2) * 0.12, 0.49); c.rotation.z = (i - 1) * 0.6; body.add(c); }
  const glow = new THREE.MeshBasicMaterial({ color: 0xffd23a });
  const eyesM = [-1, 1].map(s => { const e = new THREE.Mesh(sphere(0.06, 8, 6), glow); e.scale.set(1.3, 0.8, 0.5); e.position.set(s * 0.13, 1.08, 0.33); body.add(e); return e; });
  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.12), rockD); brow.position.set(0, 1.18, 0.3); body.add(brow);
  const pebbles = [0, 1, 2].map(i => blob(0.07 + i * 0.015, 0, 0, 0, rockD)); // orbiting pebbles
  Object.assign(g.userData, { body, pupils: [], skin: rock, eyes: eyesM, arms, pebbles, glow });
  return g;
}
// bat: round purple body, big pointed ears, membrane wings that flap; swoops at you
function makeBat() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const skin = std(0x5a3a9a, { roughness: 0.5 });
  const b = new THREE.Mesh(sphere(0.36, 20, 14), skin); b.position.y = 0.45; b.castShadow = true; body.add(b);
  for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.32, 8), skin); ear.position.set(s * 0.2, 0.82, 0); ear.rotation.z = -s * 0.3; body.add(ear);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 8), std(0xd85a7a)); inner.position.set(s * 0.2, 0.8, 0.06); inner.rotation.z = -s * 0.3; body.add(inner); }
  const pupils = eyes(body, 0.52, 0.28, 0.12, 0.09, 0.4);
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 6), std(0xffffff)); f.rotation.x = Math.PI; f.position.set(s * 0.06, 0.33, 0.33); body.add(f); }
  const wm = std(0x3a2470, { side: THREE.DoubleSide, roughness: 0.6 });
  const wings = [-1, 1].map(s => { // scalloped membrane
    const sh = new THREE.Shape(); sh.moveTo(0, 0.1); sh.lineTo(0.75, 0.25); sh.quadraticCurveTo(0.65, 0, 0.6, -0.15); sh.quadraticCurveTo(0.45, -0.02, 0.38, -0.18); sh.quadraticCurveTo(0.22, -0.05, 0, -0.1); sh.closePath();
    const pivot = new THREE.Group(); pivot.position.set(s * 0.25, 0.5, 0); pivot.scale.x = s;
    pivot.add(new THREE.Mesh(new THREE.ShapeGeometry(sh), wm)); body.add(pivot); return pivot;
  });
  Object.assign(g.userData, { body, wings, pupils, skin });
  return g;
}
// ghost: soft translucent sheet with a wavy hem and an angry face; floats after you
function makeGhost() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const skin = std(0xdfe6ff, { transparent: true, opacity: 0.8, emissive: 0x6a7aff, emissiveIntensity: 0.25, roughness: 0.3 });
  const geo = new THREE.SphereGeometry(0.45, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.75), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 0) { const a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, y * 2.2 + Math.sin(a * 5) * 0.06); } } // stretch into a hem with waves
  geo.computeVertexNormals();
  const b = new THREE.Mesh(geo, skin); b.position.y = 0.7; body.add(b);
  const arms = [-1, 1].map(s => { const arm = new THREE.Mesh(sphere(0.12, 10, 8), skin); arm.scale.set(1.4, 0.7, 0.8); arm.position.set(s * 0.48, 0.6, 0.05); arm.rotation.z = s * 0.6; body.add(arm); return arm; });
  const blush = std(0xff9ad0, { transparent: true, opacity: 0.6 });
  for (const s of [-1, 1]) { const c = new THREE.Mesh(sphere(0.06, 8, 6), blush); c.scale.set(1.3, 0.7, 0.3); c.position.set(s * 0.25, 0.68, 0.38); body.add(c); }
  const dark = new THREE.MeshBasicMaterial({ color: 0x2a2050 });
  for (const s of [-1, 1]) { const e = new THREE.Mesh(sphere(0.07, 10, 8), dark); e.scale.set(1, 1.3, 0.4); e.position.set(s * 0.14, 0.8, 0.42); e.rotation.z = s * 0.5; body.add(e); }
  const mouth = new THREE.Mesh(sphere(0.07, 10, 8), dark); mouth.scale.set(0.9, 1.2, 0.4); mouth.position.set(0, 0.6, 0.44); body.add(mouth);
  Object.assign(g.userData, { body, pupils: [], skin, arms, mouth, sheet: b });
  return g;
}
// jellyfish: glowing dome with a lighter rim and waving tentacles; electric, so it can't be stomped
function makeJelly() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const skin = std(0x5a7aff, { transparent: true, opacity: 0.78, emissive: 0x3050ff, emissiveIntensity: 0.6, roughness: 0.2 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.46, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), skin); dome.scale.y = 0.85; dome.position.y = 0.8; body.add(dome);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.06, 8, 28), std(0x9ab8ff, { emissive: 0x6a8aff, emissiveIntensity: 0.6 })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.8; body.add(rim);
  const core = new THREE.Mesh(sphere(0.2, 14, 10), new THREE.MeshBasicMaterial({ color: 0xc0e0ff, transparent: true, opacity: 0.7 })); core.scale.y = 0.7; core.position.y = 0.92; body.add(core);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, sp = new THREE.Mesh(sphere(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0xe0c0ff })); sp.position.set(Math.cos(a) * 0.3, 1.05, Math.sin(a) * 0.3); body.add(sp); }
  const eyeM = new THREE.MeshBasicMaterial({ color: 0xe8f4ff });
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.02), eyeM); e.position.set(s * 0.14, 1.0, 0.38); e.rotation.z = s * 0.35; body.add(e); }
  const tentM = std(0x6a9aff, { transparent: true, opacity: 0.7, emissive: 0x3a6aff, emissiveIntensity: 0.5 });
  const tents = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2, t = new THREE.Group(); t.position.set(Math.cos(a) * 0.28, 0.78, Math.sin(a) * 0.22); body.add(t);
    let parent = t;
    for (let k = 0; k < 4; k++) { const seg = new THREE.Group(); seg.position.y = k ? -0.17 : 0; parent.add(seg); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.04 - k * 0.007, 0.035 - k * 0.007, 0.18, 6), tentM); m.position.y = -0.09; seg.add(m); parent = seg; tents.push({ seg, k, i }); }
  }
  Object.assign(g.userData, { body, pupils: [], skin, tents, core });
  return g;
}
// crow: dark round bird with a big yellow beak, flapping feathered wings; patrols the sky
function makeCrow() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const skin = std(0x3a2a5a, { roughness: 0.55 });
  const b = new THREE.Mesh(sphere(0.38, 20, 14), skin); b.scale.set(1.25, 0.95, 0.9); b.position.y = 0.45; b.castShadow = true; body.add(b);
  const head = new THREE.Mesh(sphere(0.26, 16, 12), skin); head.position.set(0.36, 0.68, 0); body.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 8), std(0xffb02a, { roughness: 0.4 })); beak.rotation.z = -Math.PI / 2; beak.position.set(0.65, 0.64, 0); body.add(beak);
  const pupils = eyes(head, 0.06, 0.2, 0.1, 0.07, 0.45);
  const tail = new THREE.Group(); tail.position.set(-0.42, 0.45, 0); body.add(tail);
  for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.35, 6), skin); f.rotation.z = Math.PI / 2 + (i - 1) * 0.25; f.position.set(-0.13, (i - 1) * 0.06, 0); tail.add(f); }
  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 6), skin); crest.position.set(0.02, 0.27, 0); crest.rotation.z = 0.5; head.add(crest);
  const legM = std(0xe8902a);
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.2, 6), legM); l.position.set(0.05, 0.12, s * 0.12); body.add(l); }
  const wm = std(0x2a1e48, { side: THREE.DoubleSide });
  const wings = [-1, 1].map(s => {
    const pivot = new THREE.Group(); pivot.position.set(0, 0.62, s * 0.3);
    for (let k = 0; k < 4; k++) { const fe = new THREE.Mesh(sphere(0.2, 8, 6), wm); fe.scale.set(0.5, 0.06, 1.2); fe.position.set(-k * 0.13, 0, s * (0.25 + k * 0.08)); pivot.add(fe); }
    body.add(pivot); return pivot;
  });
  Object.assign(g.userData, { body, wings, pupils, skin, head, tail });
  return g;
}
// pufferfish: chubby spotted fish drifting through the reef; when you swim close it balloons up,
// spines out. Deflated you can stomp it; puffed up every touch hurts.
function makePuffer() {
  const g = new THREE.Group(), body = new THREE.Group(); body.position.y = 0.45; g.add(body);
  const skin = std(0xffc04a, { roughness: 0.35 }), bellyM = std(0xfff2d0, { roughness: 0.4 }), spot = std(0x8a5a1a);
  const b = new THREE.Mesh(sphere(0.42, 28, 20), skin); b.scale.set(1.15, 0.95, 0.95); b.castShadow = true; body.add(b);
  const bl = new THREE.Mesh(sphere(0.36, 20, 12), bellyM); bl.scale.set(1.1, 0.7, 0.8); bl.position.set(0.02, -0.14, 0.08); body.add(bl);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, s2 = new THREE.Mesh(sphere(0.045, 8, 6), spot); s2.scale.z = 0.3; const ph = 0.4 + (i % 3) * 0.35;
    s2.position.set(Math.cos(a) * 0.38 * Math.sin(ph), Math.cos(ph) * 0.38, Math.sin(a) * 0.38 * Math.sin(ph)); s2.lookAt(s2.position.clone().multiplyScalar(2)); body.add(s2); }
  const pupils = eyes(body, 0.12, 0.3, 0.17, 0.11, -0.2);
  for (const pp of pupils.balls) pp.position.x += 0.18;
  const lips = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.035, 8, 14), std(0xff8a6a, { roughness: 0.3 })); lips.rotation.y = Math.PI / 2; lips.position.set(0.5, -0.04, 0.05); body.add(lips);
  const finM = std(0xff9a3a, { side: THREE.DoubleSide, transparent: true, opacity: 0.9, roughness: 0.4 });
  const fsh = new THREE.Shape(); fsh.moveTo(0, 0); fsh.quadraticCurveTo(-0.3, 0.32, -0.42, 0.26); fsh.quadraticCurveTo(-0.32, 0, -0.42, -0.26); fsh.quadraticCurveTo(-0.3, -0.32, 0, 0);
  const tail = new THREE.Group(); tail.position.set(-0.45, 0, 0); body.add(tail); tail.add(new THREE.Mesh(new THREE.ShapeGeometry(fsh), finM));
  const fins = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(0.05, -0.05, s * 0.36); const m = new THREE.Mesh(new THREE.ShapeGeometry(fsh), finM); m.scale.setScalar(0.5); m.rotation.y = s * Math.PI / 2; p.add(m); body.add(p); return p; });
  const dorsal = new THREE.Mesh(new THREE.ShapeGeometry(fsh), finM); dorsal.scale.setScalar(0.45); dorsal.rotation.z = -Math.PI / 2; dorsal.position.set(-0.05, 0.38, 0); body.add(dorsal);
  // spines: hidden flat while deflated, they shoot out as it puffs
  const spineM = std(0xfff6e0, { roughness: 0.3 }), spines = [];
  for (let i = 0; i < 30; i++) {
    const y = 1 - (i + 0.5) / 30 * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996;
    const n = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.2, 6), spineM);
    sp.position.copy(n).multiplyScalar(0.4); sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); body.add(sp); spines.push(sp);
  }
  Object.assign(g.userData, { body, pupils, skin, tail, fins, spines, lips });
  return g;
}
// defs: ['walker', x, y, minX, maxX] | ['flyer', x, y] | ['shooter', x, y]
export function createEnemies(scene, fx, defs, sfx) {
  const list = defs.map(([kind, x, y, a, b]) => {
    const MAKE = { walker: makeWalker, shooter: makeShooter, flyer: makeFlyer, slime: makeSlime, golem: makeGolem, bat: makeBat, ghost: makeGhost, jelly: makeJelly, crow: makeCrow, puffer: makePuffer };
    const H = { shooter: 1.55, golem: 1.35, ghost: 1.1, jelly: 1.1 };
    const m = (MAKE[kind] || makeFlyer)(); scene.add(m);
    return { kind, x, y, x0: x, y0: y, a: a ?? x - 3, b: b ?? x + 3, dir: -1, w: kind === 'golem' ? 1.1 : 0.9, h: H[kind] || 0.85, alive: true, m, hp: kind === 'golem' ? 2 : 1,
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
        } else if (e.kind === 'slime') {
          // hop, hop, pause: squash before each hop, stretch in the air, splat on landing
          e.hopT = (e.hopT ?? Math.random()) + dt;
          const cyc = e.hopT % 1.3, air = cyc > 0.45 && cyc < 1.05, u = (cyc - 0.45) / 0.6;
          if (air) { e.x += e.dir * 2.4 * dt; }
          if (near && cyc < 0.05) e.dir = px > e.x ? 1 : -1;
          if (e.x < e.a) { e.x = e.a; e.dir = 1; } if (e.x > e.b) { e.x = e.b; e.dir = -1; }
          const hy = air ? Math.sin(u * Math.PI) * 0.9 : 0;
          const sq = air ? 1 + Math.sin(u * Math.PI) * 0.15 : cyc < 0.45 ? 1 - Math.sin(cyc / 0.45 * Math.PI) * 0.25 : 1 - Math.sin((cyc - 1.05) / 0.25 * Math.PI) * 0.3;
          ud.body.position.y = hy; ud.body.scale.set(2 - sq, sq, 2 - sq);
          ud.core.position.set(-0.1 + Math.sin(e.t * 2) * 0.12, 0.3 + Math.cos(e.t * 2.6) * 0.08, -0.05 + Math.cos(e.t * 2) * 0.1);
          ud.body.rotation.z = air ? -e.dir * Math.sin(u * Math.PI) * 0.15 : 0;
          e.m.rotation.y = e.dir * 0.4;
          if (cyc > 1.05 && cyc - dt <= 1.05) fx.dust(e.x, e.y + 0.05, 4, 1.5, 0x9ad8ff);
        } else if (e.kind === 'golem') {
          // lumbering patrol; each step thuds; turns toward you and speeds up a little when close
          const speed = near ? 1.4 : 0.8;
          if (near) e.dir = px > e.x ? 1 : -1;
          e.x += e.dir * speed * dt;
          if (e.x < e.a) { e.x = e.a; e.dir = 1; } if (e.x > e.b) { e.x = e.b; e.dir = -1; }
          const st = e.t * (3 + speed * 2);
          ud.body.position.y = Math.abs(Math.sin(st)) * 0.06; ud.body.rotation.z = Math.sin(st) * 0.06;
          ud.arms.forEach((a, i) => { a.rotation.x = Math.sin(st + i * Math.PI) * 0.5; a.rotation.z = (i ? -1 : 1) * (0.1 + Math.abs(Math.sin(st)) * 0.08); });
          ud.pebbles.forEach((pb, i) => { const a = e.t * 1.6 + i * 2.1; pb.position.set(Math.cos(a) * 0.7, 1.1 + Math.sin(a * 1.3) * 0.15, Math.sin(a) * 0.5); pb.rotation.x += dt * 2; });
          ud.glow.color.setHSL(0.13, 1, 0.55 + Math.sin(e.t * 4) * 0.1 * (near ? 2 : 1));
          e.m.rotation.y = e.dir > 0 ? 0.5 : -0.5;
          ud.eyes.forEach(m => m.scale.y = 0.8 * (Math.sin(e.t * 0.7) > 0.97 ? 0.1 : 1));
          if (e.hp < 2) ud.skin.emissive.setHex(Math.floor(e.t * 6) % 2 ? 0x301000 : 0x000000); // cracked: flickers
        } else if (e.kind === 'bat') {
          // flutter in a lazy figure-eight; when you come close, swoop down at you, then climb back
          if (!e.swoop && Math.abs(px - e.x) < 4.5 && p.y < e.y && p.y > e.y - 6 && (e.cool -= dt) <= 0) { e.swoop = 1.2; e.sx = px; e.sy = p.y + 0.4; e.cool = 2.5; sfx && sfx('monster'); }
          if (e.swoop > 0) {
            e.swoop -= dt; const k = 1 - e.swoop / 1.2, dip = Math.sin(k * Math.PI);
            e.x += (e.sx - e.x) * Math.min(1, dt * 2.2); e.y = e.y0 + (e.sy - e.y0) * dip;
            if (e.swoop <= 0) e.swoop = 0;
          } else {
            e.x += (e.x0 + Math.sin(e.t * 0.9) * 2.5 - e.x) * Math.min(1, dt * 2); e.y = e.y0 + Math.sin(e.t * 1.8) * 0.5;
          }
          ud.wings.forEach((w, i) => { w.rotation.y = Math.sin(e.t * 22) * 0.7 * (i ? 1 : -1); });
          e.m.rotation.y = (px > e.x ? 1 : -1) * 0.3;
          ud.body.rotation.z = Math.sin(e.t * 4) * 0.1; ud.body.position.y = Math.sin(e.t * 22) * 0.04; ud.wings.forEach(w => { w.rotation.z = Math.cos(e.t * 22) * 0.25; });
        } else if (e.kind === 'ghost') {
          // drifts after you slowly through anything, fading in and out; never strays far from home
          const tx = THREE.MathUtils.clamp(px, e.x0 - 7, e.x0 + 7), ty = THREE.MathUtils.clamp(p.y + 0.3, e.y0 - 2, e.y0 + 3);
          e.x += THREE.MathUtils.clamp(tx - e.x, -1, 1) * (near ? 1.3 : 0.6) * dt;
          e.y += THREE.MathUtils.clamp(ty - e.y, -1, 1) * 0.9 * dt + Math.sin(e.t * 2) * 0.004;
          ud.skin.opacity = 0.55 + Math.sin(e.t * 1.5) * 0.25;
          ud.sheet.rotation.x = Math.sin(e.t * 2.4) * 0.12; ud.sheet.rotation.z = -THREE.MathUtils.clamp(tx - e.x, -1, 1) * 0.2;
          ud.arms.forEach((a, i) => { a.position.y = 0.6 + Math.sin(e.t * 3 + i * 1.5) * 0.08; a.rotation.z = (i ? 1 : -1) * (0.6 + Math.sin(e.t * 3 + i) * 0.3); });
          ud.mouth.scale.y = 1.2 + (near ? Math.abs(Math.sin(e.t * 6)) * 0.8 : 0);
          e.m.rotation.y = (px > e.x ? 1 : -1) * 0.35; ud.body.rotation.z = Math.sin(e.t * 2.2) * 0.12;
        } else if (e.kind === 'jelly') {
          // pulses up and sinks slowly in a tall column; tentacles trail and wave
          const ph = (e.t * 0.55) % 1, push = ph < 0.2;
          e.vy = push ? 3.2 : Math.max(e.vy - dt * 4, -1.2);
          e.y = THREE.MathUtils.clamp(e.y + e.vy * dt, e.y0 - 2.5, e.y0 + 2.5);
          const pulse = push ? Math.sin(ph / 0.2 * Math.PI) : 0;
          ud.body.scale.set(1 - pulse * 0.15, 1 + pulse * 0.12, 1 - pulse * 0.15);
          ud.tents.forEach(({ seg, k, i }) => { seg.rotation.z = Math.sin(e.t * 3 + i + k * 0.8) * (0.2 + k * 0.1) + pulse * 0.3 * (k ? 1 : 0); });
          ud.skin.emissiveIntensity = 0.5 + pulse * 0.6; ud.core.scale.setScalar(1 + pulse * 0.3 + Math.sin(e.t * 6) * 0.05); ud.body.rotation.z = Math.sin(e.t * 1.2) * 0.1;
        } else if (e.kind === 'puffer') {
          // drift along the patrol with a lazy bob; balloon up when you get close, hold, then deflate
          const d = Math.hypot(px - e.x, p.y + p.h / 2 - (e.y + 0.45));
          e.puffT = Math.max(0, (e.puffT || 0) - dt); e.cool = Math.max(0, e.cool - dt);
          if (d < 3.2 && e.puffT <= 0 && e.cool <= 0) { e.puffT = 1.8; e.cool = 2.6; sfx && sfx('monster'); fx.ring(e.x, e.y + 0.45, 0xfff0c0, 1.5); }
          const want = e.puffT > 0.25 ? 1 : 0;
          e.puff = (e.puff || 0) + (want - (e.puff || 0)) * Math.min(1, dt * (want ? 14 : 4));
          const sp = e.puff > 0.5 ? 0.4 : 1.5;
          e.x += e.dir * sp * dt;
          if (e.x < e.a) { e.x = e.a; e.dir = 1; } if (e.x > e.b) { e.x = e.b; e.dir = -1; }
          e.y = e.y0 + Math.sin(e.t * 1.6) * 0.45;
          const s = 1 + e.puff * 0.85 + Math.sin(e.t * 20) * 0.03 * e.puff;
          ud.body.scale.set(s * (1 - e.puff * 0.08), s, s);
          ud.spines.forEach((q, i) => q.scale.setScalar(0.05 + e.puff * (0.95 + Math.sin(e.t * 9 + i) * 0.08)));
          ud.tail.rotation.y = Math.sin(e.t * (e.puff > 0.5 ? 18 : 7)) * 0.5;
          ud.fins.forEach((f, i) => { f.rotation.x = Math.sin(e.t * 9 + i * Math.PI) * 0.6; });
          ud.lips.scale.setScalar(1 - e.puff * 0.4 + Math.sin(e.t * 5) * 0.12 * (1 - e.puff));
          ud.skin.emissive.setHex(e.puff > 0.5 && Math.floor(e.t * 8) % 2 ? 0x402000 : 0x000000);
          e.m.scale.x = e.dir; e.m.rotation.y = 0.25 * e.dir;
          e.w = 0.9 + e.puff * 0.75; e.h = 0.9 + e.puff * 0.6;
          if (Math.random() < dt * 1.5) fx.sparkle(e.x + e.dir * 0.5, e.y + 0.5, 1, 0xd8f4ff);
        } else if (e.kind === 'crow') {
          // glides back and forth across its patrol span with flaps and a slight dip
          e.x += e.dir * 2.6 * dt;
          if (e.x < e.a) { e.x = e.a; e.dir = 1; } if (e.x > e.b) { e.x = e.b; e.dir = -1; }
          e.y = e.y0 + Math.sin(e.t * 2.4) * 0.35;
          const flap = Math.sin(e.t * 12);
          ud.wings.forEach((w, i) => { w.rotation.x = flap * 0.7 * (i ? 1 : -1); });
          e.m.scale.x = e.dir; e.m.rotation.y = 0.2 * e.dir;
          ud.body.rotation.z = -flap * 0.05; ud.body.position.y = -flap * 0.05;
          ud.head.position.y = 0.68 + Math.max(0, Math.sin(e.t * 6)) * 0.04; ud.head.rotation.z = Math.sin(e.t * 3) * 0.15;
          ud.tail.rotation.z = Math.sin(e.t * 5) * 0.15; ud.tail.rotation.y = flap * 0.1;        } else {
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
        // eyes track the player; blink every few seconds
        if (ud.pupils.balls) { const bk = (e.t + e.x0) % 3.7 < 0.12 ? 0.12 : 1; ud.pupils.balls.forEach(eb => eb.scale.y = 1.1 * bk); }
        ud.pupils.forEach(pu => { pu.position.x = THREE.MathUtils.clamp((px - e.x) * 0.02, -0.03, 0.03); });
        e.m.position.set(e.x, e.y, 0);

        // AABB vs player (enemy x is centre, y is bottom)
        const ex0 = e.x - e.w / 2;
        if (p.x < ex0 + e.w && p.x + p.w > ex0 && p.y < e.y + e.h && p.y + p.h > e.y) {
          if (opts.invincible) {
            e.alive = false; e.knock = true; e.vy = 9; e.squish = 1.2; res = res || 'bonk';
            fx.sparkle(e.x, e.y + 0.5, 12, 0xffffff);
          } else if (p.vy < 0 && p.y > e.y + e.h * 0.45 && e.kind !== 'jelly' && !(e.kind === 'puffer' && e.puff > 0.5)) {
            if (--e.hp > 0) { res = 'stomp'; fx.dust(e.x, e.y + e.h, 10, 3, 0x8a8894); continue; } // golem cracks, survives once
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
    // knock out every live enemy within r of (x, y): fireballs, block bumps, ground-pound shockwaves
    smash(x, y, r) {
      let n = 0;
      for (const e of list) {
        if (!e.alive) continue;
        const ex0 = e.x - e.w / 2, nx = Math.max(ex0, Math.min(x, ex0 + e.w)), ny = Math.max(e.y, Math.min(y, e.y + e.h));
        if ((nx - x) ** 2 + (ny - y) ** 2 > r * r) continue;
        e.alive = false; e.knock = true; e.vy = 9; e.squish = 1.2; n++;
        fx.sparkle(e.x, e.y + 0.5, 10, 0xffffff); fx.poof(e.x, e.y + 0.4, 0xffd0a0);
      }
      for (const s of seeds) if (s.live && Math.hypot(s.x - x, s.y - y) < r + 0.2) { s.live = false; s.m.visible = false; n++; }
      if (n) sfx && sfx('stomp');
      return n;
    },
    reset() {
      for (const s of seeds) { s.live = false; s.m.visible = false; }
      for (const e of list) {
        Object.assign(e, { x: e.x0, y: e.y0, alive: true, squish: 0, dir: -1, state: 'patrol', knock: false, vy: 0, hp: e.kind === 'golem' ? 2 : 1, swoop: 0, puff: 0, puffT: 0 });
        e.m.visible = true; e.m.scale.set(1, 1, 1); e.m.rotation.z = 0;
      }
    },
  };
}
