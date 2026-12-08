import { Body, PlayerController } from './physics.js';
import { buildNature, buildCoins } from './nature.js';
import { createFX } from './fx.js';
import { createEnemies } from './enemies.js';
const THREE = window.THREE;

// ---------- level (x, y = bottom-left; w, h). Depth is purely visual.
const L = [
  [-10, -2, 30, 2], [24, -2, 14, 2], [42, -2, 22, 2], [70, -2, 40, 2],
  [-12, -2, 2, 20],                       // left boundary wall
  [6, 2, 4, 1, 'oneway'], [12, 4, 4, 1, 'oneway'], [18, 6.5, 5, 1],
  [28, 0, 2, 7], [34, 0, 2, 9],           // wall-jump chimney
  [36, 9, 6, 1],
  [48, 0, 3, 3], [54, 0, 3, 5],
  [104, 0, 2, 14], [98, 3, 2, 14],        // tall wall-jump shaft
  [100, 15, 8, 1],
];
const MOVERS = [ // x,y,w,h, axis, range, speed
  [64, 2, 4, 0.6, 'x', 4, 1.2],
  [80, 1, 3, 0.6, 'y', 4, 1.0],
  [88, 5, 3, 0.6, 'x', 3, 1.6],
];
const CHECKPOINTS = [[0, 0], [37, 10], [72, 0], [102, 16]];

const solids = L.map(([x, y, w, h, k]) => ({ x, y, w, h, oneWay: k === 'oneway' }));
const movers = MOVERS.map(([x, y, w, h, axis, range, speed]) => {
  const s = { x, y, w, h, oneWay: false, dx: 0, dy: 0, ox: x, oy: y, axis, range, speed };
  solids.push(s); return s;
});

// ---------- three.js scene
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x66d23e);
scene.fog = new THREE.Fog(0xa8dcf5, 30, 75);
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);

// painted sky backdrop: follows the camera with slight parallax, ignores fog/lights
const skyTex = new THREE.TextureLoader().load('assets/sky.webp');
skyTex.encoding = THREE.sRGBEncoding;
const sky = new THREE.Mesh(new THREE.PlaneGeometry(150, 50), new THREE.MeshBasicMaterial({ map: skyTex, fog: false, depthWrite: false }));
sky.renderOrder = -1; scene.add(sky);

// lighting: bright midday key, sky/grass bounce, cool front fill, soft shadows
scene.add(new THREE.HemisphereLight(0xbfe3ff, 0x5a8a2a, 0.75));
const sun = new THREE.DirectionalLight(0xfff1d6, 1.45);
sun.position.set(-8, 18, 12); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 16, bottom: -16, far: 70 });
const fill = new THREE.DirectionalLight(0xb6d4ff, 0.35);
fill.position.set(8, 4, 20);
scene.add(fill, fill.target);
scene.add(sun, sun.target);

