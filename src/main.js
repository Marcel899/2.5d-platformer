import { Body, PlayerController } from './physics.js';
import { buildNature, buildCoins } from './nature.js';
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
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x6ec6ff);
scene.fog = new THREE.Fog(0x9fdcff, 40, 110);
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);

scene.add(new THREE.HemisphereLight(0xdff4ff, 0x6a8a3a, 0.85));
const sun = new THREE.DirectionalLight(0xfff4d6, 1.0);
sun.position.set(-10, 20, 15); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, far: 80 });
scene.add(sun, sun.target);

const DEPTH = 4;
const matStone = new THREE.MeshStandardMaterial({ color: 0xc8823e, roughness: 0.95 }); // dirt
const matTop = new THREE.MeshStandardMaterial({ color: 0x5fd13a, roughness: 0.8 });   // grass
const matOne = new THREE.MeshStandardMaterial({ color: 0xd9643a, roughness: 0.8 });   // brick
const matMove = new THREE.MeshStandardMaterial({ color: 0xffcf3a, roughness: 0.5, emissive: 0x332200 });
function blockMesh(s, mat) {
  const g = new THREE.Group();
  const d = s.oneWay ? 2 : DEPTH;
  const body = new THREE.Mesh(new THREE.BoxGeometry(s.w, s.h, d), mat);
  body.position.set(s.w / 2, s.h / 2, 0); body.castShadow = body.receiveShadow = true;
  g.add(body);
  if (!s.oneWay && mat === matStone) {
    const top = new THREE.Mesh(new THREE.BoxGeometry(s.w + 0.15, 0.4, d + 0.15), matTop);
    top.position.set(s.w / 2, s.h - 0.18, 0); top.receiveShadow = true; g.add(top);
  }
  g.position.set(s.x, s.y, 0); scene.add(g); return g;
}
solids.forEach(s => { s.mesh = blockMesh(s, movers.includes(s) ? matMove : s.oneWay ? matOne : matStone); });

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
const pMat = new THREE.MeshStandardMaterial({ color: 0xff9a3c, emissive: 0x552200, roughness: 0.4 });
const pMesh = new THREE.Mesh(new THREE.BoxGeometry(body.w, body.h, body.w), pMat);
pMesh.castShadow = true; pMesh.position.y = body.h / 2;
const eye = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.1), new THREE.MeshBasicMaterial({ color: 0x1a1330 }));
eye.position.set(0.2, 0.35, body.w / 2 + 0.01); pMesh.add(eye);
const eye2 = eye.clone(); eye2.position.x = -0.05; pMesh.add(eye2);
pGroup.add(pMesh); scene.add(pGroup);
const glow = new THREE.PointLight(0xffa050, 0.8, 8); scene.add(glow);

// dust particles
const parts = [];
const pGeo = new THREE.BoxGeometry(0.15, 0.15, 0.15);
const pMatD = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true });
function puff(x, y, n, spread = 3) {
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(pGeo, pMatD.clone());
    m.position.set(x, y, (Math.random() - 0.5) * 1.5);
    scene.add(m);
    parts.push({ m, vx: (Math.random() - 0.5) * spread, vy: Math.random() * 2, life: 0.4 });
  }
}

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
  puff(x + 0.4, y + 0.5, 14, 6);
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
    if (ev === 'land') { squash = 0.65; puff(body.x + body.w / 2, body.y, 8); }
    if (ev === 'dash') puff(body.x + body.w / 2, body.y + 0.7, 10, 5);
  }
  if (body.y < -15) respawn();
  CHECKPOINTS.forEach(([x, y], i) => {
    if (i > checkpoint && Math.abs(body.x - x) < 1.5 && Math.abs(body.y - y) < 2.5) {
      checkpoint = i; flags[i].material.color.set(0x3fc7a8); flags[i].material.emissive.set(0x1a6050);
      puff(x + 0.8, y + 1.7, 16, 4);
    }
  });
}
flags[0].material.color.set(0x3fc7a8);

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
  glow.position.set(body.x + 0.4, body.y + 1, 1.5);

  // camera: smooth follow + look-ahead
  lookAhead += (pc.facing * 3 + body.vx * 0.15 - lookAhead) * Math.min(1, dt * 2.5);
  camX += (body.x + lookAhead - camX) * Math.min(1, dt * 5);
  camY += (body.y + 2 - camY) * Math.min(1, dt * (body.grounded ? 4 : 2));
  camera.position.set(camX, camY + 3, 26);
  camera.lookAt(camX, camY, 0);
  sun.position.set(camX - 10, 20, 15); sun.target.position.set(camX, 0, 0);

  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.life -= dt;
    p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.material.opacity = p.life / 0.4;
    if (p.life <= 0) { scene.remove(p.m); p.m.material.dispose(); parts.splice(i, 1); }
  }

  const got = coins.update(dt, body);
  if (got) { coinCount += got; puff(body.x + body.w / 2, body.y + 1, 8, 4); }
  hud.textContent = `● ${coinCount}/${coins.total} · Checkpoint ${checkpoint + 1}/${CHECKPOINTS.length} · Falls ${deaths}`;
  if (dbg.style.display === 'block') dbg.textContent =
    `pos  ${body.x.toFixed(2)}, ${body.y.toFixed(2)}\nvel  ${body.vx.toFixed(2)}, ${body.vy.toFixed(2)}\n` +
    `grounded ${body.grounded}  wall ${body.wall}\ncoyote ${pc.coyote.toFixed(3)}  buffer ${pc.buffer.toFixed(3)}\n` +
    `dash ${pc.canDash ? 'ready' : 'used'}  g ${pc.d.gravity.toFixed(1)}  jv ${pc.d.jumpVel.toFixed(1)}`;
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
