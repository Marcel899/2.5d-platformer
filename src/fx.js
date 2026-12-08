// Pooled mesh particles: puffy dust, star sparkles, shock rings, dash afterimages.
// Pure geometry + flat colours, no textures: canvas alpha textures rendered as rainbow static on some mobile GPUs.
const THREE = window.THREE;

const PUFF = new THREE.IcosahedronGeometry(0.5, 1);
const STAR = (() => {
  const sh = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, l = i % 2 ? 0.2 : 0.5; i ? sh.lineTo(Math.cos(a) * l, Math.sin(a) * l) : sh.moveTo(Math.cos(a) * l, Math.sin(a) * l); }
  return new THREE.ShapeGeometry(sh);
})();
const RING = new THREE.RingGeometry(0.42, 0.5, 32);
const FLAT_RING = new THREE.RingGeometry(0.38, 0.5, 32).rotateX(-Math.PI / 2);
const GLOW = new THREE.CircleGeometry(0.5, 20);

export function createFX(scene) {
  const pools = new Map(), live = [];
  function get(geo, additive) {
    const key = geo.uuid + additive; let list = pools.get(key); if (!list) pools.set(key, list = []);
    let m = list.pop();
    if (!m) m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
    m.userData.key = key; m.visible = true; m.rotation.set(0, 0, 0); scene.add(m); return m;
  }
  function spawn(o) {
    const m = get(o.geo || PUFF, !!o.add);
    m.material.color.set(o.color ?? 0xffffff).convertSRGBToLinear();
    m.position.set(o.x, o.y, o.z ?? 0);
    if (o.geo === PUFF || !o.geo) m.rotation.set(Math.random() * 6, Math.random() * 6, 0);
    live.push({ m, vx: o.vx || 0, vy: o.vy || 0, g: o.g || 0, life: o.life, max: o.life,
      s0: o.size, s1: o.size1 ?? o.size, a: o.alpha ?? 1, spin: o.spin || 0, drag: o.drag ?? 2, sq: o.sq || 1 });
  }
  const R = (a, b) => a + Math.random() * (b - a);
  const fx = {
    dust(x, y, n, spread = 3, color = 0xf3ead8) {
      for (let i = 0; i < Math.min(n, 10); i++) spawn({ x: x + R(-0.2, 0.2), y: y + R(0, 0.2), z: R(-0.6, 0.6), vx: R(-spread, spread), vy: R(0.3, 1.6),
        life: R(0.3, 0.5), size: R(0.2, 0.32), size1: 0.02, alpha: 0.9, color, drag: 4 });
    },
    sparkle(x, y, n = 10, color = 0xffe066) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, v = R(2, 5);
        spawn({ geo: STAR, add: true, x, y, z: 0.4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: R(0.3, 0.55),
          size: R(0.35, 0.55), size1: 0.02, color, spin: R(-8, 8), drag: 3 });
      }
      spawn({ geo: GLOW, add: true, x, y, z: 0.35, life: 0.2, size: 0.5, size1: 1.6, color, alpha: 0.5 });
    },
    ring(x, y, color = 0xffffff, size = 2.5) {
      spawn({ geo: RING, x, y, z: 0.4, life: 0.35, size: 0.3, size1: size, color, alpha: 0.85 });
    },
    // landing: flat ring hugging the ground + small puffs rolling out to both sides
    impact(x, y, k = 0.5, color = 0xf3ead8) {
      spawn({ geo: FLAT_RING, x, y: y + 0.05, life: 0.25 + 0.1 * k, size: 0.4, size1: 1.6 + 2 * k, alpha: 0.5 + 0.3 * k, color: 0xffffff, drag: 0 });
      const n = Math.round(2 + 4 * k);
      for (let i = 0; i < n; i++) {
        const side = i % 2 ? 1 : -1;
        spawn({ x: x + side * R(0.15, 0.35), y: y + R(0.08, 0.18), z: R(-0.4, 0.4), vx: side * (R(1.5, 3) + 3 * k), vy: R(0.2, 0.8), g: 1.5,
          life: R(0.3, 0.45), size: R(0.25, 0.4) * (0.8 + k * 0.5), size1: 0.02, alpha: 0.95, color, drag: 6 });
      }
    },
    takeoff(x, y, color = 0xf3ead8) {
      spawn({ geo: FLAT_RING, x, y: y + 0.05, life: 0.2, size: 0.3, size1: 1.3, alpha: 0.45, drag: 0 });
      for (let i = 0; i < 4; i++) {
        const side = i % 2 ? 1 : -1;
        spawn({ x: x + side * R(0.1, 0.3), y: y + 0.1, z: R(-0.3, 0.3), vx: side * R(1.5, 2.8), vy: R(-0.2, 0.4),
          life: R(0.22, 0.32), size: R(0.2, 0.3), size1: 0.02, alpha: 0.9, color, drag: 7 });
      }
    },
    poof(x, y, color = 0xffffff) {
      fx.dust(x, y, 10, 4, color); fx.ring(x, y + 0.3, 0xffffff, 3); fx.sparkle(x, y + 0.4, 6, 0xffffff);
    },
    ember(x, y) {
      spawn({ geo: GLOW, add: true, x, y, z: R(-1.2, 1.2), vx: R(-0.3, 0.3), vy: R(1.2, 2.6), g: -0.4, drag: 0.3,
        life: R(1.2, 2.2), size: R(0.12, 0.2), size1: 0.03, color: Math.random() < 0.5 ? 0xffb030 : 0xff5a10 });
    },
    ghost(x, y, color = 0xff9a3c) {
      spawn({ geo: GLOW, add: true, x, y, z: 0.1, life: 0.2, size: 1.1, size1: 0.5, color, alpha: 0.4, drag: 0, sq: 1.4 });
    },
    update(dt) {
      for (let i = live.length - 1; i >= 0; i--) {
        const p = live[i]; p.life -= dt;
        if (p.life <= 0) { scene.remove(p.m); p.m.visible = false; pools.get(p.m.userData.key).push(p.m); live.splice(i, 1); continue; }
        const k = 1 - p.life / p.max, damp = Math.max(0, 1 - p.drag * dt);
        p.vx *= damp; p.vy = p.vy * damp - p.g * dt;
        p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt;
        const s = p.s0 + (p.s1 - p.s0) * (1 - (1 - k) * (1 - k)); p.m.scale.set(s, s * p.sq, s);
        p.m.material.opacity = p.a * (1 - k * k);
        p.m.rotation.z += p.spin * dt;
      }
    },
  };
  return fx;
}