const DEPTH = 4;
// cartoon grass-and-dirt blocks: rounded dirt body, puffy grass cap with scalloped drips,
// pebbles on the face, and a tapered rocky underside on floating pieces
const matDirt = new THREE.MeshStandardMaterial({ color: 0xd98a4a, roughness: 0.9 });
const matDirtDark = new THREE.MeshStandardMaterial({ color: 0xb8693a, roughness: 1, flatShading: true });
const matGrass = new THREE.MeshStandardMaterial({ color: 0x4fd41a, roughness: 0.7 });
const matDrip = new THREE.MeshStandardMaterial({ color: 0x3cb814, roughness: 0.7 });
const matPebble = new THREE.MeshStandardMaterial({ color: 0xa7704a, roughness: 0.9 });
let bseed = 7;
const brnd = () => ((bseed = (bseed * 16807) % 2147483647) - 1) / 2147483646;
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
function instanced(geo, mat, list, shadow) {
  const im = new THREE.InstancedMesh(geo, mat, list.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion();
  list.forEach(([p, s], i) => im.setMatrixAt(i, m.compose(p, q, s)));
  im.castShadow = shadow; im.receiveShadow = true; return im;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function blockMesh(s) {
  const g = new THREE.Group();
  const d = s.oneWay ? 2.2 : s.dx !== undefined ? 2.4 : DEPTH;
  const body = new THREE.Mesh(roundBox(s.w, s.h, d, 0.3), matDirt);
  body.castShadow = body.receiveShadow = true; g.add(body);
  const capH = Math.min(0.5, s.h * 0.45);
  const cap = new THREE.Mesh(roundBox(s.w + 0.24, capH, d + 0.24, 0.22), matGrass);
  cap.position.set(-0.12, s.h - capH + 0.05, 0); cap.castShadow = cap.receiveShadow = true; g.add(cap);
  // scalloped grass drips on front and both ends
  const drips = [], yb = s.h - capH + 0.08;
  for (let x = 0.12; x < s.w - 0.05; x += 0.3 + brnd() * 0.12) {
    const r = 0.22 + brnd() * 0.1;
    drips.push([V(x, yb - r * 0.55, d / 2 + 0.02), V(r, r * 1.5, r * 0.55)]);
  }
  for (const ex of [-0.02, s.w + 0.02]) for (let z = -d / 2 + 0.25; z < d / 2 - 0.05; z += 0.35) {
    const r = 0.22 + brnd() * 0.1;
    drips.push([V(ex, yb - r * 0.55, z), V(r * 0.55, r * 1.5, r)]);
  }
  g.add(instanced(dripGeo, matDrip, drips, false));
  // pebbles on the dirt face
  const peb = [], np = Math.floor(s.w * s.h * 0.25 + brnd() * 2);
  for (let i = 0; i < np && s.h > 0.9; i++) {
    const r = 0.08 + brnd() * 0.08;
    peb.push([V(0.3 + brnd() * (s.w - 0.6), 0.25 + brnd() * Math.max(0.1, s.h - capH - 0.5), d / 2 + 0.01), V(r * 1.3, r, r * 0.4)]);
  }
  if (peb.length) g.add(instanced(dripGeo, matPebble, peb, false));
  // floating pieces get a rocky tapered underside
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
    const u = new THREE.Mesh(ug, matDirtDark);
    u.scale.set(s.w / 2 - 0.05, hh, d / 2 - 0.1); u.position.set(s.w / 2, -hh / 2 + 0.15, 0);
    u.castShadow = true; g.add(u);
  }
  g.position.set(s.x, s.y, 0); scene.add(g); return g;
}
solids.forEach(s => { s.mesh = blockMesh(s); });

// sky, hills, trees + platform dressing (KayKit Forest Nature Pack models)
buildNature(scene, solids, DEPTH);
const coins = buildCoins(scene, [[3, 1], [4.5, 1], [6, 1], [8, 4], [14, 6], [20.5, 8.5], [25, 1], [27, 1],
  [32, 3], [32, 6], [39, 11], [45, 1], [49.5, 4], [55.5, 6], [66, 4], [81.5, 4], [89.5, 7], [101, 8], [101, 12], [104, 17]]);
let coinCount = 0;
const flags = CHECKPOINTS.map(([x, y]) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2), new THREE.MeshStandardMaterial({ color: 0xffffff }));
  const f = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.05), new THREE.MeshStandardMaterial({ color: 0x888888, emissive: 0 }));
  f.position.set(0.4, 0.7, 0); m.add(f); m.position.set(x + 0.4, y + 1, -1); scene.add(m); return f;
});

// player visuals
const body = new Body(CHECKPOINTS[0][0], CHECKPOINTS[0][1]);
const pc = new PlayerController(body);
const pGroup = new THREE.Group();
const pMat = new THREE.MeshStandardMaterial({ color: 0xff8a2a, emissive: 0x2a1000, roughness: 0.45 });
const pMesh = new THREE.Mesh(new THREE.BoxGeometry(body.w, body.h, body.w), pMat);
pMesh.castShadow = true; pMesh.position.y = body.h / 2;
const eye = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.1), new THREE.MeshBasicMaterial({ color: 0x1a1330 }));
eye.position.set(0.2, 0.35, body.w / 2 + 0.01); pMesh.add(eye);
const eye2 = eye.clone(); eye2.position.x = -0.05; pMesh.add(eye2);
pGroup.add(pMesh); scene.add(pGroup);

// particles + enemies
const fx = createFX(scene);
const puff = (x, y, n, spread = 3) => fx.dust(x, y, n, spread);
const enemies = createEnemies(scene, fx);
let hurtCool = 0;

