// Play together, no server to run: one device hosts a room (4-letter code), the others
// join with the code. Devices connect straight to each other (WebRTC data channels via
// PeerJS); PeerJS's free public service is only used to introduce the devices.
// The host relays everything, so every player sees every other player.
// The room survives level changes: the code is kept for the browser session and
// everybody reconnects automatically after the page reloads into the next level.
const COLORS = ['#4fb0ff', '#ff5a7a', '#5ee06a', '#c07aff', '#ffd23a', '#2fe0d0', '#ff9a3a', '#ff7ad8'];
const NAME_KEY = 'lanternrun.name', ROOM_KEY = 'lanternrun.room', COLOR_KEY = 'lanternrun.color';
const PREFIX = 'lanternrun-v1-';
// A reloading page can't get its old PeerJS id back for a while (the server holds it until it notices
// the old page is gone), so each room has a few id slots: a host that reloads (every level change)
// takes the next slot, and players knock on all of them.
const SLOTS = 3, hostId = (code, k) => PREFIX + code + '-' + k;
// cubic Hermite between two samples; tangents that disagree with the actual move (pushing into a wall,
// a bounce) are trimmed so the curve never overshoots
function herm(p0, p1, m0, m1, f) {
  const d = p1 - p0, lim = Math.abs(d) * 3 + 0.2;
  if (Math.abs(d) > 4) return f < 0.5 ? p0 : p1;
  m0 = Math.max(-lim, Math.min(lim, m0)); m1 = Math.max(-lim, Math.min(lim, m1));
  const f2 = f * f, f3 = f2 * f;
  return (2 * f3 - 3 * f2 + 1) * p0 + (f3 - 2 * f2 + f) * m0 + (-2 * f3 + 3 * f2) * p1 + (f3 - f2) * m1;
}
const THREE_clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SEND_MS = 25; // ~40 updates a second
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

