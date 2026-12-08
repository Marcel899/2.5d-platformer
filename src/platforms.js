// Cartoon platform blocks (rounded body, puffy cap with scalloped drips, pebbles, rocky underside)
// plus deep decorative terraces behind ground sections so scenery has somewhere to stand.
const THREE = window.THREE;

let bseed = 7;
const brnd = () => ((bseed = (bseed * 16807) % 2147483647) - 1) / 2147483646;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function roundBox(w, h, d, r) {
  r = Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01);
  const sh = new THREE.Shape(), x = r, y = r, W = w - 2 * r, H = h - 2 * r, c = Math.min(r, W / 2, H / 2);
  sh.moveTo(x + c, y); sh.lineTo(x + W - c, y); sh.quadraticCurveTo(x + W, y, x + W, y + c);
  sh.lineTo(x + W, y + H - c); sh.quadraticCurveTo(x + W, y + H, x + W - c, y + H);
  sh.lineTo(x + c, y + H); sh.quadraticCurveTo(x, y + H, x, y + H - c);
  sh.lineTo(x, y + c); sh.quadraticCurveTo(x, y, x + c, y);
  const g = new THREE.ExtrudeGeometry(sh, { depth: d - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 3, curveSegments: 3 });
  g.translate(0, 0, -d / 2 + r); return g;
}
const dripGeo = new THREE.SphereGeometry(1, 10, 6);
function instanced(geo, mat, list) {
  const im = new THREE.InstancedMesh(geo, mat, list.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion();
  list.forEach(([p, s], i) => im.setMatrixAt(i, m.compose(p, q, s)));
  im.receiveShadow = true; return im;
}

export function buildPlatforms(scene, solids, th, DEPTH) {
  const matDirt = new THREE.MeshStandardMaterial({ color: th.dirt, roughness: 0.9 });
  const matUnder = new THREE.MeshStandardMaterial({ color: th.under, roughness: 1, flatShading: true, emissive: th.underGlow || 0 });
  const matGrass = new THREE.MeshStandardMaterial({ color: th.grass, roughness: 0.7 });
  const matDrip = new THREE.MeshStandardMaterial({ color: th.drip, roughness: 0.7 });
  const matPebble = new THREE.MeshStandardMaterial({ color: th.under, roughness: 0.9 });

  function block(s, d, z, front) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(roundBox(s.w, s.h, d, 0.3), matDirt);
    body.castShadow = body.receiveShadow = true; g.add(body);
    const capH = Math.min(0.5, s.h * 0.45);
    const cap = new THREE.Mesh(roundBox(s.w + 0.24, capH, d + 0.24, 0.22), matGrass);
    cap.position.set(-0.12, s.h - capH + 0.05, 0); cap.castShadow = cap.receiveShadow = true; g.add(cap);
    const drips = [], yb = s.h - capH + 0.08;
    if (front) for (let x = 0.12; x < s.w - 0.05; x += 0.3 + brnd() * 0.12) {
      const r = 0.22 + brnd() * 0.1;
      drips.push([V(x, yb - r * 0.55, d / 2 + 0.02), V(r, r * 1.5, r * 0.55)]);
    }
    for (const ex of [-0.02, s.w + 0.02]) for (let zz = -d / 2 + 0.25; zz < d / 2 - 0.05; zz += 0.35) {
      const r = 0.22 + brnd() * 0.1;
      drips.push([V(ex, yb - r * 0.55, zz), V(r * 0.55, r * 1.5, r)]);
    }
    g.add(instanced(dripGeo, matDrip, drips));
    const peb = [], np = front ? Math.floor(s.w * s.h * 0.25 + brnd() * 2) : 0;
    for (let i = 0; i < np && s.h > 0.9; i++) {
      const r = 0.08 + brnd() * 0.08;
      peb.push([V(0.3 + brnd() * (s.w - 0.6), 0.25 + brnd() * Math.max(0.1, s.h - capH - 0.5), d / 2 + 0.01), V(r * 1.3, r, r * 0.4)]);
    }
    if (peb.length) g.add(instanced(dripGeo, matPebble, peb));
    const supported = solids.some(t => t !== s && Math.abs(t.y + t.h - s.y) < 0.01 && t.x < s.x + s.w && t.x + t.w > s.x);
    if (!supported && s.h <= 3) {
      const hh = Math.min(2.6, 0.6 + s.w * 0.35);
      const ug = new THREE.CylinderGeometry(1, 0.12, 1, 8, 3);
      const p = ug.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i); if (y > 0.45) continue;
        p.setXYZ(i, p.getX(i) * (0.85 + brnd() * 0.3), y + (brnd() - 0.5) * 0.15, p.getZ(i) * (0.85 + brnd() * 0.3));
      }
      ug.computeVertexNormals();
      const u = new THREE.Mesh(ug, matUnder);
      u.scale.set(s.w / 2 - 0.05, hh, d / 2 - 0.1); u.position.set(s.w / 2, -hh / 2 + 0.15, 0);
      u.castShadow = true; g.add(u);
    }
    g.position.set(s.x, s.y, z); scene.add(g); return g;
  }

  for (const s of solids) s.mesh = block(s, s.oneWay ? 2.2 : s.dx !== undefined ? 2.4 : DEPTH, 0, true);

  // terraces: wide, slightly lower slabs behind each ground-level section
  const terraces = [];
  const TD = 10, tz = -DEPTH / 2 - TD / 2 - 0.2;
  for (const s of solids) {
    const top = s.y + s.h;
    if (s.oneWay || s.dx !== undefined || s.w < 4 || top > 0.5 || top < -0.5) continue;
    const t = { x: s.x - 0.4, y: s.y - 0.8, w: s.w + 0.8, h: s.h };
    block(t, TD, tz, false);
    terraces.push({ x: t.x, w: t.w, top: t.y + t.h, z0: tz - TD / 2, z1: tz + TD / 2 });
  }
  return terraces;
}
