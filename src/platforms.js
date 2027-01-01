// Cartoon terrain. Ground sections are deep earth (to the bottom of the screen) with wavy strata;
// floating pieces get a smooth rocky underside; tall pieces read as layered cliffs.
const THREE = window.THREE;

let bseed = 7;
const brnd = () => ((bseed = (bseed * 16807) % 2147483647) - 1) / 2147483646;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// position-hash noise: identical vertices get identical offsets, so seams never crack
const hash = (x, y, z) => {
  const h = Math.sin(Math.round(x * 97) * 12.9898 + Math.round(y * 97) * 78.233 + Math.round(z * 97) * 37.719) * 43758.5453;
  return h - Math.floor(h);
};

export function roundBox(w, h, d, r) {
  r = Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01);
  const sh = new THREE.Shape(), x = r, y = r, W = w - 2 * r, H = h - 2 * r, c = Math.min(r, W / 2, H / 2);
  sh.moveTo(x + c, y); sh.lineTo(x + W - c, y); sh.quadraticCurveTo(x + W, y, x + W, y + c);
  sh.lineTo(x + W, y + H - c); sh.quadraticCurveTo(x + W, y + H, x + W - c, y + H);
  sh.lineTo(x + c, y + H); sh.quadraticCurveTo(x, y + H, x, y + H - c);
  sh.lineTo(x, y + c); sh.quadraticCurveTo(x, y, x + c, y);
  const g = new THREE.ExtrudeGeometry(sh, { depth: d - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 3, curveSegments: 3 });
  g.translate(0, 0, -d / 2 + r); return g;
}
// a thin slab, flat on top, whose bottom edge is a row of rounded drips of varying length
function dripSkirt(len, long) {
  const sh = new THREE.Shape();
  sh.moveTo(0, 0.12); sh.lineTo(len, 0.12); sh.lineTo(len, -0.05);
  let x = len;
  while (x > 0.05) {
    const w = Math.min(x, 0.32 + brnd() * 0.22);
    const deep = brnd() < 0.15 ? 0.16 + brnd() * long * 0.25 : 0.07 + brnd() * 0.07;
    const nx = x - w, mid = x - w / 2;
    // rounded drip: down the right side, round bottom, back up the left side
    sh.bezierCurveTo(x - w * 0.05, -deep * 0.9, mid + w * 0.35, -deep * 1.25, mid, -deep * 1.25);
    sh.bezierCurveTo(mid - w * 0.35, -deep * 1.25, nx + w * 0.05, -deep * 0.9, nx, -0.05);
    x = nx;
  }
  sh.lineTo(0, 0.12);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3, curveSegments: 6 });
  g.translate(0, 0, -0.05); return g;
}
const sph = new THREE.SphereGeometry(1, 7, 5); // pebbles and strata blobs are small: a light sphere is plenty
const dash = new THREE.SphereGeometry(1, 6, 3); // strata dashes: thousands of them, 0.1 tall
const unitBox = new THREE.BoxGeometry(1, 1, 1);
// three r128 never frustum-culls an InstancedMesh, so a level's worth of pebbles/strata was drawn every frame.
// Split each list into 24-unit chunks, each with bounds covering its own instances, and let culling skip the off-screen ones.
function instanced(mat, list, geo = sph) {
  const out = new THREE.Group(), chunks = new Map();
  for (const it of list) { const k = Math.floor(it[0].x / 24); (chunks.get(k) || chunks.set(k, []).get(k)).push(it); }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (const part of chunks.values()) {
    const g = new THREE.BufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
    const box = new THREE.Box3();
    part.forEach(([p, s]) => box.expandByPoint(new THREE.Vector3(p.x - Math.abs(s.x), p.y - Math.abs(s.y), p.z - Math.abs(s.z))).expandByPoint(new THREE.Vector3(p.x + Math.abs(s.x), p.y + Math.abs(s.y), p.z + Math.abs(s.z))));
    g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    const im = new THREE.InstancedMesh(g, mat, part.length);
    part.forEach(([p, s], i) => im.setMatrixAt(i, m.compose(p, q, s)));
    im.receiveShadow = true; im.frustumCulled = true; out.add(im);
  }
  return out;
}

export const GROUND_BOTTOM = -16;

