import { IOS } from './ios.js'; // first: it has to see every canvas the other modules make
import { Body, PlayerController, TUNING, derived, moveAndCollide } from './physics.js';
import { createCheckpoints, createPowerBoxes, POWERS } from './props.js';
import { createTraps } from './traps.js';
import { buildNature, buildCoins } from './nature.js';
import { createFX } from './fx.js';
import { shadeGradient } from './decor.js';
import { bake, poolLights } from './bake.js';
import { createEnemies } from './enemies.js';
import { createBlocks, ITEM_COLORS } from './blocks.js';
import { buildPlatforms, roundBox, GROUND_BOTTOM } from './platforms.js';
import { LEVELS } from './levels.js';
import { initMenu } from './menu.js';
import { createNet } from './net.js';
import { COOP_LEVELS, CHAIN_LEN, createCoop } from './coop.js';
import { IC } from './icons.js';
import { settings } from './settings.js';
import { sfx, toggleMusic, isMusicOn, whenAudioReady, setMusicTrack } from './audio.js';
// jingle when the level starts (as soon as the browser allows sound), clicks on every button, music toggle (N)
whenAudioReady(() => sfx('start'));
document.addEventListener('click', e => { if (e.target.closest('button')) sfx('ui'); });
const musicBtn = document.getElementById('musicBtn');
const NOTE = '<path d="M9 17V5l10-2v12" fill="none" stroke-width="2.4"/><circle cx="6.5" cy="17" r="3"/><circle cx="16.5" cy="15" r="3"/>';
const paintMusic = () => {
  const on = isMusicOn();
  musicBtn.innerHTML = on ? IC.music : IC.musicOff;
  musicBtn.classList.toggle('off', !on); musicBtn.title = on ? 'Music on (N)' : 'Music off (N)';
};
musicBtn.addEventListener('click', () => { toggleMusic(); paintMusic(); musicBtn.blur(); }); paintMusic();
// typing in a text box (name, room code) must not steer the hero or toggle things
for (const t of ['keydown', 'keyup']) addEventListener(t, e => { if (e.target.matches?.('input, textarea') && e.key !== 'Enter' && e.key !== 'Escape') e.stopImmediatePropagation(); }, true);
addEventListener('keydown', e => { if (e.code === 'KeyN') { toggleMusic(); paintMusic(); } });
const THREE = window.THREE;

// ---------- level select: ?level=N (1-based); no param = open the level menu over level 1
const params = new URLSearchParams(location.search);
const levelIdx = Math.min(LEVELS.length - 1, Math.max(0, (parseInt(params.get('level'), 10) || 1) - 1));
// ?coop=N: a team level built for playing together (no checkpoints, revive bubbles, team goal)
const COOP = params.has('coop'), coopIdx = Math.min(COOP_LEVELS.length - 1, Math.max(0, (parseInt(params.get('coop'), 10) || 1) - 1));
const LV = COOP ? COOP_LEVELS[coopIdx] : LEVELS[levelIdx], TH = LV.theme;
const FOE_TEMPO = COOP ? 1.1 : 1 + 0.3 * Math.max(0, levelIdx - 3) / (LEVELS.length - 4); // foes move a little quicker in later worlds
setMusicTrack((COOP ? coopIdx : levelIdx) % 3 + 1);
document.body.dataset.world = TH.label;
document.body.classList.toggle('bigbtn', !!settings.bigButtons);
const PLAYING = params.has('level') || COOP;
const net = createNet(COOP ? 1000 + coopIdx : PLAYING ? levelIdx : -1); // room play: everyone in the same level sees each other
const menu = initMenu(LEVELS, levelIdx, !PLAYING, { paintMusic: () => paintMusic(), net, coop: COOP_LEVELS, coopIdx: COOP ? coopIdx : -1, playing: PLAYING });
// the whole room follows when someone picks a level for the team
// the whole room follows when someone picks a level for the team; mid-level you're asked first
net.onEvent(m => {
  if (m.k !== 'go' || !net.isHostId(m.from)) return; // only the host leads the room
  const to = m.coop ? '?coop=' + m.coop : '?level=' + m.level;
  if (!PLAYING || finished || menu.isOpen()) { location.search = to; return; }
  const who = net.everyone().find(p => p.id === m.from)?.name || 'A teammate';
  const what = m.coop ? (COOP_LEVELS[m.coop - 1]?.name || 'a team level') : 'Level ' + m.level;
  let el = document.getElementById('follow');
  if (!el) { el = document.createElement('div'); el.id = 'follow'; document.body.append(el); }
  el.innerHTML = `<span><b>${who.replace(/[<&]/g, '')}</b> went to ${what}</span><button class="btn green fgo">Follow</button><button class="btn blue fstay">Stay</button>`;
  el.hidden = false; clearTimeout(el.t); el.t = setTimeout(() => { el.hidden = true; }, 12000);
  el.onclick = e => { if (e.target.closest('.fgo')) location.search = to; if (e.target.closest('.fstay')) el.hidden = true; };
});

// solids: x, y = bottom-left; w, h. Depth is purely visual.
const CHECKPOINTS = LV.checkpoints;
const solids = LV.solids.map(([x, y, w, h, k, p]) => ({ x, y, w, h,
  oneWay: k === 'oneway' || k === 'spring' || k === 'crumble' || k === 'blink', hidden: k === 'invisible', spring: k === 'spring',
  crumble: k === 'crumble', blink: k === 'blink', stone: k === 'stone', nowall: p === 'nowall', phase: typeof p === 'number' ? p : 0, ice: k === 'ice',
  kind: k, p, custom: ['brick', 'prize', 'hidden', 'swA', 'swB', 'switch', 'boost', 'iceblock'].includes(k) }));
for (const s of solids) if (s.kind === 'boost' || s.kind === 'switch') s.oneWay = true;
// moving platforms are one-way (jump up through, ride on top) so they can never shove or crush the player
const movers = LV.movers.map(([x, y, w, h, axis, range, speed]) => {
  const s = { x, y, w, h, oneWay: true, moving: true, dx: 0, dy: 0, ox: x, oy: y, axis, range, speed };
  solids.push(s); return s;
});

// ---------- three.js scene
const SKY_PX = IOS ? 5e6 : 12e6;
const renderer = new THREE.WebGLRenderer({ antialias: true });
const LOWQ = settings.quality === 'low';
renderer.setPixelRatio(LOWQ ? 1 : Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = !LOWQ;
renderer.shadowMap.type = IOS ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; // soft PCF costs a lot of fill on iPad GPUs
renderer.outputEncoding = THREE.sRGBEncoding;
if (IOS) renderer.shadowMap.autoUpdate = false; // iPads redraw shadows every other frame
let flagTick = 0, shadowHalf = IOS && !LOWQ, shadowN = 0; // frame-skipping counters (see autoRes)
document.body.prepend(renderer.domElement);
// if the GPU drops our textures (memory pressure on iPads), reload once instead of showing a blank world
renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!sessionStorage.getItem('lanternrun.glreload')) { sessionStorage.setItem('lanternrun.glreload', '1'); setTimeout(() => location.reload(), 300); } });
setTimeout(() => sessionStorage.removeItem('lanternrun.glreload'), 20000);
const scene = new THREE.Scene();
scene.background = new THREE.Color(TH.bg);
scene.fog = new THREE.Fog(TH.fog, 30, 75);
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);

// painted sky backdrop (tinted per theme). It is attached to the camera and always exactly fills the
// view, so its edges can never show; it scrolls by sliding the texture window as you progress.
// paintings are only ~2000px wide but get stretched across the whole screen: upscale them once with the
// browser's high-quality resampler (much smoother than the GPU's bilinear), within the GPU's size limit
const smoothUp = src => {
  const max = renderer.capabilities.maxTextureSize, k = Math.min(2, max / src.width, max / src.height, Math.sqrt(SKY_PX / (src.width * src.height))); // iPad canvas limit
  if (k > 0.97 && k <= 1.05) return src; // already about right (too-big panoramas get scaled down to fit)
  const c = document.createElement('canvas'); c.width = Math.round(src.width * k); c.height = Math.round(src.height * k);
  const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height);
  return c;
};
const skyTex = new THREE.TextureLoader().load(TH.skyImg ? `assets/${TH.skyImg}` : 'assets/sky.webp', tx => { tx.image = smoothUp(tx.image); tx.needsUpdate = true; SKY_AR = tx.image.width / tx.image.height; fitSky(); });
if (TH.skyImg) TH.sky = 0xffffff; // themed paintings are already coloured: no tint
skyTex.encoding = THREE.sRGBEncoding; skyTex.minFilter = THREE.LinearMipmapLinearFilter; skyTex.magFilter = THREE.LinearFilter; skyTex.wrapS = skyTex.wrapT = THREE.ClampToEdgeWrapping; skyTex.anisotropy = renderer.capabilities.getMaxAnisotropy(); // crisp when scaled
let SKY_AR = 3; // painting width / height
const SKY_DIST = 120, SKY_K = (TH.skyK || 0.66) * 0.9 + 0.07; // SKY_K: share of the view height the painting covers
const sky = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: skyTex, color: TH.sky, fog: false, depthWrite: false, depthTest: false }));
sky.renderOrder = -10; sky.position.z = -SKY_DIST; camera.add(sky); scene.add(camera);
{ // aerial-perspective veil over every painting: hazy (fog-coloured) toward the horizon, deeper at the top,
  // so the backdrop reads as distant scenery instead of a flat picture
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d');
  const fc = '#' + new THREE.Color(TH.fog).getHexString(), g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(10,30,80,0.1)'); g.addColorStop(0.35, 'rgba(0,0,0,0)');
  g.addColorStop(0.7, fc + '00'); g.addColorStop(0.9, fc + '38'); g.addColorStop(1, fc + '55');
  x.fillStyle = g; x.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding;
  const air = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: false, depthWrite: false }));
  air.renderOrder = -9; air.position.z = 0.02; sky.add(air);
}
if (TH.haze) { // milky white veil over the painting (airy sky levels)
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: TH.haze, fog: false, depthWrite: false }));
  veil.renderOrder = -9; veil.position.z = -SKY_DIST + 1; sky.add(veil); veil.position.z = 0.01; veil.scale.set(1, 1, 1);
}
if (SKY_K < 1) { // painting drawn smaller: below it, fade into the world's haze instead of a smeared edge
  const c = document.createElement('canvas'); c.width = 4; c.height = 64; const x = c.getContext('2d');
  const fc = '#' + new THREE.Color(TH.fog).getHexString(), g = x.createLinearGradient(0, 0, 0, 64);
  const solid = Math.min(0.9, 0.12 / (1 - SKY_K + 0.12)); g.addColorStop(0, fc + '00'); g.addColorStop(solid, fc); g.addColorStop(1, fc); // solid over the painting's smeared bottom row
  x.fillStyle = g; x.fillRect(0, 0, 4, 64);
  const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding;
  const fade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: false, depthWrite: false }));
  const hgt = 1 - SKY_K + 0.12; fade.scale.y = hgt; fade.position.set(0, -0.5 + hgt / 2, 0.015); fade.renderOrder = -9; sky.add(fade);
}function fitSky() {
  const h = 2 * SKY_DIST * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.02, w = h * camera.aspect;
  sky.scale.set(w, h, 1);
  // show the image's landscape band just above the stage; below it the clamped bottom row (grass)
  // continues seamlessly, hidden behind the ground anyway
  // never sample outside the image (that smeared the edge pixels); vertical pan happens in frame()
  // liquid levels show the whole picture so its hills sit higher, above the waterline
  // show the painting at its natural proportions (no extra zoom: stays crisp)
  // painting drawn ~20% smaller and lifted: it fills the top of the view, the clamped bottom row runs on below
  const k = Math.min(1, Math.max(SKY_K, camera.aspect / SKY_AR)); skyTex.repeat.set(camera.aspect / SKY_AR / k, 1 / k); // same scale both ways: never stretched
  skyTex.offset.y = 1 - 1 / k;
}

// lighting: key sun, sky/ground bounce, cool front fill, soft shadows
scene.add(new THREE.HemisphereLight(TH.hemiS, TH.hemiG, TH.hemiI));
const sun = new THREE.DirectionalLight(TH.sun, TH.sunI);
sun.position.set(-8, 18, 12); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 16, bottom: -16, far: 70 });
const fill = new THREE.DirectionalLight(0xb6d4ff, 0.35);
fill.position.set(8, 4, 20);
scene.add(fill, fill.target);
scene.add(sun, sun.target);

