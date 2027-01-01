// Draw-call and light budget helpers: iPads choke on hundreds of tiny meshes and a dozen point lights per pixel.
const THREE = window.THREE;
const shared = new Map();
const white = new THREE.Color(1, 1, 1);

// plain coloured materials that only differ in colour become one vertex-coloured material
function flat(m) {
  if (!/^Mesh(Standard|Basic)Material$/.test(m.type) || m.map || m.transparent) return null;
  const key = [m.type, m.roughness, m.metalness, m.emissive?.getHex(), m.emissiveIntensity, m.side, m.flatShading, m.fog].join();
  if (!shared.has(key)) { const c = m.clone(); c.color.set(0xffffff); c.vertexColors = true; shared.set(key, c); }
  return shared.get(key);
}

// merge every mesh under `root` that shares a look into one mesh; `keep` subtrees (animated parts) stay as they are.
// Before main.js has converted the material colours to linear (everything built at load), `linear` is false.
export function bake(root, keep = [], linear = false) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), groups = new Map(), gone = [];
  (function walk(o) {
    if (keep.includes(o)) return;
    if (o !== root && o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && o.visible && !o.children.length) {
      const f = flat(o.material), mat = f || o.material, k = [mat.uuid, o.castShadow, o.receiveShadow, o.renderOrder].join();
      if (!groups.has(k)) groups.set(k, { mat, f, src: o, list: [] });
      groups.get(k).list.push(o); gone.push(o); return;
    }
    o.children.forEach(walk);
  })(root);
  if (groups.size === gone.length) return root; // nothing shares a look: leave it alone
  const v = new THREE.Vector3(), nm = new THREE.Matrix3(), mx = new THREE.Matrix4();
  for (const { mat, f, src, list } of groups.values()) {
    const P = [], N = [], U = [], C = [], I = [];
    for (const o of list) {
      const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = o.material.vertexColors && g.attributes.color, base = P.length / 3;
      mx.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(mx);
      const col = !f ? white : linear ? o.material.color : o.material.color.clone().convertSRGBToLinear();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(mx); P.push(v.x, v.y, v.z);
        if (n) v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); else v.set(0, 1, 0);
        N.push(v.x, v.y, v.z); U.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0);
        C.push(col.r * (c ? c.getX(i) : 1), col.g * (c ? c.getY(i) : 1), col.b * (c ? c.getZ(i) : 1));
      }
      const cnt = g.index ? g.index.count : p.count, at = i => base + (g.index ? g.index.getX(i) : i), flip = mx.determinant() < 0;
      for (let i = 0; i < cnt; i += 3) I.push(at(i), at(i + (flip ? 2 : 1)), at(i + (flip ? 1 : 2)));
    }
    const geo = new THREE.BufferGeometry(), F = (a, s) => new THREE.Float32BufferAttribute(a, s);
    geo.setAttribute('position', F(P, 3)); geo.setAttribute('normal', F(N, 3));
    if (mat.map) geo.setAttribute('uv', F(U, 2));
    if (mat.vertexColors) geo.setAttribute('color', F(C, 3));
    geo.setIndex(I);
    const m = new THREE.Mesh(geo, mat); m.castShadow = src.castShadow; m.receiveShadow = src.receiveShadow; m.renderOrder = src.renderOrder;
    root.add(m);
  }
  gone.forEach(o => o.parent.remove(o));
  return root;
}

// Every standard material pays for every point light in the scene, and a changed light count recompiles them all
// (a hitch when a coin with a light is taken). So the level's lights only mark spots, and three real ones visit the nearest.
export function poolLights(scene, n = 3) {
  const spots = [], v = new THREE.Vector3();
  scene.updateMatrixWorld(true);
  scene.traverse(l => { if (l.isPointLight && !l.userData.live) { l.getWorldPosition(v); l.visible = false; spots.push({ l, x: v.x, y: v.y, z: v.z }); } });
  const pool = Array.from({ length: Math.min(n, spots.length) }, () => { const l = new THREE.PointLight(0xffffff, 0, 5); scene.add(l); return l; });
  const up = o => { for (o = o.parent; o; o = o.parent) if (!o.visible) return false; return true; };
  return camX => {
    spots.forEach(s => { s.d = Math.abs(s.x - camX) + (s.l.intensity > 0 ? 0 : 1e3); });
    spots.sort((a, b) => a.d - b.d);
    pool.forEach((l, i) => {
      const s = spots[i];
      l.position.set(s.x, s.y, s.z); l.color.copy(s.l.color); l.distance = s.l.distance;
      l.intensity = up(s.l) ? s.l.intensity * THREE.MathUtils.clamp((20 - s.d) / 4, 0, 1) : 0; // fades in at the screen edge, never pops
    });
  };
}
