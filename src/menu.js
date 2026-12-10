// Level select + level-complete panels. Choosing a level reloads with ?level=N.
const KEY = 'lanternrun.progress';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const hex = n => '#' + n.toString(16).padStart(6, '0');

export function initMenu(levels, current, openAtStart) {
  const root = document.getElementById('menu');
  const done = document.getElementById('done');
  let open = false;

  let sel = current;
  // UI level select: a scrolling grid of world cards on the left, a big preview panel on the right.
  // Hover / arrow keys pick a level, click or Enter / the Play button starts it.
  const art = lv => lv.theme.skyImg ? `assets/${lv.theme.skyImg}` : 'assets/sky.webp';
  const gemsOf = i => { try { return JSON.parse(localStorage.getItem('gems_' + i) || '[]').length; } catch { return 0; } };
  const wl = i => `${levels[i].world}-${i % 2 + 1}`;
  const starsOf = i => { const p = load()[i]; return p ? 1 + (p.coins / p.total >= 0.5) + (p.coins >= p.total) : 0; };
  function render() {
    const prog = load(), total = levels.reduce((a, _, i) => a + starsOf(i), 0);
    root.innerHTML = `<div class="ls">
      <header><h1>Lantern Run</h1><span class="tot">★ ${total} / ${levels.length * 3}</span><span class="tot gm">☀ ${levels.reduce((a, _, i) => a + gemsOf(i), 0)} / ${levels.length * 3}</span><button class="close">Keep playing ✕</button></header>
      <div class="body"><div class="cards">${levels.map((lv, i) => {
        const st = starsOf(i), t = lv.theme;
        return `<button class="lc${i === current ? ' cur' : ''}${prog[i] ? ' won' : ''}" data-i="${i}" style="--c:${hex(t.grass)};--d:${hex(t.dirt)}">
          <span class="thumb" style="background-image:url(${art(lv)})"><b>${wl(i)}</b>${prog[i] ? '<i class="ok">✓</i>' : ''}${i === current ? '<i class="here">▶ Playing</i>' : ''}</span>
          <span class="nm">${lv.name}</span><span class="meta"><em>${t.label}</em><span class="st">${'★'.repeat(st)}<s>${'★'.repeat(3 - st)}</s></span><span class="gd">${'☀'.repeat(gemsOf(i))}<s>${'☀'.repeat(3 - gemsOf(i))}</s></span></span></button>`;
      }).join('')}</div>
      <aside class="pv"><div class="big"></div><div class="info"><small class="wl"></small><h2></h2><div class="bst"></div><div class="row"><span class="btm"></span><span class="cn"></span></div>
        <button class="play">Play ▶</button></div></aside></div>
      <footer>↑ ↓ ← → choose · Enter play · Esc close</footer></div>`;
    showSign(sel);
  }
  function showSign(i) {
    sel = i; const lv = levels[i], p = load()[i], st = starsOf(i);
    root.querySelectorAll('.lc').forEach(c => c.classList.toggle('sel', +c.dataset.i === i));
    root.querySelector('.big').style.backgroundImage = `url(${art(lv)})`;
    root.querySelector('.wl').textContent = `World ${wl(i)} · ${lv.theme.label}`;
    root.querySelector('.pv h2').textContent = lv.name;
    root.querySelector('.bst').innerHTML = [0, 1, 2].map(k => `<span class="${k < st ? 'on' : ''}">★</span>`).join('');
    root.querySelector('.btm').textContent = best(i) ? '⏱ Best ' + fmt(best(i)) : '⏱ No time yet';
    root.querySelector('.cn').textContent = (p ? `◎ ${p.coins}/${p.total} coins` : '◎ Not cleared') + ` · ☀ ${gemsOf(i)}/3 sun coins`;
  }
  addEventListener('keydown', e => {
    if (!open) return;
    const cols = Math.max(1, Math.round(root.querySelector('.cards').clientWidth / 190));
    const mv = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.code];
    if (mv) { e.preventDefault(); showSign(Math.max(0, Math.min(levels.length - 1, sel + mv))); root.querySelector('.lc.sel')?.scrollIntoView({ block: 'nearest' }); }
    if (e.code === 'Enter') go(sel);
  });
  root.addEventListener('mouseover', e => { const n = e.target.closest('.lc'); if (n && +n.dataset.i !== sel) showSign(+n.dataset.i); });
  if (!document.getElementById('lscss')) document.head.insertAdjacentHTML('beforeend', `<style id="lscss">
    #menu.panel{padding:0;background:radial-gradient(circle at 30% 20%,#3a4a9a,#141a3a)}
    #menu .ls{position:absolute;inset:0;display:flex;flex-direction:column;color:#fff;font-family:system-ui,sans-serif;padding:18px 24px;gap:14px}
    #menu header{display:flex;align-items:center;gap:16px}#menu header h1{margin:0;font:900 34px system-ui;letter-spacing:.5px;text-shadow:0 3px 0 #0006}
    #menu .tot{background:#0004;border-radius:999px;padding:6px 14px;font-weight:800;color:#ffd84a}#menu header .close{margin-left:auto}
    #menu button{font-family:inherit}#menu .close{background:#ffffff1a;color:#fff;border:2px solid #fff3;border-radius:999px;padding:10px 20px;font-weight:800;cursor:pointer}
    #menu .body{flex:1;display:flex;gap:20px;min-height:0}
    #menu .cards{flex:1;display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:14px;overflow:auto;padding:4px 6px 12px;align-content:start;touch-action:pan-y;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;min-height:0}
    #menu .lc{all:unset;cursor:pointer;background:#ffffff12;border-radius:16px;padding:8px;display:flex;flex-direction:column;gap:6px;border:2px solid #fff1;transition:transform .15s,background .15s,border-color .15s}
    #menu .lc:hover,#menu .lc.sel{transform:translateY(-4px);background:#ffffff22;border-color:var(--c)}#menu .lc.sel{box-shadow:0 0 0 3px var(--c),0 10px 24px #0006}
    #menu .thumb{position:relative;height:92px;border-radius:11px;background:center 70%/cover;box-shadow:inset 0 -24px 24px -10px #0008}
    #menu .thumb b{position:absolute;left:8px;top:6px;background:#fff;color:#1a2040;border-radius:9px;min-width:26px;text-align:center;font:900 17px system-ui;padding:2px 5px}
    #menu .thumb .ok{position:absolute;right:8px;top:6px;background:#3fbf5a;border-radius:50%;width:24px;height:24px;display:grid;place-items:center;font:900 14px system-ui;font-style:normal}
    #menu .thumb .here{position:absolute;left:8px;bottom:6px;background:#ffb02e;color:#3a1a00;border-radius:999px;padding:1px 8px;font:800 11px system-ui;font-style:normal}
    #menu .nm{font-weight:800;font-size:15px;padding:0 4px}#menu .meta{display:flex;justify-content:space-between;padding:0 4px;font-size:12px;opacity:.85}#menu .meta em{font-style:normal}
    #menu .st{color:#ffd84a}#menu .st s{text-decoration:none;color:#fff3}
    #menu .pv{width:min(36%,420px);background:#0003;border-radius:22px;overflow:hidden;display:flex;flex-direction:column;border:2px solid #fff1}
    #menu .big{height:46%;background:center 70%/cover;transition:background-image .2s;box-shadow:inset 0 -60px 50px -30px #000a}
    #menu .info{padding:18px 22px;display:flex;flex-direction:column;gap:10px;flex:1}#menu .wl{opacity:.75;font-weight:700;letter-spacing:.5px;text-transform:uppercase;font-size:12px}
    #menu .pv h2{margin:0;font:900 30px system-ui}#menu .bst span{font-size:38px;color:#fff2;margin-right:4px}#menu .bst span.on{color:#ffd84a;text-shadow:0 0 12px #ffb000aa}
    #menu .pv .row{display:flex;gap:10px;flex-wrap:wrap}#menu .pv .row span{background:#ffffff14;border-radius:999px;padding:6px 12px;font-weight:700;font-size:14px}
    #menu .play{margin-top:auto;background:linear-gradient(#ffc84a,#ff9a1a);color:#3a1a00;border:0;border-radius:16px;padding:16px;font:900 22px system-ui;cursor:pointer;box-shadow:0 5px 0 #b85a00;transition:transform .1s}
    #menu .play:hover{transform:translateY(-2px)}#menu .play:active{transform:translateY(3px);box-shadow:0 2px 0 #b85a00}
    #menu footer{text-align:center;opacity:.6;font-size:13px}
    @media (max-width:760px){#menu .body{flex-direction:column}#menu .pv{width:auto;flex-direction:row;height:150px}#menu .big{height:auto;width:40%}#menu .info{padding:10px}#menu .pv h2{font-size:20px}#menu .bst span{font-size:24px}#menu .cards{grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px}#menu .thumb{height:64px}}
    @media (max-height:520px){#menu .ls{padding:10px 14px;gap:8px}#menu header h1{font-size:22px}#menu .body{flex-direction:row}#menu .pv{width:38%;height:auto;flex-direction:column}#menu .big{height:34%;width:auto}#menu .info{padding:8px 12px;gap:6px}#menu .pv h2{font-size:18px}#menu .bst span{font-size:20px}#menu .play{padding:10px;font-size:17px}#menu .cards{grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px}#menu .thumb{height:56px}#menu footer{display:none}}
  </style>`);;  const best = i => parseFloat(localStorage.getItem('best_' + i)) || 0;
  const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const go = i => { location.search = '?level=' + (i + 1); };
  root.addEventListener('click', e => {
    const b = e.target.closest('.lc'); if (b) go(+b.dataset.i);
    if (e.target.closest('.play')) go(sel);
    if (e.target.closest('.close')) api.close();
  });
  done.addEventListener('click', e => {
    if (e.target.closest('.next')) go(Math.min(levels.length - 1, current + 1));
    if (e.target.closest('.retry')) go(current);
    if (e.target.closest('.levels')) { done.hidden = true; api.open(); }
  });
  addEventListener('keydown', e => {
    if (e.code === 'Escape' || e.code === 'KeyM') { open ? api.close() : api.open(); }
  });
  document.getElementById('menuBtn').addEventListener('click', () => api.open());

  const api = {
    isOpen: () => open || !done.hidden,
    open() { render(); root.hidden = false; open = true; },
    close() { root.hidden = true; open = false; },
    complete(coins, total, deaths, time = 0, newBest = false) {
      const prog = load(), old = prog[current];
      prog[current] = { coins: Math.max(coins, old?.coins || 0), total };
      localStorage.setItem(KEY, JSON.stringify(prog));
      const st = 1 + (coins / total >= 0.5) + (coins >= total);
      done.querySelector('.bigstars').innerHTML = [0, 1, 2].map(k => `<span class="${k < st ? 'on' : ''}" style="animation-delay:${0.25 + k * 0.2}s">★</span>`).join('');
      done.querySelector('.stats').innerHTML =
        `<div><b>${coins}<small>/${total}</small></b>coins</div><div><b>${fmt(time)}</b>${newBest ? '<em>new best!</em>' : 'time'}</div><div><b>${api.gems?.got ?? 0}<small>/3</small></b>gems</div><div><b>${deaths}</b>falls</div>`;
      done.querySelector('.next').hidden = current >= levels.length - 1;
      done.hidden = false;
    },
  };
  if (openAtStart) api.open();
  return api;
}