const DEPTH = 4;
const terraces = buildPlatforms(scene, solids, TH, DEPTH);
// liquid hazard filling the pits (lava / sea / bog): touching it sends you back
const LIQ_W = Math.max(400, LV.goal[0] + 110), LIQ_X = LIQ_W / 2 - 50; // liquid spans the whole level, however long
const HAZARD_Y = TH.hazard === 'water' ? -0.6 : -2; // liquid sits down in the pits
let hazard = null;
if (TH.hazard) {
  // [surface, shallow, deep] colours; everything opaque so there are no see-through sorting artefacts
  const lavaish = TH.hazard === 'lava';
  const [cTop, cMid, cDeep] = { lava: [0xffb02e, 0xff5212, 0x8a1400], water: [0x7fe3ff, 0x2fb0f0, 0x0a4a9a], bog: [0x8aa640, 0x4e6a24, 0x1e2a10] }[TH.hazard];
  const lin = h => new THREE.Color(h).convertSRGBToLinear();
  // painted liquid texture (lava cracks / water caustics); vertex colours then only darken it with depth
  const TILE = TH.hazard === 'lava' ? 3.5 : 7; // world units per texture tile
const texFile = { lava: 'lava3.jpg', water: 'water2.jpg', bog: 'bog' }[TH.hazard];
  // swamp: painted on a canvas (murky green, light scum swirls, bubbles, little lily pads); tiles seamlessly
  const bogPaint = pads => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#5f7f2c'; x.fillRect(0, 0, 256, 256);
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const wrap = fn => { for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) fn(dx, dy); };
    for (let i = 0; i < 40; i++) { const px = r() * 256, py = r() * 256, rr = 12 + r() * 30, rot = r() * 3, col = r() < 0.5 ? 'rgba(130,160,60,0.35)' : 'rgba(40,60,20,0.35)';
      wrap((dx, dy) => { x.fillStyle = col; x.beginPath(); x.ellipse(px + dx, py + dy, rr * 1.6, rr, rot, 0, 7); x.fill(); }); }
    x.strokeStyle = 'rgba(190,215,110,0.35)'; x.lineWidth = 3;
    for (let i = 0; i < 14; i++) { const px = r() * 256, py = r() * 256, rr = 8 + r() * 20, a0 = r() * 6;
      wrap((dx, dy) => { x.beginPath(); x.arc(px + dx, py + dy, rr, a0, a0 + 2.5); x.stroke(); }); }
    for (let i = 0; i < 18; i++) { const px = r() * 256, py = r() * 256, rr = 2 + r() * 4;
      wrap((dx, dy) => { x.fillStyle = 'rgba(220,235,170,0.6)'; x.beginPath(); x.arc(px + dx, py + dy, rr, 0, 7); x.fill(); }); }
    if (pads) for (let i = 0; i < 5; i++) { const px = r() * 256, py = r() * 256, rr = 10 + r() * 8, a = r() * 6;
      wrap((dx, dy) => { x.fillStyle = '#3f8f2a'; x.beginPath(); x.moveTo(px + dx, py + dy); x.arc(px + dx, py + dy, rr, a + 0.5, a + 6.0); x.closePath(); x.fill();
        x.fillStyle = 'rgba(120,200,80,0.6)'; x.beginPath(); x.arc(px + dx - 2, py + dy - 2, rr * 0.5, 0, 7); x.fill(); }); }
    return c;
  };
  // the side face gets its own murk without lily pads (leaves can't float on a vertical wall)
  const bogCanvas = TH.hazard === 'bog' && bogPaint(true), bogSide = TH.hazard === 'bog' && bogPaint(false);
  const loadTex = (rx, ry, side) => { const t = bogCanvas ? new THREE.CanvasTexture(side ? bogSide : bogCanvas) : new THREE.TextureLoader().load('assets/' + texFile); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; };
  const shade = k => new THREE.Color(k, k, k);
  // rolling surface: a strip of vertices displaced by travelling waves every frame
  // deep strip reaching from the front edge back under the terraces, so pits never show a gap behind
  const geo = new THREE.PlaneGeometry(LIQ_W, 26, Math.round(LIQ_W * 0.8), 6);
  geo.translate(0, 11.05, 0); // plane y → world -z after the rotation: spans z = +1.8 .. -24
  geo.userData.base = Float32Array.from(geo.attributes.position.array);
  // bright only along the front edge, fading to the deep colour further back (no flat glowing sheet behind the terrain)
  const sc = [], gp = geo.attributes.position;
  for (let i = 0; i < gp.count; i++) {
    const back = THREE.MathUtils.clamp((gp.getY(i) - 0) / 8, 0, 1); // plane y = depth into the scene
    const c = texFile ? shade(1.15 - back * 0.35) : lin(cTop).lerp(lin(cMid), Math.min(1, back * 1.5)).lerp(lin(cDeep), Math.max(0, back - 0.5));
    sc.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
  // unlit like the body below, so surface and front face meet in exactly the same colour (no seam)
  const surfTex = texFile ? loadTex(LIQ_W / TILE, 26 / TILE) : null;
  hazard = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, map: surfTex }));
  hazard.userData.skipConvert = true;
  hazard.rotation.x = -Math.PI / 2; hazard.position.set(LIQ_X, HAZARD_Y, 0); scene.add(hazard);
  // second caustic layer at another scale, drifting the other way and added on top: the pattern
  // shifts and shimmers like real moving liquid instead of sliding as one flat picture
  if (texFile) {
    const tex2 = loadTex(LIQ_W / 4.3, 26 / 4.3);
    const shimmer = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex2, vertexColors: true, transparent: true,
      opacity: TH.hazard === 'lava' ? 0.35 : TH.hazard === 'bog' ? 0.15 : 0.45, blending: THREE.AdditiveBlending, depthWrite: false }));
    shimmer.rotation.x = -Math.PI / 2; shimmer.position.set(LIQ_X, HAZARD_Y + 0.02, 0); shimmer.renderOrder = 1; scene.add(shimmer);
    hazard.userData.tex2 = tex2;
  }
  // the liquid body below fills every pit to the bottom of the world, with a top-to-bottom colour gradient
  const bodyGeo = new THREE.BoxGeometry(LIQ_W, HAZARD_Y - GROUND_BOTTOM, 3.9, 1, 8, 1);
  const pos = bodyGeo.attributes.position, cols = [];
  const H = HAZARD_Y - GROUND_BOTTOM;
  for (let i = 0; i < pos.count; i++) {
    const k = (pos.getY(i) + H / 2) / H; // 0 bottom .. 1 top
    const c = texFile ? shade(0.6 + 0.5 * Math.pow(k, 1.5)) : k > 0.85 ? lin(cMid).lerp(lin(cTop), (k - 0.85) / 0.15) : lin(cDeep).lerp(lin(cMid), Math.pow(k / 0.85, 2));
    cols.push(c.r, c.g, c.b);
  }
  bodyGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const bodyTex = texFile ? loadTex(LIQ_W / TILE, H / TILE, true) : null;
  const depthBody = new THREE.Mesh(bodyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, map: bodyTex }));
  hazard.userData.texs = [surfTex, bodyTex];
  depthBody.userData.skipConvert = true;
  // top sits just below the lowest wave trough
  depthBody.position.set(LIQ_X, (HAZARD_Y + GROUND_BOTTOM) / 2, 0); scene.add(depthBody);
  if (TH.hazard === 'lava') { const glowL = new THREE.PointLight(0xff6a20, 1.2, 14); glowL.userData.live = true; scene.add(glowL); hazard.userData.light = glowL; }
}
function updateHazard(t, dt) {
  if (!hazard) return;
  const p = hazard.geometry.attributes.position, b = hazard.geometry.userData.base;
  for (let i = 0; i < p.count; i++) {
    const x = b[i * 3];
    // waves only rise above the waterline, so the body's top edge never peeks out between them
    p.array[i * 3 + 2] = 0.05 + Math.sin(x * 0.55 + t * 1.2) * 0.028 + Math.sin(x * 1.3 - t * 1.7) * 0.012; // gentle swell
  }
  p.needsUpdate = true; // normals stay straight up: even shading everywhere
  // slow drift: surface slides sideways, the falling front face scrolls downward
  const [st, bt] = hazard.userData.texs || []; const sp = TH.hazard === 'water' ? 0.04 : 0.012;
  if (st) { st.offset.x = t * sp; st.offset.y = Math.sin(t * 0.3) * 0.05; }
  if (bt) bt.offset.x = t * sp; // side drifts along with the surface, no downward flow
  const t2 = hazard.userData.tex2; if (t2) { t2.offset.x = -t * sp * 1.3; t2.offset.y = t * sp * 0.7; }
  if (TH.hazard === 'lava') {
    hazard.userData.light.position.set(camX, HAZARD_Y + 1.5, 2);
    // embers drifting up out of the pits that are on screen
    if (Math.random() < dt * 14) {
      const ex = camX + (Math.random() - 0.5) * 30;
      const inPit = !solids.some(s => !s.hidden && !s.oneWay && ex > s.x && ex < s.x + s.w && s.y < HAZARD_Y);
      if (inPit) fx.ember(ex, HAZARD_Y + 0.1);
    }
  } else if (Math.random() < dt * 3) {
    fx.sparkle(camX + (Math.random() - 0.5) * 24, HAZARD_Y + 0.15, 1, 0xffffff);
  }
}
buildNature(scene, solids, DEPTH, TH, terraces);
const STATIC = scene.children.filter(o => o.type === 'Group'); // terrain and scenery: baked into few meshes below
// top of the highest static solid directly below (x, y), or null
const groundAt = (x, y) => {
  let top = null;
  for (const s of solids) if (!s.hidden && !s.moving && !s.spring && !s.blink && !s.crumble && x > s.x && x < s.x + s.w && s.y + s.h <= y && (top === null || s.y + s.h > top)) top = s.y + s.h;
  return top;
};
const coins = buildCoins(scene, LV.coins, groundAt);
let coinCount = 0, finished = false, coinStreak = 0, coinStreakT = 0, coinRun = 0, coinRunT = 0, stompChain = 0, stompPts = 0;
// goal: tall pole with a big gold flag
const goal = new THREE.Group();
{
  // stepped stone pedestal, candy-striped pole, spinning gold star on top, waving cloth flag with a star emblem
  const stone = new THREE.MeshStandardMaterial({ color: 0xb8b0a4, roughness: 0.85 });
  [[0.75, 0.25, 0.12], [0.55, 0.2, 0.34]].forEach(([r, h, y]) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r, h, 16), stone); b.position.y = y; goal.add(b); });
  const H = 4.6, stripes = 10;
  for (let i = 0; i < stripes; i++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, H / stripes, 12), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xff5a5a : 0xffffff, roughness: 0.4 }));
    seg.position.y = 0.44 + (i + 0.5) * H / stripes; goal.add(seg);
  }
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, l = i % 2 ? 0.16 : 0.36; i ? starShape.lineTo(Math.cos(a) * l, Math.sin(a) * l) : starShape.moveTo(Math.cos(a) * l, Math.sin(a) * l); }
  const star = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 }),
    new THREE.MeshStandardMaterial({ color: 0xffd23a, emissive: 0xffa000, emissiveIntensity: 0.6, metalness: 0.2, roughness: 0.3 }));
  star.geometry.center(); star.position.y = 0.44 + H + 0.38; goal.add(star); goal.userData.star = star;
  // cloth: segmented plane, painted with a white star on gold, rippled every frame
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160; const x = cv.getContext('2d');
  const gr = x.createLinearGradient(0, 0, 0, 160); gr.addColorStop(0, '#ffd84a'); gr.addColorStop(1, '#ffad1a'); x.fillStyle = gr; x.fillRect(0, 0, 256, 160);
  x.fillStyle = '#ff7a2a'; x.fillRect(0, 140, 256, 20);
  x.fillStyle = '#fff'; x.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, l = i % 2 ? 22 : 52; x.lineTo(128 + Math.cos(a) * l, 74 + Math.sin(a) * l); }
  x.closePath(); x.fill();
  const ft = new THREE.CanvasTexture(cv); ft.encoding = THREE.sRGBEncoding;
  const fg = new THREE.PlaneGeometry(1.8, 1.1, 16, 4); fg.translate(0.9, 0, 0); fg.userData.base = Float32Array.from(fg.attributes.position.array);
  const gf = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: ft, side: THREE.DoubleSide, roughness: 0.7 }));
  gf.position.set(0.08, 0.44 + H - 0.65, 0); goal.add(gf); goal.userData.flag = gf;
  // soft glowing ring on the ground marks the finish
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.15, 40), new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.55, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; goal.add(ring); goal.userData.ring = ring;
  goal.position.set(LV.goal[0], LV.goal[1], -0.5); goal.traverse(o => { o.castShadow = true; }); scene.add(goal);
}


