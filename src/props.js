import { shadeGradient } from './decor.js';
import { bake } from './bake.js';
// Checkpoint lantern-posts and power-up boxes.
import { roundBox } from './platforms.js';
const THREE = window.THREE;
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...o });

// ---------- checkpoints: stone base, wooden post, hanging lantern and a cloth banner.
// Unlit = grey banner + dark lantern. Lit = banner turns teal, lantern glows warm, light pulses.
export function createCheckpoints(scene, list, fx) {
  const stone = std(0x9a948c, { roughness: 0.9 }), wood = std(0x8a5a32), metal = std(0x3a3440, { metalness: 0.4 });
  const posts = list.map(([x, y]) => {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 0.28, 10), stone); base.position.y = 0.14; g.add(base);
    const base2 = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 0.16, 10), stone); base2.position.y = 0.36; g.add(base2);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.6, 8), wood); pole.position.y = 1.7; g.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.08), wood); arm.position.set(0.3, 2.85, 0); g.add(arm);
    // lantern: cap, glass orb, cage bars
    const lan = new THREE.Group(); lan.position.set(0.58, 2.45, 0); g.add(lan);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.16, 6), metal); cap.position.y = 0.28; lan.add(cap);
    const orbMat = std(0x6a6470, { emissive: 0x000000, roughness: 0.2 });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), orbMat); lan.add(orb);
    for (let i = 0; i < 4; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.42, 0.025), metal);
      const a = i * Math.PI / 2 + Math.PI / 4; bar.position.set(Math.cos(a) * 0.17, 0.02, Math.sin(a) * 0.17); lan.add(bar);
    }
    const bottom = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.12, 0.06, 6), metal); bottom.position.y = -0.2; lan.add(bottom);
    // waving banner (segmented plane, animated)
    // pennant: a triangle sewn onto the pole along its whole edge, under a round finial
    const flagGeo = new THREE.BufferGeometry(), fv = [], fi = [], N = 10;
    for (let i = 0; i <= N; i++) { const u = i / N, x = u * 0.85, hh = 0.32 * (1 - u) + 0.01; fv.push(x, hh, 0, x, -hh, 0); }
    for (let i = 0; i < N; i++) { const a = i * 2; fi.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    flagGeo.setAttribute('position', new THREE.Float32BufferAttribute(fv, 3)); flagGeo.setIndex(fi); flagGeo.computeVertexNormals();
    flagGeo.userData.base = Float32Array.from(fv);
    const flagMat = std(0x8a8a94, { side: THREE.DoubleSide, roughness: 0.8 });
    const flag = new THREE.Mesh(flagGeo, flagMat); flag.position.set(-0.06, 2.55, 0); flag.rotation.y = Math.PI; g.add(flag);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), std(0xffc94a, { metalness: 0.3 })); finial.position.y = 3.05; g.add(finial);
    arm.position.y = 2.75; lan.position.y = 2.35;
    const light = new THREE.PointLight(0xffc070, 0, 5); light.position.copy(lan.position); g.add(light);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    g.position.set(x + 0.4, y, -1.1); scene.add(g);
    shadeGradient(g, [orbMat, flagMat]); // dark foot, bright top, like the scenery props
    bake(g, [lan, flag]); bake(lan, [orb]);
    return { g, lan, orbMat, flag, flagMat, light, lit: false, glow: 0 };
  });
  let t = 0;
  return {
    activate(i, silent) {
      const c = posts[i]; if (!c || c.lit) return; c.lit = true; c.glow = 1;
      c.flagMat.color.set(0x3fd6b0).convertSRGBToLinear(); c.flagMat.emissive.set(0x0a4a3a);
      c.orbMat.color.set(0xfff0b0); c.orbMat.emissive.set(0xffa020);
      if (silent) return;
      const p = c.g.position;
      fx.ring(p.x + 0.6, p.y + 2.45, 0xffd070, 3.5); fx.ring(p.x, p.y + 0.3, 0x7cf5d0, 4.5);
      fx.sparkle(p.x + 0.6, p.y + 2.45, 18, 0xffe080);
      for (let k = 0; k < 10; k++) fx.ember(p.x + (Math.random() - 0.5) * 1.4, p.y + Math.random() * 0.5);
    },
    update(dt) {
      t += dt;
      for (const c of posts) {
        const pos = c.flag.geometry.attributes.position, b = c.flag.geometry.userData.base;
        const amp = c.lit ? 0.09 : 0.04;
        for (let i = 0; i < pos.count; i++) { const x = b[i * 3]; pos.array[i * 3 + 2] = Math.sin(x * 7 - t * 6) * amp * x; }
        pos.needsUpdate = true;
        c.lan.rotation.z = Math.sin(t * 1.6 + c.g.position.x) * 0.08;
        if (c.lit) {
          c.glow = Math.max(0, c.glow - dt * 1.5);
          c.light.intensity = 1.1 + Math.sin(t * 4) * 0.15 + c.glow * 2;
          c.orbMat.emissiveIntensity = 1 + Math.sin(t * 4) * 0.2 + c.glow;
          if (Math.random() < dt * 1.5) fx.ember(c.g.position.x + 0.6, c.g.position.y + 2.5);
        }
      }
    },
  };
}