// ---- Relay fallback ----
// A direct WebRTC link is often blocked (school/home routers, mobile data, iPads on some Wi-Fi).
// When it doesn't open in a few seconds, messages go through a free public MQTT broker over a
// secure WebSocket instead: slower (~100 ms) but it gets through almost any network.
const Q = new URLSearchParams(location.search);
for (const k of ['broker', 'nortc']) if (Q.has(k)) sessionStorage.setItem('lanternrun.' + k, Q.get(k)); // test hooks survive level changes
const BK = sessionStorage.getItem('lanternrun.broker');
const BROKERS = BK ? [BK] : ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const NO_RTC = sessionStorage.getItem('lanternrun.nortc') !== null; // test hook: pretend direct links never open
const te = new TextEncoder(), td = new TextDecoder();
const mStr = s => { const b = te.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
const mPkt = (h, body) => { const len = []; let n = body.length; do { let d = n & 127; n >>= 7; if (n) d |= 128; len.push(d); } while (n); return new Uint8Array([h, ...len, ...body]); };
// minimal MQTT 3.1.1 client: connect, subscribe, QoS 0 publish, keep-alive
function mqttConnect(onMsg) {
  return new Promise((res, rej) => {
    let k = 0;
    const tryNext = () => {
      if (k >= BROKERS.length) { rej(new Error('no broker')); return; }
      const url = BROKERS[k++]; let ws, done = false, buf = new Uint8Array(0), ka = null;
      const fail = () => { if (done) return; done = true; try { ws.close(); } catch {} tryNext(); };
      const t = setTimeout(fail, 5000);
      try { ws = new WebSocket(url, 'mqtt'); } catch { clearTimeout(t); fail(); return; }
      ws.binaryType = 'arraybuffer';
      const cli = {
        up: false, onclose: null,
        pub(topic, str) { if (cli.up) try { ws.send(mPkt(0x30, [...mStr(topic), ...te.encode(str)])); } catch {} },
        sub(topic) { if (cli.up) try { ws.send(mPkt(0x82, [0, 1, ...mStr(topic), 0])); } catch {} },
        close() { cli.up = false; clearInterval(ka); try { ws.close(); } catch {} },
      };
      ws.onopen = () => ws.send(mPkt(0x10, [...mStr('MQTT'), 4, 2, 0, 40, ...mStr('lr' + Math.random().toString(36).slice(2, 12))]));
      ws.onerror = () => fail();
      ws.onclose = () => { clearInterval(ka); if (!done) { fail(); return; } if (cli.up) { cli.up = false; cli.onclose?.(); } };
      ws.onmessage = e => {
        const a = new Uint8Array(e.data), nb = new Uint8Array(buf.length + a.length); nb.set(buf); nb.set(a, buf.length); buf = nb;
        for (;;) { // split the stream into MQTT packets
          let n = 0, mul = 1, i = 1, d;
          do { if (i >= buf.length) return; d = buf[i++]; n += (d & 127) * mul; mul *= 128; } while (d & 128);
          if (buf.length < i + n) return;
          const type = buf[0] >> 4, body = buf.subarray(i, i + n); buf = buf.slice(i + n);
          if (type === 2) { // CONNACK
            clearTimeout(t);
            if (body[1] !== 0) { fail(); return; }
            done = true; cli.up = true; ka = setInterval(() => { try { ws.send(new Uint8Array([0xC0, 0])); } catch {} }, 20000); res(cli);
          } else if (type === 3) { // PUBLISH (QoS 0)
            const tl = (body[0] << 8) | body[1], topic = td.decode(body.subarray(2, 2 + tl));
            try { onMsg(topic, JSON.parse(td.decode(body.subarray(2 + tl)))); } catch {}
          }
        }
      };
    };
    tryNext();
  });
}
// looks like a PeerJS DataConnection, so the rest of the code doesn't care which way messages travel
function relayConn(peerId, send) {
  const h = {};
  const c = {
    peer: peerId, open: true, relay: true, last: performance.now(), closed: false,
    send: m => m && m.bye ? send({ bye: 1 }) : send({ m }),
    close() { if (c.closed) return; c.closed = true; c.open = false; send({ bye: 1 }); c.emit('close'); },
    on(ev, f) { (h[ev] ||= []).push(f); },
    emit(ev, x) { (h[ev] || []).forEach(f => { try { f(x); } catch {} }); },
  };
  return c;
}

export function createNet(level) {
  const peers = new Map();       // id -> remote player
  const conns = new Map();       // host: peerId -> DataConnection; client: 'host' -> DataConnection
  const listeners = new Set(), evListeners = new Set();
  let unav = 0, mq = null, mqP = null, joinSeq = 0, failT = null, relayT = null;
  let peer = null, status = 'offline', lastSend = 0, retry = null, myId = '', note = '', rtt = 0, pingT = null, handT = null, idTries = 0;
  let name = localStorage.getItem(NAME_KEY) || 'Player ' + (10 + Math.floor(Math.random() * 90));
  let room = JSON.parse(sessionStorage.getItem(ROOM_KEY) || 'null'); // { code, host: bool }
  // invite links: ?join=ABCD drops you straight into that room
  const inv = new URLSearchParams(location.search).get('join');
  if (inv && /^[A-Za-z]{4}$/.test(inv)) { room = { code: inv.toUpperCase(), host: false }; sessionStorage.setItem(ROOM_KEY, JSON.stringify(room)); }
  // your colour: picked in the Online panel (or random the first time) and sent with every update
  let myColor = localStorage.getItem(COLOR_KEY), autoColor = !COLORS.includes(myColor) || localStorage.getItem(COLOR_KEY + '.auto') === '1';
  if (!COLORS.includes(myColor)) { myColor = COLORS[Math.floor(Math.random() * COLORS.length)]; localStorage.setItem(COLOR_KEY, myColor); localStorage.setItem(COLOR_KEY + '.auto', '1'); } // keep it across levels
  const changed = () => listeners.forEach(f => { try { f(); } catch {} });

  function receive(m, from) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'bye') { peers.delete(m.id); changed(); return; }
    if (m.t === 'ping') { from?.open && from.send({ t: 'pong', ts: m.ts }); return; }
    if (m.t === 'pong') { rtt = Math.round(performance.now() - m.ts); return; }
    if (m.t === 'full') { note = 'Room ' + room.code + ' is full'; changed(); if (room.quick) nextQuick(); else api.leave(); return; }
    if (m.t === 'ev') { if (m.k === 'emo' && m.from) { emos.set(m.from, { e: m.e | 0, t: performance.now() }); changed(); } evListeners.forEach(f => f(m)); return; }
    if (m.t !== 'st' || typeof m.x !== 'number') return;
    let p = peers.get(m.id);
    const isNew = !p;
    if (!p) { p = { id: m.id, x: m.x, y: m.y, buf: [] }; peers.set(m.id, p); }
    const col = COLORS.includes(m.c) ? m.c : p.color || hashColor(m.id); if (p.color !== col) { p.color = col; if (!isNew) changed(); }
    // two players with the same colour: whoever never picked one moves to a free colour
    if (autoColor && col === myColor && m.id < myId) { const used = new Set([...peers.values()].map(q => q.color)); myColor = COLORS.find(c => !used.has(c)) || myColor; localStorage.setItem(COLOR_KEY, myColor); changed(); }
    const now = performance.now();
    if (p.lv !== m.lv) { p.x = m.x; p.y = m.y; p.buf = []; p.pt = undefined; }
    // snapshots carry the sender's clock: arrival jitter is smoothed out by playing them back a few ms late
    const ts = typeof m.ts === 'number' ? m.ts : now;
    if (p.lastTs !== undefined && ts <= p.lastTs) return; // unordered channel: an older update arrived late, skip it
    p.lastTs = ts;
    const off = now - ts; // clock offset + travel time; the smallest seen is the best guess of the offset
    p.off = p.off === undefined ? off : Math.min(off, p.off + (now - (p.la ?? now)) * 0.02); p.la = now; // let it creep up slowly (per second, not per packet) if clocks drift
    const late = off - p.off; p.jit = p.jit === undefined ? late : p.jit * 0.95 + late * 0.05;
    (p.buf ||= []).push({ ts, x: m.x, y: m.y, vx: m.vx || 0, vy: m.vy || 0, gr: !!m.gr });
    if (p.buf.length > 30) p.buf.shift();
    if (m.n) p.name = String(m.n).slice(0, 16);
    Object.assign(p, { vx: m.vx || 0, vy: m.vy || 0, f: m.f || 1, lv: m.lv,
      rd: !!m.rd, pk: m.pk | 0, bub: !!m.b, goal: !!m.g, gone: !!m.gone, lev: m.lev || 0, pw: typeof m.pw === 'string' ? m.pw : 0, seen: now, grounded: !!m.gr, pound: !!m.pd, brace: !!m.br });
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
      if (isHostSide) { if (conns.get(c.peer) !== c) return; /* an older, replaced link to the same player */ conns.delete(c.peer); changed(); } // keep them listed: a page reload (level change) or a network blip reconnects in a few seconds; they only drop if they stay silent
      else {
        if (conns.get('host') !== c) return; // we closed it ourselves (leaving, full room)
        // the host went away: try to get back in (a level change reloads the host's page for a moment);
        // if the host is really gone, the player with the lowest id takes over the room under the same code
        const rest = [myId, ...[...peers.keys()].filter(id => !id.startsWith(PREFIX) && performance.now() - peers.get(id).seen < 9000)].sort();
        conns.delete('host'); peers.clear(); status = 'connecting'; note = 'Reconnecting…'; changed(); scheduleJoin();
        clearTimeout(handT);
        handT = setTimeout(() => {
          if (!room || room.host || status === 'online') return;
          if (rest[0] === myId) { note = 'Host left, you are the new host'; room = { ...room, host: true }; save(); restart(); }
          else note = 'Host left, waiting for the new host…';
          changed();
        }, 15000); // generous: an iPad can take a while to load the next level
      }
    });
    c.on('error', () => {});
  }
  function scheduleJoin() { clearTimeout(retry); retry = setTimeout(() => room && !room.host && connectToHost(), 1500); }
  // Try a direct link first; if it hasn't opened after a moment also knock through the relay.
  // Whichever answers first is used.
  function adopt(c, seq) {
    const cur = conns.get('host');
    if (cur && cur.relay && !c.relay && seq === joinSeq && room && !room.host) { // a direct link came through after all: switch off the slow relay
      conns.set('host', c); relayIn.delete('host'); cur.closed = true; cur.open = false; try { cur.send({ bye: 1 }); } catch {} changed(); return;
    }
    if (seq !== joinSeq || cur || !room || room.host) { if (c.relay) c.closed = true; else try { c.close(); } catch {} return; }
    clearTimeout(failT); clearTimeout(relayT);
    conns.set('host', c); status = 'online'; note = ''; if (room.quick) { delete room.claim; save(); } changed();
    if (c.relay) upgrade(seq);
  }
  // stuck on the relay (slow, 15 updates a second): keep trying for a direct link in the background
  function upgrade(seq, n = 0) {
    setTimeout(() => {
      const cur = conns.get('host');
      if (seq !== joinSeq || !cur?.relay || !room || room.host || n > 12) return;
      if (peer && !peer.destroyed && !peer.disconnected && !NO_RTC) for (let k = 0; k < SLOTS; k++) {
        const c = peer.connect(hostId(room.code, k), { reliable: false, serialization: 'json' });
        c.on('open', () => adopt(c, seq)); wire(c, false);
      }
      upgrade(seq, n + 1);
    }, 3000 + n * 1000);
  }
  function connectToHost(fast) {
    if (!room || room.host || conns.get('host')) return;
    const seq = ++joinSeq;
    if (peer && !peer.destroyed && !peer.disconnected && !NO_RTC) {
      unav = 0;
      for (let k = 0; k < SLOTS; k++) {
        const c = peer.connect(hostId(room.code, k), { reliable: false, serialization: 'json' }); // unordered: one lost packet doesn't hold back the ones after it
        c.on('open', () => adopt(c, seq));
        wire(c, false);
      }
    }
    clearTimeout(relayT); relayT = setTimeout(() => relayKnock(seq), fast ? 0 : 2500);
    clearTimeout(failT);
    failT = setTimeout(() => {
      if (seq !== joinSeq || !room || room.host || conns.get('host')) return;
      if (room.quick) { claimQuick(); return; }
      note = 'Looking for room ' + room.code + '… (is the host still in the game?)'; changed(); scheduleJoin();
    }, fast ? 5000 : 8000);
  }
  // relay topics: lanternrun/v1/CODE/h reaches the host, lanternrun/v1/CODE/c/ID reaches one player
  const topic = (code, to) => 'lanternrun/v1/' + code + (to ? '/c/' + to : '/h');
  let relayIn = new Map(); // peerId -> relay conn (pending or open)
  function relayUp() {
    if (mqP) return mqP;
    mqP = mqttConnect(onRelay).then(c => {
      mq = c;
      c.onclose = () => { mq = null; mqP = null; for (const rc of relayIn.values()) rc.emit('close'); relayIn.clear(); if (room) setTimeout(relaySubscribe, 2000); };
      return c;
    }).catch(e => { mqP = null; throw e; });
    return mqP;
  }
  function relaySubscribe() {
    if (!room) return;
    relayUp().then(c => { if (!room) return; c.sub(room.host ? topic(room.code) : topic(room.code, myId)); }).catch(() => {});
  }
  function relayKnock(seq) {
    if (seq !== joinSeq || !room || room.host || conns.get('host')) return;
    relayUp().then(c => {
      if (seq !== joinSeq || !room || room.host || conns.get('host')) return;
      const code = room.code;
      c.sub(topic(code, myId));
      const rc = relayConn('host', o => mq?.pub(topic(code), JSON.stringify({ f: myId, ...o })));
      rc.seq = seq; relayIn.set('host', rc); wire(rc, false);
      mq.pub(topic(code), JSON.stringify({ f: myId, hello: 1 }));
    }).catch(() => { if (seq === joinSeq && status !== 'online') { note = 'Can\'t reach the game servers (no internet?)'; changed(); } });
  }
  function onRelay(t, o) {
    if (!room || !o || typeof o !== 'object' || !o.f || o.f === myId) return;
    if (room.host) {
      if (t !== topic(room.code)) return;
      let rc = relayIn.get(o.f);
      if (o.hello) {
        const existing = conns.get(o.f);
        if (existing && !existing.relay) return; // already linked directly
        if (rc && !rc.closed) { rc.send({ t: 'hi' }); return; }
        const code = room.code, to = o.f;
        rc = relayConn(to, x => mq?.pub(topic(code, to), JSON.stringify({ f: myId, ...x })));
        relayIn.set(to, rc); wire(rc, true);
        if (conns.size >= MAX_PLAYERS - 1) { rc.send({ t: 'full' }); setTimeout(() => rc.close(), 300); return; }
        conns.set(to, rc); rc.send({ t: 'hi' }); changed(); return;
      }
      if (!rc || rc.closed) return;
      rc.last = performance.now();
      if (o.bye) { rc.closed = true; rc.open = false; relayIn.delete(o.f); rc.emit('close'); return; }
      if (o.m) rc.emit('data', o.m);
    } else {
      if (t !== topic(room.code, myId)) return;
      const rc = relayIn.get('host'); if (!rc || rc.closed) return;
      rc.last = performance.now();
      if (o.bye) { rc.closed = true; rc.open = false; relayIn.delete('host'); rc.emit('close'); return; }
      if (conns.get('host') !== rc) adopt(rc, rc.seq);
      if (o.m && o.m.t !== 'hi') rc.emit('data', o.m);
    }
  }
  // relay links have no "closed" signal when a page just vanishes: drop them after 8 s of silence
  setInterval(() => {
    const now = performance.now();
    for (const [id, rc] of relayIn) if (!rc.closed && now - rc.last > 8000 && (conns.get(id === 'host' ? 'host' : id) === rc)) { rc.closed = true; rc.open = false; relayIn.delete(id); rc.emit('close'); }
  }, 1000);
  function start() {
    if (!room) return;
    status = 'connecting'; changed();
    // the relay works even when PeerJS can't: hosts listen on it from the start
    if (room.host) { room.slot = room.claim ? 0 : ((room.slot ?? -1) + 1) % SLOTS; save(); myId = hostId(room.code, room.slot); relaySubscribe(); relayUp().then(() => { if (room?.host && status !== 'online') { status = 'online'; note = ''; changed(); } }).catch(() => {}); }
    else if (!myId || myId.startsWith(PREFIX)) myId = 'lr-' + Math.random().toString(36).slice(2, 10);
    const seq = joinSeq;
    if (!room.host) setTimeout(() => { if (room && !room.host && seq === joinSeq && !conns.get('host')) connectToHost(); }, 3000); // PeerJS slow or blocked
    loadPeerJS().then(() => {
      const id = room.host ? hostId(room.code, room.slot) : myId; // same id on both transports
      peer = new window.Peer(id, { debug: 0 });
      peer.on('open', pid => {
        if (!room) return;
        myId = pid; idTries = 0;
        if (room.host) { status = 'online'; note = ''; if (room.claim) { delete room.claim; save(); } changed(); } else connectToHost();
      });
      peer.on('connection', c => {
        if (!room?.host) { c.close(); return; }
        c.on('open', () => {
          if (conns.size >= MAX_PLAYERS - 1) { try { c.send({ t: 'full' }); } catch {} setTimeout(() => c.close(), 300); return; }
          const prev = conns.get(c.peer); conns.set(c.peer, c); if (prev && prev !== c) { if (prev.relay) prev.closed = true; else try { prev.close(); } catch {} } changed();
        });
        wire(c, true);
      });
      peer.on('error', e => {
        if (e.type === 'unavailable-id' && room.claim) { room = { ...room, host: false, claim: false }; save(); restart(); return; } // someone else just opened this quick room: join it
        if (e.type === 'unavailable-id') { // that slot is still held by our old page: take the next one
          if (++idTries > SLOTS * 3) { idTries = 0; room = { ...room, host: false }; save(); note = 'Rejoining the room…'; changed(); restart(); return; } // someone took over as host meanwhile
          note = 'Reopening room…'; changed(); try { peer.destroy(); } catch {} setTimeout(start, idTries < SLOTS ? 100 : 1500); return;
        }
        if (e.type === 'peer-unavailable') { // no direct host: ask on the relay right away (the host may only be reachable there)
          if (++unav < SLOTS) return; // only some slots are empty, that's normal
          const seq = joinSeq; clearTimeout(relayT); relayKnock(seq);
          clearTimeout(failT); failT = setTimeout(() => { if (seq !== joinSeq || !room || room.host || conns.get('host')) return; if (room.quick) { claimQuick(); return; } note = 'No room ' + room.code + ' yet. Check the code, or wait for the host…'; changed(); scheduleJoin(); }, 3500);
          return;
        }
        if (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error') { if (mq) { setTimeout(() => { try { peer.destroy(); } catch {} start(); }, 5000); return; } status = 'offline'; note = 'No internet connection'; changed(); setTimeout(() => { try { peer.destroy(); } catch {} start(); }, 3000); }
      });
      peer.on('disconnected', () => { try { peer.reconnect(); } catch {} });
    }).catch(() => { if (!mq) { status = 'offline'; note = 'Could not load the online module (no internet?)'; changed(); } });
  }
  addEventListener('pagehide', () => { for (const rc of relayIn.values()) rc.close(); try { peer?.destroy(); } catch {} });
  const save = () => room ? sessionStorage.setItem(ROOM_KEY, JSON.stringify(room)) : sessionStorage.removeItem(ROOM_KEY);
  function restart() { clearTimeout(retry); clearTimeout(failT); clearTimeout(relayT); joinSeq++; dropRelay(); try { peer?.destroy(); } catch {} peer = null; conns.clear(); setTimeout(start, 400); }
  function dropRelay() { const l = [...relayIn.values()]; relayIn.clear(); conns.forEach((c, k) => c.relay && conns.delete(k)); l.forEach(rc => { if (!rc.closed) { rc.closed = true; rc.open = false; rc.send({ bye: 1 }); } }); if (mq) { mq.onclose = null; mq.close(); mq = null; mqP = null; } }
  // Quick Match: nobody hosts this public room yet, so we open it (if someone beats us to it, we join theirs)
  function claimQuick() { note = 'Opening a public room…'; room = { ...room, host: true, claim: true }; save(); changed(); restart(); }
  function nextQuick() { const i = QUICK.indexOf(room.code) + 1; if (i >= QUICK.length) { api.leave(); note = 'All public rooms are full, try again soon'; changed(); return; } room = { code: QUICK[i], host: false, quick: true }; save(); changed(); restart(); }
  // latency: every 2 s ask the other side to echo a timestamp
  pingT = setInterval(() => { for (const c of conns.values()) if (c.open) try { c.send({ t: 'ping', ts: performance.now() }); } catch {} }, 2000);
  start();

  let sendN = 0;
  // party state: guests mark themselves ready, the host's next pick is shown to everyone (both ride along on position updates)
  let ready = false, pick = +(sessionStorage.getItem('lanternrun.pick') || 1);
  const emos = new Map();
  // the relay goes through a public server that dislikes floods: 15 updates a second there, 30 direct
  function sendMs() { for (const c of conns.values()) if (c.relay) return 66; return SEND_MS; }
  function sendAll(m) {
    for (const c of conns.values()) if (c.open) try { c.send(m); } catch {}
  }
  const live = () => [...peers.values()].filter(p => p.name && performance.now() - p.seen < 9000); // generous: level changes reload the page

  const api = {
    get name() { return name; },
    setName(n) { name = String(n).trim().slice(0, 16) || name; localStorage.setItem(NAME_KEY, name); },
    status: () => status,
    note: () => note,
    room: () => room,
    isHost: () => !!room?.host,
    isHostId: id => String(id).startsWith(PREFIX),
    id: () => myId,
    color: () => myColor,
    colors: COLORS,
    setColor(c) { if (!COLORS.includes(c)) return; myColor = c; autoColor = false; localStorage.setItem(COLOR_KEY, c); localStorage.removeItem(COLOR_KEY + '.auto'); changed(); },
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
      clearTimeout(retry); clearTimeout(handT); clearTimeout(failT); clearTimeout(relayT); joinSeq++; sendAll({ t: 'bye', id: myId });
      const rl = [...relayIn.values()]; conns.clear(); relayIn.clear(); rl.forEach(rc => rc.close()); // tells the other side right away
      if (mq) { const m = mq; mq = null; mqP = null; m.onclose = null; setTimeout(() => m.close(), 200); }
      try { peer?.destroy(); } catch {}
      peer = null; conns.clear(); peers.clear(); room = null; status = 'offline'; note = ''; sessionStorage.removeItem(ROOM_KEY); changed();
    },
    onChange: f => listeners.add(f),
    onEvent: f => evListeners.add(f),
    // co-op events (levers, coins, launches...): delivered to everyone else in the room
    event(e) { const m = { t: 'ev', lv: level, ...e, from: myId }; if (room?.host) relay(m, null); else sendAll(m); },
    // the host moves the room: send the order (twice, it's unreliable), give it time to leave before the page reloads
    lead(e, url) { this.event(e); setTimeout(() => this.event(e), 120); setTimeout(() => { location.search = url; }, room ? 450 : 0); },
    // remote players are drawn a little in the past, between two real snapshots: smooth even when packets
    // arrive in bursts. The delay adapts to how jumpy the connection is (about 50 ms on a good one).
    update(dt) {
      const now = performance.now();
      for (const p of peers.values()) {
        const B = p.buf; if (!B || !B.length) continue;
        const delay = Math.min(220, sendMs() + 8 + (p.jit || 0) * 2);
        // playback clock: runs at real speed and only drifts gently toward where it should be, so a
        // change in the measured offset or jitter never makes the teammate jump or stall
        const target = now - p.off - delay;
        if (p.pt === undefined || Math.abs(target - p.pt) > 300) p.pt = target;
        else { p.pt += dt * 1000; p.pt += THREE_clamp((target - p.pt) * Math.min(1, dt * 3), -dt * 150, dt * 150); }
        const t = p.pt;
        while (B.length > 2 && B[1].ts <= t) B.shift();
        let ex, ey;
        const a = B[0], b = B[1];
        if (b && t >= a.ts && t <= b.ts) { // smooth curve through both snapshots using their velocities (no corners on jumps)
          const T = (b.ts - a.ts) / 1000 || 0.001, f = (t - a.ts) / ((b.ts - a.ts) || 1);
          ex = herm(a.x, b.x, a.vx * T, b.vx * T, f); ey = herm(a.y, b.y, a.gr ? 0 : a.vy * T, b.gr ? 0 : b.vy * T, f);
        }
        else if (t < a.ts) { ex = a.x; ey = a.y; }
        else { const l = B[B.length - 1], e = Math.min(0.12, (t - l.ts) / 1000); ex = l.x + l.vx * e; ey = l.y + (l.gr ? 0 : l.vy * e - 15 * e * e); } // ran out: guess ahead briefly
        const px = p.x, py = p.y;
        if (Math.abs(ex - p.x) > 4 || Math.abs(ey - p.y) > 4) { p.x = ex; p.y = ey; } // teleports (respawn, portal)
        else { const k = Math.min(1, dt * 40); p.x += (ex - p.x) * k; p.y += (ey - p.y) * k; }
        p.dx = p.x - px; p.dy = p.y - py;
      }
    },
    send(st) {
      const now = performance.now();
      if (!conns.size || now - lastSend < sendMs() - 2) return;
      lastSend = now;
      const m = { t: 'st', id: myId, lv: level, ts: Math.round(now), rd: ready ? 1 : 0, pk: room?.host ? pick : 0, ...st, x: Math.round(st.x * 100) / 100, y: Math.round(st.y * 100) / 100 };
      if (++sendN % 10 === 1) { m.n = name; m.c = myColor; } // name and colour don't change often
      sendAll(m);
    },
    peers: () => level === null || level < 0 ? [] : live().filter(p => p.lv === level && !p.gone && p.name),
    level,
    everyone: () => live(),
    count() { return this.peers().length; },
    rtt: () => rtt,
    viaRelay: () => !!conns.get('host')?.relay || [...conns.values()].some(c => c.relay),
    ready: () => ready,
    setReady(v) { ready = !!v; changed(); },
    pick: () => pick,
    setPick(n) { pick = n | 0; sessionStorage.setItem('lanternrun.pick', pick); changed(); },
    emotes: ['👋', '👍', '😂', '😮', '❤️', '⏳'],
    emote(i) { emos.set(myId, { e: i, t: performance.now() }); this.event({ k: 'emo', e: i }); changed(); },
    emoteOf(id) { const e = emos.get(id ?? myId); return e && performance.now() - e.t < 2600 ? this.emotes[e.e] : null; },
    quick() { this.leave(); room = { code: QUICK[0], host: false, quick: true }; save(); start(); },
  };
  return api;
}