// player visuals
const spawnShift = () => net.room() && !net.isHost() ? 1.1 + ((net.id().charCodeAt(net.id().length - 1) || 0) % 3) * 0.4 : 0; /* teammates don't spawn inside each other */
const body = new Body(CHECKPOINTS[0][0] + spawnShift(), CHECKPOINTS[0][1]);
const pc = new PlayerController(body);
if (params.has('x')) { // debug: start further into the level (?x=120)
  const tx = +params.get('x'); let ty = 30;
  for (const s of solids) if (!s.hidden && tx > s.x && tx < s.x + s.w && s.y + s.h < ty + 40) ty = Math.max(ty === 30 ? -99 : ty, s.y + s.h);
  Object.assign(body, { x: tx, y: params.has('y') ? +params.get('y') : (ty === 30 ? 10 : ty) + 0.1 });
}
// underwater: floaty, slower, heavy drag on falls, and two swim strokes in the air (refilled on landing)
const SWIM = TH.underwater ? { jumpHeight: 2.8, timeToApex: 0.44, fallGravityMult: 1.3, maxFall: 8.5, maxRun: 6.4, groundAccel: 80, airAccel: 38, airDecel: 18, dashSpeed: 15, wallJumpY: 12.5, wallJumpX: 8, wallSlideMax: 1.6 } : null;
if (SWIM) { Object.assign(pc.t, SWIM); pc.d = derived(pc.t); }
const BASE = { ...pc.t }, BASE_AIR = SWIM ? 1 : 0;
pc.maxAirJumps = pc.airJumps = BASE_AIR;
const pGroup = new THREE.Group();
const pMat = new THREE.MeshStandardMaterial({ color: 0xff8a2a, emissive: 0x2a1000, roughness: 0.45 });
// same orange block character, now with soft rounded edges, expressive eyes, blush and little feet
const pMesh = new THREE.Group(); pMesh.position.y = body.h / 2;
const pBody = new THREE.Mesh(roundBox(body.w, body.h, body.w, 0.14), pMat);
pBody.position.set(-body.w / 2, -body.h / 2, 0); pBody.castShadow = true; pMesh.add(pBody);
const darkMat = new THREE.MeshBasicMaterial({ color: 0x1a1330 });
const eyes = [0.2, -0.05].map(ex => {
  const e = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.08), darkMat);
  e.position.set(ex, 0.35, body.w / 2 + 0.005);
  const shine = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.02), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  shine.position.set(0.03, 0.07, 0.04); e.add(shine);
  pMesh.add(e); return e;
});
const blushMat = new THREE.MeshBasicMaterial({ color: 0xff6a6a, transparent: true, opacity: 0.55 });
for (const bx of [0.3, -0.17]) {
  const b = new THREE.Mesh(new THREE.CircleGeometry(0.07, 12), blushMat);
  b.scale.x = 1.4; b.position.set(bx, 0.15, body.w / 2 + 0.006); pMesh.add(b);
}
const footMat = new THREE.MeshStandardMaterial({ color: 0xc8561c, roughness: 0.6 });
const feet = [-0.2, 0.2].map(fz => {
  const f = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), footMat);
  f.scale.set(1.25, 0.6, 1); f.position.set(0, 0.08, fz); f.castShadow = true; pGroup.add(f); return f;
});
pGroup.add(pMesh); scene.add(pGroup);
// other players in the room: the same little block character in their own colour, with a name tag
const buddies = new Map();
const bubbleGeo = new THREE.SphereGeometry(1.05, 24, 16);
const bubbleMat = () => new THREE.MeshStandardMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0.2, emissive: 0x3a7aa8, emissiveIntensity: 0.25, depthWrite: false });
function nameTag(text, color) {
  const F = '700 34px Fredoka, sans-serif', m = document.createElement('canvas').getContext('2d'); m.font = F;
  const w = Math.ceil(m.measureText(text).width) + 70, H = 74, c = document.createElement('canvas'); c.width = w; c.height = H;
  const y = c.getContext('2d'), r = 25, pill = (x0, y0, x1, y1) => { y.beginPath(); y.moveTo(x0 + r, y0); y.arcTo(x1, y0, x1, y1, r); y.arcTo(x1, y1, x0, y1, r); y.arcTo(x0, y1, x0, y0, r); y.arcTo(x0, y0, x1, y0, r); y.closePath(); };
  y.fillStyle = '#fff'; y.beginPath(); y.moveTo(w / 2 - 11, 51); y.lineTo(w / 2 + 11, 51); y.lineTo(w / 2, 70); y.closePath(); y.fill(); // pointer
  pill(6, 4, w - 6, 52); y.fill();
  y.beginPath(); y.moveTo(w / 2 - 7, 50); y.lineTo(w / 2 + 7, 50); y.lineTo(w / 2, 62); y.closePath(); y.fill();
  y.fillStyle = color; y.beginPath(); y.arc(31, 28, 12, 0, 7); y.fill();
  y.font = F; y.textBaseline = 'middle'; y.fillStyle = '#231f45'; y.fillText(text, 52, 30);
  const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); sp.scale.set(w / H * 0.56, 0.56, 1); sp.renderOrder = 20; return sp;
}
// teammates are drawn exactly like your hero (eye shine, blush, blinking, power-up colours), just in their colour
const buddyShine = new THREE.MeshBasicMaterial({ color: 0xffffff });
function makeBuddy(p) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: p.color, emissive: 0x101010, roughness: 0.45 });
  const inner = new THREE.Group(); g.add(inner);
  const bodyM = new THREE.Mesh(roundBox(body.w, body.h, body.w, 0.14), m); bodyM.position.set(-body.w / 2, 0, -body.w / 2 + body.w / 2); bodyM.castShadow = true; inner.add(bodyM);
  const eyesB = [0.2, -0.05].map(ex => { const e = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.08), darkMat); e.position.set(ex, body.h / 2 + 0.35, body.w / 2 + 0.005);
    const sh = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.02), buddyShine); sh.position.set(0.03, 0.07, 0.04); e.add(sh); inner.add(e); return e; });
  for (const bx of [0.3, -0.17]) { const bl = new THREE.Mesh(new THREE.CircleGeometry(0.07, 12), blushMat); bl.scale.x = 1.4; bl.position.set(bx, body.h / 2 + 0.15, body.w / 2 + 0.006); inner.add(bl); }
  const fm = new THREE.MeshStandardMaterial({ color: new THREE.Color(p.color).multiplyScalar(0.7), roughness: 0.6 });
  const ft = [-0.2, 0.2].map(fz => { const f = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), fm); f.scale.set(1.25, 0.6, 1); f.position.set(0, 0.08, fz); f.castShadow = true; g.add(f); return f; });
  inner.position.y = 0.08;
  const bub = new THREE.Mesh(bubbleGeo, bubbleMat()); bub.position.y = 0.75; bub.visible = false; g.add(bub);
  const tag = nameTag(p.name, p.color); tag.position.y = body.h + 0.85; g.add(tag);
  g.userData = { name: p.name, color: p.color, inner, ft, bub, tag, sq: 1, wasG: true, ph: 0, size: 1, eyes: eyesB, mat: m, base: m.color.clone(), blink: 1 + Math.random() * 3 }; scene.add(g); return g;
}
const loadT = performance.now(), seenIds = new Set(), esc = s => String(s).replace(/[<&]/g, '');
// someone new in the level gets the coins the team already collected
function shareCoins() { const l = coins.gotList(); if (l.length) net.event({ k: 'coins', l }); }
const tmpCol = new THREE.Color(), TINT = { fire: 1, mini: 1 };
function updateBuddies(dt) {
  net.update(dt);
  const list = net.peers(), ids = new Set(list.map(p => p.id));
  for (const [id, g] of buddies) if (!ids.has(id)) {
    scene.remove(g); buddies.delete(id);
    const p = net.everyone().find(q => q.id === id);
    if (!p) showBanner(`${esc(g.userData.name)} left`, 0x8a5a2a); // (moving to another level is announced by the follow prompt)
  }
  for (const p of list) {
    let g = buddies.get(p.id);
    if (!g || g.userData.name !== p.name || g.userData.color !== p.color) {
      if (g) scene.remove(g); g = makeBuddy(p); buddies.set(p.id, g);
      if (performance.now() - loadT > 6000 && !seenIds.has(p.id)) showBanner(`${esc(p.name)} joined`, 0x22891f);
      seenIds.add(p.id); shareCoins();
    }
    const u = g.userData;
    g.position.set(p.x, p.y, -0.3); // a hair behind you, so you never hide each other
    g.rotation.y += ((p.f > 0 ? 0.35 : Math.PI - 0.35) - g.rotation.y) * Math.min(1, dt * 12);
    // landing squash, running feet, lean into speed: the same body language as your own hero
    if (p.grounded && !u.wasG) { u.sq = 0.7; if (u.fallV < -6) fx.dust(p.x, p.y + 0.1, 6, 2.5); }
    if (!p.grounded && u.wasG && p.vy > 4) fx.dust(p.x, p.y + 0.1, 4, 1.6);
    u.wasG = p.grounded; u.fallV = p.vy;
    u.blink -= dt; if (u.blink < -0.12) u.blink = 2 + Math.random() * 3;
    u.eyes.forEach(e => { e.scale.y = u.blink < 0 ? 0.15 : 1; });
    const want = TINT[p.pw] ? tmpCol.setHex(BODY_COL[p.pw]).convertSRGBToLinear() : u.base; // fire and mini change colour; other powers keep yours
    u.size += ((p.pw === 'mini' ? 0.55 : 1) - u.size) * Math.min(1, dt * 10); g.scale.setScalar(u.size);
    u.mat.color.lerp(want, Math.min(1, dt * 8));
    if (p.pw === 'star') u.mat.emissive.setHSL((performance.now() / 300) % 1, 1, 0.45); else u.mat.emissive.setHex(0x101010);
    if (p.brace) u.sq = Math.min(u.sq, 0.86); // bracing: crouched low
    u.sq += (1 - u.sq) * Math.min(1, dt * 10);
    const st = p.grounded ? u.sq : THREE.MathUtils.clamp(1 + p.vy * 0.012, 0.85, 1.18);
    u.inner.scale.set(1 / Math.sqrt(st), st, 1 / Math.sqrt(st)); u.inner.rotation.z = -p.vx * 0.012;
    const sp = Math.abs(p.vx); u.ph += dt * sp * 2.2;
    u.ft.forEach((f, i) => { const ph = u.ph + i * Math.PI; f.position.x = p.grounded && sp > 0.5 ? Math.sin(ph) * 0.18 : -0.05; f.position.y = 0.08 + (p.grounded && sp > 0.5 ? Math.max(0, Math.cos(ph)) * 0.12 : 0); f.visible = !p.bub; });
    u.bub.visible = p.bub; u.inner.visible = true;
    if (p.bub) { u.inner.scale.setScalar(0.7); u.inner.position.y = 0.35 + Math.sin(performance.now() / 300) * 0.08; u.bub.scale.setScalar(1 + Math.sin(performance.now() / 180) * 0.04); }
    else u.inner.position.y = 0.08;
  }
}
let lastHud = '', lastPw = '', hudTick = 0, progEls = null;
let blinkT = 2, runPhase = 0, idleK = 0, idleT = 0;
// power-up outfits, parented to the body so they squash and stretch with it. Each is a small
// hand-built costume with layered parts and its own idle animation (see the frame loop).
const outfit = (() => {
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });
  const Gl = (c, k = 0.8) => M(c, { emissive: c, emissiveIntensity: k });
  const top = body.h / 2, hw = body.w / 2;
  const add = (g, m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); g.add(m); return m; };
  const leafShape = (() => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.3, 0.22, 0.22, 0.56); sh.quadraticCurveTo(0.12, 0.74, 0, 0.82); sh.quadraticCurveTo(-0.12, 0.74, -0.22, 0.56); sh.quadraticCurveTo(-0.3, 0.22, 0, 0); return sh; })();
  const leafGeo = new THREE.ExtrudeGeometry(leafShape, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 10 });

  // Ember: red bandana with knot tails, and a crown of layered flames (outer orange, inner gold, white-hot core)
  const fire = new THREE.Group(), flames = [];
  const band = add(fire, new THREE.Mesh(roundBox(body.w + 0.06, 0.11, body.w + 0.06, 0.05), M(0xd8202a)), -hw - 0.03, top - 0.13, 0); band.geometry.translate(0, 0, 0);
  for (const [rz, ry] of [[0.5, 0.25], [0.9, -0.2]]) { const t = add(fire, new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.05), M(0xd8202a)), -0.05, top - 0.2, -hw - 0.05); t.rotation.set(0.3, ry, rz); }
  for (const [x, z, h, c, k] of [[-0.18, 0, 0.36, 0xff5a1a, 0.7], [0.18, 0.02, 0.32, 0xff5a1a, 0.7], [0, -0.12, 0.42, 0xff7a1a, 0.7], [-0.06, 0.08, 0.5, 0xff8a20, 0.8], [0.08, 0.06, 0.4, 0xffc040, 0.9], [0, 0.1, 0.26, 0xfff2b0, 1.1]]) {
    const f = add(fire, new THREE.Mesh(new THREE.ConeGeometry(0.1 + h * 0.12, h, 10), Gl(c, k)), x, top + h / 2 - 0.04, z);
    f.userData.h = h; flames.push(f);
  }
  fire.userData.flames = flames;

  // Leaf Glider: a big veined leaf cape on the back, tied at the neck, plus a small sprig on the head
  const glide = new THREE.Group();
  const cape = new THREE.Group(); cape.position.set(0, top - 0.2, -hw - 0.04); glide.add(cape);
  const capeLeaf = new THREE.Mesh(leafGeo, M(0x5ccf4a, { side: THREE.DoubleSide })); capeLeaf.scale.set(2.1, 1.45, 1); capeLeaf.rotation.set(-0.15, 0, Math.PI); cape.add(capeLeaf);
  const veinM = M(0x2f8a2a);
  const rib = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.95, 0.05), veinM); rib.position.set(0, -0.5, -0.06); cape.add(rib);
  for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.26, 0.05), veinM); v.position.set(sx * 0.09, -0.28 - i * 0.2, -0.06); v.rotation.z = sx * 0.85; cape.add(v); }
  add(glide, new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 6, 12), veinM), 0, top - 0.2, -hw - 0.02);
  const sprig = add(glide, new THREE.Mesh(leafGeo, M(0x6adf5a)), 0.1, top - 0.02, 0); sprig.scale.setScalar(0.38); sprig.rotation.z = -0.5;
  glide.userData.leaf = cape;

  // Gust Cap: striped dome with a brim, gold hub and a three-blade propeller with coloured tips
  const copter = new THREE.Group();
  add(copter, new THREE.Mesh(new THREE.SphereGeometry(0.47, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), M(0x4fc3ff)), 0, top - 0.04, 0);
  const stripe = add(copter, new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.045, 8, 30), M(0xffffff)), 0, top + 0.06, 0); stripe.rotation.x = Math.PI / 2;
  const brim = add(copter, new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.05, 20, 1, false, -Math.PI / 2, Math.PI), M(0x2a8ad8)), 0, top - 0.05, 0.22); brim.scale.z = 1.1;
  add(copter, new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.16, 10), M(0xffd23a, { metalness: 0.4, roughness: 0.3 })), 0, top + 0.4, 0);
  const prop = new THREE.Group(); prop.position.y = top + 0.48; copter.add(prop);
  for (let i = 0; i < 3; i++) {
    const arm = new THREE.Group(); arm.rotation.y = i / 3 * Math.PI * 2; prop.add(arm);
    const bl = add(arm, new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.035, 0.16), M(0xffe680)), 0.3, 0, 0); bl.rotation.x = 0.25;
    add(arm, new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), M(0xff5a7a)), 0.6, 0, 0).scale.y = 0.45;
  }
  add(copter, new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), M(0xffd23a, { metalness: 0.4, roughness: 0.3 })), 0, top + 0.53, 0);
  copter.userData.prop = prop;

  // Double Jump: a pair of feathered wings, three layered feathers each, flapping from the shoulders
  const dbl = new THREE.Group(), wings = [];
  for (const sx of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(sx * (hw + 0.02), 0.2, -0.12); dbl.add(w); wings.push(w);
    for (let i = 0; i < 3; i++) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), M(i ? 0xeef4ff : 0xffffff, { emissive: 0x4f8cff, emissiveIntensity: 0.12 + i * 0.05 }));
      f.scale.set(1.3 - i * 0.25, 0.32, 0.22); f.position.set(sx * (0.2 + i * 0.03), 0.06 - i * 0.11, -0.04 * i); f.rotation.z = sx * (0.45 - i * 0.3); w.add(f);
    }
  }
  dbl.userData.wings = wings;

  // Tiny Seed: a little two-leaf sprout growing from the head
  const mini = new THREE.Group();
  add(mini, new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.24, 6), M(0x3a9a3a)), 0, top + 0.1, 0);
  for (const sx of [-1, 1]) { const l = add(mini, new THREE.Mesh(leafGeo, M(0x6adf5a)), 0, top + 0.2, 0); l.scale.setScalar(0.42); l.rotation.z = -sx * 1.05; }
  mini.userData.sway = mini;

  // Speed Boots: yellow sweatband with a lightning bolt badge and little wing fins at the temples
  const speed = new THREE.Group();
  add(speed, new THREE.Mesh(roundBox(body.w + 0.06, 0.14, body.w + 0.06, 0.05), M(0xffd23a)), -hw - 0.03, top - 0.13, 0);
  const bolt = new THREE.Shape([new THREE.Vector2(0.04, 0.12), new THREE.Vector2(-0.06, -0.01), new THREE.Vector2(0, -0.01), new THREE.Vector2(-0.03, -0.12), new THREE.Vector2(0.07, 0.02), new THREE.Vector2(0.01, 0.02)]);
  add(speed, new THREE.Mesh(new THREE.ExtrudeGeometry(bolt, { depth: 0.03, bevelEnabled: false }), Gl(0xffffff, 0.4)), 0.07, top - 0.065, hw + 0.04).scale.setScalar(0.55);
  for (const sx of [-1, 1]) { const fin = add(speed, new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 6), M(0xffffff)), sx * (hw + 0.05), top - 0.2, -0.12); fin.scale.set(0.2, 0.35, 1.4); fin.rotation.x = -0.5; }

  // Magnet: a red horseshoe magnet antenna with silver poles
  const magnet = new THREE.Group();
  add(magnet, new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.25, 6), M(0x8a8aa0, { metalness: 0.6 })), 0, top + 0.12, 0);
  const hs = add(magnet, new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.05, 10, 16, Math.PI), M(0xff3a4a)), 0, top + 0.42, 0); hs.rotation.z = Math.PI;
  for (const sx of [-1, 1]) add(magnet, new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.1), M(0xe0e0f0, { metalness: 0.7, roughness: 0.25 })), sx * 0.14, top + 0.44, 0);

  const all = { fire, glide, copter, double: dbl, mini, speed, magnet };
  for (const g of Object.values(all)) { g.visible = false; g.traverse(o => { if (o.isMesh) o.castShadow = true; }); pMesh.add(g); }
  return all;
})();
const BODY_COL = { fire: 0xff4a2a, glide: 0xff9a3a, copter: 0xff8a2a, mini: 0xc07aff, double: 0xff8a2a };

// particles + enemies
const fx = createFX(scene);
const puff = (x, y, n, spread = 3) => fx.dust(x, y, n, spread);
const enemies = createEnemies(scene, fx, LV.enemies, sfx);
let hurtCool = 0;
const posts = createCheckpoints(scene, net.room() ? CHECKPOINTS.slice(0, 1) : CHECKPOINTS, fx); /* in a room only the start post stands */
posts.activate(0, true);
// gift boxes rest on whatever solid is under them
const groundedBoxes = (LV.boxes || []).map(([x, y, k]) => {
  let top = -Infinity;
  for (const s of solids) if (!s.hidden && !s.moving && x > s.x + 0.2 && x < s.x + s.w - 0.2 && s.y + s.h <= y + 0.5) top = Math.max(top, s.y + s.h);
  return top > -Infinity ? [x, top + 1.5, k] : null; // hovers about head height: jump into it
}).filter(Boolean);
const powerBoxes = createPowerBoxes(scene, groundedBoxes, fx);
const traps = createTraps(scene, solids, LV, fx, TH, sfx);
const blocks = createBlocks(scene, solids, LV, fx, sfx, enemies);