// ---------- power-ups
// time 0 = you keep it until you get hit (it takes the hit instead of you, like a spare life)
export const POWERS = {
  fire:   { name: 'Ember',       color: 0xff5a2a, time: 0,  tip: 'Dash button throws fireballs: melt ice, toast foes' },
  glide:  { name: 'Leaf Glider', color: 0x5ccf4a, time: 0,  tip: 'Hold jump while falling to glide' },
  copter: { name: 'Gust Cap',    color: 0x4fc3ff, time: 0,  tip: 'Jump again in the air for a spinning lift' },
  mini:   { name: 'Tiny Seed',   color: 0xb07aff, time: 0,  tip: 'Tiny and floaty: squeeze into small tunnels' },
  double: { name: 'Double Jump', color: 0x4f8cff, time: 0,  tip: 'Jump again in mid-air' },
  speed:  { name: 'Speed Boots', color: 0xffd23a, time: 14, tip: 'Run faster, jump further' },
  shield: { name: 'Shield',      color: 0x2fbf98, time: 0,  tip: 'Blocks one hit' },
  magnet: { name: 'Coin Magnet', color: 0xff5a7a, time: 20, tip: 'Coins fly to you' },
  star:   { name: 'Invincible',  color: 0xffb000, time: 9,  tip: 'Plough through anything' },
};
const ORDER = Object.keys(POWERS);

// Floating gift boxes. Touch one to open it and get its power-up.
export function createPowerBoxes(scene, list, fx) {
  // mystery block, built like the terrain: soft rounded gold block (lit, casts shadows) with a raised
  // white "?" and four rivets on each side as painted decals, so it sits in the scene instead of on top of it
  const S = 0.9;
  const decal = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = 'rgba(160,90,0,0.55)';
    for (const [px, py] of [[34, 34], [222, 34], [34, 222], [222, 222]]) { x.beginPath(); x.arc(px, py, 12, 0, 7); x.fill(); }
    x.fillStyle = 'rgba(255,240,180,0.9)';
    for (const [px, py] of [[31, 31], [219, 31], [31, 219], [219, 219]]) { x.beginPath(); x.arc(px, py, 5, 0, 7); x.fill(); }
    x.font = '900 180px "Arial Black", Fredoka, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = 'rgba(150,80,0,0.6)'; x.fillText('?', 136, 150);   // soft drop shadow
    x.fillStyle = '#fffdf2'; x.fillText('?', 128, 140);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
  })();
  const goldMat = std(0xffc22a, { roughness: 0.35, metalness: 0.05, emissive: 0x3a2200, emissiveIntensity: 0.35 });
  const decalMat = new THREE.MeshStandardMaterial({ map: decal, transparent: true, roughness: 0.4, depthWrite: false });
  const boxGeo = roundBox(S, S, S, 0.12); boxGeo.translate(-S / 2, -S / 2, 0);
  const plane = new THREE.PlaneGeometry(S * 0.92, S * 0.92);
  const boxes = list.map(([x, y, kind], i) => {
    // about a third of the blocks hold a coin burst instead of a power-up
    const type = kind || (Math.random() < 0.35 ? 'coins' : ORDER[i % ORDER.length]);
    const g = new THREE.Group();
    const body = new THREE.Mesh(boxGeo, goldMat); body.castShadow = body.receiveShadow = true; g.add(body);
    for (let k = 0; k < 4; k++) { // one decal per side
      const d = new THREE.Mesh(plane, decalMat), a = k * Math.PI / 2;
      d.position.set(Math.sin(a) * (S / 2 + 0.005), 0, Math.cos(a) * (S / 2 + 0.005)); d.rotation.y = a; g.add(d);
    }
    const halo = new THREE.Object3D(); g.add(halo);
    g.position.set(x, y, 0); scene.add(g);
    return { g, x, y, type, open: false, t: Math.random() * 6, pop: 0, halo };
  });
  return {
    // returns the power-up type opened this frame, or null
    update(dt, p) {
      let got = null;
      for (const b of boxes) {
        b.t += dt;
        if (b.open) {
          if (b.g.visible) { b.pop += dt; b.g.scale.setScalar(Math.max(0.01, 1 + b.pop * 3 - b.pop * b.pop * 25)); b.g.rotation.y += dt * 20; if (b.pop > 0.3) b.g.visible = false; }
          continue;
        }
        b.g.position.y = b.y; // sits on the ground; only wiggles a little
        b.g.rotation.y = Math.sin(b.t * 0.9) * 0.25;
        b.g.rotation.z = Math.sin(b.t * 7) * (Math.sin(b.t * 0.8) > 0.85 ? 0.08 : 0);
        b.halo.scale.setScalar(1 + Math.sin(b.t * 3) * 0.08);
        if (Math.random() < dt * 2) fx.sparkle(b.x + (Math.random() - 0.5), b.g.position.y + (Math.random() - 0.3), 1, 0xffe066);
        const cx = p.x + p.w / 2;
        if (Math.abs(cx - b.x) < p.w / 2 + 0.45 && p.y < b.y + 0.45 && p.y + p.h > b.y - 0.45) {
          b.open = true; got = b.type;
          const col = b.type === 'coins' ? 0xffd23a : POWERS[b.type].color; fx.ring(b.x, b.y, col, 4); fx.sparkle(b.x, b.y, 20, col); fx.poof(b.x, b.y, 0xffffff);
        }
      }
      return got;
    },
  };
}
