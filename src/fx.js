// Pooled sprite particles: soft dust, star sparkles, shock rings, dash afterimages.
const THREE = window.THREE;

function canvasTex(draw) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  // no mipmaps: some mobile GPUs produced rainbow static from the generated levels of these tiny alpha textures
  t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.premultiplyAlpha = true; return t;
}
const SOFT = canvasTex(g => {
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, '#fff'); r.addColorStop(0.45, 'rgba(255,255,255,.85)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
});
const STAR = canvasTex(g => {
  g.translate(32, 32); g.fillStyle = '#fff';
  g.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, l = i % 2 ? 7 : 30; g.lineTo(Math.cos(a) * l, Math.sin(a) * l); }
  g.fill();
  const r = g.createRadialGradient(0, 0, 0, 0, 0, 14); r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(-32, -32, 64, 64);
});
const RING = canvasTex(g => {
  g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(32, 32, 26, 0, Math.PI * 2); g.stroke();
});
// soft-edged ring for ground shockwaves (no hard outline, fades inward)
const SHOCK = canvasTex(g => {
  const r = g.createRadialGradient(32, 32, 10, 32, 32, 31);
  r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.65, 'rgba(255,255,255,.55)');
  r.addColorStop(0.85, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
});
const FLAT_GEO = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

export function createFX(scene) {
  const pool = [], flatPool = [], live = [];
  function get(tex, additive, flat) {
    let s = (flat ? flatPool : pool).pop();
    if (!s) s = flat ? new THREE.Mesh(FLAT_GEO, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }))
      : new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false }));
    const bl = additive ? THREE.AdditiveBlending : THREE.NormalBlending;
    if (s.material.map !== tex || s.material.blending !== bl) { s.material.map = tex; s.material.blending = bl; s.material.needsUpdate = true; } s.material.rotation = 0; s.visible = true; scene.add(s); return s;
  }
  function spawn(o) {
    const s = get(o.tex || SOFT, o.add, o.flat);
    s.material.color.set(o.color ?? 0xffffff);
    s.position.set(o.x, o.y, o.z ?? 0);
    live.push({ s, vx: o.vx || 0, vy: o.vy || 0, g: o.g || 0, life: o.life, max: o.life, flat: !!o.flat,
      s0: o.size, s1: o.size1 ?? o.size, a: o.alpha ?? 1, spin: o.spin || 0, drag: o.drag ?? 2 });
  }
  const R = (a, b) => a + Math.random() * (b - a);
  const fx = {
    dust(x, y, n, spread = 3, color = 0xf3ead8) {
      for (let i = 0; i < n; i++) spawn({ x: x + R(-0.2, 0.2), y: y + R(0, 0.2), z: R(-0.8, 0.8), vx: R(-spread, spread), vy: R(0.3, 1.8),
        life: R(0.35, 0.6), size: R(0.25, 0.45), size1: R(0.7, 1.1), alpha: 0.85, color, drag: 4 });
    },
    sparkle(x, y, n = 10, color = 0xffe066) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, v = R(2, 5);
        spawn({ tex: STAR, add: true, x, y, z: 0.3, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: R(0.3, 0.55),
          size: R(0.35, 0.6), size1: 0.05, color, spin: R(-8, 8), drag: 3 });
      }
      spawn({ tex: SOFT, add: true, x, y, z: 0.3, life: 0.25, size: 0.6, size1: 2.2, color, alpha: 0.8 });
    },
    ring(x, y, color = 0xffffff, size = 2.5) {
      spawn({ tex: RING, x, y, z: 0.4, life: 0.35, size: 0.3, size1: size, color, alpha: 0.9 });
    },
    // landing: flat shockwave hugging the ground + low dust rolling out to both sides
    impact(x, y, k = 0.5, color = 0xf3ead8) {
      spawn({ tex: SHOCK, flat: true, x, y: y + 0.04, z: 0, life: 0.28 + 0.12 * k, size: 0.4, size1: 1.6 + 2.2 * k, alpha: 0.35 + 0.4 * k, drag: 0 });
      const n = Math.round(2 + 4 * k);
      for (let i = 0; i < n; i++) {
        const side = i % 2 ? 1 : -1, v = R(1.5, 3) + 3 * k;
        spawn({ x: x + side * R(0.15, 0.4), y: y + R(0.05, 0.15), z: R(-0.5, 0.5), vx: side * v, vy: R(0.2, 0.9), g: 1.5,
          life: R(0.32, 0.5), size: R(0.22, 0.34), size1: R(0.55, 0.85) * (0.8 + k * 0.6), alpha: 0.7, color, drag: 6 });
      }
    },
    // take-off: a small puff pushed down/out from the feet
    takeoff(x, y, color = 0xf3ead8) {
      spawn({ tex: SHOCK, flat: true, x, y: y + 0.04, z: 0, life: 0.22, size: 0.3, size1: 1.4, alpha: 0.35, drag: 0 });
      for (let i = 0; i < 4; i++) {
        const side = i % 2 ? 1 : -1;
        spawn({ x: x + side * R(0.1, 0.3), y: y + 0.08, z: R(-0.4, 0.4), vx: side * R(1.5, 2.8), vy: R(-0.2, 0.4),
          life: R(0.25, 0.35), size: R(0.18, 0.26), size1: R(0.35, 0.5), alpha: 0.6, color, drag: 7 });
      }
    },
    poof(x, y, color = 0xffffff) {
      fx.dust(x, y, 14, 4, color); fx.ring(x, y + 0.3, 0xffffff, 3); fx.sparkle(x, y + 0.4, 6, 0xffffff);
    },
    ember(x, y) {
      spawn({ tex: SOFT, add: true, x, y, z: R(-1.2, 1.2), vx: R(-0.3, 0.3), vy: R(1.2, 2.6), g: -0.4, drag: 0.3,
        life: R(1.2, 2.2), size: R(0.12, 0.22), size1: 0.04, color: Math.random() < 0.5 ? 0xffb030 : 0xff5a10 });
    },
    ghost(x, y, color = 0xff9a3c) {
      spawn({ tex: SOFT, add: true, x, y, z: 0.1, life: 0.25, size: 1.3, size1: 0.6, color, alpha: 0.55, drag: 0 });
    },
    update(dt) {
      for (let i = live.length - 1; i >= 0; i--) {
        const p = live[i]; p.life -= dt;
        if (p.life <= 0) { scene.remove(p.s); p.s.visible = false; (p.flat ? flatPool : pool).push(p.s); live.splice(i, 1); continue; }
        const k = 1 - p.life / p.max, damp = Math.max(0, 1 - p.drag * dt);
        p.vx *= damp; p.vy = p.vy * damp - p.g * dt;
        p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt;
        p.s.scale.setScalar(p.s0 + (p.s1 - p.s0) * (1 - (1 - k) * (1 - k)));
        p.s.material.opacity = p.a * (1 - k * k);
        p.s.material.rotation += p.spin * dt;
      }
    },
  };
  return fx;
}