// ---------- playing together: co-op level runtime, revive bubbles, teammates' heads, pings
const coop = COOP ? createCoop({ scene, LV, net, solids, fx, sfx }) : null;
let bub = null, atGoal = false, waitShown = false, wipeT = 0;
const myBubble = new THREE.Mesh(bubbleGeo, bubbleMat()); myBubble.visible = false; scene.add(myBubble);
// teammates are one-way platforms: stand on a buddy's head to reach high ledges (and ride along)
const heads = new Map();
function withHeads(list) {
  const ps = net.peers(); if (!ps.length) return list;
  const out = list.slice();
  for (const p of ps) {
    if (p.bub) continue;
    let h = heads.get(p.id);
    if (!h) { h = { x: p.x - 0.4, y: p.y, w: 0.8, h: 1.5, oneWay: true, head: true, dx: 0, dy: 0 }; heads.set(p.id, h); }
    h.dx = p.x - 0.4 - h.x; h.dy = p.y - h.y; h.x = p.x - 0.4; h.y = p.y;
    out.push(h);
  }
  return out;
}
// losing your last hit: alone you restart, with a team you become a bubble someone has to pop
function die(manual) {
  if (bub || finished) return;
  if (net.count() > 0 && (COOP || manual !== true)) {
    bub = { t: 0 }; deaths++; sfx('hurt'); fx.poof(body.x + body.w / 2, body.y + 0.6, 0xbfe8ff);
    Object.assign(body, { vx: 0, vy: 0, y: Math.max(body.y, 1.5) }); clearPower(); /* pits and lava: the bubble pops up above */ power.shield = false; pc.pound = null; pc.boostT = 0;
    showBanner('You\'re a bubble! Float to a teammate to be revived', 0x3a7aa8);
    return;
  }
  respawn();
}
function bubbleStep(dt) {
  const inp = readInput();
  const ux = inp.x, uy = (inp.jumpHeld ? 1 : 0) - (inp.down || keys.has('T_pound') ? 1 : 0);
  body.vx += (ux * 6.5 - body.vx) * Math.min(1, dt * 4); body.vy += (uy * 6.5 - body.vy) * Math.min(1, dt * 4);
  body.x = THREE.MathUtils.clamp(body.x + body.vx * dt, CHECKPOINTS[0][0] - 8, LV.goal[0] + 4);
  body.y = THREE.MathUtils.clamp(body.y + body.vy * dt, 0.5, 30);
  bub.t += dt;
  // a living teammate touching the bubble pops it: back in the game right there
  const cx = body.x + body.w / 2, cy = body.y + 0.75;
  const saver = net.peers().find(p => !p.bub && Math.abs(p.x - cx) < 1.45 && Math.abs(p.y + 0.75 - cy) < 1.8); /* buddy's box touches the bubble */
  if (saver && bub.t > 0.6) {
    bub = null; unstick(); body.vy = 9; hurtCool = 1.5; sfx('bonus'); fx.ring(cx, cy, 0xbfe8ff, 3.5); fx.sparkle(cx, cy, 18, 0xffffff);
    showBanner(`${saver.name} saved you!`, 0x22891f); net.event({ k: 'saved', by: saver.id });
    return;
  }
  // everyone's a bubble (or the team left): the whole team starts the level again
  const team = net.peers();
  if (!team.length || team.every(p => p.bub)) { if ((wipeT += dt) > 1.2) { net.event({ k: 'wipe' }); teamRestart(); } } else wipeT = 0;
}
// a bubble can float through walls: when it pops, lift the player clear of anything solid
function unstick() {
  const ss = solids.filter(s => !s.off && !s.oneWay && !s.head);
  const inside = () => ss.some(s => body.x < s.x + s.w && body.x + body.w > s.x && body.y < s.y + s.h && body.y + body.h > s.y);
  for (let i = 0; i < 80 && inside(); i++) body.y += 0.25;
}
let lastWipe = -1e9;
function teamRestart() {
  if (performance.now() - lastWipe < 2500) return; // everyone notices the wipe at once: restart only once
  lastWipe = performance.now();
  bub = null; wipeT = 0; waitShown = false; checkpoint = 0; coop?.reset();
  showBanner('Team down! Back to the start', 0xd0302a); respawn();
}
function coopTick() {
  if (!coop) return;
  const ps = [{ x: body.x, y: body.y, w: body.w, h: body.h, grounded: body.grounded, bub: !!bub, local: true }];
  for (const p of net.peers()) ps.push({ x: p.x - 0.4, y: p.y, w: 0.8, h: 1.5, grounded: p.grounded, bub: p.bub });
  coop.update(DT, ps, bub ? null : body, pc);
}
// ---------- Chained Mode: everyone alive is linked in id order; each player keeps their own end of the chain
const CHAINED = COOP && !!LV.chain;
let braced = false, chainTension = 0;
const byId = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
function chainLinks() {
  const all = [{ id: net.id(), me: true }, ...net.peers().filter(p => !p.bub)].sort(byId), i = all.findIndex(p => p.me);
  return [all[i - 1], all[i + 1]].filter(Boolean);
}
// move by (dx, dy) without passing through walls
function nudge(dx, dy, list) {
  const vx = body.vx, vy = body.vy, g = body.grounded;
  body.ground = null; body.grounded = false; body.vx = dx / DT; body.vy = dy / DT;
  moveAndCollide(body, DT, list);
  body.vx = vx; body.vy = body.grounded && !g ? Math.max(0, vy) : vy;
}
function chainStep() {
  chainTension = 0;
  if (!CHAINED || bub || !net.id() || window.__dbg?.noChain) return; /* noChain: test hook for teleporting players */
  const list = solids.filter(s => !s.off);
  for (const p of chainLinks()) {
    const mx = body.x + body.w / 2, my = body.y + 0.75, dx = p.x - mx, dy = p.y + 0.75 - my, d = Math.hypot(dx, dy);
    if (d > CHAIN_LEN * 3) { // joined late or got separated: come back to your buddy
      Object.assign(body, { x: p.x - body.w / 2 - 0.9, y: p.y + 0.2, vx: 0, vy: 0 }); unstick(); continue;
    }
    if (d <= CHAIN_LEN) continue;
    chainTension = Math.max(chainTension, d - CHAIN_LEN);
    // who gives way: a braced player never moves, someone in the air swings from someone on the ground
    const k = braced ? 0 : p.brace ? 1 : body.grounded && !p.grounded ? 0.25 : !body.grounded && p.grounded ? 0.75 : 0.5;
    if (!k) continue;
    const nx = dx / d, ny = dy / d, over = (d - CHAIN_LEN) * k * 0.6;
    nudge(nx * over, ny * over, list);
    // remove our share of the speed that pulls the pair apart (this is what makes you swing)
    const vRel = (body.vx - (p.vx || 0)) * nx + (body.vy - (p.grounded ? 0 : p.vy || 0)) * ny;
    if (vRel < 0) { body.vx -= vRel * nx * k; body.vy -= vRel * ny * k; }
  }
}
// the chain you see: a little rope simulation per linked pair whose links rest on the ground and drape over ledges
const chainSims = new Map(), LINKS = 18;
const linkGeo = new THREE.TorusGeometry(0.12, 0.045, 6, 14), linkMat = new THREE.MeshStandardMaterial({ color: 0xa8b0c4, metalness: 0.75, roughness: 0.3, emissive: 0x000000 });
const linkEuler = new THREE.Euler(0, 0, 0, 'ZYX');
function chainRender(dt) {
  if (!CHAINED) return;
  const ppl = [{ id: net.id(), x: body.x + body.w / 2, y: body.y + 0.7, bub: !!bub }, ...net.peers().map(p => ({ id: p.id, x: p.x, y: p.y + 0.7, bub: p.bub }))].filter(p => !p.bub && p.id).sort(byId);
  const live = new Set(), hard = solids.filter(s => !s.off && !s.oneWay);
  let tight = 0;
  for (let i = 0; i + 1 < ppl.length; i++) {
    const a = ppl[i], b = ppl[i + 1], key = a.id + '|' + b.id; live.add(key);
    let c = chainSims.get(key);
    if (!c) {
      c = { P: [], Q: [], M: [] };
      for (let k = 0; k <= LINKS; k++) { const f = k / LINKS, x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f; c.P.push([x, y]); c.Q.push([x, y]); }
      for (let k = 0; k < LINKS; k++) { const m = new THREE.Mesh(linkGeo, linkMat); m.castShadow = true; scene.add(m); c.M.push(m); }
      chainSims.set(key, c);
    }
    const { P, Q, M } = c, span = Math.hypot(b.x - a.x, b.y - a.y), seg = Math.max(CHAIN_LEN, span) / LINKS, h = Math.min(dt, 1 / 30);
    tight = Math.max(tight, span / CHAIN_LEN);
    for (let k = 1; k < LINKS; k++) { const p = P[k], q = Q[k], vx = (p[0] - q[0]) * 0.97, vy = (p[1] - q[1]) * 0.97; q[0] = p[0]; q[1] = p[1]; p[0] += vx; p[1] += vy - 30 * h * h; }
    P[0][0] = a.x; P[0][1] = a.y; P[LINKS][0] = b.x; P[LINKS][1] = b.y;
    for (let it = 0; it < 10; it++) {
      for (let k = 0; k < LINKS; k++) {
        const p = P[k], q = P[k + 1], dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1e-6, f = (d - seg) / d;
        const wp = k === 0 ? 0 : k + 1 === LINKS ? 1 : 0.5, wq = 1 - wp;
        p[0] += dx * f * wp; p[1] += dy * f * wp; q[0] -= dx * f * wq; q[1] -= dy * f * wq;
      }
      // links collide with the level: pushed out of solid blocks through the nearest face
      for (let k = 1; k < LINKS; k++) {
        const p = P[k];
        for (const s of hard) {
          if (p[0] <= s.x - 0.08 || p[0] >= s.x + s.w + 0.08 || p[1] <= s.y - 0.08 || p[1] >= s.y + s.h + 0.08) continue;
          const l = p[0] - s.x + 0.08, r = s.x + s.w + 0.08 - p[0], d = p[1] - s.y + 0.08, u = s.y + s.h + 0.08 - p[1], m = Math.min(l, r, d, u);
          if (m === u) p[1] = s.y + s.h + 0.08; else if (m === d) p[1] = s.y - 0.08; else if (m === l) p[0] = s.x - 0.08; else p[0] = s.x + s.w + 0.08;
          Q[k][0] += (p[0] - Q[k][0]) * 0.3; // friction on contact
        }
      }
    }
    for (let k = 0; k < LINKS; k++) {
      const p = P[k], q = P[k + 1], m = M[k];
      m.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, -0.12);
      linkEuler.set(k % 2 ? Math.PI / 2 : 0, 0, Math.atan2(q[1] - p[1], q[0] - p[0])); m.quaternion.setFromEuler(linkEuler);
      m.scale.set(Math.max(1.2, Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.2 * 1.1), 1, 1);
    }
  }
  for (const [key, c] of chainSims) if (!live.has(key)) { c.M.forEach(m => scene.remove(m)); chainSims.delete(key); }
  // a taut chain glows warm, so you can tell when you're holding your buddy back
  linkMat.emissive.setRGB(Math.max(0, tight - 0.97) * 6, Math.max(0, tight - 0.97) * 2, 0);
}
// ping: "over here!" marker your teammates can see (Q / ping button)
const pingMarks = [];
function pingAt(x, y, color) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.12, 8, 28), new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false }));
  m.position.set(x, y + 2.6, 0.5); m.renderOrder = 21; scene.add(m); pingMarks.push({ m, t: 3 }); fx.ring(x, y + 0.4, color, 3); sfx('checkpoint');
}
function ping() { if (!net.count()) return; pingAt(body.x + body.w / 2, body.y, 0xffd23a); net.event({ k: 'ping', x: body.x + body.w / 2, y: body.y }); }
function teamClear(nb) {
  const el = document.createElement('div'); el.id = 'teamclear'; el.className = 'panel';
  const next = coopIdx + 1 < COOP_LEVELS.length;
  el.innerHTML = `<div class="card"><h1>Team clear!</h1><p class="tl">${LV.name}</p>
    <div class="tstats"><div>${IC.coin}<b>${coinCount}<small>/${coins.total}</small></b>team coins</div><div>${IC.clock}<b>${Math.floor(runT / 60)}:${String(Math.floor(runT % 60)).padStart(2, '0')}</b>${nb ? '<em>new best!</em>' : 'time'}</div><div>${IC.flag}<b>${deaths}</b>pops</div></div>
    ${net.isHost() || !net.room() ? `<div class="btns"><button class="btn blue tmenu">Menu</button><button class="btn ${next ? 'blue' : 'green'} tagain">Again</button>${next ? '<button class="btn green tnext">Next level</button>' : ''}</div>`
      : `<p class="tl">Waiting for the host to pick what's next…</p><div class="btns"><button class="btn blue tmenu">Menu</button></div>`}</div>`;
  document.body.append(el);
  el.addEventListener('click', e => {
    const go = n => net.lead({ k: 'go', coop: n }, '?coop=' + n); // take the whole team along
    if (e.target.closest('.tnext')) go(coopIdx + 2);
    if (e.target.closest('.tagain')) go(coopIdx + 1);
    if (e.target.closest('.tmenu')) location.href = location.pathname;
  });
}
net.onEvent(m => {
  if (m.lv !== net.level) return;
  if (m.k === 'coin' && coins.take(m.i)) { coinCount++; coinPop = 0.25; }
  if (m.k === 'wipe') teamRestart();
  if (m.k === 'coins') for (const i of m.l || []) if (coins.take(i)) coinCount++;
  if (m.k === 'ping') pingAt(m.x, m.y, 0x4fd0ff);
  if (m.k === 'saved' && m.by === net.id()) { showBanner('You saved a teammate!', 0x22891f); coinCount += 3; }
});
if (COOP) setTimeout(() => showBanner(`${LV.name}: ${LV.hint}`, 0x2a62e0), 900);
const inRoom = () => document.body.classList.toggle('inroom', !!net.room()); net.onChange(inRoom); inRoom();
document.querySelector('#touch [data-k=ping]')?.addEventListener('pointerdown', e => { e.preventDefault(); ping(); });
if (params.has('x')) { window.__r = renderer; window.__scene = scene; } if (params.has('x')) window.__dbg = { blocks, body, pc, givePower, net, get coop() { return coop; } };
if (params.has('ui')) window.__menu = menu; // screenshot hook

// ---------- power-ups: one active at a time (shield stacks on top until it blocks a hit)
const power = { type: null, t: 0, shield: false };
const hudPower = document.getElementById('power');
const shieldMesh = new THREE.Mesh(new THREE.SphereGeometry(1.05, 24, 16),
  new THREE.MeshBasicMaterial({ color: 0x7cf5d0, transparent: true, opacity: 0.22, depthWrite: false }));
shieldMesh.visible = false; scene.add(shieldMesh);
// small white SVG icons for the HUD and banner
const svg = d => `<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">${d}</svg>`;
const ICONS = {
  double: svg('<path d="M5 13l7-6 7 6M5 19l7-6 7 6" fill="none" stroke-width="3"/>'),
  speed: svg('<path d="M13 2L4 14h7l-1 8 9-12h-7z" stroke-width="1"/>'),
  shield: svg('<path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z" stroke-width="1"/>'),
  fire: svg('<path d="M12 2c1 4 6 6 6 12a6 6 0 01-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-6 1-9z" stroke-width="1"/>'),
  glide: svg('<path d="M4 20C4 10 10 4 20 4c0 10-6 16-16 16z" stroke-width="1"/><path d="M5 19L15 9" stroke="#0004" stroke-width="2"/>'),
  copter: svg('<path d="M3 6h18" stroke-width="3"/><path d="M12 6v4" stroke-width="2.5"/><path d="M5 18a7 7 0 0114 0z" stroke-width="1"/>'),
  mini: svg('<ellipse cx="12" cy="15" rx="5" ry="6" stroke-width="1"/><path d="M12 9c0-3 3-5 6-5-1 3-3 5-6 5z" stroke-width="1"/>'),
  gem: svg('<circle cx="12" cy="12" r="5"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4M4.2 4.2l2.8 2.8M17 17l2.8 2.8M4.2 19.8L7 17M17 7l2.8-2.8" stroke-width="2.4" stroke-linecap="round" fill="none"/>'),
  magnet: svg('<path d="M6 3v9a6 6 0 0012 0V3" fill="none" stroke-width="4.5"/><path d="M4 3h4M16 3h4" stroke="#0005" stroke-width="3"/>'),
  star: svg('<path d="M12 2l3 6.5 7 .8-5.2 4.8 1.5 7L12 17.6 5.7 21l1.5-7L2 9.3l7-.8z" stroke-width="1"/>'),
  coins: svg('<circle cx="12" cy="12" r="9" stroke-width="0"/><path d="M12 7v10" stroke="#0004" stroke-width="2.5"/>'),
  clock: svg('<circle cx="12" cy="12" r="9" fill="none" stroke-width="2.5"/><path d="M12 7v5l3 2" fill="none" stroke-width="2.5"/>'),
};
// power-ups: abilities (Ember, Glider, Gust Cap, Tiny Seed, Double Jump) last until you get hit, which
// knocks the power off instead of sending you back; timed ones (Speed, Magnet, Star) run down
const SIZE = { w: body.w, h: body.h };
function setMini(on) {
  const cx = body.x + body.w / 2;
  if (on) { body.w = 0.5; body.h = 0.8; Object.assign(pc.t, { jumpHeight: BASE.jumpHeight * 1.12, timeToApex: BASE.timeToApex * 1.12, maxFall: BASE.maxFall * 0.7 }); }
  else {
    // only grow back if there is room overhead (else stay tiny a moment longer)
    const box = { x: cx - SIZE.w / 2, y: body.y, w: SIZE.w, h: SIZE.h };
    if (solids.some(s => !s.off && !s.oneWay && !s.hidden && box.x < s.x + s.w && box.x + box.w > s.x && box.y < s.y + s.h && box.y + box.h > s.y)) { mini.pending = true; return; }
    body.w = SIZE.w; body.h = SIZE.h; Object.assign(pc.t, { jumpHeight: BASE.jumpHeight, timeToApex: BASE.timeToApex, maxFall: BASE.maxFall });
  }
  mini.pending = false; body.x = cx - body.w / 2; pc.d = derived(pc.t);
}
const mini = { pending: false };
function givePower(type) {
  if (type === 'coins') { // coin burst instead of a power-up
    coinCount += 5; sfx('bonus');
    for (let i = 0; i < 5; i++) fx.sparkle(body.x + body.w / 2 + (Math.random() - 0.5) * 2, body.y + 1.5 + Math.random(), 6, 0xffd23a);
    showBanner(`${IC.coin} +5 Coins!`, 0xf0a800); return;
  }
  const P = POWERS[type];
  sfx('grow'); hitStop = 0.12; transformT = 0.5;
  if (type === 'shield') { power.shield = true; }
  else { clearPower(); power.type = type; power.t = P.time; }
  if (type === 'double') pc.maxAirJumps = pc.airJumps = BASE_AIR + 1;
  if (type === 'speed') { pc.t.maxRun = 14; pc.t.groundAccel = 170; pc.t.airAccel = 100; }
  if (type === 'glide') pc.glide = true;
  if (type === 'copter') pc.copter = true;
  if (type === 'mini') setMini(true);
  const col = ITEM_COLORS[type] || P.color;
  fx.ring(body.x + body.w / 2, body.y + 0.8, col, 3.5); fx.sparkle(body.x + body.w / 2, body.y + 0.8, 20, col);
  showBanner(`${ICONS[type] || ''} ${P.name}!<small>${P.tip}</small>`, P.color);
}
function clearPower() {
  if (power.type === 'double') pc.maxAirJumps = pc.airJumps = BASE_AIR;
  if (power.type === 'speed') { pc.t.maxRun = BASE.maxRun; pc.t.groundAccel = BASE.groundAccel; pc.t.airAccel = BASE.airAccel; }
  if (power.type === 'glide') pc.glide = false;
  if (power.type === 'copter') pc.copter = false;
  if (power.type === 'mini') setMini(false);
  power.type = null; power.t = 0;
}
let transformT = 0;
function showBanner(text, color) {
  const el = document.getElementById('banner');
  el.innerHTML = text; el.style.boxShadow = '0 6px 0 #' + color.toString(16).padStart(6, '0');
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
}

// ---------- input
const keys = new Set(); let jumpPressed = false, dashPressed = false, downPressed = false;
const JUMP = ['Space', 'KeyW', 'ArrowUp', 'KeyZ'], DASH = ['ShiftLeft', 'ShiftRight', 'KeyX', 'KeyK'];
const dbg = document.getElementById('dbg');
addEventListener('keydown', e => {
  if (e.repeat) return;
  if (JUMP.includes(e.code)) jumpPressed = true;
  if (DASH.includes(e.code)) dashPressed = true;
  if (['ArrowDown', 'KeyS'].includes(e.code)) downPressed = true;
  if (e.code === 'KeyR') die(true);
  if (e.code === 'KeyQ') ping();
  if (net.room() && /^Digit[1-6]$/.test(e.code) && !e.repeat) net.emote(+e.code.slice(5) - 1);
  if (e.code === 'F1' || e.code === 'Backquote') { e.preventDefault(); dbg.style.display = dbg.style.display === 'block' ? 'none' : 'block'; }
  keys.add(e.code);
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
// touch pad shows on any touch screen (iPad included) and hides while a hardware keyboard is used
const setTouch = on => document.body.classList.toggle('touchui', on);
if (navigator.maxTouchPoints > 0 || 'ontouchstart' in window) setTouch(true);
addEventListener('touchstart', () => setTouch(true), { passive: true });
addEventListener('keydown', e => { if (!e.code.startsWith('F')) setTouch(false); });
const buzz = ms => navigator.vibrate?.(ms);
// action buttons: press = trigger, release = let go
document.querySelectorAll('#touch button[data-k=jump], #touch button[data-k=dash], #touch button[data-k=pound]').forEach(b => {
  const k = 'T_' + b.dataset.k;
  b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); b.classList.add('on'); keys.add(k); buzz(8);
    if (k === 'T_jump') jumpPressed = true; if (k === 'T_dash') dashPressed = true; if (k === 'T_pound') downPressed = true; });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => b.addEventListener(t, () => { keys.delete(k); b.classList.remove('on'); }));
  b.addEventListener('contextmenu', e => e.preventDefault());
});
// move pad: one thumb, slide between left and right without lifting
{
  const pad = document.getElementById('movepad'), [bl, br] = pad.querySelectorAll('button');
  let id = null;
  const set = dir => { keys.delete('T_left'); keys.delete('T_right'); bl.classList.toggle('on', dir < 0); br.classList.toggle('on', dir > 0);
    if (dir) keys.add(dir < 0 ? 'T_left' : 'T_right'); };
  const at = e => { const r = pad.getBoundingClientRect(); return e.clientX < r.left + r.width / 2 ? -1 : 1; };
  pad.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; pad.setPointerCapture?.(id); set(at(e)); buzz(5); });
  pad.addEventListener('pointermove', e => { if (e.pointerId === id) { const d = at(e); if (!keys.has(d < 0 ? 'T_left' : 'T_right')) { set(d); buzz(4); } } });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => pad.addEventListener(t, e => { if (e.pointerId === id) { id = null; set(0); } }));
  pad.addEventListener('contextmenu', e => e.preventDefault());
}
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
    const gd = (gp.axes[1] || 0) > 0.5 || gp.buttons[13]?.pressed;
    if (gd && !readInput.gpDn) downPressed = true; readInput.gpDn = gd;
    down ||= gd;
  }
  const inp = { x, down, jumpHeld, jumpPressed, dashPressed, downPressed };
  // with Ember, the dash button throws a fireball instead
  if (dashPressed && power.type === 'fire') { inp.dashPressed = false; inp.fire = true; }
  jumpPressed = dashPressed = downPressed = false;
  return inp;
}

