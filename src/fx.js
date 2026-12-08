// Pooled sprite particles: soft dust, star sparkles, shock rings, dash afterimages.
const THREE = window.THREE;

function canvasTex(draw) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding; return t;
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

export function createFX(scene) {
  const pool = [], live = [];
  function get(tex, additive) {
    let s = pool.pop();
    if (!s) { s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })); }
    s.material.map = tex; s.material.blending = additive ? THREE.AdditiveBlending : THREE.NormalBlending;
    s.material.needsUpdate = true; s.material.rotation = 0; s.visible = true; scene.add(s); return s;
  }
  function spawn(o) {
    const s = get(o.tex || SOFT, o.add);
    s.material.color.set(o.color ?? 0xffffff);
    s.position.set(o.x, o.y, o.z ?? 0);
    live.push({ s, vx: o.vx || 0, vy: o.vy || 0, g: o.g || 0, life: o.life, max: o.life,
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
        if (p.life <= 0) { scene.remove(p.s); p.s.visible = false; pool.push(p.s); live.splice(i, 1); continue; }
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