// ---------- input
const keys = new Set(); let jumpPressed = false, dashPressed = false;
const JUMP = ['Space', 'KeyW', 'ArrowUp', 'KeyZ'], DASH = ['ShiftLeft', 'ShiftRight', 'KeyX', 'KeyK'];
const dbg = document.getElementById('dbg');
addEventListener('keydown', e => {
  if (e.repeat) return;
  if (JUMP.includes(e.code)) jumpPressed = true;
  if (DASH.includes(e.code)) dashPressed = true;
  if (e.code === 'KeyR') respawn();
  if (e.code === 'F1' || e.code === 'Backquote') { e.preventDefault(); dbg.style.display = dbg.style.display === 'block' ? 'none' : 'block'; }
  keys.add(e.code);
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
document.querySelectorAll('#touch button').forEach(b => {
  const k = 'T_' + b.dataset.k;
  b.addEventListener('pointerdown', e => { e.preventDefault(); keys.add(k); if (k === 'T_jump') jumpPressed = true; if (k === 'T_dash') dashPressed = true; });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => b.addEventListener(t, () => keys.delete(k)));
});
const any = (...c) => c.some(k => keys.has(k));
function readInput() {
  let pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
  const gp = pads[0];
  let x = (any('ArrowRight', 'KeyD', 'T_right') ? 1 : 0) - (any('ArrowLeft', 'KeyA', 'T_left') ? 1 : 0);
  let jumpHeld = any(...JUMP, 'T_jump'), down = any('ArrowDown', 'KeyS');
  if (gp) {
    const ax = gp.axes[0] || 0;
    if (Math.abs(ax) > 0.3) x = Math.sign(ax);
    if (gp.buttons[14]?.pressed) x = -1; if (gp.buttons[15]?.pressed) x = 1;
    const j = gp.buttons[0]?.pressed;
    if (j && !readInput.gpJ) jumpPressed = true; readInput.gpJ = j;
    jumpHeld ||= j;
    const d = gp.buttons[2]?.pressed || gp.buttons[5]?.pressed;
    if (d && !readInput.gpD) dashPressed = true; readInput.gpD = d;
    down ||= (gp.axes[1] || 0) > 0.5 || gp.buttons[13]?.pressed;
  }
  const inp = { x, down, jumpHeld, jumpPressed, dashPressed };
  jumpPressed = dashPressed = false;
  return inp;
}

// ---------- game state
let checkpoint = 0, deaths = 0, time = 0;
const hud = document.getElementById('hud');
function respawn() {
  const [x, y] = CHECKPOINTS[checkpoint];
  Object.assign(body, { x, y, vx: 0, vy: 0 }); deaths++;
  enemies.reset(); hurtCool = 0.6;
  fx.dust(x + 0.4, y + 0.3, 14, 4); fx.ring(x + 0.4, y + 0.6, 0xffe066, 3);
}

const DT = 1 / 120;
let acc = 0, last = performance.now(), squash = 1, camX = body.x, camY = body.y, lookAhead = 0;
function fixedStep() {
  time += DT;
  for (const m of movers) {
    const off = Math.sin(time * m.speed) * m.range;
    const nx = m.axis === 'x' ? m.ox + off : m.ox, ny = m.axis === 'y' ? m.oy + off : m.oy;
    m.dx = nx - m.x; m.dy = ny - m.y; m.x = nx; m.y = ny;
  }
  pc.step(DT, readInput(), solids);
  for (const ev of pc.events) {
    if (ev === 'jump') { squash = 1.35; puff(body.x + body.w / 2, body.y, 6); }
    if (ev === 'walljump') { squash = 1.3; puff(body.x + (pc.lastWall > 0 ? body.w : 0), body.y + 0.6, 8); }
    if (ev === 'land') { squash = 0.65; puff(body.x + body.w / 2, body.y, 8); fx.ring(body.x + body.w / 2, body.y + 0.1, 0xffffff, 1.6); }
    if (ev === 'dash') { puff(body.x + body.w / 2, body.y + 0.7, 10, 5); fx.ring(body.x + body.w / 2, body.y + 0.7, 0xffc070, 2.2); }
  }
  hurtCool -= DT;
  const hit = enemies.update(DT, body);
  if (hit === 'stomp') { body.vy = 13; squash = 1.4; pc.canDash = true; }
  else if (hit === 'hit' && hurtCool <= 0) { fx.poof(body.x + body.w / 2, body.y + 0.6, 0xffb070); respawn(); }
  if (body.y < -15) respawn();
  CHECKPOINTS.forEach(([x, y], i) => {
    if (i > checkpoint && Math.abs(body.x - x) < 1.5 && Math.abs(body.y - y) < 2.5) {
      checkpoint = i; flags[i].material.color.set(0x3fc7a8); flags[i].material.emissive.set(0x1a6050);
      fx.sparkle(x + 0.8, y + 1.7, 16, 0x7cf5d0); fx.ring(x + 0.8, y + 1.7, 0x7cf5d0, 4);
    }
  });
}
flags[0].material.color.set(0x3fc7a8);

// colours above are authored in sRGB; convert once now that output is sRGB-encoded
const seen = new Set();
scene.traverse(o => [].concat(o.material || []).forEach(m => {
  if (seen.has(m) || m.map) return; seen.add(m);
  m.color?.convertSRGBToLinear(); m.emissive?.convertSRGBToLinear();
}));
[scene.background, scene.fog.color].forEach(c => c.convertSRGBToLinear());

function resize() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  acc += dt; let steps = 0;
  while (acc >= DT && steps++ < 12) { fixedStep(); acc -= DT; }

  // visuals: squash/stretch, lean, facing
  squash += (1 - squash) * Math.min(1, dt * 14);
  const stretch = pc.dashT > 0 ? 0.7 : squash;
  pMesh.scale.set(1 / Math.sqrt(stretch) * (pc.dashT > 0 ? 1.4 : 1), stretch, 1 / Math.sqrt(stretch));
  pMesh.position.y = body.h / 2 * stretch;
  pGroup.position.set(body.x + body.w / 2, body.y, 0);
  pGroup.rotation.y += ((pc.facing > 0 ? 0.35 : Math.PI - 0.35) - pGroup.rotation.y) * Math.min(1, dt * 16);
  pMesh.rotation.z = -body.vx * 0.012;
  pMat.emissive.setHex(pc.canDash ? 0x552200 : 0x111111);
  for (const m of movers) m.mesh.position.set(m.x, m.y, 0);

  // camera: smooth follow + look-ahead
  lookAhead += (pc.facing * 3 + body.vx * 0.15 - lookAhead) * Math.min(1, dt * 2.5);
  camX += (body.x + lookAhead - camX) * Math.min(1, dt * 5);
  camY += (body.y + 2 - camY) * Math.min(1, dt * (body.grounded ? 4 : 2));
  camera.position.set(camX, camY + 3, 26);
  camera.lookAt(camX, camY, 0);
  sun.position.set(camX - 8, 18, 12); sun.target.position.set(camX, 0, 0);
  fill.position.set(camX + 8, 4, 20); fill.target.position.set(camX, camY, 0);
  sky.position.set(camX * 0.85, camY * 0.6 + 15, -70);

  // dash afterimages + blink while invulnerable
  if (pc.dashT > 0 && (frame.g = (frame.g || 0) + dt) > 0.02) { frame.g = 0; fx.ghost(body.x + body.w / 2, body.y + body.h / 2); }
  pMesh.visible = hurtCool > 0 ? Math.floor(hurtCool * 20) % 2 === 0 : true;

  const got = coins.update(dt, body);
  if (got) { coinCount += got; fx.sparkle(body.x + body.w / 2, body.y + 1); }
  fx.update(dt);
  hud.textContent = `● ${coinCount}/${coins.total} · Checkpoint ${checkpoint + 1}/${CHECKPOINTS.length} · Falls ${deaths}`;
  if (dbg.style.display === 'block') dbg.textContent =
    `pos  ${body.x.toFixed(2)}, ${body.y.toFixed(2)}\nvel  ${body.vx.toFixed(2)}, ${body.vy.toFixed(2)}\n` +
    `grounded ${body.grounded}  wall ${body.wall}\ncoyote ${pc.coyote.toFixed(3)}  buffer ${pc.buffer.toFixed(3)}\n` +
    `dash ${pc.canDash ? 'ready' : 'used'}  g ${pc.d.gravity.toFixed(1)}  jv ${pc.d.jumpVel.toFixed(1)}`;
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