// ---------- game state
let checkpoint = 0, deaths = 0, time = 0;
const hud = document.getElementById('hud');
const PAR = Math.round(LV.goal[0] / 4.5 / 5) * 5 + 10; // target time to beat (seconds)
let runT = 0; // the level's run clock (stops at the goal)
const BEST_KEY = COOP ? 'best_coop' + coopIdx : 'best_' + levelIdx;
const BEST = parseFloat(localStorage.getItem(BEST_KEY)) || 0;
let hitStop = 0;
function respawn() {
  const [x, y] = CHECKPOINTS[checkpoint];
  Object.assign(body, { x: x + spawnShift(), y, vx: 0, vy: 0 }); deaths++; squash = 0.25; camShake = 0.12;
  enemies.reset(); traps.reset(); blocks.reset(); hurtCool = 0.6; clearPower(); power.shield = false; pc.pound = null; pc.boostT = 0;
  fx.dust(x + 0.4, y + 0.3, 14, 4); fx.ring(x + 0.4, y + 0.6, 0xffe066, 3);
  camX = x; camY = y; // snap the camera instead of a long swoop back
  const fl = document.getElementById('flash'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');
}

// one hit: a shield absorbs it, otherwise back to the checkpoint. Invincibility ignores traps too.
function damage(fromTrap) {
  if (hurtCool > 0 || (fromTrap && power.type === 'star')) return;
  if (power.shield) { // shield pops instead of you
    power.shield = false; hurtCool = 1.2; sfx('shieldpop');
    body.vy = 9; body.vx = -pc.facing * 8;
    fx.ring(body.x + body.w / 2, body.y + 0.75, 0x7cf5d0, 4); fx.sparkle(body.x + body.w / 2, body.y + 0.75, 14, 0x7cf5d0);
  } else if (power.type && power.type !== 'star') { // the power-up takes the hit
    const col = ITEM_COLORS[power.type] || 0xffffff; clearPower(); hurtCool = 1.6; sfx('shrink'); hitStop = 0.15; camShake = 0.1;
    body.vy = 8; body.vx = -pc.facing * 6;
    fx.poof(body.x + body.w / 2, body.y + 0.7, col); fx.ring(body.x + body.w / 2, body.y + 0.7, col, 3);
  } else { sfx('hurt'); fx.poof(body.x + body.w / 2, body.y + 0.6, 0xffb070); die(); }
}
const updateTraps = dt => traps.update(dt, body);
const trapHit = () => traps.hits(body);

const DT = 1 / 120;
let lastX = body.x, lastY = body.y;
let acc = 0, last = performance.now(), squash = 1, camX = body.x, camY = body.y, lookAhead = 0;
let prevVy = 0, stepT = 0, camShake = 0, coinPop = 0, throwT = 0, spinT = 0, gemPop = 0; // player-interaction VFX state
function fixedStep() {
  time += DT; if (!finished) runT += DT;
  for (const m of movers) {
    const off = Math.sin(time * m.speed) * m.range;
    const ca = time * m.speed; // 'c': circling the origin point
    const nx = m.axis === 'x' ? m.ox + off : m.axis === 'c' ? m.ox + Math.cos(ca) * m.range : m.ox;
    const ny = m.axis === 'y' ? m.oy + off : m.axis === 'c' ? m.oy + Math.sin(ca) * m.range : m.oy;
    m.dx = nx - m.x; m.dy = ny - m.y; m.x = nx; m.y = ny;
  }
  updateTraps(DT);
  if (bub) { bubbleStep(DT); coopTick(); enemies.update(DT * FOE_TEMPO, { x: -999, y: -999, w: 0, h: 0, vx: 0, vy: 0 }, {}); return; } // a bubble floats free until a teammate pops it
  traps.push(body, DT); // water currents and bubble vents
  const warp = traps.portal(body); // rift portals: come out at the exit with your momentum
  if (warp) { fx.ring(body.x + body.w / 2, body.y + 0.8, 0xc070ff, 2.5); Object.assign(body, { x: warp[0], y: warp[1] + 0.05 }); camX = body.x; camY = body.y; fx.ring(body.x + body.w / 2, body.y + 0.8, 0xc070ff, 3); fx.sparkle(body.x + body.w / 2, body.y + 0.8, 14, 0xd8a0ff); sfx('bonus'); }
  prevVy = body.vy; const prevVx = body.vx;
  const inp = readInput();
  // chained: hold down on the ground to brace (you can't be dragged, your buddy hangs from you)
  braced = CHAINED && body.grounded && (inp.down || keys.has('T_pound')) && !inp.jumpHeld;
  if (braced) { inp.x = 0; squash = Math.min(squash, 0.88); }
  if (inp.fire) { if (blocks.throwFire(body.x + body.w / 2 + pc.facing * 0.5, body.y + body.h * 0.6, pc.facing)) { squash = 0.85; throwT = 0.18; } }
  blocks.preStep(body);
  pc.step(DT, inp, withHeads(solids.filter(s => !s.off)));
  blocks.afterStep(body, pc, prevVy);
  chainStep();
  coopTick();
  if (blocks.boosted) { blocks.boosted = false; sfx('boost'); fx.ring(body.x + body.w / 2, body.y + 0.5, 0x5ef0ff, 2.4); camShake = 0.05; }
  if (mini.pending && power.type !== 'mini') setMini(false);
  // running: little dust kicks per stride; sharp turn: skid burst; wall slide: scraping dust
  stepT -= DT;
  if (body.grounded && Math.abs(body.vx) > 4 && stepT <= 0) { stepT = 0.16; fx.dust(body.x + body.w / 2 - Math.sign(body.vx) * 0.3, body.y + 0.05, 2, 1.2); }
  if (body.grounded && Math.sign(prevVx) !== Math.sign(body.vx) && Math.abs(prevVx) > 5) fx.dust(body.x + body.w / 2, body.y + 0.05, 7, 3);
  if (!body.grounded && body.wall && body.vy < -1 && stepT <= 0) { stepT = 0.06; fx.dust(body.x + (body.wall > 0 ? body.w : 0), body.y + 1, 1, 0.8, 0xffffff); }
  for (const ev of pc.events) {
    if (ev === 'jump') { sfx('jump'); squash = 1.35; fx.takeoff(body.x + body.w / 2, body.y); }
    if (ev === 'walljump') { sfx('walljump'); squash = 1.3; puff(body.x + (pc.lastWall > 0 ? body.w : 0), body.y + 0.6, 8); }
    if (ev === 'land') { // impact scales with how hard you came down
      const k = THREE.MathUtils.clamp(-prevVy / 30, 0.2, 0.7);
      sfx('land'); squash = 1 - 0.3 * k; fx.impact(body.x + body.w / 2, body.y, (k - 0.2) / 0.5);
      if (k >= 0.7) camShake = 0.08;
    }
    if (ev === 'poundstart') { sfx('poundstart'); squash = 0.8; }
    if (ev === 'poundland') {
      sfx('pound'); camShake = 0.14; hitStop = 0.05; squash = 0.55;
      fx.impact(body.x + body.w / 2, body.y, 1); fx.ring(body.x + body.w / 2, body.y + 0.2, 0xffffff, 3.2);
      enemies.smash(body.x + body.w / 2, body.y + 0.3, 1.9); // shockwave knocks out foes beside you
      coop?.pounded(body); // pound plates launch whoever is on the linked pad
    }
    if (ev === 'spin') { sfx('spin'); squash = 1.3; fx.ring(body.x + body.w / 2, body.y + 0.4, 0x4fc3ff, 2.6); for (let i = 0; i < 8; i++) fx.dust(body.x + body.w / 2, body.y, 1, 4, 0xe8f6ff); spinT = 0.6; }
    if (ev === 'dash') { sfx('dash'); puff(body.x + body.w / 2, body.y + 0.7, 10, 5); fx.ring(body.x + body.w / 2, body.y + 0.7, 0xffc070, 2.2); }
  }
  hurtCool -= DT;
  const hit = enemies.update(DT * FOE_TEMPO, body, { invincible: power.type === 'star' });
  if (body.grounded) stompChain = 0;
  if (hit === 'stomp') stompPts += 200 * (stompChain + 1); /* combos are worth more */
  if (hit === 'stomp' && ++stompChain >= 2) { // bounce from foe to foe without landing: combo coins
    coinCount += stompChain - 1; sfx('coin', Math.pow(2, Math.min(12, stompChain * 2) / 12)); fx.sparkle(body.x + body.w / 2, body.y + 1, 10 + stompChain * 3, 0xffd23a);
    showBanner(`Combo x${stompChain}! +${stompChain - 1}`, 0xff8a1e);
  }
  if (hit === 'stomp') { sfx('stomp'); body.vy = 13; squash = 1.4; pc.canDash = true; hitStop = 0.07; camShake = 0.08; }
  else if (hit === 'bonk') sfx('stomp');
  else if (hit === 'hit') damage();
  if (trapHit()) damage(true);
  if (SWIM && pc.events.includes('dash') && !body.grounded) pc.airJumps = 0; // a dash in water spends your swim stroke
  for (const ev of pc.events) if (ev === 'doublejump') {
    if (SWIM) { for (let i = 0; i < 6; i++) fx.sparkle(body.x + body.w / 2 + (Math.random() - 0.5) * 0.6, body.y + Math.random() * 0.4, 1, 0xd8f4ff); }
    sfx('jump'); squash = 1.3; fx.ring(body.x + body.w / 2, body.y, 0x4fc3ff, 1.8); fx.sparkle(body.x + body.w / 2, body.y, 6, 0x4fc3ff);
  }
  const box = powerBoxes.update(DT, body);
  if (box) givePower(box);
  const item = blocks.update(DT, body, solids, power.type === 'magnet');
  if (item) givePower(item);
  if (blocks.coins) { coinCount += blocks.coins; blocks.coins = 0; coinPop = 0.25; }
  if (blocks.gemFlash) { blocks.gemFlash = 0; gemPop = 0.4; hitStop = 0.1; showBanner(`${IC.sun} Sun Coin ${blocks.gemCount}/3`, 0xf0a000); }
  if (power.type && POWERS[power.type].time && (power.t -= DT) <= 0) clearPower();
  // bounce pads
  if (body.grounded && body.ground?.spring) {
    sfx('spring'); body.vy = 24; body.grounded = false; pc.jumping = false; pc.canDash = true; squash = 1.5;
    body.ground.squish = 0.25; fx.ring(body.x + body.w / 2, body.y + 0.2, 0xff4f6e, 2.5); fx.dust(body.x + body.w / 2, body.y, 8, 3);
  }
  if (hazard && !body.grounded && body.y < HAZARD_Y - 0.1) {
    sfx('splash');
    fx.dust(body.x + body.w / 2, HAZARD_Y + 0.2, 16, 5, TH.hazard === 'lava' ? 0xff8a3a : 0xdff6ff); die();
  }
  if (body.y < -5) die(); // bottomless pits end quickly
  if (!net.room()) CHECKPOINTS.forEach(([x, y], i) => { // no checkpoints when playing together: the team gets through as one
    if (i > checkpoint && Math.abs(body.x - x) < 1.5 && Math.abs(body.y - y) < 2.5) {
      sfx('checkpoint'); checkpoint = i; posts.activate(i);
      fx.sparkle(x + 0.8, y + 1.7, 16, 0x7cf5d0); fx.ring(x + 0.8, y + 1.7, 0x7cf5d0, 4);
    }
  });
  const [gx, gy] = LV.goal;
  atGoal = Math.abs(body.x + body.w / 2 - gx) < (COOP ? 2.5 : 1) && body.y > gy - 0.5 && body.y < gy + 4.5;
  // co-op: the level ends only when the whole team stands at the flag
  const teamHere = !COOP || net.peers().every(p => p.goal && !p.bub);
  if (COOP && atGoal && !teamHere && !waitShown) { waitShown = true; showBanner('Wait for your team at the flag!', 0x2a62e0); }
  if (!finished && atGoal && teamHere) {
    finished = true; sfx('goal');
    const hk = THREE.MathUtils.clamp((body.y - gy) / 4, 0, 1), bonus = Math.round(hk * 4) * 5; // grab the flag high for a bonus
    if (bonus) { coinCount += bonus; setTimeout(() => showBanner(`${IC.coin} Flag bonus +${bonus}`, 0xf0a800), 300); }
    const gemsTotal = blocks.saveGems(); menu.gems = { got: blocks.gemCount, total: gemsTotal };
    for (let i = 0; i < 5; i++) fx.sparkle(gx + (Math.random() - 0.5) * 2, gy + 1 + Math.random() * 3, 14, 0xffe066);
    fx.ring(gx, gy + 2, 0xffe066, 6);
    const nb = !BEST || runT < BEST; if (nb) localStorage.setItem(BEST_KEY, runT.toFixed(2));
    if (COOP) setTimeout(() => teamClear(nb), 700);
    else setTimeout(() => menu.complete(coinCount, coins.total, deaths, runT, nb), 700);
  }
}

// fewer, bigger meshes: each platform, prop and the goal becomes one mesh per look (after the traps have tinted theirs)
for (const g of STATIC) { const pad = g.userData.pad; if (pad) bake(pad); bake(g, pad ? [pad] : []); }
bake(goal, [goal.userData.star, goal.userData.flag, goal.userData.ring]);
// everything that stays near its own spot may be skipped while it is far off screen (see drawScene)
STATIC.forEach(o => { o.userData.cull = true; });
const aimLights = poolLights(scene);
// colours above are authored in sRGB; convert once now that output is sRGB-encoded
const seen = new Set();
scene.traverse(o => [].concat(o.material || []).forEach(m => {
  if (seen.has(m) || m.map) return; seen.add(m);
  m.color?.convertSRGBToLinear(); m.emissive?.convertSRGBToLinear();
}));
[scene.background, scene.fog.color].forEach(c => c.convertSRGBToLinear());

// camera distance adapts to the screen: keep ~25 units of level visible across, within sane height limits,
// so phones in landscape aren't zoomed way out (tiny hero) and portrait isn't a narrow keyhole
let camDist = 19;
// Blossom level: pink petals drifting down and sideways across the view, tumbling as they fall
const petals = TH.label === 'Blossom' && (() => {
  const N = 70, geo = new THREE.CircleGeometry(0.09, 6); geo.scale(1.6, 1, 1);
  const im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffb8d8, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }), N);
  im.frustumCulled = false; im.userData.live = true; scene.add(im);
  const list = Array.from({ length: N }, () => ({ x: (Math.random() - 0.5) * 40, y: Math.random() * 18, z: -6 + Math.random() * 12, s: 0.6 + Math.random() * 0.8, p: Math.random() * 6 }));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3();
  return dt => list.forEach((pt, i) => {
    pt.p += dt; pt.y -= dt * (0.6 + pt.s * 0.4); pt.x += dt * (0.5 + Math.sin(pt.p * 1.3) * 0.6);
    if (pt.y < camY - 8) { pt.y = camY + 10; pt.x = camX + (Math.random() - 0.4) * 36; }
    if (pt.x < camX - 22) pt.x += 44; else if (pt.x > camX + 22) pt.x -= 44;
    e.set(pt.p * 2, pt.p * 1.4, pt.p); q.setFromEuler(e); sc.setScalar(pt.s);
    im.setMatrixAt(i, m.compose(new THREE.Vector3(pt.x, pt.y, pt.z), q, sc));
  }) || (im.instanceMatrix.needsUpdate = true);
})();
// Void: glowing nebula clouds and twinkling stars layered over the painting, slowly drifting and breathing
const nebula = false && (() => {
  const cloud = (h1, h2, seed) => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 46; i++) { // many soft blobs along a curling filament
      const t = i / 46, px = 128 + Math.cos(t * 5 + seed) * 70 * t + (r() - 0.5) * 50, py = 128 + Math.sin(t * 4 + seed) * 60 * t + (r() - 0.5) * 50, rad = 20 + r() * 50;
      const g = x.createRadialGradient(px, py, 0, px, py, rad), hue = h1 + (h2 - h1) * r();
      g.addColorStop(0, `hsla(${hue},85%,60%,0.09)`); g.addColorStop(1, `hsla(${hue},90%,50%,0)`);
      x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    }
    const tx = new THREE.CanvasTexture(c); tx.encoding = THREE.sRGBEncoding; return tx;
  };
  const layers = [[280, 320, 7, -0.28, 0.28, 0.45], [190, 240, 31, 0.32, 0.3, 0.4], [300, 340, 113, 0.05, 0.18, 0.5]].map(([h1, h2, sd, x, y, sz]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cloud(h1, h2, sd), transparent: true, blending: THREE.AdditiveBlending, fog: false, depthWrite: false }));
    m.position.set(x, y, 0.03); m.scale.set(sz, sz * 1.6, 1); m.renderOrder = -8; sky.add(m);
    return { m, x, y, ph: sd };
  });
  const sc = document.createElement('canvas'); sc.width = sc.height = 32; const sx = sc.getContext('2d');
  const sg = sx.createRadialGradient(16, 16, 0, 16, 16, 16); sg.addColorStop(0, '#fff'); sg.addColorStop(0.2, 'rgba(230,210,255,0.8)'); sg.addColorStop(1, 'rgba(200,160,255,0)');
  sx.fillStyle = sg; sx.fillRect(0, 0, 32, 32);
  const starMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, blending: THREE.AdditiveBlending, fog: false, depthWrite: false });
  const stars = Array.from({ length: 60 }, () => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), starMat.clone()); m.position.set(Math.random() - 0.5, Math.random() * 0.9 - 0.4, 0.04);
    m.renderOrder = -8; sky.add(m); return { m, s: 0.004 + Math.random() * 0.01, p: Math.random() * 9, f: 1 + Math.random() * 3 };
  });
  let t = 0;
  return dt => {
    t += dt; const asp = sky.scale.y / sky.scale.x;
    for (const L of layers) {
      L.m.rotation.z = Math.sin(t * 0.05 + L.ph) * 0.15;
      L.m.position.x = L.x + Math.sin(t * 0.03 + L.ph) * 0.03; L.m.position.y = L.y + Math.cos(t * 0.04 + L.ph) * 0.02;
      L.m.material.opacity = 0.5 + Math.sin(t * 0.4 + L.ph) * 0.2;
    }
    for (const s of stars) { const k = 0.5 + 0.5 * Math.sin(t * s.f + s.p); s.m.scale.set(s.s * asp * (0.6 + k), s.s * (0.6 + k), 1); s.m.material.opacity = 0.3 + k * 0.7; }
  };
})();
// Reef: shafts of sunlight swaying down through the water and bubbles rising past the camera
const reefFx = TH.underwater && (() => {
  // god rays: soft-edged beams (feathered sides, fading with depth) that sway, breathe and flicker independently
  const c = document.createElement('canvas'); c.width = 128; c.height = 512; const x = c.getContext('2d');
  for (let i = 0; i < 128; i++) { // each column: bright core, feathered edges; beam widens toward the bottom
    const u = Math.abs(i / 127 - 0.5) * 2, a = Math.pow(1 - u, 2.2);
    const g = x.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, `rgba(235,252,255,${0.75 * a})`); g.addColorStop(0.45, `rgba(200,245,255,${0.35 * a})`); g.addColorStop(1, 'rgba(200,245,255,0)');
    x.fillStyle = g; x.fillRect(i, 0, 1, 512);
  }
  const rayTex = new THREE.CanvasTexture(c);
  const rayGeo = new THREE.PlaneGeometry(1, 1); { const p = rayGeo.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setX(i, p.getX(i) * 2.4); } // fan out downward
  const rays = Array.from({ length: 9 }, (_, i) => {
    const m = new THREE.Mesh(rayGeo, new THREE.MeshBasicMaterial({ map: rayTex, transparent: true, blending: THREE.AdditiveBlending, fog: false, depthWrite: false, opacity: 0.3 }));
    const w = 0.04 + Math.random() * 0.07;
    m.position.set(-0.5 + i * 0.12 + Math.random() * 0.05, 0.12, 0.03); m.scale.set(w, 1.05, 1); m.rotation.z = -0.18; m.renderOrder = -8; sky.add(m);
    return { m, p: Math.random() * 9, f: 0.4 + Math.random() * 0.6, x0: m.position.x };
  });
  // shimmering glow where the light enters at the surface
  const sc2 = document.createElement('canvas'); sc2.width = 4; sc2.height = 128; const sx2 = sc2.getContext('2d');
  const sg2 = sx2.createLinearGradient(0, 0, 0, 128); sg2.addColorStop(0, 'rgba(220,250,255,0.55)'); sg2.addColorStop(1, 'rgba(220,250,255,0)');
  sx2.fillStyle = sg2; sx2.fillRect(0, 0, 4, 128);
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.3), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc2), transparent: true, blending: THREE.AdditiveBlending, fog: false, depthWrite: false }));
  surf.position.set(0, 0.35, 0.03); surf.renderOrder = -8; sky.add(surf);  const N = 60, geo = new THREE.SphereGeometry(0.07, 8, 6);
  const im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xe0f8ff, transparent: true, opacity: 0.55 }), N);
  im.frustumCulled = false; im.userData.live = true; scene.add(im);
  const list = Array.from({ length: N }, () => ({ x: (Math.random() - 0.5) * 40, y: Math.random() * 18, z: -5 + Math.random() * 10, s: 0.5 + Math.random() * 1.4, p: Math.random() * 6 }));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), v = new THREE.Vector3();
  let t = 0;
  return dt => {
    t += dt;
    for (const r of rays) {
      r.m.rotation.z = -0.18 + Math.sin(t * 0.25 * r.f + r.p) * 0.05; r.m.position.x = r.x0 + Math.sin(t * 0.15 + r.p) * 0.02;
      r.m.material.opacity = Math.max(0, 0.2 + Math.sin(t * 0.6 * r.f + r.p) * 0.14 + Math.sin(t * 3.1 + r.p * 2) * 0.03);
    }
    surf.material.opacity = 0.8 + Math.sin(t * 1.3) * 0.15;
    list.forEach((b, i) => {
      b.p += dt; b.y += dt * (0.8 + b.s * 0.5); b.x += Math.sin(b.p * 3) * dt * 0.3;
      if (b.y > camY + 10) { b.y = camY - 8; b.x = camX + (Math.random() - 0.5) * 36; }
      if (b.x < camX - 22) b.x += 44; else if (b.x > camX + 22) b.x -= 44;
      sc.setScalar(b.s); im.setMatrixAt(i, m4.compose(v.set(b.x, b.y, b.z), q, sc));
    });
    im.instanceMatrix.needsUpdate = true;
  };
})();
// Sky Ruins: floating islands with ruined pillars and waterfalls drifting in the distance, plus puffy clouds
const ruinsFx = TH.label === 'Ruins' && (() => {
  const L = LV.goal[0] + 30, rnd = (() => { let s = 99; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const grassM = new THREE.MeshStandardMaterial({ color: 0x4aa88a, roughness: 0.8, flatShading: true });
  const rockM = new THREE.MeshStandardMaterial({ color: 0x7a6ab0, roughness: 0.9, flatShading: true });
  const stoneM = new THREE.MeshStandardMaterial({ color: 0xa8a0d0, roughness: 0.85, flatShading: true });
  const crysM = new THREE.MeshStandardMaterial({ color: 0x70d8ff, emissive: 0x40a0ff, emissiveIntensity: 1, roughness: 0.3 });
  const cloudM = new THREE.MeshStandardMaterial({ color: 0xf8f2ff, roughness: 1, emissive: 0x8a80d0, emissiveIntensity: 0.3 });
  const cloudShade = new THREE.MeshStandardMaterial({ color: 0xb0a0e8, roughness: 1, emissive: 0x5a50a0, emissiveIntensity: 0.3 });
  const wc = document.createElement('canvas'); wc.width = 32; wc.height = 128; const wx = wc.getContext('2d');
  for (let i = 0; i < 40; i++) { wx.fillStyle = `rgba(255,255,255,${0.3 + Math.random() * 0.6})`; wx.fillRect(Math.random() * 32, Math.random() * 128, 1 + Math.random() * 3, 10 + Math.random() * 30); }
  const wTex = new THREE.CanvasTexture(wc); wTex.wrapT = THREE.RepeatWrapping;
  const waterM = new THREE.MeshBasicMaterial({ map: wTex, color: 0xb0e0ff, transparent: true, opacity: 0.85, depthWrite: false });
  const items = [];
  // rock underside: jittered cone, vertex-coloured from lilac under the grass to deep indigo at the tip
  const rockGeo = (() => {
    const geo = new THREE.ConeGeometry(1.9, 3.4, 12, 6); geo.rotateX(Math.PI); const p = geo.attributes.position, col = [];
    const top = new THREE.Color(0x9a8ad8), bot = new THREE.Color(0x30286a), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), k = (y + 1.7) / 3.4, n = Math.sin(p.getX(i) * 3.1) * Math.cos(p.getZ(i) * 2.7);
      if (y > -1.65) { p.setX(i, p.getX(i) * (1 + n * 0.12)); p.setZ(i, p.getZ(i) * (1 + n * 0.12)); p.setY(i, y + n * 0.12); }
      c.copy(bot).lerp(top, Math.pow(k, 0.8)).convertSRGBToLinear(); if (Math.abs(n) > 0.6) c.multiplyScalar(0.8); // darker strata bands
      col.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals(); return geo;
  })();
  const rockVC = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true });
  const lipM = new THREE.MeshStandardMaterial({ color: 0x3a9078, roughness: 0.85 });
  const bushM = new THREE.MeshStandardMaterial({ color: 0x8a5ad0, roughness: 0.8 });
  const island = (x, y, z, s) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g);
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(2, 1.95, 0.35, 14), grassM));
    const rock = new THREE.Mesh(rockGeo, rockVC); rock.position.y = -1.85; rock.rotation.y = rnd() * 6; g.add(rock);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, d = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.35 + rnd() * 0.3, 5), lipM); d.rotation.x = Math.PI; d.position.set(Math.cos(a) * 1.92, -0.3, Math.sin(a) * 1.92); g.add(d); } // grass drips over the edge
    for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.35, 0), rockM); b.position.set(-1.2 + rnd() * 2.4, -2.8 - rnd() * 1.5, rnd() - 0.5); b.userData.orbit = rnd() * 6; g.add(b); } // loose chunks below
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.28 + rnd() * 0.15, 10, 8), bushM); b.scale.y = 0.7; b.position.set(-1.4 + rnd() * 2.8, 0.25, 0.6 + rnd() * 0.8); g.add(b); }
    const kind = rnd();
    if (kind < 0.55) { // ruined colonnade with bases, capitals and a lintel
      for (let i = 0; i < 3; i++) {
        const h = 0.8 + rnd() * 1.6, cx = -1.1 + i * 1.1;
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.15, 0.5), stoneM); base.position.set(cx, 0.25, -0.3); g.add(base);
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, h, 10), stoneM); c.position.set(cx, 0.32 + h / 2, -0.3); g.add(c);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.45), stoneM); cap.position.set(cx, 0.38 + h, -0.3); cap.rotation.z = (rnd() - 0.5) * 0.3; g.add(cap);
      }
      if (rnd() < 0.6) { const lint = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.3, 0.45), stoneM); lint.position.set(-0.55, 2.5, -0.3); lint.rotation.z = -0.08; g.add(lint); }
    } else {
      for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.3 + rnd() * 0.25, 0), crysM); c.scale.y = 1.9; c.position.set(-0.3 + i * 0.4, 0.7, (rnd() - 0.5) * 0.6); c.rotation.z = (i - 1) * 0.3; g.add(c); }
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.03, 6, 30), crysM); halo.position.y = 1.1; halo.rotation.x = 1.3; g.add(halo); g.userData.halo = halo;
    }
    if (rnd() < 0.5) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 6), waterM); w.position.set(0.6, -3, 1.6); g.add(w);
      const mist = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), cloudM); mist.scale.set(1.4, 0.6, 1); mist.position.set(0.6, -6, 1.6); g.add(mist);
    }
    shadeGradient(g, [rockVC, waterM, crysM, cloudM]);
    bake(g, g.userData.halo ? [g.userData.halo] : [], true);
    items.push({ g, y, p: rnd() * 6 });
  };  const cloud = (x, y, z, s) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g);
    for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.8 + rnd() * 0.6, 14, 10), cloudM); b.position.set(-1.6 + i * 0.8, Math.sin(i) * 0.3 + (i % 2) * 0.35, rnd() * 0.4); b.scale.y = 0.8; g.add(b); }
    const under = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8), cloudShade); under.scale.set(2.6, 0.45, 1); under.position.y = -0.4; g.add(under);
    bake(g, [], true); items.push({ g, y, p: rnd() * 6, cloud: true, x });
  };
  for (let x = -20; x < L; x += 10 + rnd() * 10) island(x, 2 + rnd() * 10, -22 - rnd() * 20, 0.8 + rnd() * 1.2);
  for (let x = -20; x < L; x += 7 + rnd() * 8) cloud(x, -6 + rnd() * 18, -10 - rnd() * 30, 1 + rnd() * 1.5);
  for (let x = -20; x < L; x += 14 + rnd() * 10) cloud(x, -7 - rnd() * 2, -3 - rnd() * 4, 1.5 + rnd()); // low clouds below the path
  let t = 0;
  return dt => {
    t += dt; wTex.offset.y += dt * 1.2;
    for (const it of items) { if (it.g.userData.halo) it.g.userData.halo.rotation.z = t * 0.6; it.g.position.y = it.y + Math.sin(t * 0.5 + it.p) * (it.cloud ? 0.2 : 0.4); if (it.cloud) it.g.position.x = it.x + Math.sin(t * 0.1 + it.p) * 1.5; }
  };
})();
// Haunted Hollow: low fog banks rolling along behind the path, and blue will-o'-wisps bobbing about
const graveFx = TH.label === 'Graveyard' && (() => {
  // seamless wispy fog strip: hundreds of soft puffs (wrapped at the edges so it tiles), layered at
  // two scales, feathered top and bottom, then blurred smooth
  const fogTex = (seed, tint) => {
    const W = 512, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const puff = (px, py, rad, a) => { for (const ox of [-W, 0, W]) { const g = x.createRadialGradient(px + ox, py, 0, px + ox, py, rad); g.addColorStop(0, `rgba(${tint},${a})`); g.addColorStop(1, `rgba(${tint},0)`); x.fillStyle = g; x.fillRect(px + ox - rad, py - rad, rad * 2, rad * 2); } };
    for (let i = 0; i < 90; i++) puff(r() * W, 64 + (r() - 0.5) * 44, 40 + r() * 40, 0.07);   // broad body
    for (let i = 0; i < 200; i++) puff(r() * W, 64 + (r() - 0.5) * 70, 10 + r() * 18, 0.05); // curly wisps
    x.globalCompositeOperation = 'destination-in';
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    const o = document.createElement('canvas'); o.width = W; o.height = H; const ox = o.getContext('2d'); ox.filter = 'blur(3px)';
    for (const dx of [-W, 0, W]) ox.drawImage(c, dx, 0); // blur across the wrap so the tile edge stays seamless
    const tx = new THREE.CanvasTexture(o); tx.wrapS = THREE.RepeatWrapping; return tx;
  };
  const L = LV.goal[0] + 60, banks = [];
  // one continuous fog body behind the path (tall, feathered top and bottom), plus a second copy of the
  // same strip sliding the other way inside it so the wisps churn instead of reading as separate lanes
  for (const [sp, op, sd] of [[0.1, 0.7, 11], [-0.06, 0.45, 29]]) {
    const tx = fogTex(sd, '195,185,255'); tx.repeat.x = L / 40;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(L, 9), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, opacity: op, fog: false }));
    m.position.set(L / 2 - 30, -0.5, sp > 0 ? -6 : -6.05); scene.add(m); banks.push({ tx, sp, m, op, p: sd });
  }  const N = 26, im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0x8ad0ff }), N);
  const halo = new THREE.InstancedMesh(new THREE.SphereGeometry(0.25, 8, 6), new THREE.MeshBasicMaterial({ color: 0x4a90ff, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false }), N);
  im.frustumCulled = halo.frustumCulled = false; im.userData.live = halo.userData.live = true; scene.add(im, halo);
  const w = Array.from({ length: N }, () => ({ x: (Math.random() - 0.5) * 40, y: Math.random() * 7, z: -6 + Math.random() * 8, p: Math.random() * 9 }));
  const flash = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xd8d0ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, fog: false, depthWrite: false }));
  flash.position.z = 0.05; flash.renderOrder = -7; sky.add(flash);
  const bolt = (() => { const pts = []; let x = 0, y = 0.5; while (y > -0.1) { pts.push(new THREE.Vector3(x, y, 0.06)); x += (Math.random() - 0.5) * 0.06; y -= 0.05; } return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xf0e8ff, transparent: true, opacity: 0, fog: false })); })();
  sky.add(bolt);
  let nextStrike = 4, strikeT = 0;
  const batGeo = new THREE.BufferGeometry(); batGeo.setAttribute('position', new THREE.Float32BufferAttribute([-0.4, 0.1, 0, 0, 0, 0, -0.15, -0.1, 0, 0.4, 0.1, 0, 0, 0, 0, 0.15, -0.1, 0], 3));
  const bats = Array.from({ length: 7 }, () => { const m = new THREE.Mesh(batGeo, new THREE.MeshBasicMaterial({ color: 0x140a28, side: THREE.DoubleSide })); scene.add(m); return { m, x: camX + (Math.random() - 0.5) * 50, y: 4 + Math.random() * 6, z: -8 - Math.random() * 8, sp: 2 + Math.random() * 2, p: Math.random() * 9 }; });
  const m4 = new THREE.Matrix4(), v = new THREE.Vector3(); let t = 0;
  return dt => {
    t += dt; for (const b of banks) { b.tx.offset.x += dt * b.sp * 0.1; b.m.material.opacity = b.op * (0.85 + Math.sin(t * 0.3 + b.p) * 0.15); }
    // lightning: a double flicker over the sky with a jagged bolt, every few seconds
    nextStrike -= dt;
    if (nextStrike <= 0) { strikeT = 0.45; nextStrike = 5 + Math.random() * 7; bolt.position.x = (Math.random() - 0.5) * 0.7; bolt.rotation.z = (Math.random() - 0.5) * 0.3; }
    if (strikeT > 0) { strikeT -= dt; const k = strikeT > 0.3 ? 1 : strikeT > 0.2 ? 0.1 : strikeT > 0.1 ? 0.7 : strikeT * 4; flash.material.opacity = k * 0.35; bolt.material.opacity = k; flash.scale.copy(sky.scale).multiplyScalar(0).addScalar(1); }
    else { flash.material.opacity = 0; bolt.material.opacity = 0; }
    for (const b of bats) { b.x += dt * b.sp; if (b.x > camX + 30) { b.x = camX - 30; b.y = camY + 3 + Math.random() * 6; }
      b.m.position.set(b.x, b.y + Math.sin(t * 3 + b.p) * 0.5, b.z); b.m.scale.set(1, Math.sin(t * 16 + b.p) * 1.2, 1); }
    w.forEach((q, i) => {
      q.p += dt; q.x += Math.sin(q.p * 0.7) * dt * 0.6;
      if (q.x < camX - 22) q.x += 44; else if (q.x > camX + 22) q.x -= 44;
      v.set(q.x, camY - 2 + q.y + Math.sin(q.p * 1.3) * 0.5, q.z); const s = 0.7 + Math.sin(q.p * 3) * 0.3;
      m4.makeScale(s, s, s).setPosition(v); im.setMatrixAt(i, m4); halo.setMatrixAt(i, m4);
    });
    im.instanceMatrix.needsUpdate = halo.instanceMatrix.needsUpdate = true;
  };
})();
// Cloud Climb: puffy cloud banks at several depths, small grassy islets, hot-air balloons and bird flocks
const skyFx = TH.label === 'Sky' && (() => {
  const L = LV.goal[0] + 40; let s = 17; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const cW = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0x8aa8e0, emissiveIntensity: 0.25 });
  const cS = new THREE.MeshStandardMaterial({ color: 0xc0d4ff, roughness: 1, emissive: 0x6080c0, emissiveIntensity: 0.25 });
  const grass = new THREE.MeshStandardMaterial({ color: 0x7ad05a, roughness: 0.8, flatShading: true }), dirt = new THREE.MeshStandardMaterial({ color: 0xb08a6a, roughness: 0.9, flatShading: true });
  const items = [];
  const cloud = (x, y, z, sc) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(sc); scene.add(g);
    const n = 4 + Math.floor(rnd() * 4);
    for (let i = 0; i < n; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.7 + rnd() * 0.7, 14, 10), cW); b.position.set((i - n / 2) * 0.85, Math.sin(i * 1.7) * 0.3 + (i % 2) * 0.4, rnd() * 0.5); b.scale.y = 0.8; g.add(b); }
    const u = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8), cS); u.scale.set(n * 0.55, 0.4, 1); u.position.y = -0.4; g.add(u);
    bake(g, [], true); items.push({ g, x, y, p: rnd() * 6, k: 'c' });
  };
  const islet = (x, y, z, sc) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(sc); scene.add(g);
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.3, 0.3, 10), grass));
    const r = new THREE.Mesh(new THREE.ConeGeometry(1.3, 2, 9), dirt); r.rotation.x = Math.PI; r.position.y = -1.15; g.add(r);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.7, 6), dirt); tr.position.set(0.3, 0.5, 0); g.add(tr);
    const cr = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), grass); cr.position.set(0.3, 1, 0); g.add(cr);
    const cl = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), cW); cl.scale.set(2, 0.5, 1.2); cl.position.y = -0.3; g.add(cl);
    bake(g, [], true); items.push({ g, x, y, p: rnd() * 6, k: 'i' });
  };
  const balloon = (x, y, z) => {
    const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
    const cols = [[0xff6a5a, 0xffd04a], [0x5ab0ff, 0xffffff], [0x8ad04a, 0xffe060]][Math.floor(rnd() * 3)];
    for (let i = 0; i < 8; i++) { const seg = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12, i / 8 * Math.PI * 2, Math.PI / 4), new THREE.MeshStandardMaterial({ color: cols[i % 2], roughness: 0.6 })); seg.scale.set(0.9, 1.1, 0.9); g.add(seg); }
    const bk = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 0.45), new THREE.MeshStandardMaterial({ color: 0x9a6a3a })); bk.position.y = -1.6; g.add(bk);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.8, 4), new THREE.MeshBasicMaterial({ color: 0x5a3a1a })); rope.position.set(dx * 0.2, -1.1, dz * 0.2); g.add(rope); }
    bake(g, [], true); items.push({ g, x, y, p: rnd() * 6, k: 'b' });
  };
  for (let x = -20; x < L; x += 6 + rnd() * 7) cloud(x, -4 + rnd() * 16, -8 - rnd() * 30, 1 + rnd() * 1.6);
  for (let x = -10; x < L; x += 12 + rnd() * 10) cloud(x, -6.5 - rnd() * 1.5, -2 - rnd() * 3, 1.4 + rnd());
  for (let x = 0; x < L; x += 22 + rnd() * 14) islet(x, 3 + rnd() * 8, -14 - rnd() * 14, 0.8 + rnd() * 0.8);
  for (let x = 15; x < L; x += 45 + rnd() * 25) balloon(x, 6 + rnd() * 6, -12 - rnd() * 10);
  // bird flocks: little V-shaped silhouettes flapping across the sky
  const birdGeo = new THREE.BufferGeometry(); birdGeo.setAttribute('position', new THREE.Float32BufferAttribute([-0.35, 0.1, 0, 0, 0, 0, 0, -0.06, 0, 0, 0, 0, 0.35, 0.1, 0, 0, -0.06, 0], 3));
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x4a5a8a, side: THREE.DoubleSide });
  const flocks = Array.from({ length: 4 }, () => { const g = new THREE.Group(); const birds = [];
    for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(birdGeo, birdMat); b.position.set(-Math.abs(i - 2) * 0.6, -Math.abs(i - 2) * 0.35 + (i % 2) * 0.1, 0); g.add(b); birds.push(b); }
    scene.add(g); return { g, birds, x: rnd() * L, y: 5 + rnd() * 8, z: -10 - rnd() * 10, sp: 1.5 + rnd() }; });
  let t = 0;
  return dt => {
    t += dt;
    for (const it of items) {
      it.g.position.y = it.y + Math.sin(t * (it.k === 'b' ? 0.4 : 0.6) + it.p) * (it.k === 'c' ? 0.25 : 0.5);
      if (it.k === 'c') it.g.position.x = it.x + Math.sin(t * 0.08 + it.p) * 2;
      if (it.k === 'b') { it.x += dt * 0.3; it.g.position.x = it.x; it.g.rotation.z = Math.sin(t * 0.7 + it.p) * 0.04; }
    }
    for (const f of flocks) {
      f.x += dt * f.sp; if (f.x > camX + 40) f.x = camX - 40;
      f.g.position.set(f.x, f.y + Math.sin(t * 0.8 + f.z) * 0.6, f.z);
      f.birds.forEach((b, i) => { b.scale.y = Math.sin(t * 10 + i) * 0.9; });
    }
  };
})();
function resize() {
  renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); fitSky();
  const viewH = THREE.MathUtils.clamp(25 / camera.aspect, 11.5, 19);
  camDist = viewH / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  document.body.classList.toggle('portrait', innerHeight > innerWidth * 1.1);
}
// iOS ignores user-scalable=no: block pinch / double-tap zoom ourselves (menus can still scroll)
['gesturestart', 'gesturechange', 'dblclick'].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));
document.addEventListener('touchmove', e => { if (e.touches.length > 1 || !e.target.closest('.card, #menu .cards, #menu .pv')) e.preventDefault(); }, { passive: false });
let lastTouchEnd = 0;
document.addEventListener('touchend', e => { const n = Date.now(); if (n - lastTouchEnd < 300 && !e.target.closest('button')) e.preventDefault(); lastTouchEnd = n; }, { passive: false });
addEventListener('orientationchange', () => setTimeout(resize, 200));
visualViewport?.addEventListener('resize', resize);
addEventListener('resize', resize); resize();

