// Play together, no server to run: one device hosts a room (4-letter code), the others
// join with the code. Devices connect straight to each other (WebRTC data channels via
// PeerJS); PeerJS's free public service is only used to introduce the devices.
// The host relays everything, so every player sees every other player.
// The room survives level changes: the code is kept for the browser session and
// everybody reconnects automatically after the page reloads into the next level.
const COLORS = ['#4fb0ff', '#ff5a7a', '#5ee06a', '#c07aff', '#ffd23a', '#2fe0d0', '#ff9a3a', '#ff7ad8'];
const NAME_KEY = 'lanternrun.name', ROOM_KEY = 'lanternrun.room';
const PREFIX = 'lanternrun-v1-';
const SEND_MS = 33; // ~30 updates a second
const MAX_PLAYERS = 4;
const QUICK = ['QMAA', 'QMAB', 'QMAC', 'QMAD', 'QMAE', 'QMAF']; // public rooms for Quick Match (no server: first one with space wins)

function loadPeerJS() {
  if (window.Peer) return Promise.resolve();
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
    s.onload = res; s.onerror = rej; document.head.appendChild(s);
  });
}
const hashColor = id => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return COLORS[h % COLORS.length]; };

export function createNet(level) {
  const peers = new Map();       // id -> remote player
  const conns = new Map();       // host: peerId -> DataConnection; client: 'host' -> DataConnection
  const listeners = new Set(), evListeners = new Set();
  let peer = null, status = 'offline', lastSend = 0, retry = null, myId = '', note = '', rtt = 0, pingT = null, handT = null, idTries = 0;
  let name = localStorage.getItem(NAME_KEY) || 'Player ' + (10 + Math.floor(Math.random() * 90));
  let room = JSON.parse(sessionStorage.getItem(ROOM_KEY) || 'null'); // { code, host: bool }
  // invite links: ?join=ABCD drops you straight into that room
  const inv = new URLSearchParams(location.search).get('join');
  if (inv && /^[A-Za-z]{4}$/.test(inv)) { room = { code: inv.toUpperCase(), host: false }; sessionStorage.setItem(ROOM_KEY, JSON.stringify(room)); }
  const changed = () => listeners.forEach(f => { try { f(); } catch {} });

  function receive(m, from) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'bye') { peers.delete(m.id); changed(); return; }
    if (m.t === 'ping') { from?.open && from.send({ t: 'pong', ts: m.ts }); return; }
    if (m.t === 'pong') { rtt = Math.round(performance.now() - m.ts); return; }
    if (m.t === 'full') { note = 'Room ' + room.code + ' is full'; changed(); if (room.quick) nextQuick(); else api.leave(); return; }
    if (m.t === 'ev') { evListeners.forEach(f => f(m)); return; }
    if (m.t !== 'st' || typeof m.x !== 'number') return;
    let p = peers.get(m.id);
    const isNew = !p;
    if (!p) { p = { id: m.id, color: hashColor(m.id), x: m.x, y: m.y, rx: m.x, ry: m.y }; peers.set(m.id, p); }
    if (p.lv !== m.lv) { p.x = p.rx = m.x; p.y = p.ry = m.y; }
    Object.assign(p, { tx: m.x, ty: m.y, vx: m.vx || 0, vy: m.vy || 0, f: m.f || 1, lv: m.lv, name: String(m.n || 'Player').slice(0, 16),
      bub: !!m.b, goal: !!m.g, gone: !!m.gone, lev: m.lev || 0, seen: performance.now(), grounded: !!m.gr, pound: !!m.pd, brace: !!m.br });
    if (isNew) changed();
  }
  // host: forward a client's message to every other client
  function relay(m, fromId) {
    for (const [id, c] of conns) if (id !== fromId && c.open) try { c.send(m); } catch {}
  }
  function wire(c, isHostSide) {
    c.on('data', m => {
      if (!m || typeof m !== 'object') return;
      if (m.t === 'ping' || m.t === 'pong') { receive(m, c); return; }
      if (isHostSide) { if (m.t === 'ev') m.from = c.peer; else m.id = c.peer; relay(m, c.peer); receive(m, c); } // events keep their own id (lever, plate...)
      else receive(m, c);
    });
    c.on('close', () => {
      if (isHostSide) { conns.delete(c.peer); peers.delete(c.peer); relay({ t: 'bye', id: c.peer }); changed(); }
      else {
        if (conns.get('host') !== c) return; // we closed it ourselves (leaving, full room)
        // the host went away: try to get back in (a level change reloads the host's page for a moment);
        // if the host is really gone, the player with the lowest id takes over the room under the same code
        const hostId = PREFIX + room.code, rest = [myId, ...[...peers.keys()].filter(id => id !== hostId && performance.now() - peers.get(id).seen < 4000)].sort();
        conns.delete('host'); peers.clear(); status = 'connecting'; note = 'Reconnecting…'; changed(); scheduleJoin();
        clearTimeout(handT);
        handT = setTimeout(() => {
          if (!room || room.host || status === 'online') return;
          if (rest[0] === myId) { note = 'Host left, you are the new host'; room = { ...room, host: true }; save(); restart(); }
          else note = 'Host left, waiting for the new host…';
          changed();
        }, 7000);
      }
    });
    c.on('error', () => {});
  }
  function scheduleJoin() { clearTimeout(retry); retry = setTimeout(() => room && !room.host && connectToHost(), 1500); }
  function connectToHost() {
    if (!peer || peer.destroyed || peer.disconnected) return;
    const c = peer.connect(PREFIX + room.code, { reliable: true, serialization: 'json' });
    let ok = false;
    c.on('open', () => { ok = true; conns.set('host', c); status = 'online'; note = ''; if (room.quick) { delete room.claim; save(); } changed(); });
    wire(c, false);
    setTimeout(() => { if (!ok && room && !room.host) { try { c.close(); } catch {} if (room.quick) { claimQuick(); return; } note = 'Looking for room ' + room.code + '…'; changed(); scheduleJoin(); } }, 5000);
  }
  function start() {
    if (!room) return;
    status = 'connecting'; changed();
    loadPeerJS().then(() => {
      const id = room.host ? PREFIX + room.code : undefined;
      peer = new window.Peer(id, { debug: 0 });
      peer.on('open', pid => {
        myId = pid; idTries = 0;
        if (room.host) { status = 'online'; note = ''; if (room.claim) { delete room.claim; save(); } changed(); } else connectToHost();
      });
      peer.on('connection', c => {
        if (!room?.host) { c.close(); return; }
        c.on('open', () => {
          if (conns.size >= MAX_PLAYERS - 1) { try { c.send({ t: 'full' }); } catch {} setTimeout(() => c.close(), 300); return; }
          conns.set(c.peer, c); changed();
        });
        wire(c, true);
      });
      peer.on('error', e => {
        if (e.type === 'unavailable-id' && room.claim) { room = { ...room, host: false, claim: false }; save(); restart(); return; } // someone else just opened this quick room: join it
        if (e.type === 'unavailable-id') { // our old page still holds the code for a moment: try again
          if (++idTries > 4) { idTries = 0; room = { ...room, host: false }; save(); note = 'Rejoining the room…'; changed(); restart(); return; } // someone took over as host meanwhile
          note = 'Reopening room…'; changed(); try { peer.destroy(); } catch {} setTimeout(start, 1500); return;
        }
        if (e.type === 'peer-unavailable') { if (room.quick) { claimQuick(); return; } note = 'No room ' + room.code + ' yet…'; changed(); scheduleJoin(); return; }
        if (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error') { status = 'offline'; note = 'No internet connection'; changed(); setTimeout(() => { try { peer.destroy(); } catch {} start(); }, 3000); }
      });
      peer.on('disconnected', () => { try { peer.reconnect(); } catch {} });
    }).catch(() => { status = 'offline'; note = 'Could not load the online module (no internet?)'; changed(); });
  }
  addEventListener('pagehide', () => { try { peer?.destroy(); } catch {} });
  const save = () => room ? sessionStorage.setItem(ROOM_KEY, JSON.stringify(room)) : sessionStorage.removeItem(ROOM_KEY);
  function restart() { clearTimeout(retry); try { peer?.destroy(); } catch {} peer = null; conns.clear(); setTimeout(start, 400); }
  // Quick Match: nobody hosts this public room yet, so we open it (if someone beats us to it, we join theirs)
  function claimQuick() { note = 'Opening a public room…'; room = { ...room, host: true, claim: true }; save(); changed(); restart(); }
  function nextQuick() { const i = QUICK.indexOf(room.code) + 1; if (i >= QUICK.length) { api.leave(); note = 'All public rooms are full, try again soon'; changed(); return; } room = { code: QUICK[i], host: false, quick: true }; save(); changed(); restart(); }
  // latency: every 2 s ask the other side to echo a timestamp
  pingT = setInterval(() => { for (const c of conns.values()) if (c.open) try { c.send({ t: 'ping', ts: performance.now() }); } catch {} }, 2000);
  start();

  function sendAll(m) {
    for (const c of conns.values()) if (c.open) try { c.send(m); } catch {}
  }
  const live = () => [...peers.values()].filter(p => performance.now() - p.seen < 4000);

  const api = {
    get name() { return name; },
    setName(n) { name = String(n).trim().slice(0, 16) || name; localStorage.setItem(NAME_KEY, name); },
    status: () => status,
    note: () => note,
    room: () => room,
    isHost: () => !!room?.host,
    id: () => myId,
    color: () => hashColor(myId),
    host() {
      const A = 'ABCDEFGHJKMNPQRSTUVWXYZ';
      const code = Array.from({ length: 4 }, () => A[Math.floor(Math.random() * A.length)]).join('');
      this.leave(); room = { code, host: true }; sessionStorage.setItem(ROOM_KEY, JSON.stringify(room)); start();
    },
    join(code) {
      code = String(code).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); if (code.length !== 4) return false;
      this.leave(); room = { code, host: false }; sessionStorage.setItem(ROOM_KEY, JSON.stringify(room)); start(); return true;
    },
    leave() {
      clearTimeout(retry); clearTimeout(handT); sendAll({ t: 'bye', id: myId });
      try { peer?.destroy(); } catch {}
      peer = null; conns.clear(); peers.clear(); room = null; status = 'offline'; note = ''; sessionStorage.removeItem(ROOM_KEY); changed();
    },
    onChange: f => listeners.add(f),
    onEvent: f => evListeners.add(f),
    // co-op events (levers, coins, launches...): delivered to everyone else in the room
    event(e) { const m = { t: 'ev', lv: level, ...e, from: myId }; if (room?.host) relay(m, null); else sendAll(m); },
    // remote players glide toward where they are *now*: last report pushed forward by its velocity
    update(dt) {
      const now = performance.now();
      for (const p of peers.values()) {
        const age = Math.min(0.12, (now - p.seen) / 1000);
        const ex = p.tx + p.vx * age, ey = p.ty + (p.grounded ? 0 : p.vy * age);
        const k = Math.min(1, dt * 22);
        const px = p.x, py = p.y;
        p.x += (ex - p.x) * k; p.y += (ey - p.y) * k;
        if (Math.abs(ex - p.x) > 4 || Math.abs(ey - p.y) > 4) { p.x = ex; p.y = ey; } // teleports (respawn, portal)
        p.dx = p.x - px; p.dy = p.y - py;
      }
    },
    send(st) {
      const now = performance.now();
      if (!conns.size || now - lastSend < SEND_MS) return;
      lastSend = now;
      const m = { t: 'st', id: myId, lv: level, n: name, ...st };
      sendAll(m);
    },
    peers: () => level === null || level < 0 ? [] : live().filter(p => p.lv === level && !p.gone),
    level,
    everyone: () => live(),
    count() { return this.peers().length; },
    rtt: () => rtt,
    quick() { this.leave(); room = { code: QUICK[0], host: false, quick: true }; save(); start(); },
  };
  return api;
}
