// Level traps:
//  crumble: platform shakes when you stand on it, falls, and grows back a few seconds later
//  blink:   platform that switches on and off on a beat (two alternating phases), flickers before vanishing
//  spikes:  [x, y, w] strip of spikes on the ground; touching hurts
//  fires:   [x, y, offset] flame jet: idle, sputters as a warning, then blasts a flame column
//  ice:     handled in physics (slippery ground); here only tinted so it reads as ice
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

  // fire jets: stone nozzle + stacked flame cones that scale up when firing
  const nozzleMat = new THREE.MeshStandardMaterial({ color: 0x3a3236, roughness: 0.8 });
  const flameA = new THREE.MeshBasicMaterial({ color: 0xff7a1a }), flameB = new THREE.MeshBasicMaterial({ color: 0xffe066 });
  const fires = (LV.fires || []).map(([x, y, off]) => {
    const g = new THREE.Group();
    const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.4, 10), nozzleMat); noz.position.y = 0.2; noz.castShadow = true; g.add(noz);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.06, 6, 16), new THREE.MeshStandardMaterial({ color: 0xff5a1a, emissive: 0xff3a00, emissiveIntensity: 0.6 }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.41; g.add(ring);
    const flame = new THREE.Group(); flame.position.y = 0.4; g.add(flame);
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1, 10), flameA); outer.position.y = 0.5; flame.add(outer);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.8, 8), flameB); inner.position.y = 0.4; flame.add(inner);
    flame.scale.set(1, 0.01, 1); flame.visible = false;
    const light = new THREE.PointLight(0xff7020, 0, 6); light.position.y = 1.5; g.add(light);
    g.position.set(x, y, 0); scene.add(g);
    return { x, y, t: off, flame, light, ring, on: false };
  });
  const FIRE_CYCLE = 3.2, WARN = 0.7, BLAST = 1.3, FLAME_H = 3;

  let time = 0;
  return {
    update(dt, b) {
      time += dt;
      for (const s of crumbles) {
        const standing = b.grounded && b.ground === s;
        if (s.state === 'idle' && standing) { s.state = 'shake'; s.t = 0.55; sfx('land'); }
        if (s.state === 'shake') {
          s.t -= dt; s.mesh.position.x = s.x + Math.sin(time * 70) * 0.05;
          if (s.t <= 0) { s.state = 'fall'; s.off = true; s.t = 3; s.vy = 0; fx.dust(s.x + s.w / 2, s.y + s.h, 10, 3, 0xb07a44); }
        } else if (s.state === 'fall') {
          s.t -= dt; s.vy -= 30 * dt; s.mesh.position.y += s.vy * dt; s.mesh.rotation.z += dt * 0.6;
          if (s.t <= 0) this.restore(s);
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
      for (const f of fires) {
        f.t = (f.t + dt) % FIRE_CYCLE;
        const idle = FIRE_CYCLE - WARN - BLAST, warn = f.t > idle && f.t < idle + WARN, blast = f.t >= idle + WARN;
        if (warn && Math.random() < dt * 25) fx.ember(f.x + (Math.random() - 0.5) * 0.3, f.y + 0.5);
        if (blast && !f.on) sfx('dash');
        f.on = blast;
        f.flame.visible = blast;
        const k = blast ? Math.min(1, (f.t - idle - WARN) * 8) * (0.9 + Math.sin(time * 40) * 0.1) : 0.01;
        f.flame.scale.set(1 + Math.sin(time * 33) * 0.08, Math.max(0.01, k * FLAME_H), 1 + Math.cos(time * 29) * 0.08);
        f.light.intensity = blast ? 2 : warn ? 0.6 : 0;
        f.ring.material.emissiveIntensity = warn ? 1.5 + Math.sin(time * 30) : 0.6;
        if (blast && Math.random() < dt * 20) fx.ember(f.x, f.y + 0.5 + Math.random() * 2.5);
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
      for (const f of fires) if (f.on && ov(f.x - 0.35, f.y + 0.4, 0.7, FLAME_H)) return true;
      return false;
    },
    reset() { for (const s of crumbles) if (s.state !== 'idle') this.restore(s); },
  };
}