export function buildPlatforms(scene, solids, th, DEPTH) {
  const shade = (hex, k) => new THREE.Color(hex).multiplyScalar(k).getHex();
  const matDirt = new THREE.MeshStandardMaterial({ color: th.dirt, roughness: 0.9, vertexColors: true });
  const matStrata = new THREE.MeshStandardMaterial({ color: shade(th.dirt, 0.82), roughness: 0.95 });
  const matUnder = new THREE.MeshStandardMaterial({ color: th.under, roughness: 1, emissive: th.underGlow || 0 });
  const matGrass = new THREE.MeshStandardMaterial({ color: th.grass, roughness: 0.7 });
  const matDrip = new THREE.MeshStandardMaterial({ color: th.drip, roughness: 0.6, emissive: th.dripGlow || 0 });
  const matPebble = new THREE.MeshStandardMaterial({ color: th.under, roughness: 0.9 });
  const WIN_WARM = new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffb84a, emissiveIntensity: 0.85 });
  const WIN_FRAME = new THREE.MeshStandardMaterial({ color: 0x1e1c40, roughness: 0.5, metalness: 0.3 });
  const matPilaster = new THREE.MeshStandardMaterial({ color: shade(th.dirt, 1.25), roughness: 0.75 });
  const matCornice = new THREE.MeshStandardMaterial({ color: shade(th.dirt, 1.45), roughness: 0.6 });
  const NEON_P = new THREE.MeshBasicMaterial({ color: 0xff6ae6 }), NEON_C = new THREE.MeshBasicMaterial({ color: 0x6af4ff });
  const matGilt = new THREE.MeshStandardMaterial({ color: 0xc89a3a, metalness: 0.55, roughness: 0.35, emissive: 0x3a2400 });
  const matPanel = new THREE.MeshStandardMaterial({ color: shade(th.dirt, 1.18), roughness: 0.7 }), matPanelIn = new THREE.MeshStandardMaterial({ color: shade(th.dirt, 0.85), roughness: 0.8 });
  const WIN_PINK = new THREE.MeshStandardMaterial({ color: 0xff8ae6, emissive: 0xff4ad8, emissiveIntensity: 0.9 });
  const WIN_CYAN = new THREE.MeshStandardMaterial({ color: 0x8af6ff, emissive: 0x3ad8ff, emissiveIntensity: 0.8 });
  const WIN_DARK = new THREE.MeshStandardMaterial({ color: 0x1a1a44, roughness: 0.3, metalness: 0.4 });

  function block(s, d, z, opts = {}) {
    const g = new THREE.Group();
    const top = s.h, bottom = opts.deep ? GROUND_BOTTOM - s.y : 0, H = top - bottom;
    const bodyGeo = roundBox(s.w, H, d, 0.3);
    { // painted depth: full colour under the lip, darkening and cooling toward the bottom; a warm rim just under the cap
      const p = bodyGeo.attributes.position, c = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) { const dy = H - p.getY(i), k = Math.max(0.5, 1 - dy * 0.09), rim = dy < 0.5 ? 0.08 * (1 - dy / 0.5) : 0; c.set([k + rim, k + rim * 0.8, k * 1.04 + rim * 0.5], i * 3); }
      bodyGeo.setAttribute('color', new THREE.BufferAttribute(c, 3));
    }
    const body = new THREE.Mesh(bodyGeo, matDirt);
    body.position.y = bottom; body.castShadow = body.receiveShadow = true; g.add(body);
    const capH = Math.min(0.55, s.h * 0.45);
    const cap = new THREE.Mesh(roundBox(s.w + 0.24, capH, d + 0.24, 0.22), matGrass);
    cap.position.set(-0.12, top - capH + 0.05, 0); cap.castShadow = cap.receiveShadow = true; g.add(cap);

    // one continuous overhanging lip whose lower edge scallops into soft drips (front + both ends)
    const yb = top - capH + 0.12, long = th.dripGlow ? 0.9 : 0.5;
    const trimmed = th.key === 'city' || th.key === 'haunt';
    if (trimmed && opts.front !== false && H > capH + 0.5) {
      // cornice tucked right under the roof (narrower than the cap, so it never pokes out at the ends)
      const cor = new THREE.Mesh(roundBox(s.w + 0.08, 0.24, 0.3, 0.06), th.key === 'city' ? matCornice : matGilt);
      cor.position.set(-0.04, top - capH - 0.17, d / 2 - 0.07); cor.castShadow = true; g.add(cor);
      // neon line set into the wall just under it, kept inside the rounded corners
      const strip = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.4, s.w - 0.7), 0.07, 0.05), th.key === 'city' ? (hash(s.x, s.w, 1.7) < 0.5 ? NEON_P : NEON_C) : matGilt);
      if (H > capH + 0.75) { strip.position.set(s.w / 2, top - capH - 0.33, d / 2 + 0.005); g.add(strip); }
    }
    if (opts.front !== false && !trimmed) {
      const m = new THREE.Mesh(dripSkirt(s.w + 0.24, long), matDrip);
      m.position.set(-0.12, yb, d / 2 + 0.07); m.castShadow = true; g.add(m);
    }
    if (opts.sides !== false && opts.deep && !trimmed) for (const [ex, ry] of [[-0.13, -Math.PI / 2], [s.w + 0.13, Math.PI / 2]]) {
      const m = new THREE.Mesh(dripSkirt(d + 0.24, long), matDrip);
      m.rotation.y = ry; m.position.set(ex, yb, ry < 0 ? -(d + 0.24) / 2 : (d + 0.24) / 2); g.add(m);
    }

    // city: the front face is a building facade: pilasters between bays, framed windows with mullions, floor ledges
    if (th.key === 'city' && opts.front !== false && H > 1.4 && s.w >= 2) {
      const frames = [], panes = [[], [], [], []], bars = [], ledges = [], pil = [];
      const bays = Math.max(1, Math.round(s.w / 3.4)), bw = s.w / bays;
      for (let i = 0; i <= bays; i++) pil.push([V(Math.min(s.w - 0.15, Math.max(0.15, i * bw)), (top - capH + bottom) / 2, d / 2 + 0.06), V(0.3, top - capH - bottom, 0.14)]);
      for (let y = top - capH - 1.25, row = 0; y > bottom + 0.6 && row < 6; y -= 1.5, row++) {
        ledges.push([V(s.w / 2, y - 0.62, d / 2 + 0.05), V(s.w, 0.1, 0.12)]);
        for (let i = 0; i < bays; i++) for (let j = 0; j < 2; j++) {
          const x = i * bw + bw * (j ? 0.7 : 0.3); if (x < 0.5 || x > s.w - 0.5) continue;
          const k = brnd(), t = k < 0.3 ? 0 : k < 0.5 ? 1 : k < 0.62 ? 2 : 3;
          frames.push([V(x, y, d / 2 + 0.02), V(0.78, 0.95, 0.06)]);
          panes[t].push([V(x, y, d / 2 + 0.06), V(0.6, 0.78, 0.04)]);
          bars.push([V(x, y, d / 2 + 0.085), V(0.05, 0.78, 0.03)], [V(x, y + 0.05, d / 2 + 0.085), V(0.6, 0.04, 0.03)]);
        }
      }
      const add = (m, l) => { if (l.length) g.add(instanced(m, l, unitBox)); };
      add(WIN_FRAME, frames); [WIN_WARM, WIN_PINK, WIN_CYAN, WIN_DARK].forEach((m, i) => add(m, panes[i])); add(WIN_FRAME, bars); add(matPilaster, pil); add(matPilaster, ledges);
    } else if (th.key === 'haunt' && opts.front !== false && H > 1.4 && s.w >= 2) {
      // haunted hall: raised wainscot panels with a gilded rail
      const pan = [], inner = [], rail = [];
      const n = Math.max(1, Math.round(s.w / 1.6)), pw = s.w / n;
      for (let y = top - capH - 0.95, row = 0; y > bottom + 0.5 && row < 4; y -= 1.4, row++) {
        rail.push([V(s.w / 2, y + 0.62, d / 2 + 0.04), V(s.w, 0.07, 0.08)]);
        for (let i = 0; i < n; i++) { pan.push([V((i + 0.5) * pw, y, d / 2 + 0.03), V(pw - 0.25, 1.0, 0.06)]); inner.push([V((i + 0.5) * pw, y, d / 2 + 0.07), V(pw - 0.55, 0.7, 0.04)]); }
      }
      if (pan.length) { g.add(instanced(matPanel, pan, unitBox)); g.add(instanced(matPanelIn, inner, unitBox)); g.add(instanced(matGilt, rail, unitBox)); }
    } else
    // wavy strata bands across the front face (and pebbles between them)
    if (opts.front !== false && H > 1.4 && s.w >= 3) {
      const bands = [], peb = [];
      for (let y = top - capH - 0.9; y > Math.max(bottom + 0.4, -9 - s.y); /* the camera never sees deeper */ y -= 1.3 + brnd() * 0.4) {
        const ph = brnd() * 6;
        for (let x = 0.55; x < s.w - 0.5; x += 0.4) {
          bands.push([V(x, y + Math.sin(x * 1.3 + ph) * 0.12, d / 2 - 0.02), V(0.3, 0.07, 0.05)]);
        }
        if (brnd() < 0.8) {
          const r = 0.09 + brnd() * 0.07;
          peb.push([V(0.4 + brnd() * (s.w - 0.8), y + 0.5, d / 2 + 0.01), V(r * 1.3, r, r * 0.4)]);
        }
      }
      if (bands.length) g.add(instanced(matStrata, bands, dash));
      if (peb.length) g.add(instanced(matPebble, peb));
    }

    // smooth rocky underside for floating pieces
    if (opts.under) {
      // shallow rounded bowl (lower hemisphere), not a deep spike
      const hh = Math.min(1.1, 0.45 + s.w * 0.1);
      const ug = new THREE.SphereGeometry(1, 18, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
      ug.translate(0, 0.5, 0);
      const p = ug.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), zz = p.getZ(i);
        if (y > 0.45 || y < -0.45) continue;
        const n = hash(x, y, zz);
        p.setXYZ(i, x * (0.9 + n * 0.18), y + (n - 0.5) * 0.08, zz * (0.9 + n * 0.18));
      }
      ug.computeVertexNormals();
      const u = new THREE.Mesh(ug, matUnder);
      // rim tucked inside the block's rounded bottom so it never pokes out past the sides
      u.scale.set(Math.max(0.3, s.w / 2 - 0.35), hh, d / 2 - 0.35); u.position.set(s.w / 2, -hh / 2 + 0.12, 0);
      u.castShadow = true; g.add(u);
    }
    g.position.set(s.x, s.y, z); scene.add(g); return g;
  }

  // stone platforms: painted masonry texture (irregular cut stones, mortar, speckle) on every face,
  // UVs scaled per face so the stones stay the same size on any block; mossy tufts on top
  const canvasTex = (draw, size = 256) => {
    const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
  };
  let ss = 99; const sr = () => (ss = (ss * 16807) % 2147483647) / 2147483647;
  // masonry: irregular cut stones in slightly varied greys, mortar lines, a lit top edge and a
  // shaded bottom edge per stone, a little speckle
  const stoneTex = (base, light) => canvasTex((x, S) => {
    x.fillStyle = '#4e4c58'; x.fillRect(0, 0, S, S);
    const rows = 4, rh = S / rows;
    for (let r = 0; r < rows; r++) {
      let cx = r % 2 ? -rh * 0.6 : 0;
      while (cx < S) {
        const w = rh * (1 + sr() * 0.9), col = `hsl(${245 + sr() * 15},${6 + sr() * 6}%,${base + sr() * 10}%)`;
        for (const dx of [0, S, -S]) {
          x.fillStyle = col; x.beginPath(); x.roundRect(cx + dx + 3, r * rh + 3, w - 6, rh - 6, 7); x.fill();
          x.fillStyle = `rgba(255,255,255,${0.2 * light})`; x.beginPath(); x.roundRect(cx + dx + 6, r * rh + 5, w - 12, 6, 3); x.fill();
          x.fillStyle = 'rgba(0,0,0,0.16)'; x.fillRect(cx + dx + 6, r * rh + rh - 9, w - 12, 4);
        }
        cx += w;
      }
    }
  });  const mossTex = canvasTex((x, S) => {
    x.fillStyle = '#4f9a32'; x.fillRect(0, 0, S, S);
    for (let i = 0; i < 1400; i++) {
      const l = 25 + sr() * 30; x.fillStyle = `hsl(${95 + sr() * 25},55%,${l}%)`;
      x.beginPath(); x.arc(sr() * S, sr() * S, 1 + sr() * 3.5, 0, 7); x.fill();
    }
  }, 128);
  const sideTex = stoneTex(52, 1), topTex = stoneTex(62, 1.4);
  const matStone = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.85 });
  const matStoneTop = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.75 });
  const matMoss = new THREE.MeshStandardMaterial({ map: mossTex, roughness: 0.9 });
  // box spanning 0..w, 0..h, centred in z, with UVs in world units / tile
  function texBox(w, h, d, tile) {
    const geo = new THREE.BoxGeometry(w, h, d); geo.translate(w / 2, h / 2, 0);
    const uv = geo.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / tile, uv.getY(k) * dims[f][1] / tile); }
    return geo;
  }
  function stoneBlock(s, d) {
    const g = new THREE.Group();
    const bottom = s.y <= -1.9 ? GROUND_BOTTOM - s.y : 0, H = s.h - bottom;
    const body = new THREE.Mesh(texBox(s.w, H - 0.25, d, 2.4), matStone);
    body.position.y = bottom; body.castShadow = body.receiveShadow = true; g.add(body);
    const cap = new THREE.Mesh(texBox(s.w + 0.14, 0.3, d + 0.14, 2.4), matStoneTop);
    cap.position.set(-0.07, s.h - 0.3, 0); cap.castShadow = cap.receiveShadow = true; g.add(cap);
    // moss: soft textured mounds along the top and a few hanging over the front lip
    const moss = [];
    if (th.key !== 'cave' && th.key !== 'haunt') for (let i = 0; i < Math.max(1, Math.round(s.w / 1.6)); i++) if (brnd() < 0.7) {
      const r = 0.16 + brnd() * 0.14, front = brnd() < 0.4;
      moss.push(front ? [V(0.3 + brnd() * (s.w - 0.6), s.h - 0.05, d / 2 + 0.05), V(r * 1.8, r * 0.7, r * 0.5)]
                      : [V(0.3 + brnd() * (s.w - 0.6), s.h + 0.02, (brnd() - 0.5) * (d - 0.6)), V(r * 1.8, r * 0.55, r * 1.2)]);
    }
    if (moss.length) {
      const im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6), matMoss, moss.length), m = new THREE.Matrix4();
      moss.forEach(([p, sc], i) => im.setMatrixAt(i, m.compose(p, new THREE.Quaternion(), sc))); im.castShadow = true; g.add(im);
    }
    g.position.set(s.x, s.y, 0); scene.add(g); return g;
  }
  // jump pad: bolted steel base, a real coiled spring, and a squashy red cushion with a white rim
  // and yellow up-chevrons; the cushion group bobs when you bounce (userData.pad)
  function springPad(s) {
    const g = new THREE.Group(), R = s.w * 0.5;
    const steel = new THREE.MeshStandardMaterial({ color: 0x5a6070, metalness: 0.5, roughness: 0.35 });
    const chrome = new THREE.MeshStandardMaterial({ color: 0xd8dce6, metalness: 0.8, roughness: 0.25 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.92, R, 0.16, 24), steel); base.position.y = 0.08; g.add(base);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R * 0.92, 0.04, 8, 28), chrome); rim.rotation.x = Math.PI / 2; rim.position.y = 0.16; g.add(rim);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), chrome); bolt.position.set(Math.cos(a) * R * 0.75, 0.17, Math.sin(a) * R * 0.75); g.add(bolt); }
    const helix = new (class extends THREE.Curve { getPoint(u) { const a = u * Math.PI * 2 * 3.5; return new THREE.Vector3(Math.cos(a) * R * 0.5, 0.16 + u * 0.2, Math.sin(a) * R * 0.5); } })();
    g.add(new THREE.Mesh(new THREE.TubeGeometry(helix, 80, 0.035, 6), chrome));
    const pad = new THREE.Group(); pad.position.y = 0.38;
    const cushion = new THREE.Mesh(new THREE.SphereGeometry(R, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xff3f5e, roughness: 0.35 }));
    cushion.scale.y = 0.3; pad.add(cushion);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.06, 28), new THREE.MeshStandardMaterial({ color: 0xc82a48, roughness: 0.5 })); plate.position.y = -0.02; pad.add(plate);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R * 0.98, 0.05, 8, 28), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.02; pad.add(ring);
    const chevMat = new THREE.MeshStandardMaterial({ color: 0xffd84a, emissive: 0x806000, emissiveIntensity: 0.5, roughness: 0.4 });
    for (let k = 0; k < 2; k++) { // two up-chevrons on the front of the cushion
      for (const sd of [-1, 1]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(R * 0.4, 0.05, 0.05), chevMat);
        bar.position.set(sd * R * 0.16, 0.06 + k * 0.05, R * (0.62 - k * 0.22)); bar.rotation.y = sd * 0.6; bar.rotation.x = -0.6; pad.add(bar);
      }
    }
    g.add(pad); g.userData.pad = pad;
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    g.position.set(s.x + s.w / 2, s.y, 0); scene.add(g); return g;
  }

  // ---- extra platform materials, mixed per world so a level is never one terrain
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });
  const woodCols = [0xb87a44, 0xa86a38, 0xc4884e].map(c => M(c, { roughness: 0.8 })), beamM = M(0x7a4a26), nailM = M(0x3a3438, { metalness: 0.5 });
  function woodPlat(s, d) { // plank deck on two cross beams
    const g = new THREE.Group(), n = Math.max(1, Math.round(s.w / 0.55)), pw = s.w / n;
    for (let i = 0; i < n; i++) {
      const p = new THREE.Mesh(roundBox(pw - 0.05, Math.min(0.32, s.h), d, 0.05), woodCols[Math.floor(brnd() * 3)]);
      p.position.set(i * pw + 0.025, s.h - Math.min(0.32, s.h) + (brnd() - 0.5) * 0.03, 0); g.add(p);
      for (const zz of [-d / 2 + 0.3, d / 2 - 0.3]) { const nl = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), nailM); nl.position.set(i * pw + pw / 2, s.h + 0.005, zz); g.add(nl); }
    }
    for (const bx of [0.35, s.w - 0.6]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.3, d + 0.2), beamM); b.position.set(bx + 0.12, s.h - 0.45, 0); g.add(b); }
    return g;
  }
  const barkM = M(0x6a4428, { roughness: 0.95 }), ringM = M(0xe0b880, { roughness: 0.8 });
  // log: grooved bark wrapping a slightly knobbly trunk, ringed end grain, a branch stub
  const ctex = (W, H, draw, wrap) => { const c = document.createElement('canvas'); c.width = W; c.height = H; draw(c.getContext('2d'), W, H); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const barkTex = ctex(128, 256, (g, W, H) => { // flat cartoon bark: soft bands and a couple of simple knots
    g.fillStyle = '#8a5630'; g.fillRect(0, 0, W, H);
    const bands = [[0, 22, '#7a4a28'], [34, 14, '#9a6438'], [58, 26, '#7a4a28'], [96, 12, '#9a6438']];
    for (const [x0, w, c] of bands) { g.fillStyle = c; g.beginPath(); g.roundRect(x0, -10, w, H + 20, w / 2); g.fill(); }
    for (const [kx, ky] of [[44, 70], [100, 190]]) {
      g.fillStyle = '#6a3e20'; g.beginPath(); g.ellipse(kx, ky, 7, 11, 0, 0, 7); g.fill();
      g.fillStyle = '#a87448'; g.beginPath(); g.ellipse(kx - 1, ky - 3, 3, 4, 0, 0, 7); g.fill();
    }
  }, true);
  const ringTex = ctex(128, 128, (g, W) => { // flat end grain: even rings, bark rim
    g.fillStyle = '#f0c890'; g.fillRect(0, 0, W, W);
    g.strokeStyle = '#d8a468'; g.lineWidth = 3; for (let k = 12; k < 54; k += 10) { g.beginPath(); g.arc(64, 64, k, 0, 7); g.stroke(); }
    g.fillStyle = '#d8a468'; g.beginPath(); g.arc(64, 64, 4, 0, 7); g.fill();
    g.strokeStyle = '#6a3e20'; g.lineWidth = 10; g.beginPath(); g.arc(64, 64, 59, 0, 7); g.stroke();
  });
  const stubM = M(0x6a4428, { roughness: 0.95 });
  function logPlat(s, d) {
    const g = new THREE.Group(), r = Math.max(0.34, s.h * 0.75), cy = s.h - r;
    const tex = barkTex.clone(); tex.needsUpdate = true; tex.repeat.set(2, s.w / 1.6);
    const geo = new THREE.CylinderGeometry(r, r, s.w, 18, Math.max(2, Math.round(s.w * 2)), true);
    const p = geo.attributes.position; // knobbly: gentle bulges along the trunk, ends kept round for the caps
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i), z = p.getZ(i), edge = Math.abs(Math.abs(y) - s.w / 2) < 0.01; const k = edge ? 1 : 1 + Math.sin(y * 3.1 + Math.atan2(z, x) * 3) * 0.04 + Math.sin(y * 1.3) * 0.03; p.setX(i, x * k); p.setZ(i, z * k); }
    geo.computeVertexNormals();
    const log = new THREE.Mesh(geo, M(0xffffff, { map: tex, roughness: 0.95 })); log.rotation.z = Math.PI / 2; log.position.set(s.w / 2, cy, 0); g.add(log);
    for (const ex of [0, s.w]) {
      const c = new THREE.Mesh(new THREE.CircleGeometry(r, 18), M(0xffffff, { map: ringTex, roughness: 0.85 }));
      c.rotation.y = ex ? Math.PI / 2 : -Math.PI / 2; c.position.set(ex, cy, 0); g.add(c);
    }
    if (s.w > 2.2) { // broken branch stub on the back
      const bx = s.w * (0.3 + brnd() * 0.4);
      const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.45, 8), stubM); stub.position.set(bx, cy + r * 0.5, -r * 0.75); stub.rotation.x = -0.9; g.add(stub);
    }
    if (brnd() < 0.5) for (let i = 0; i < 2; i++) { // a couple of tiny shelf mushrooms on the front
      const sh = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), M(i ? 0xf0d8b0 : 0xe8a060)); sh.scale.set(1.3, 0.5, 1);
      sh.position.set(s.w * 0.2 + i * 0.16, cy - r * 0.1 - i * 0.12, r * 0.95); g.add(sh);
    }
    return g;
  }
  const cloudM = M(0xffffff, { roughness: 0.95, emissive: 0x8aa0c0, emissiveIntensity: 0.12 });
  function cloudPlat(s, d) { // puffy cloud: overlapping soft balls, flat-ish top
    const list = [];
    for (let x = 0.2; x < s.w; x += 0.45) for (const zz of [-d / 4, d / 4]) list.push([V(x, s.h - 0.25 + brnd() * 0.08, zz), V(0.42 + brnd() * 0.12, 0.32, 0.55)]);
    for (let x = 0.5; x < s.w - 0.3; x += 0.7) list.push([V(x, s.h - 0.55, 0), V(0.5, 0.35, 0.7)]);
    const g = new THREE.Group(); g.add(instanced(cloudM, list)); return g;
  }
  const crysM = (c) => M(c, { roughness: 0.15, metalness: 0.2, emissive: c, emissiveIntensity: 0.25, transparent: true, opacity: 0.9, flatShading: true });
  function crystalPlat(s, d, col) { // glassy slab with shards hanging underneath
    const g = new THREE.Group(), m = crysM(col);
    const slab = new THREE.Mesh(roundBox(s.w, Math.min(0.5, s.h + 0.2), d, 0.08), m); slab.position.y = s.h - Math.min(0.5, s.h + 0.2); g.add(slab);
    for (let x = 0.3; x < s.w - 0.2; x += 0.55) { const sh = new THREE.Mesh(new THREE.ConeGeometry(0.16 + brnd() * 0.1, 0.4 + brnd() * 0.6, 5), m); sh.rotation.x = Math.PI; sh.position.set(x, s.h - 0.6 - brnd() * 0.2, (brnd() - 0.5) * d * 0.5); g.add(sh); }
    return g;
  }
  const girderM = M(0xc8402a, { metalness: 0.45, roughness: 0.4 }), rivetM = M(0xe8e0d0, { metalness: 0.6, roughness: 0.3 });
  function girderPlat(s, d) { // steel I-beam with cross bracing and rivets
    const g = new THREE.Group(), H = Math.max(0.6, s.h);
    for (const yy of [s.h - 0.14, s.h - H + 0.02]) { const f = new THREE.Mesh(new THREE.BoxGeometry(s.w, 0.14, d * 0.7), girderM); f.position.set(s.w / 2, yy + 0.06, 0); g.add(f); }
    const n = Math.max(1, Math.round(s.w / 0.8));
    for (let i = 0; i < n; i++) { const br = new THREE.Mesh(new THREE.BoxGeometry(0.08, H * 1.25, 0.08), girderM); br.position.set((i + 0.5) * s.w / n, s.h - H / 2, d * 0.32); br.rotation.z = i % 2 ? 0.7 : -0.7; g.add(br); }
    for (let x = 0.2; x < s.w; x += 0.5) { const r = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 4), rivetM); r.position.set(x, s.h + 0.01, d * 0.3); g.add(r); }
    return g;
  }
  const candyTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#fff4fa'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#ff6ab0'; for (let i = -64; i < 64; i += 22) { x.beginPath(); x.moveTo(i, 64); x.lineTo(i + 11, 64); x.lineTo(i + 75, 0); x.lineTo(i + 64, 0); x.fill(); } const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  function candyPlat(s, d) { // peppermint-striped slab with an icing top
    const g = new THREE.Group(), tex = candyTex.clone(); tex.needsUpdate = true; tex.repeat.set(s.w / 1.2, 1);
    const b = new THREE.Mesh(roundBox(s.w, Math.max(0.45, s.h), d, 0.15), M(0xffffff, { map: tex, roughness: 0.35 })); b.position.y = s.h - Math.max(0.45, s.h); g.add(b);
    const ic = new THREE.Mesh(roundBox(s.w + 0.1, 0.16, d + 0.1, 0.07), M(0xffffff, { roughness: 0.3 })); ic.position.set(-0.05, s.h - 0.1, 0); g.add(ic);
    return g;
  }
  // which materials each world mixes in for floating pads and moving platforms
  const MIX = { meadow: ['grass', 'wood', 'log'], autumn: ['log', 'wood', 'grass'], desert: ['wood', 'stone', 'girder'], beach: ['wood', 'log', 'grass'],
    swamp: ['log', 'wood', 'grass'], snow: ['crystal', 'wood', 'stone'], candy: ['candy', 'cloud', 'grass'], night: ['crystal', 'wood', 'stone'],
    clouds: ['cloud', 'grass', 'wood'], lava: ['girder', 'stone', 'crystal'], blossom: ['wood', 'grass', 'cloud'], void: ['crystal', 'girder', 'stone'],
    reef: ['stone', 'crystal', 'wood'], grave: ['wood', 'stone', 'crystal'], ruins: ['stone', 'cloud', 'grass'],
    city: ['girder', 'crystal', 'stone'], cave: ['crystal', 'stone', 'log'], haunt: ['wood', 'stone', 'crystal'],
    mush: ['grass', 'log', 'wood'], mist: ['log', 'crystal', 'stone'] };
  const mix = MIX[th.key] || ['grass', 'wood', 'stone'];
  const CRYS = { snow: 0x9ae0ff, night: 0x8a7aff, lava: 0xff8a3a, void: 0xc070ff, reef: 0x5af0d0, grave: 0x7affb0, city: 0xff5ad8, cave: 0x5ad8ff, haunt: 0xb070ff };
  function styled(s, d) {
    const k = mix[Math.floor(hash(s.x * 0.37, s.y * 1.7, s.w) * mix.length) % mix.length];
    if (k === 'grass') return null;
    if (k === 'stone') return stoneBlock(s, d);
    const g = { wood: woodPlat, log: s.w <= 3.4 && s.h <= 0.8 ? logPlat : woodPlat, cloud: cloudPlat, crystal: (a, b) => crystalPlat(a, b, CRYS[th.key] || 0x9ae0ff), girder: girderPlat, candy: candyPlat }[k](s, d);
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    g.position.set(s.x, s.y, 0); scene.add(g); return g;
  }
  const isGround = s => !s.oneWay && !s.moving && !s.spring && s.y <= -1.9;
  for (const s of solids) {
    if (s.hidden || s.custom) continue;
    if (s.spring) { s.mesh = springPad(s); continue; }
    if (s.stone && th.key !== 'city') { s.mesh = stoneBlock(s, s.y <= -1.9 ? DEPTH : 2.4); continue; }
    const d = s.oneWay ? 2.2 : s.moving ? 2.4 : DEPTH;
    // floating pads and movers mix materials; some raised ground pillars become stone columns
    if ((s.oneWay || s.moving) && !s.crumble && !s.blink && !s.spring) {
      const m = styled(s, d);
      if (m) { s.mesh = m; continue; }
    }
    if (!s.oneWay && !s.moving && s.y <= -1.9 && !th.allStone && th.key !== 'city' && ((s.h > 3 && s.w < 4.5 && hash(s.x, s.h, 3.1) < 0.45) || (s.h > 6 && s.w < 14 && hash(s.x, s.w, 7.3) < 0.5))) { s.mesh = stoneBlock(s, DEPTH); continue; }
    const supported = solids.some(t => t !== s && !t.hidden && Math.abs(t.y + t.h - s.y) < 0.01 && t.x < s.x + s.w && t.x + t.w > s.x);
    s.mesh = block(s, d, 0, { deep: isGround(s), under: !isGround(s) && !supported && s.h <= 3 });
  }

  // back terraces: deep earth behind each ground section, a step lower, so trees have a home
  const terraces = [];
  const TD = 9, tz = -DEPTH / 2 - TD / 2 + 0.15; // front edge tucked under the playfield's grass lip: no seam
  for (const s of solids) {
    if (s.hidden || s.custom || !isGround(s) || s.w < 4) continue;
    // flush with the playfield (a hair lower to avoid z-fighting) so the ground reads as one deep slab
    const t = { x: s.x, y: s.y - 0.04, w: s.w, h: s.h };
    block(t, TD, tz, { deep: true, front: false, sides: false });
    terraces.push({ x: t.x, w: t.w, top: t.y + t.h, z0: tz - TD / 2, z1: tz + TD / 2 });
  }
  return terraces;
}
