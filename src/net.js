// Same-Wi-Fi multiplayer. When the game is served by server.py, every player's
// position is relayed to the others; players in the same level see each other.
// Served any other way (static host, file), this stays quietly offline.
const COLORS = ['#4fb0ff', '#ff5a7a', '#5ee06a', '#c07aff', '#ffd23a', '#2fe0d0', '#ff9a3a', '#ff7ad8'];
const NAME_KEY = 'lanternrun.name';

export function createNet(level) {
  const peers = new Map();
  let ws = null, myId = 0, lastSend = 0, status = 'offline';
  let name = localStorage.getItem(NAME_KEY) || 'Player ' + (10 + Math.floor(Math.random() * 90));
  const listeners = new Set();
  const changed = () => listeners.forEach(f => f());

  if (/^https?:$/.test(location.protocol)) {
    try {
      status = 'connecting';
      ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
      ws.onopen = () => { status = 'online'; changed(); };
      ws.onclose = () => { status = 'offline'; ws = null; peers.clear(); changed(); };
      ws.onerror = () => {};
      ws.onmessage = e => {
        let m; try { m = JSON.parse(e.data); } catch { return; }
        if (m.t === 'id') { myId = m.id; return; }
        if (m.t === 'bye') { peers.delete(m.id); changed(); return; }
        if (m.t !== 'st' || typeof m.x !== 'number') return;
        let p = peers.get(m.id);
        const isNew = !p;
        if (!p) { p = { id: m.id, color: COLORS[m.id % COLORS.length], x: m.x, y: m.y }; peers.set(m.id, p); }
        if (p.lv !== m.lv) p.x = m.x, p.y = m.y; // snapped into a new level
        Object.assign(p, { tx: m.x, ty: m.y, vx: m.vx || 0, f: m.f || 1, lv: m.lv, name: String(m.n || 'Player').slice(0, 16), seen: performance.now(), gone: !!m.gone });
        if (isNew) changed();
      };
    } catch { ws = null; status = 'offline'; }
  }
  const live = () => [...peers.values()].filter(p => performance.now() - p.seen < 4000);

  return {
    get name() { return name; },
    setName(n) { name = String(n).trim().slice(0, 16) || name; localStorage.setItem(NAME_KEY, name); },
    status: () => status,
    onChange: f => listeners.add(f),
    color: () => COLORS[myId % COLORS.length],
    // smooth remote players toward their latest reported spot
    update(dt) {
      for (const p of peers.values()) {
        const k = Math.min(1, dt * 14);
        p.x += (p.tx + p.vx * 0.05 - p.x) * k; p.y += (p.ty - p.y) * k;
      }
    },
    send(st) {
      const now = performance.now();
      if (!ws || ws.readyState !== 1 || now - lastSend < 60) return;
      lastSend = now;
      ws.send(JSON.stringify({ t: 'st', lv: level, n: name, ...st }));
    },
    peers: () => level < 0 ? [] : live().filter(p => p.lv === level && !p.gone),
    level,
    everyone: () => live(),
    count() { return this.peers().length; },
  };
}
