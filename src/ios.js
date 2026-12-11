// iPads/iPhones share a small canvas-memory budget between pages, and a page that reloads for every
// level (playing together) can run it dry: textures then come out blank or the background is missing.
// So: remember every canvas the game makes and hand them all back when the page goes away.
export const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const made = [], mk = document.createElement.bind(document);
document.createElement = (t, ...a) => { const e = mk(t, ...a); if (String(t).toLowerCase() === 'canvas') made.push(typeof WeakRef === 'function' ? new WeakRef(e) : e); return e; };
addEventListener('pagehide', () => { for (const r of made) { const c = r.deref ? r.deref() : r; if (c) c.width = c.height = 0; } });
// coming back to a page that was kept in memory: its canvases were handed back, so load it fresh
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