// teammates out of view: an arrow in their colour at the edge of the screen points the way
const mates = document.createElement('div'); mates.id = 'mates'; document.body.append(mates);
const mateEls = new Map(), mv = new THREE.Vector3();
// emotes: a bubble over whoever sent one (keys 1-6, or the smiley button on touch screens)
const emoLayer = document.createElement('div'); emoLayer.id = 'emos'; document.body.append(emoLayer);
const emoEls = new Map();
function emoteBubbles() {
  const who = net.room() ? [{ id: net.id(), x: body.x + body.w / 2, y: body.y }, ...net.peers()] : [], seen = new Set();
  for (const p of who) {
    const e = net.emoteOf(p.id); if (!e) continue;
    mv.set(p.x, p.y + 2.35, 0).project(camera); if (mv.z > 1) continue;
    let el = emoEls.get(p.id);
    if (!el) { el = document.createElement('span'); el.className = 'emob'; emoLayer.append(el); emoEls.set(p.id, el); }
    if (el.textContent !== e) { el.textContent = e; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
    seen.add(p.id);
    el.style.transform = `translate(${((mv.x * 0.5 + 0.5) * innerWidth).toFixed(0)}px,${((0.5 - mv.y * 0.5) * innerHeight).toFixed(0)}px)`;
  }
  for (const [id, el] of emoEls) if (!seen.has(id)) { el.remove(); emoEls.delete(id); }
}
const emoBtn = document.createElement('button'); emoBtn.id = 'emoBtn'; emoBtn.setAttribute('aria-label', 'Emotes'); emoBtn.textContent = '😀';
const emoPick = document.createElement('div'); emoPick.id = 'emoPick'; emoPick.hidden = true;
emoPick.innerHTML = net.emotes.map((e, i) => `<button data-e="${i}">${e}<small>${i + 1}</small></button>`).join('');
document.body.append(emoBtn, emoPick);
emoBtn.addEventListener('click', () => { emoPick.hidden = !emoPick.hidden; });
emoPick.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { net.emote(+b.dataset.e); emoPick.hidden = true; } });
function mateArrows() {
  const ps = finished ? [] : net.peers(), seen = new Set();
  for (const p of ps) {
    mv.set(p.x, p.y + 0.75, -0.3).project(camera);
    let el = mateEls.get(p.id);
    const off = Math.abs(mv.x) > 1.02 || Math.abs(mv.y) > 1.02 || mv.z > 1;
    if (!off) { if (el) el.hidden = true; continue; }
    if (!el) { el = document.createElement('div'); el.className = 'mate'; el.innerHTML = '<i></i><b></b>'; mates.append(el); mateEls.set(p.id, el); }
    seen.add(p.id); el.hidden = false;
    if (el.dataset.c !== p.color) { el.dataset.c = p.color; el.style.setProperty('--c', p.color); el.querySelector('b').textContent = (p.name || '?')[0].toUpperCase(); }
    const k = 0.9 / Math.max(Math.abs(mv.x), Math.abs(mv.y), 0.01), ex = mv.x * Math.min(1, k), ey = mv.y * Math.min(1, k);
    const x = (ex * 0.5 + 0.5) * innerWidth, y = (0.5 - ey * 0.5) * innerHeight, ang = Math.atan2(-mv.y, mv.x);
    el.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`; el.querySelector('i').style.transform = `rotate(${ang.toFixed(2)}rad)`;
  }
  for (const [id, el] of mateEls) if (!seen.has(id)) { if (!ps.some(p => p.id === id)) { el.remove(); mateEls.delete(id); } }
}
// keep it smooth: if frames drop (busy iPad), draw at a slightly lower resolution; raise it again when there's headroom
let resK = renderer.getPixelRatio(), resMax = resK, frameAvg = 1 / 60, resT = 0;
function autoRes(dt) {
  if (shadowHalf) renderer.shadowMap.needsUpdate = (++shadowN & 1) === 0;
  if (document.hidden || menu.isOpen()) return;
  frameAvg += (dt - frameAvg) * 0.05; resT += dt;
  if (resT < 2) return;
  if (frameAvg > 1 / 48 && resK > 0.7) { resK = Math.max(0.7, resK - 0.15); renderer.setPixelRatio(resK); resT = 0; }
  else if (frameAvg > 1 / 48 && !shadowHalf && renderer.shadowMap.enabled) { shadowHalf = true; renderer.shadowMap.autoUpdate = false; resT = 0; } // still slow at the lowest resolution: redraw shadows every other frame
  else if (frameAvg < 1 / 57 && resK < resMax && resT > 6) { resK = Math.min(resMax, resK + 0.1); renderer.setPixelRatio(resK); resT = 0; }
  else if (resT > 6) resT = 2;
}
// three walks every object of the level each frame, on screen or not: only hand it the stretch around the camera
const nearCam = o => {
  let e = o.userData.ex;
  if (!e) { const b = new THREE.Box3().setFromObject(o); e = o.userData.ex = b.isEmpty() ? [-2, 2] : [b.min.x - o.position.x, b.max.x - o.position.x]; }
  return o.position.x + e[1] > camX - 32 && o.position.x + e[0] < camX + 32;
};
let compiled = false;
function drawScene() {
  aimLights(camX);
  if (!compiled) { compiled = true; renderer.compile(scene, camera); } // all shaders up front, no hitch when something new scrolls in
  const all = scene.children;
  scene.children = all.filter(o => !o.userData.cull || nearCam(o));
  try { renderer.render(scene, camera); } finally { scene.children = all; }
}
function frame(now) {
  let dt = Math.min(0.1, (now - last) / 1000); last = now;
  // Safari and Firefox round frame times to whole milliseconds: snap to the physics beat, or the hero judders
  const beats = Math.round(dt / DT); if (beats && Math.abs(dt - beats * DT) < 0.0012) dt = beats * DT;
  acc += dt; let steps = 0;
  if (menu.isOpen()) { acc = 0; readInput(); }
  if (hitStop > 0) { hitStop -= dt; acc = 0; } // brief freeze-frame sells the impact of a stomp
  while (acc >= DT - 1e-9 && steps++ < 12) { lastX = body.x; lastY = body.y; fixedStep(); acc -= DT; }
  // draw between the last two physics steps, so motion is even on any refresh rate (not after a teleport)
  const mix = THREE.MathUtils.clamp(acc / DT, 0, 1), jumped = Math.abs(body.x - lastX) + Math.abs(body.y - lastY) > 1.5;
  const rx = jumped ? body.x : lastX + (body.x - lastX) * mix, ry = jumped ? body.y : lastY + (body.y - lastY) * mix;
  { // goal flag ripples, star spins, ring pulses
    const fl = goal.userData.flag, fp = fl.geometry.attributes.position, fb = fl.geometry.userData.base, tt = now / 1000;
    for (let i = 0; i < fp.count; i++) { const fx0 = fb[i * 3]; fp.array[i * 3 + 2] = Math.sin(fx0 * 3.2 - tt * 6) * 0.12 * fx0; fp.array[i * 3 + 1] = fb[i * 3 + 1] - Math.sin(fx0 * 2 - tt * 4) * 0.04 * fx0; }
    fp.needsUpdate = true; if (++flagTick % 3 === 0) fl.geometry.computeVertexNormals();
    goal.userData.star.rotation.y = tt * 2; goal.userData.ring.scale.setScalar(1 + Math.sin(tt * 3) * 0.08);
    if (Math.random() < dt * 3) fx.sparkle(LV.goal[0] + (Math.random() - 0.5) * 1.5, LV.goal[1] + 0.5 + Math.random() * 4, 1, 0xffe066);
  }

  // visuals: squash/stretch, lean, facing
  squash += (1 - squash) * Math.min(1, dt * 14);
  // idle: standing still eases into a gentle breathing bob (squash on the way down, stretch and lift on the way up)
  const still = body.grounded && Math.abs(body.vx) < 0.4 && pc.dashT <= 0;
  idleK += ((still ? 1 : 0) - idleK) * Math.min(1, dt * (still ? 3 : 12)); idleT += dt;
  const breath = Math.sin(idleT * 3.2) * idleK;
  const stretch = (pc.dashT > 0 ? 0.7 : squash) * (1 + breath * 0.045);
  pMesh.scale.set(1 / Math.sqrt(stretch) * (pc.dashT > 0 ? 1.4 : 1), stretch, 1 / Math.sqrt(stretch));
  pMesh.position.y = body.h / 2 * stretch + 0.08 + Math.max(0, breath) * 0.07;
  // blink, look where you're going, walk cycle / tucked feet in the air
  blinkT -= dt; if (blinkT < -0.12) blinkT = 2 + Math.random() * 3;
  const lookY = THREE.MathUtils.clamp(body.vy * 0.006, -0.06, 0.06);
  eyes.forEach(e => { e.scale.y = blinkT < 0 ? 0.15 : 1; e.position.y = 0.35 + lookY; });
  const speed = Math.abs(body.vx);
  runPhase += dt * speed * 2.2;
  feet.forEach((f, i) => {
    const ph = runPhase + i * Math.PI;
    if (body.grounded) { f.position.x = speed > 0.5 ? Math.sin(ph) * 0.18 : 0; f.position.y = 0.08 + (speed > 0.5 ? Math.max(0, Math.cos(ph)) * 0.12 : 0); }
    else { f.position.x += (-0.05 - f.position.x) * Math.min(1, dt * 12); f.position.y += (0.02 - f.position.y) * Math.min(1, dt * 12); }
    f.visible = pMesh.visible;
  });
  pGroup.position.set(rx + body.w / 2, ry, 0);
  myBubble.visible = !!bub;
  if (bub) { const now2 = performance.now(); pGroup.position.y += 0.3 + Math.sin(now2 / 300) * 0.08; myBubble.position.set(rx + body.w / 2, ry + 0.75, 0); myBubble.scale.setScalar(1 + Math.sin(now2 / 180) * 0.04); }
  for (let i = pingMarks.length - 1; i >= 0; i--) { const pm = pingMarks[i]; pm.t -= dt; pm.m.rotation.y += dt * 4; pm.m.material.opacity = Math.min(1, pm.t); if (pm.t <= 0) { scene.remove(pm.m); pingMarks.splice(i, 1); } }
  // outfits, size and power animations
  for (const [k, g] of Object.entries(outfit)) g.visible = power.type === k;
  const wantCol = new THREE.Color(net.room() && !TINT[power.type] ? net.color() : BODY_COL[power.type] || 0xff8a2a).convertSRGBToLinear();
  pMat.color.lerp(wantCol, Math.min(1, dt * 8));
  transformT = Math.max(0, transformT - dt);
  const tiny = body.h < 1 ? 0.55 : 1, flick = transformT > 0 && Math.floor(transformT * 16) % 2 ? 0.8 : 1;
  pGroup.scale.setScalar(tiny * flick * (bub ? 0.7 : 1));
  outfit.copter.userData.prop.rotation.y += dt * (spinT > 0 || (!body.grounded && pc.copter && !pc.spinReady) ? 40 : 6);
  outfit.double.userData.wings.forEach((w, i) => { w.rotation.z = Math.sin(now / 90) * (body.grounded ? 0.15 : 0.75) * (i ? 1 : -1); });
  const gliding = pc.glide && !body.grounded && body.vy < -1 && keys.size > 0;
  const cape = outfit.glide.userData.leaf, cs = gliding ? 1.45 : 0.75; // cape spreads wide and lifts while gliding
  cape.scale.x += (cs - cape.scale.x) * Math.min(1, dt * 10); cape.rotation.x += ((gliding ? -0.9 : -0.1 + Math.sin(now / 300) * 0.05) - cape.rotation.x) * Math.min(1, dt * 8);
  if (power.type === 'fire') outfit.fire.userData.flames.forEach((f, i) => { f.scale.set(1, 0.85 + Math.sin(now / 55 + i * 1.7) * 0.18, 1); f.position.x += Math.sin(now / 90 + i) * 0.0015; });
  if (power.type === 'fire' && Math.random() < dt * 6) fx.ember(body.x + body.w / 2 + (Math.random() - 0.5) * 0.4, body.y + body.h + 0.3);
  outfit.mini.userData.sway.rotation.z = Math.sin(now / 250) * 0.12;
  spinT = Math.max(0, spinT - dt); throwT = Math.max(0, throwT - dt);
  pGroup.rotation.y += ((pc.facing > 0 ? 0.35 : Math.PI - 0.35) - pGroup.rotation.y) * Math.min(1, dt * 16);
  pMesh.rotation.z = -body.vx * 0.012;
  if (pc.pound === 'wind') pMesh.rotation.z = (1 - pc.poundT / 0.16) * Math.PI * 2; // front flip into the slam
  pMesh.rotation.y = spinT > 0 ? spinT * 26 : 0;
  if (power.type === 'star') pMat.emissive.setHSL((now / 300) % 1, 1, 0.45);
  else pMat.emissive.setHex(pc.canDash ? 0x552200 : 0x111111);
  shieldMesh.visible = power.shield; shieldMesh.position.set(rx + body.w / 2, ry + body.h / 2, 0);
  shieldMesh.scale.setScalar(1 + Math.sin(now / 150) * 0.04);
  if (power.type === 'speed' && Math.abs(body.vx) > 6 && body.grounded && Math.random() < 0.5) fx.dust(body.x + body.w / 2, body.y, 1, 1, 0xffe58a);
  if (power.type === 'star' && Math.random() < 0.6) fx.sparkle(body.x + body.w / 2 + (Math.random() - 0.5), body.y + Math.random() * 1.5, 1, 0xffffff);
  posts.update(dt);
  for (const m of movers) m.mesh.position.set(m.x - m.dx * (1 - mix), m.y - m.dy * (1 - mix), 0);

  // camera: smooth follow + look-ahead
  lookAhead += (pc.facing * 3 + body.vx * 0.15 - lookAhead) * Math.min(1, dt * 2.5);
  camX += (rx + lookAhead - camX) * Math.min(1, dt * 8);
  // vertical: calm while jumping, but catches up fast when you fall or climb far from centre
  const dy = ry + 2 - camY, far = Math.abs(dy) > 3;
  camY += dy * Math.min(1, dt * (far ? 9 : body.grounded ? 6 : 2.5));
  // hard limits: the player never leaves the middle band of the screen
  camX = THREE.MathUtils.clamp(camX, rx - 6, rx + 6);
  camY = THREE.MathUtils.clamp(camY, ry - 3, ry + 5);
  // low, side-on framing: ground fills the bottom third, world reads like a diorama
  camShake = Math.max(0, camShake - dt); const sh = camShake * 1.2 * (settings.shake ? 1 : 0);
  // with on-screen buttons covering the bottom, frame the hero a bit higher
  const drop = document.body.classList.contains('touchui') ? 1.1 : 0;
  camera.position.set(camX + (Math.random() - 0.5) * sh, camY + 1.6 - drop + (Math.random() - 0.5) * sh, camDist);
  camera.lookAt(camX, camY + 0.9 - drop, 0);
  const sunX = Math.round(camX / 2) * 2; // the shadow frame moves in steps: shadow edges don't crawl while you run
  sun.position.set(sunX - 8, 18, 12); sun.target.position.set(sunX, 0, 0);
  fill.position.set(camX + 8, 4, 20); fill.target.position.set(camX, camY, 0);
  skyTex.offset.x = THREE.MathUtils.clamp(camX / (LV.goal[0] + 10), 0, 1) * (1 - skyTex.repeat.x);
  
  for (const s of solids) if (s.spring) {
    s.squish = Math.max(0, (s.squish || 0) - dt);
    s.mesh.userData.pad.position.y = 0.38 - Math.sin((s.squish / 0.25) * Math.PI) * 0.18;
  }
  updateHazard(now / 1000, dt);
  if (petals) petals(dt);
  if (nebula) nebula(dt);
  if (reefFx) reefFx(dt);
  if (ruinsFx) ruinsFx(dt);
  if (graveFx) graveFx(dt);
  if (skyFx) skyFx(dt);

  // dash afterimages + blink while invulnerable
  if (pc.dashT > 0 && (frame.g = (frame.g || 0) + dt) > 0.02) { frame.g = 0; fx.ghost(body.x + body.w / 2, body.y + body.h / 2); }
  pMesh.visible = hurtCool > 0 ? Math.floor(hurtCool * 20) % 2 === 0 : true;

  updateBuddies(dt); chainRender(dt); net.send({ x: body.x + body.w / 2, y: body.y, vx: +body.vx.toFixed(2), vy: +body.vy.toFixed(2), f: pc.facing, gr: body.grounded, br: braced ? 1 : 0, b: bub ? 1 : 0, g: atGoal ? 1 : 0, lev: coop ? coop.mask() : 0, gone: finished && !COOP, pw: power.type || 0 });
  if (coop) { let m = 0; for (const p of net.peers()) m |= p.lev; if (m) coop.applyMask(m); }
  const got = bub ? 0 : coins.update(dt, body, power.type === 'magnet');
  if (got) for (const i of coins.picked) net.event({ k: 'coin', i }); // teammates see the coin vanish and share the count
  coinStreakT = Math.max(0, coinStreakT - dt); if (!coinStreakT) coinStreak = 0;
  coinRunT = Math.max(0, coinRunT - dt); if (!coinRunT) coinRun = 0;
  if (got) { // keep grabbing coins without a 2.5 s break: every 10th in a row pays a bonus
    const tens = Math.floor(coinRun / 10); coinRun += got; coinRunT = 2.5;
    if (Math.floor(coinRun / 10) > tens) { coinCount += 5; sfx('bonus'); showBanner(`${IC.coin} Streak ${Math.floor(coinRun / 10) * 10}! +5`, 0xf0a800); }
  }
  if (got) { coinStreak = Math.min(12, coinStreak + got); coinStreakT = 0.7; sfx('coin', Math.pow(2, (coinStreak - 1) / 12)); coinCount += got; /* coin runs climb the scale */ fx.sparkle(body.x + body.w / 2, body.y + 1); coinPop = 0.25; }
  fx.update(dt);
  const pw = [];
  const hex = c => '#' + c.toString(16).padStart(6, '0');
  if (power.type) {
    const P = POWERS[power.type], pct = P.time ? Math.round(Math.max(0, power.t / P.time) * 50) * 2 : 100;
    pw.push(`<div class="pw" style="--c:${hex(P.color)}"><i>${ICONS[power.type]}</i><span>${P.name}</span>${P.time ? `<em>${Math.ceil(power.t)}s</em>` : ''}<u style="width:${pct}%"></u></div>`);
  }
  if (power.shield) pw.push(`<div class="pw" style="--c:#2fbf98"><i>${ICONS.shield}</i><span>Shield</span></div>`);
  const pwHtml = pw.join(' ');
  if (lastPw !== pwHtml) hudPower.innerHTML = lastPw = pwHtml; // (reading innerHTML back never matches)
  const dashLbl = document.querySelector('#touch [data-k=dash] span'), want = power.type === 'fire' ? 'FIRE' : 'DASH';
  if (dashLbl && dashLbl.textContent !== want) dashLbl.textContent = want;
  const X0 = CHECKPOINTS[0][0], XG = LV.goal[0];
  if (hudTick++ % 4 === 0) { // the text changes a few times a second at most
  const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, prog = x => Math.round(THREE.MathUtils.clamp((x - X0) / (XG - X0), 0, 1) * 100);
  // HUD: status column top-left (team heads, coins, sun coins), clock and score top-right, progress bar top centre
  const team = [{ name: net.name, color: '#' + pMat.color.clone().convertLinearToSRGB().getHexString(), bub: !!bub, goal: atGoal, me: true }, ...net.peers()];
  const head = p => `<i class="hd${p.bub ? ' bub' : ''}${p.goal ? ' goal' : ''}${p.me ? ' me' : ''}" style="--c:${p.color}" title="${p.name}"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><rect class="e" x="13" y="8" width="2.6" height="5.5" rx="1"/><rect class="e" x="8.6" y="8" width="2.6" height="5.5" rx="1"/></svg></i>`;
  const flagN = [atGoal, ...net.peers().map(p => p.goal)].filter(Boolean).length;
  const score = String(Math.min(999999999, coinCount * 100 + stompPts + blocks.gemCount * 1000)).padStart(9, '0');
  const hudHtml = `<div class="hl"><div class="hr1">${team.map(head).join('')}<span class="lv"><small>${COOP ? LV.tag : 'Level ' + (levelIdx + 1)}</small>${LV.name}</span>` +
    (team.length > 1 && COOP ? `<span class="fl">${IC.flag}<b>${flagN}/${team.length}</b></span>` : '') +
    (net.room() && net.status() !== 'online' ? `<span class="rc">Reconnecting…</span>` : '') + `</div>` +
    `<div class="hr3 coin">${IC.coin}<b>${String(coinCount).padStart(2, '0')}</b><small>/${coins.total}</small>${blocks.gems.map(g => `<i class="sc${g.taken ? ' on' : g.old ? ' old' : ''}">${g.taken || g.old ? IC.sun : ''}</i>`).join('')}</div></div>` +
    `<div class="hrt"><div class="clk${runT > PAR ? ' over' : ''}">${IC.clock}<b>${fmt(runT)}</b><small>${BEST ? 'best ' + fmt(BEST) : 'par ' + fmt(PAR)}</small></div><div class="score">${score}</div>` +
    (blocks.switchT > 0 ? `<div class="sw">${IC.clock}<b>${Math.ceil(blocks.switchT)}</b></div>` : '') +
    `<div class="prog"><u></u>` + (net.room() ? [] : CHECKPOINTS.slice(1)).map(([cx], i) => `<em class="${i < checkpoint ? 'on' : ''}" style="left:${prog(cx)}%"></em>`).join('') +
    net.peers().map(p => `<i class="op" style="background:${p.color}"></i>`).join('') + `<i class="me"></i></div></div>`;
  if (hudHtml !== lastHud) { lastHud = hudHtml; hud.innerHTML = hudHtml; progEls = null; }
  }
  // markers move by style only: rebuilding the HUD re-parses every icon, which costs frames on iPads
  if (!progEls) { const pr = hud.querySelector('.prog'); progEls = pr && { u: pr.querySelector('u'), me: pr.querySelector('.me'), op: [...pr.querySelectorAll('.op')] }; }
  if (progEls) {
    const set = (el, k, v) => { if (el && el.style[k] !== v) el.style[k] = v; };
    const pf = x => (THREE.MathUtils.clamp((x - X0) / (XG - X0), 0, 1) * 100).toFixed(1) + '%';
    set(progEls.u, 'width', pf(body.x)); set(progEls.me, 'left', pf(body.x)); net.peers().forEach((p, i) => set(progEls.op[i], 'left', pf(p.x)));
  }
  coinPop = Math.max(0, coinPop - dt); const ce = hud.querySelector('.hr3.coin');
  if (ce) ce.style.transform = coinPop > 0 ? `scale(${1 + coinPop * 0.8})` : '';
  if (dbg.style.display === 'block') dbg.textContent =
    `pos  ${body.x.toFixed(2)}, ${body.y.toFixed(2)}\nvel  ${body.vx.toFixed(2)}, ${body.vy.toFixed(2)}\n` +
    `grounded ${body.grounded}  wall ${body.wall}\ncoyote ${pc.coyote.toFixed(3)}  buffer ${pc.buffer.toFixed(3)}\n` +
    `dash ${pc.canDash ? 'ready' : 'used'}  g ${pc.d.gravity.toFixed(1)}  jv ${pc.d.jumpVel.toFixed(1)}`;
  mateArrows(); emoteBubbles();
  autoRes(dt);
  if (!menu.covers()) drawScene();
  requestAnimationFrame(frame);
}
// static instanced decoration (moss, flowers, studs): give each mesh bounds that cover its instances so it can be culled
{ const mm = new THREE.Matrix4(), v = new THREE.Vector3();
  scene.traverse(o => {
    if (!o.isInstancedMesh || o.frustumCulled || o.userData.live) return;
    const gb = o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere), box = new THREE.Box3();
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mm); v.copy(gb.center).applyMatrix4(mm); const r = gb.radius * mm.getMaxScaleOnAxis(); box.expandByPoint(v.clone().addScalar(r)).expandByPoint(v.clone().addScalar(-r)); }
    const g = new THREE.BufferGeometry(); g.index = o.geometry.index; for (const k in o.geometry.attributes) g.setAttribute(k, o.geometry.attributes[k]);
    g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); o.geometry = g; o.frustumCulled = true;
  });
}
requestAnimationFrame(frame);
