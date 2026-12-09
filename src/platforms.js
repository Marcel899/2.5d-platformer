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
const sph = new THREE.SphereGeometry(1, 12, 8);
function instanced(mat, list) {
  const im = new THREE.InstancedMesh(sph, mat, list.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion();
  list.forEach(([p, s], i) => im.setMatrixAt(i, m.compose(p, q, s)));
  im.receiveShadow = true; return im;
}

export const GROUND_BOTTOM = -16;

export function buildPlatforms(scene, solids, th, DEPTH) {
  const shade = (hex, k) => new THREE.Color(hex).multiplyScalar(k).getHex();
  // cartoon earth: soft clods with lit tops, outlined pebbles, root squiggles and tiny speckle;
  // greyscale so the theme colour tints it, tiled in world units (extrude UVs are in units)
  const dirtTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    let q = 5; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
    x.fillStyle = '#e6e6e6'; x.fillRect(0, 0, 256, 256);
    const wrap = fn => { for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) fn(dx, dy); };
    for (let i = 0; i < 26; i++) { // big soft clods: darker bottom, lighter top
      const px = r() * 256, py = r() * 256, rx = 18 + r() * 26, ry = 10 + r() * 14;
      wrap((dx, dy) => {
        const g = x.createLinearGradient(0, py + dy - ry, 0, py + dy + ry);
        g.addColorStop(0, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0.16)');
        x.fillStyle = g; x.beginPath(); x.ellipse(px + dx, py + dy, rx, ry, 0, 0, 7); x.fill();
      });
    }
    for (let i = 0; i < 22; i++) { // outlined pebbles with a highlight
      const px = r() * 256, py = r() * 256, pr = 3 + r() * 6;
      wrap((dx, dy) => {
        x.fillStyle = 'rgba(70,60,60,0.45)'; x.beginPath(); x.ellipse(px + dx, py + dy + 1.5, pr * 1.3 + 1.5, pr + 1.5, 0, 0, 7); x.fill();
        x.fillStyle = '#d4d0cc'; x.beginPath(); x.ellipse(px + dx, py + dy, pr * 1.3, pr, 0, 0, 7); x.fill();
        x.fillStyle = 'rgba(255,255,255,0.8)'; x.beginPath(); x.ellipse(px + dx - pr * 0.4, py + dy - pr * 0.4, pr * 0.4, pr * 0.25, 0, 0, 7); x.fill();
      });
    }
    x.strokeStyle = 'rgba(60,40,30,0.3)'; x.lineWidth = 2; x.lineCap = 'round';
    for (let i = 0; i < 7; i++) { // little roots
      const px = r() * 256, py = r() * 256;
      wrap((dx, dy) => { x.beginPath(); x.moveTo(px + dx, py + dy); x.bezierCurveTo(px + dx + 8, py + dy + 10, px + dx - 6, py + dy + 16, px + dx + 4, py + dy + 24); x.stroke(); });
    }
    for (let i = 0; i < 500; i++) { x.fillStyle = r() < 0.6 ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.25)'; x.fillRect(r() * 256, r() * 256, 2, 2); }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1 / 4, 1 / 4); t.anisotropy = 4; return t;
  })();
  const matDirt = new THREE.MeshStandardMaterial({ color: th.dirt, map: dirtTex, roughness: 0.9 });
  matDirt.color.convertSRGBToLinear(); // the global sRGB pass skips textured materials
  const matStrata = new THREE.MeshStandardMaterial({ color: shade(th.dirt, 0.82), roughness: 0.95 });
  const matUnder = new THREE.MeshStandardMaterial({ color: th.under, roughness: 1, emissive: th.underGlow || 0 });
  const matGrass = new THREE.MeshStandardMaterial({ color: th.grass, roughness: 0.7 });
  const matDrip = new THREE.MeshStandardMaterial({ color: th.drip, roughness: 0.6, emissive: th.dripGlow || 0 });
  const matPebble = new THREE.MeshStandardMaterial({ color: th.under, roughness: 0.9 });

  function block(s, d, z, opts = {}) {
    const g = new THREE.Group();
    const top = s.h, bottom = opts.deep ? GROUND_BOTTOM - s.y : 0, H = top - bottom;
    const body = new THREE.Mesh(roundBox(s.w, H, d, 0.3), matDirt);
    body.position.y = bottom; body.castShadow = body.receiveShadow = true; g.add(body);
    const capH = Math.min(0.55, s.h * 0.45);
    const cap = new THREE.Mesh(roundBox(s.w + 0.24, capH, d + 0.24, 0.22), matGrass);
    cap.position.set(-0.12, top - capH + 0.05, 0); cap.castShadow = cap.receiveShadow = true; g.add(cap);

    // one continuous overhanging lip whose lower edge scallops into soft drips (front + both ends)
    const yb = top - capH + 0.12, long = th.dripGlow ? 0.9 : 0.5;
    if (opts.front !== false) {
      const m = new THREE.Mesh(dripSkirt(s.w + 0.24, long), matDrip);
      m.position.set(-0.12, yb, d / 2 + 0.07); m.castShadow = true; g.add(m);
    }
    if (opts.sides !== false && opts.deep) for (const [ex, ry] of [[-0.13, -Math.PI / 2], [s.w + 0.13, Math.PI / 2]]) {
      const m = new THREE.Mesh(dripSkirt(d + 0.24, long), matDrip);
      m.rotation.y = ry; m.position.set(ex, yb, ry < 0 ? -(d + 0.24) / 2 : (d + 0.24) / 2); g.add(m);
    }

    // wavy strata bands across the front face (and pebbles between them)
    if (opts.front !== false && H > 1.4 && s.w >= 3) {
      const bands = [], peb = [];
      for (let y = top - capH - 0.9; y > bottom + 0.4; y -= 1.3 + brnd() * 0.4) {
        const ph = brnd() * 6;
        for (let x = 0.55; x < s.w - 0.5; x += 0.4) {
          bands.push([V(x, y + Math.sin(x * 1.3 + ph) * 0.12, d / 2 - 0.02), V(0.3, 0.07, 0.05)]);
        }
        if (brnd() < 0.8) {
          const r = 0.09 + brnd() * 0.07;
          peb.push([V(0.4 + brnd() * (s.w - 0.8), y + 0.5, d / 2 + 0.01), V(r * 1.3, r, r * 0.4)]);
        }
      }
      if (bands.length) g.add(instanced(matStrata, bands));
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
  // cartoon masonry: chunky rounded stones with bold dark outlines, a flat fill, one big highlight
  // along the top edge and a shadow lip along the bottom; mortar is a deep cool grey
  const stoneTex = (base, light) => canvasTex((x, S) => {
    x.fillStyle = '#3e3a4c'; x.fillRect(0, 0, S, S);
    const rows = 3, rh = S / rows;
    for (let r = 0; r < rows; r++) {
      let cx = r % 2 ? -rh * 0.7 : 0;
      while (cx < S) {
        const w = rh * (1.1 + sr() * 0.8), L = base + sr() * 8, hue = 240 + sr() * 25;
        for (const dx of [0, S, -S]) {
          const X = cx + dx + 5, Y = r * rh + 5, W = w - 10, H = rh - 10;
          x.fillStyle = `hsl(${hue},12%,${L}%)`; x.beginPath(); x.roundRect(X, Y, W, H, 14); x.fill();
          x.fillStyle = `hsl(${hue},14%,${L - 12}%)`; x.beginPath(); x.roundRect(X, Y + H * 0.62, W, H * 0.38, [0, 0, 14, 14]); x.fill(); // shadow lip
          x.fillStyle = `rgba(255,255,255,${0.35 * light})`; x.beginPath(); x.roundRect(X + 8, Y + 6, W * 0.55, 7, 4); x.fill(); // highlight
          x.fillStyle = `rgba(255,255,255,${0.3 * light})`; x.beginPath(); x.arc(X + W * 0.55 + 16, Y + 9.5, 3.5, 0, 7); x.fill();
          x.strokeStyle = '#2a2636'; x.lineWidth = 4; x.beginPath(); x.roundRect(X, Y, W, H, 14); x.stroke(); // bold outline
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
  const sideTex = stoneTex(60, 1), topTex = stoneTex(70, 1.3);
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
    for (let i = 0; i < Math.max(1, Math.round(s.w / 1.6)); i++) if (brnd() < 0.7) {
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
  function springPad(s) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(s.w * 0.42, s.w * 0.5, 0.2, 20), new THREE.MeshStandardMaterial({ color: 0x5a5f6a, metalness: 0.4, roughness: 0.4 }));
    base.position.y = 0.1; g.add(base);
    const coil = new THREE.Mesh(new THREE.TorusGeometry(s.w * 0.3, 0.05, 8, 20), new THREE.MeshStandardMaterial({ color: 0xc8ccd6, metalness: 0.7, roughness: 0.3 }));
    coil.rotation.x = Math.PI / 2; coil.position.y = 0.27; g.add(coil);
    const pad = new THREE.Group(); pad.position.y = 0.38;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(s.w * 0.5, s.w * 0.5, 0.16, 24), new THREE.MeshStandardMaterial({ color: 0xff4f6e, roughness: 0.4 }));
    pad.add(top); g.add(pad); g.userData.pad = pad;
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    g.position.set(s.x + s.w / 2, s.y, 0); scene.add(g); return g;
  }

  const isGround = s => !s.oneWay && !s.moving && !s.spring && s.y <= -1.9;
  for (const s of solids) {
    if (s.hidden) continue;
    if (s.spring) { s.mesh = springPad(s); continue; }
    if (s.stone) { s.mesh = stoneBlock(s, s.y <= -1.9 ? DEPTH : 2.4); continue; }
    const d = s.oneWay ? 2.2 : s.moving ? 2.4 : DEPTH;
    const supported = solids.some(t => t !== s && !t.hidden && Math.abs(t.y + t.h - s.y) < 0.01 && t.x < s.x + s.w && t.x + t.w > s.x);
    s.mesh = block(s, d, 0, { deep: isGround(s), under: !isGround(s) && !supported && s.h <= 3 });
  }

  // back terraces: deep earth behind each ground section, a step lower, so trees have a home
  const terraces = [];
  const TD = 9, tz = -DEPTH / 2 - TD / 2 - 0.5;
  for (const s of solids) {
    if (s.hidden || !isGround(s) || s.w < 4) continue;
    // flush with the playfield (a hair lower to avoid z-fighting) so the ground reads as one deep slab
    const t = { x: s.x, y: s.y - 0.04, w: s.w, h: s.h };
    block(t, TD, tz, { deep: true, front: false, sides: false });
    terraces.push({ x: t.x, w: t.w, top: t.y + t.h, z0: tz - TD / 2, z1: tz + TD / 2 });
  }
  return terraces;
}
