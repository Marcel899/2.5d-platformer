// Level traps:
//  crumble: platform shakes when you stand on it, falls, and grows back a few seconds later
//  blink:   platform that switches on and off on a beat (two alternating phases), flickers before vanishing
//  spikes:  [x, y, w] strip of spikes on the ground; touching hurts
//  fires:   [x, y, offset] flame jet: idle, sputters as a warning, then blasts a flame column
//  ice:     handled in physics (slippery ground); here only tinted so it reads as ice
import { bake } from './bake.js';
const THREE = window.THREE;
const BLINK_PERIOD = 4; // seconds for one on/off cycle; each phase is on for half

export function createTraps(scene, solids, LV, fx, TH, sfx) {
  const tint = (mesh, color, emissive = 0) => mesh.traverse(o => {
    if (!o.isMesh) return;
    o.material = o.material.clone(); o.material.color.lerp(new THREE.Color(color), 0.65);
    if (emissive) o.material.emissive = new THREE.Color(emissive);
  });
  const crumbles = solids.filter(s => s.crumble), blinks = solids.filter(s => s.blink);
  // crumble pads look like cracked wooden planks; blink blocks glow in their phase colour
  for (const s of crumbles) { tint(s.mesh, 0xb07a44); s.t = 0; s.state = 'idle'; }
  const phaseCol = [0x4fc3ff, 0xff6ad5];
  for (const s of blinks) { tint(s.mesh, phaseCol[s.phase], phaseCol[s.phase]); s.mesh.traverse(o => { if (o.isMesh) o.material.emissiveIntensity = 0.35; }); }
  for (const s of solids) if (s.ice && s.mesh) s.mesh.traverse(o => {
    if (o.isMesh && o.material.color.getHex() !== 0xffffff) { o.material = o.material.clone(); o.material.roughness = 0.15; o.material.metalness = 0.1; }
  });

  // spikes: rows of metal cones on a dark base plate
  const spikeMat = new THREE.MeshStandardMaterial({ color: 0xd8dde6, metalness: 0.5, roughness: 0.3 });
  const plateMat = new THREE.MeshStandardMaterial({ color: 0x4a4650, roughness: 0.7 });
  const cone = new THREE.ConeGeometry(0.16, 0.55, 8);
  const spikes = (LV.spikes || []).map(([x, y, w]) => {
    const g = new THREE.Group(), n = Math.max(2, Math.round(w / 0.4));
    const plate = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, 2.2), plateMat); plate.position.set(w / 2, 0.05, 0); g.add(plate);
    const rows = [-0.7, 0, 0.7], im = new THREE.InstancedMesh(cone, spikeMat, n * rows.length);
    const m = new THREE.Matrix4(); let i = 0;
    for (const z of rows) for (let k = 0; k < n; k++) im.setMatrixAt(i++, m.makeTranslation((k + 0.5) * w / n, 0.37, z));
    im.castShadow = true; g.add(im);
    g.position.set(x, y, 0); scene.add(g);
    return { x, y, w };
  });

  // rockfall: things hanging under an overhang shake loose when you pass below, drop, shatter and regrow.
  // Each world drops its own thing: crystal shards in caves, icicles on snow, neon crates in the city, rock elsewhere.
  const FALL = TH.key === 'cave' ? 'crystal' : TH.key === 'city' ? 'crate' : TH.key === 'snow' ? 'icicle' : TH.key === 'haunt' ? 'chandelier' : 'rock';
  const rockM = new THREE.MeshStandardMaterial({ color: TH.under || 0x6a6070, roughness: 0.9, flatShading: true, vertexColors: true });
  function shadeDown(geo, top, bot) { // painted shading: lit near the ceiling, darker toward the point
    const p = geo.attributes.position, c = new Float32Array(p.count * 3), ys = [];
    for (let i = 0; i < p.count; i++) ys.push(p.getY(i));
    const y0 = Math.min(...ys), y1 = Math.max(...ys);
    for (let i = 0; i < p.count; i++) { const k = (p.getY(i) - y0) / (y1 - y0 || 1); const v = bot + (top - bot) * k; c.set([v, v, v * 1.05], i * 3); }
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); return geo;
  }
  function makeFaller() {
    const g = new THREE.Group();
    if (FALL === 'chandelier') { // gilded ring of candles on a chain
      const gold = new THREE.MeshStandardMaterial({ color: 0xc89a3a, metalness: 0.6, roughness: 0.3 });
      for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.015, 4, 8), gold); l.position.y = -0.05 - i * 0.09; l.rotation.y = i * Math.PI / 2; g.add(l); }
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.5, 8), gold); stem.position.y = -0.6; g.add(stem);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.045, 8, 28), gold); ring.rotation.x = Math.PI / 2; ring.position.y = -0.85; g.add(ring);
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), gold); bowl.position.y = -0.92; g.add(bowl);
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2, x = Math.cos(a) * 0.5, z = Math.sin(a) * 0.5;
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 5), gold); arm.position.set(x / 2, -0.85, z / 2); arm.rotation.set(0, -a, Math.PI / 2); g.add(arm);
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 6), new THREE.MeshStandardMaterial({ color: 0xf4ecd8 })); c.position.set(x, -0.72, z); g.add(c);
        const f = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffc050 })); f.scale.y = 1.7; f.position.set(x, -0.58, z); g.add(f);
      }
      for (let i = 0; i < 6; i++) { const d = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), new THREE.MeshStandardMaterial({ color: 0xd8c8ff, emissive: 0x8a70ff, emissiveIntensity: 0.4 })); const a = (i + 0.5) / 6 * Math.PI * 2; d.position.set(Math.cos(a) * 0.45, -1.0, Math.sin(a) * 0.45); d.scale.y = 1.8; g.add(d); }
    } else if (FALL === 'crate') {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), new THREE.MeshStandardMaterial({ color: 0x4a3a8a, roughness: 0.55, metalness: 0.3 }));
      box.position.y = -0.55; g.add(box);
      const trimM = new THREE.MeshStandardMaterial({ color: 0xff4ad8, emissive: 0xff4ad8, emissiveIntensity: 0.9 });
      for (const y of [-0.12, -0.98]) { const t = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 1.0), trimM); t.position.y = y; g.add(t); }
      const cross = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.95, 1.0), new THREE.MeshStandardMaterial({ color: 0x5af0ff, emissive: 0x5af0ff, emissiveIntensity: 0.8 })); cross.position.y = -0.55; g.add(cross);
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 5), new THREE.MeshStandardMaterial({ color: 0x9a9ab0, metalness: 0.7, roughness: 0.3 })); chain.position.y = 0.05; g.add(chain);
    } else if (FALL === 'crystal' || FALL === 'icicle') {
      const col = FALL === 'crystal' ? 0x6ad8ff : 0xd8f4ff;
      const m = new THREE.MeshStandardMaterial({ color: col, emissive: FALL === 'crystal' ? 0x2a70d0 : 0x406080, emissiveIntensity: FALL === 'crystal' ? 0.55 : 0.2, roughness: 0.15, metalness: 0.1, flatShading: true, transparent: true, opacity: 0.92 });
      const main = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.5, 6), m); main.rotation.x = Math.PI; main.position.y = -0.75; g.add(main);
      for (const [ox, h, rz] of [[-0.28, 0.8, 0.35], [0.3, 0.65, -0.4]]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.18, h, 6), m); c.rotation.set(Math.PI, 0, rz); c.position.set(ox, -h / 2 + 0.05, 0.05); g.add(c); }
      if (FALL === 'crystal') { const inner = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.9, 6), new THREE.MeshBasicMaterial({ color: 0xe8fbff })); inner.rotation.x = Math.PI; inner.position.y = -0.55; g.add(inner); }
    } else {
      const main = new THREE.Mesh(shadeDown(new THREE.ConeGeometry(0.42, 1.4, 7, 2), 1.15, 0.55), rockM); main.rotation.x = Math.PI; main.position.y = -0.7; g.add(main);
      const side = new THREE.Mesh(shadeDown(new THREE.ConeGeometry(0.22, 0.7, 6), 1.1, 0.6), rockM); side.rotation.set(Math.PI, 0, 0.3); side.position.set(0.32, -0.3, 0.08); g.add(side);
      const pos = main.geometry.attributes.position; for (let i = 0; i < pos.count; i++) if (Math.abs(pos.getY(i)) < 0.6) pos.setX(i, pos.getX(i) * (0.85 + Math.sin(i * 7.1) * 0.15));
      main.geometry.computeVertexNormals();
    }
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
    return bake(g);
  }
  const rocks = (LV.rocks || []).map(([x, y, gy]) => { const m = makeFaller(); m.position.set(x, y, 0); scene.add(m); return { x, y, gy, m, cy: y, vy: 0, t: 0, state: 'hang' }; });

  // lava fountains: rocky vent with a glowing pool; when it blasts, a gushing column of molten blobs
  // rises through a hot glow sleeve and bursts into a crown of droplets that rain back down
  const nozzleMat = new THREE.MeshStandardMaterial({ color: 0x3a3236, roughness: 0.85 });
  const hot = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const blobMats = [0xffe680, 0xffb030, 0xff7a1a].map(c => new THREE.MeshBasicMaterial({ color: c }));
  const blobGeo = new THREE.IcosahedronGeometry(1, 1), BLOBS = 16, DROPS = 8;
  const fires = (LV.fires || []).map(([x, y, off]) => {
    const g = new THREE.Group();
    const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 0.42, 9), nozzleMat); noz.position.y = 0.21; noz.castShadow = true; g.add(noz);
    for (let i = 0; i < 5; i++) { // craggy rocks around the vent
      const a = i / 5 * Math.PI * 2 + 0.4, rk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.17 + (i % 2) * 0.06), nozzleMat);
      rk.position.set(Math.cos(a) * 0.55, 0.12, Math.sin(a) * 0.45); rk.rotation.set(i, i * 2, 0); g.add(rk);
    }
    const ring = new THREE.Mesh(new THREE.CircleGeometry(0.34, 18), new THREE.MeshStandardMaterial({ color: 0xff6a1a, emissive: 0xff4a00, emissiveIntensity: 0.6 }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.43; g.add(ring);
    const flame = new THREE.Group(); flame.position.y = 0.4; g.add(flame);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 1, 16, 1, true), hot(0xff5a10)); sleeve.position.y = 0.5; sleeve.material.opacity = 0.35; flame.add(sleeve);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1, 12, 1, true), hot(0xffd060)); core.position.y = 0.5; core.material.opacity = 0.7; flame.add(core);
    flame.scale.set(1, 0.01, 1); flame.visible = false;
    const blobs = [], drops = [];
    for (let i = 0; i < BLOBS; i++) { const m = new THREE.Mesh(blobGeo, blobMats[i % 3]); m.visible = false; g.add(m); blobs.push({ m, ph: i / BLOBS, sw: Math.random() * 6 }); }
    for (let i = 0; i < DROPS; i++) { const m = new THREE.Mesh(blobGeo, blobMats[1 + (i % 2)]); m.visible = false; g.add(m); drops.push({ m, a: i / DROPS * Math.PI * 2, s: 0.8 + Math.random() * 0.6 }); }
    const light = new THREE.PointLight(0xff7020, 0, 7); light.position.y = 1.5; g.add(light);
    g.position.set(x, y, 0); scene.add(g);
    return { x, y, t: off, flame, light, ring, blobs, drops, sleeve, on: false };
  });
  // void spinners: a glowing crystal pivot inside a spinning halo; a glowing rod with chain links
  // sweeps round it, ending in a heavy spiked mace. Every part of the arm hurts.
  const linkMat = new THREE.MeshStandardMaterial({ color: 0x3a2060, emissive: 0x7a30ff, emissiveIntensity: 0.7, roughness: 0.3, metalness: 0.4 });
  const rodMat = new THREE.MeshBasicMaterial({ color: 0xc890ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  const maceMat = new THREE.MeshStandardMaterial({ color: 0x2a1840, emissive: 0x5a18c0, emissiveIntensity: 0.5, roughness: 0.25, metalness: 0.6 });
  const maceSpikeMat = new THREE.MeshStandardMaterial({ color: 0xf0e4ff, emissive: 0x9a60ff, emissiveIntensity: 0.4, roughness: 0.25, metalness: 0.5 });
  const crystalMat = new THREE.MeshStandardMaterial({ color: 0xd0a0ff, emissive: 0xa050ff, emissiveIntensity: 0.9, roughness: 0.15, flatShading: true });
  // Sky Ruins variant: an ancient stone flail. Carved rune block pivot, stone beam arm bound with gold
  // bands, ending in a mossy boulder studded with glowing sky crystals.
  const RUIN = TH.label === 'Ruins';
  const stoneM = new THREE.MeshStandardMaterial({ color: 0xb8b0e0, roughness: 0.8, flatShading: true });
  const stoneD = new THREE.MeshStandardMaterial({ color: 0x7a70b0, roughness: 0.85, flatShading: true });
  const goldM = new THREE.MeshStandardMaterial({ color: 0xffd36a, roughness: 0.3, metalness: 0.7, emissive: 0x402800, emissiveIntensity: 0.4 });
  const skyCrys = new THREE.MeshStandardMaterial({ color: 0x9ae8ff, emissive: 0x40b0ff, emissiveIntensity: 1.1, roughness: 0.15, flatShading: true });
  const mossM = new THREE.MeshStandardMaterial({ color: 0x4ab08a, roughness: 1, flatShading: true });
  const runeM = new THREE.MeshBasicMaterial({ color: 0x8ae8ff });
  const bakeArms = (rot, balls) => { const maces = balls.filter(b => b.mace).map(b => b.mace); maces.forEach(m => bake(m)); bake(rot, maces); }; // maces spin on their own
  const spinners = (LV.orbs || []).map(([cx, cy, len, speed, arms]) => {
    const g = new THREE.Group(); g.position.set(cx, cy, 0); scene.add(g);
    if (RUIN) {
      const block = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.85), stoneM); block.rotation.z = Math.PI / 4; block.castShadow = true; g.add(block);
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.28, 6), runeM); face.position.z = 0.44; g.add(face);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.06, 6, 28), goldM); g.add(ring);
      const rot = new THREE.Group(); g.add(rot);
      const balls = [], per = Math.max(3, Math.round(len / 0.55));
      for (let a = 0; a < arms; a++) {
        const ang = a * Math.PI * 2 / arms, arm = new THREE.Group(); arm.rotation.z = ang; rot.add(arm);
        const beam = new THREE.Mesh(new THREE.BoxGeometry(len, 0.26, 0.26), stoneD); beam.position.x = len / 2; beam.castShadow = true; arm.add(beam);
        for (let i = 1; i < per; i++) { // gold bands and floating rune chips along the beam
          const rr = len * i / per;
          const band = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.34), goldM); band.position.x = rr; arm.add(band);
          if (i % 2) { const chip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.01), runeM); chip.position.set(rr + 0.15, 0, 0.14); arm.add(chip); }
          balls.push({ rr, ang, r: 0.2 });
        }
        const mace = new THREE.Group(); mace.position.x = len; arm.add(mace);
        const core = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), stoneM); core.castShadow = true; mace.add(core);
        const moss = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3, 0), mossM); moss.scale.set(1.3, 0.5, 1.3); moss.position.y = 0.28; mace.add(moss);
        const dirs = new THREE.IcosahedronGeometry(1, 0).attributes.position, seen = new Set();
        for (let k = 0; k < dirs.count; k++) {
          const v = new THREE.Vector3().fromBufferAttribute(dirs, k).normalize(), key = v.toArray().map(n => n.toFixed(2)).join();
          if (seen.has(key)) continue; seen.add(key);
          const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), skyCrys); sp.scale.y = 2.6;
          sp.position.copy(v).multiplyScalar(0.48); sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); mace.add(sp);
        }
        balls.push({ rr: len, ang, r: 0.5, mace });
      }
      const light = new THREE.PointLight(0x60c8ff, 1.3, 7); g.add(light);
      bakeArms(rot, balls);
      return { cx, cy, speed, rot, balls, halo: ring, pivot: face };
    }
    const pivot = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), crystalMat); pivot.scale.y = 1.35; pivot.castShadow = true; g.add(pivot);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.05, 8, 32), crystalMat); g.add(halo);
    const rot = new THREE.Group(); g.add(rot);
    const per = Math.max(3, Math.round(len / 0.55)), balls = [];
    for (let a = 0; a < arms; a++) {
      const ang = a * Math.PI * 2 / arms, arm = new THREE.Group(); arm.rotation.z = ang; rot.add(arm);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, len, 8), rodMat); rod.rotation.z = -Math.PI / 2; rod.position.x = len / 2; arm.add(rod);
      for (let i = 1; i < per; i++) { // chain links, alternating orientation
        const rr = len * i / per, link = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.055, 8, 16), linkMat);
        link.position.x = rr; link.rotation.y = i % 2 ? Math.PI / 2 : 0; link.rotation.z = Math.PI / 2; link.castShadow = true; arm.add(link);
        balls.push({ rr, ang, r: 0.2 });
      }
      const mace = new THREE.Group(); mace.position.x = len; arm.add(mace);
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 1), maceMat); core.castShadow = true; mace.add(core);
      const dirs = new THREE.IcosahedronGeometry(1, 0).attributes.position, seen = new Set();
      for (let k = 0; k < dirs.count; k++) { // a spike on every icosahedron vertex, pointing outward
        const v = new THREE.Vector3().fromBufferAttribute(dirs, k).normalize(), key = v.toArray().map(n => n.toFixed(2)).join();
        if (seen.has(key)) continue; seen.add(key);
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 6), maceSpikeMat);
        sp.position.copy(v).multiplyScalar(0.45); sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); mace.add(sp);
      }
      balls.push({ rr: len, ang, r: 0.5, mace });
    }
    const light = new THREE.PointLight(0xa060ff, 1.4, 7); g.add(light);
    bakeArms(rot, balls);
    return { cx, cy, speed, rot, balls, halo, pivot };
  });  // rift portals: swirling purple rings; entering the entry ring drops you out of the exit ring
  // rift gate: a stone ring of carved blocks holding a swirling vortex (spiral texture, two counter-spinning
  // layers, glowing rim), runes, orbiting sparks and a coloured light. Entry gates are violet, exits cyan.
  const spiralTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(0.25, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    x.globalCompositeOperation = 'destination-out';
    for (let arm = 0; arm < 3; arm++) { x.beginPath(); for (let k = 0; k < 60; k++) { const r = k, a = arm * 2.094 + k * 0.09; x.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } x.lineWidth = 9; x.strokeStyle = 'rgba(0,0,0,0.75)'; x.stroke(); }
    return new THREE.CanvasTexture(c);
  })();
  const gateStone = new THREE.MeshStandardMaterial({ color: 0x8a82b8, roughness: 0.85, flatShading: true });
  const gateDark = new THREE.MeshStandardMaterial({ color: 0x5a5288, roughness: 0.9, flatShading: true });
  const makeRing = (x, y, exit) => {
    const col = exit ? 0x5ae0ff : 0xc070ff, deep = exit ? 0x1a6aa0 : 0x5a20b0;
    const g = new THREE.Group(); g.position.set(x, y + 1.15, 0); scene.add(g);
    for (let i = 0; i < 12; i++) { // carved stone blocks around the rim, keystone on top
      const a = i / 12 * Math.PI * 2, b = new THREE.Mesh(new THREE.BoxGeometry(i === 3 ? 0.42 : 0.34, 0.3, 0.36), i % 2 ? gateDark : gateStone);
      b.position.set(Math.cos(a) * 0.86, Math.sin(a) * 0.86, 0); b.rotation.z = a + Math.PI / 2; b.castShadow = true; g.add(b);
    }
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.05, 8, 40), new THREE.MeshBasicMaterial({ color: col })); g.add(rim);
    const back = new THREE.Mesh(new THREE.CircleGeometry(0.7, 32), new THREE.MeshBasicMaterial({ color: deep })); back.position.z = -0.02; g.add(back);
    const mk = (o, c) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.69, 32), new THREE.MeshBasicMaterial({ map: spiralTex, color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(m); return m; };
    const sw = mk(0.9, col), sw2 = mk(0.6, 0xffffff); sw2.position.z = 0.01; sw2.scale.setScalar(0.7);
    const inner = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); inner.position.z = 0.02; g.add(inner);
    const runes = [0, 1, 2, 3].map(i => { const r = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.01), new THREE.MeshBasicMaterial({ color: col })); const a = i / 4 * Math.PI * 2 + 0.4; r.position.set(Math.cos(a) * 0.86, Math.sin(a) * 0.86, 0.19); r.rotation.z = a; g.add(r); return r; });
    const sparks = [0, 1, 2, 3, 4].map(i => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial({ color: col })); g.add(s); return { s, a: i * 1.26, r: 0.95 + (i % 2) * 0.15 }; });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.65, 0.22, 8), gateDark); base.position.y = -1.08; g.add(base);
    const light = new THREE.PointLight(col, 1.2, 5); light.position.z = 0.5; g.add(light);
    g.scale.set(0.95, 1.15, 1);
    bake(g, [inner, sw, sw2, ...runes, ...sparks.map(s => s.s)]);
    return { g, inner, sw, sw2, sparks, runes, light };
  };  const portals = (LV.portals || []).map(([ax, ay, bx, by]) => ({ ax, ay, bx, by, a: makeRing(ax, ay, false), b: makeRing(bx, by, true) }));
  let warpCool = 0;
  // water zones [x,y,w,h,fx,fy]: bubble vents (push up) and side currents, drawn as a scrolling streak column
  const streakTex = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d');
    for (let i = 0; i < 26; i++) {
      const x = Math.random() * 64, y = Math.random() * 128, r = 1.5 + Math.random() * 4;
      g.strokeStyle = 'rgba(230,250,255,0.85)'; g.lineWidth = 1.4; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(x - r * 0.35, y - r * 0.35, r * 0.25, 0, Math.PI * 2); g.fill();
    }
    const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; return tx;
  })();
  const softTex = (() => { // soft-edged glow: fades out to every side
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const gx = x.createLinearGradient(0, 0, 64, 0); gx.addColorStop(0, 'rgba(255,255,255,0)'); gx.addColorStop(0.5, '#fff'); gx.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gx; x.fillRect(0, 0, 64, 64);
    x.globalCompositeOperation = 'destination-in';
    const gy = x.createLinearGradient(0, 0, 0, 64); gy.addColorStop(0, 'rgba(0,0,0,0)'); gy.addColorStop(0.3, '#000'); gy.addColorStop(0.85, '#000'); gy.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gy; x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const ventRock = new THREE.MeshStandardMaterial({ color: 0x3c5a6a, roughness: 0.9, flatShading: true });
  const zones = (LV.zones || []).map(([x, y, w, h, fxx, fyy]) => {
    const tex = streakTex.clone(); tex.needsUpdate = true;
    const vert = Math.abs(fyy) >= Math.abs(fxx);
    tex.repeat.set(vert ? w / 2 : h / 2, vert ? h / 4 : w / 4);
    if (!vert) tex.rotation = Math.PI / 2;
    // bubbles scroll inside, but the column itself feathers out at every edge (no hard rectangle)
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: tex }, rep: { value: new THREE.Vector2(tex.repeat.x, tex.repeat.y) }, off: { value: tex.offset }, rot: { value: vert ? 0 : 1 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform sampler2D map; uniform vec2 rep; uniform vec2 off; uniform float rot; varying vec2 vUv;
        void main(){ vec2 q = rot > 0.5 ? vec2(vUv.y, vUv.x) : vUv; vec4 c = texture2D(map, fract(q * rep + off));
          float e = smoothstep(0.0, 0.3, vUv.x) * smoothstep(1.0, 0.7, vUv.x) * smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.75, vUv.y);
          gl_FragColor = vec4(vec3(0.75, 0.94, 1.0), c.a * e * 0.45); }`,
      transparent: true, depthWrite: false });
    const glow = new THREE.MeshBasicMaterial({ map: softTex, color: 0x9fe8ff, transparent: true, opacity: 0.22, depthWrite: false });
    const g = new THREE.Group(); g.position.set(x + w / 2, y + h / 2, 0.05); scene.add(g);
    g.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), glow));
    g.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat));
    if (fyy > 0) { // vent: cracked rock chimney at the base
      const base = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.32, w * 0.5, 0.6, 7, 1, true), ventRock);
      base.position.set(0, -h / 2 + 0.3, 0); g.add(base);
      const lip = new THREE.Mesh(new THREE.TorusGeometry(w * 0.32, 0.09, 6, 14), ventRock); lip.rotation.x = Math.PI / 2; lip.position.y = -h / 2 + 0.6; g.add(lip);
    }
    return { x, y, w, h, fx: fxx, fy: fyy, tex, vert };
  });  const FIRE_CYCLE = 3.2, WARN = 0.7, BLAST = 1.3, FLAME_H = 3;

  let time = 0;
  return {
    update(dt, b) {
      time += dt;
      for (const s of crumbles) {
        const standing = b.grounded && b.ground === s;
        if (s.state === 'idle' && standing) { s.state = 'shake'; s.t = s.phase || 0.55; sfx('land'); }
        if (s.state === 'shake') {
          s.t -= dt; s.mesh.position.x = s.x + Math.sin(time * 70) * 0.05;
          if (s.t <= 0) { s.state = 'fall'; s.off = true; s.t = 3; s.vy = 0; fx.dust(s.x + s.w / 2, s.y + s.h, 10, 3, 0xb07a44); }
        } else if (s.state === 'fall') {
          s.t -= dt; s.vy -= 30 * dt; s.mesh.position.y += s.vy * dt; s.mesh.rotation.z += dt * 0.6;
          if (s.t <= 0) this.restore(s);
        }
      }
      for (const k of rocks) {
        if (k.state === 'hang') {
          if (Math.abs(b.x + b.w / 2 - k.x) < 2.4 && b.y < k.y && b.y > k.gy - 1) { k.state = 'shake'; k.t = 0.5; sfx('bump'); }
        } else if (k.state === 'shake') {
          k.t -= dt; k.m.position.x = k.x + Math.sin(time * 60) * 0.06; k.m.rotation.z = Math.sin(time * 45) * 0.05;
          if (Math.random() < dt * 20) fx.dust(k.x + (Math.random() - 0.5) * 0.6, k.y - 0.05, 1, 1, 0x8a8090);
          if (k.t <= 0) { k.state = 'fall'; k.vy = 0; k.m.position.x = k.x; k.m.rotation.z = 0; }
        } else if (k.state === 'fall') {
          k.vy = Math.max(-26, k.vy - 42 * dt); k.cy += k.vy * dt;
          if (k.cy - 1.1 <= k.gy) { // shatter on the floor
            k.state = 'gone'; k.t = 2.6; k.m.visible = false; sfx('brick');
            const col = FALL === 'chandelier' ? 0xffc050 : FALL === 'crystal' ? 0x8ae0ff : FALL === 'icicle' ? 0xe0f6ff : FALL === 'crate' ? 0xff6ae0 : 0x8a8090;
            fx.dust(k.x, k.gy + 0.2, 12, 3, col); fx.ring(k.x, k.gy + 0.1, col, 1.8);
            if (FALL === 'crystal' || FALL === 'crate') fx.sparkle(k.x, k.gy + 0.6, 10, col);
          }
          k.m.position.y = k.cy;
        } else if (k.state === 'gone') {
          k.t -= dt;
          if (k.t <= 0) { k.state = 'grow'; k.t = 0; k.cy = k.y; k.m.position.set(k.x, k.y, 0); k.m.visible = true; }
        } else if (k.state === 'grow') {
          k.t = Math.min(1, k.t + dt * 1.6); k.m.scale.setScalar(0.05 + k.t * 0.95);
          if (k.t >= 1) k.state = 'hang';
        }
      }
      for (const s of blinks) {
        const ph = (time / BLINK_PERIOD + s.phase * 0.5) % 1; // on during [0, 0.5)
        const on = ph < 0.5, warn = on && ph > 0.38;
        if (!on && !s.off) fx.poof(s.x + s.w / 2, s.y + s.h / 2, phaseCol[s.phase]);
        if (on && s.off) fx.sparkle(s.x + s.w / 2, s.y + s.h / 2, 6, phaseCol[s.phase]);
        s.off = !on;
        s.mesh.visible = on && !(warn && Math.floor(time * 12) % 2);
        const sc = on ? 1 : 0.01; s.mesh.scale.set(1, sc, 1);
      }
      for (const s of spinners) {
        s.rot.rotation.z = time * s.speed; s.halo.rotation.x = time * 1.3; s.halo.rotation.y = time * 0.9; s.pivot.rotation.y = time * 2;
        for (const o of s.balls) if (o.mace) o.mace.rotation.z = -time * s.speed * 2; // mace spins against the arm
      }
      warpCool = Math.max(0, warpCool - dt);
      for (const z of zones) {
        if (z.vert) z.tex.offset.y -= dt * Math.sign(z.fy) * 0.9; else z.tex.offset.y += dt * Math.sign(z.fx) * 0.9;
        if (Math.random() < dt * 3) fx.sparkle(z.x + Math.random() * z.w, z.y + Math.random() * z.h, 1, 0xe0faff);
      }      for (const p of portals) for (const [ring, k] of [[p.a, 1], [p.b, -1]]) {
        ring.sw.rotation.z = -time * 2.2 * k; ring.sw2.rotation.z = time * 3.4 * k;
        ring.inner.scale.setScalar(1 + Math.sin(time * 5) * 0.25); ring.light.intensity = 1.1 + Math.sin(time * 4) * 0.3;
        for (const s of ring.sparks) { s.a += 0.016 * 2.5 * k; s.s.position.set(Math.cos(s.a) * s.r, Math.sin(s.a) * s.r, 0.15); }
        ring.runes.forEach((r, i) => { r.material.opacity = 1; r.scale.x = 0.7 + Math.max(0, Math.sin(time * 3 + i * 1.5)) * 0.6; });
        if (Math.random() < dt * 6) fx.sparkle(ring.g.position.x + (Math.random() - 0.5), ring.g.position.y + (Math.random() - 0.5) * 1.4, 1, 0xc890ff);
      }      for (const f of fires) {
        f.t = (f.t + dt) % FIRE_CYCLE;
        const idle = FIRE_CYCLE - WARN - BLAST, warn = f.t > idle && f.t < idle + WARN, blast = f.t >= idle + WARN;
        if (warn && Math.random() < dt * 25) fx.ember(f.x + (Math.random() - 0.5) * 0.3, f.y + 0.5);
        if (blast && !f.on) sfx('dash');
        f.on = blast;
        f.flame.visible = blast;
        const k = blast ? Math.min(1, (f.t - idle - WARN) * 8) * (0.9 + Math.sin(time * 40) * 0.1) : 0.01;
        const colH = Math.max(0.01, k * FLAME_H);
        f.flame.scale.set(1 + Math.sin(time * 33) * 0.1, colH, 1 + Math.cos(time * 29) * 0.1);
        f.sleeve.material.opacity = 0.28 + Math.sin(time * 25) * 0.08;
        // molten blobs stream up the column, wobbling, smaller toward the top
        for (const bl of f.blobs) {
          bl.m.visible = blast;
          if (!blast) continue;
          const u = (bl.ph + time * 1.6) % 1;
          bl.m.position.set(Math.sin(time * 9 + bl.sw) * 0.12 * (1 - u), 0.45 + u * colH, Math.cos(time * 7 + bl.sw) * 0.1);
          bl.m.scale.setScalar(0.24 * (1 - u * 0.55) * (0.85 + Math.sin(time * 20 + bl.sw) * 0.15));
        }
        // crown: droplets fan out from the top and fall back in an arc
        const top = 0.45 + colH;
        for (const d of f.drops) {
          d.m.visible = blast && colH > 1;
          if (!d.m.visible) continue;
          const u = (time * 1.3 * d.s + d.a) % 1;
          d.m.position.set(Math.cos(d.a) * u * 0.9 * d.s, top + u * 1.2 - u * u * 2.4, Math.sin(d.a) * u * 0.4);
          d.m.scale.setScalar(0.11 * (1 - u * 0.6));
        }
        // warning: the pool swells and bubbles before the blast
        const sw = warn ? 1 + Math.sin(time * 30) * 0.08 + (f.t - idle) / WARN * 0.25 : 1;
        f.ring.scale.set(sw, sw, 1);
        f.light.intensity = blast ? 2.6 + Math.sin(time * 37) * 0.4 : warn ? 0.4 + (f.t - idle) / WARN * 1.2 : 0;
        f.ring.material.emissiveIntensity = warn ? 1.5 + Math.sin(time * 30) : blast ? 2 : 0.6;
        if (warn && Math.random() < dt * 12) fx.sparkle(f.x + (Math.random() - 0.5) * 0.4, f.y + 0.5, 1, 0xff9a30);
        if (blast && Math.random() < dt * 25) fx.ember(f.x + (Math.random() - 0.5) * 0.6, f.y + 0.5 + Math.random() * colH);
        if (blast && f.t - idle - WARN < dt * 1.5) { fx.ring(f.x, f.y + 0.45, 0xff7a1a, 1.6); fx.dust(f.x, f.y + 0.3, 8, 3, 0x5a4446); }
      }
    },
    restore(s) {
      s.state = 'idle'; s.off = false; s.mesh.position.set(s.x, s.y, s.mesh.position.z); s.mesh.rotation.z = 0;
      fx.sparkle(s.x + s.w / 2, s.y + s.h, 6, 0xffe6a0);
    },
    // true when the player touches a spike strip or a blasting flame
    hits(b) {
      const ov = (x, y, w, h) => b.x < x + w && b.x + b.w > x && b.y < y + h && b.y + b.h > y;
      for (const s of spikes) if (ov(s.x + 0.1, s.y, s.w - 0.2, 0.45)) return true;
      for (const s of spinners) for (const o of s.balls) { // orb centre vs player box (circle-rect)
        const a = o.ang + time * s.speed, ox = s.cx + Math.cos(a) * o.rr, oy = s.cy + Math.sin(a) * o.rr;
        const nx = Math.max(b.x, Math.min(ox, b.x + b.w)), ny = Math.max(b.y, Math.min(oy, b.y + b.h));
        if ((nx - ox) ** 2 + (ny - oy) ** 2 < (o.r * 0.85) ** 2) return true;
      }
      for (const f of fires) if (f.on && ov(f.x - 0.35, f.y + 0.4, 0.7, FLAME_H)) return true;
      for (const k of rocks) if (k.state === 'fall' && ov(k.x - 0.38, k.cy - 1.3, 0.76, 1.2)) return true;
      return false;
    },
    // returns the exit point when the player steps into an entry rift
    portal(b) {
      if (warpCool > 0) return null;
      for (const p of portals) if (b.x + b.w > p.ax - 0.5 && b.x < p.ax + 0.5 && b.y < p.ay + 2 && b.y + b.h > p.ay + 0.2) { warpCool = 0.6; return [p.bx - b.w / 2, p.by]; }
      return null;
    },
    // water zones accelerate the player; vents also refill the dash so you can chain them
    push(b, dt) {
      for (const z of zones) if (b.x < z.x + z.w && b.x + b.w > z.x && b.y < z.y + z.h && b.y + b.h > z.y) {
        if (z.fy > 0) b.vy += z.fy * dt; // vent: real lift
        else { b.x += z.fx * 0.03 * dt; b.y += z.fy * 0.03 * dt; } // undertow: drags you back and down whatever you do
        if (z.fy > 0 && b.vy > 10) b.vy = 10;
      }
    },    reset() {
      for (const s of crumbles) if (s.state !== 'idle') this.restore(s);
      for (const k of rocks) { k.state = 'hang'; k.cy = k.y; k.m.visible = true; k.m.scale.setScalar(1); k.m.position.set(k.x, k.y, 0); k.m.rotation.z = 0; }
    },
  };
}
