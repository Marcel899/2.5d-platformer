// Level select + level-complete panels. Choosing a level reloads with ?level=N.
const KEY = 'lanternrun.progress';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
import { settings, saveSettings } from './settings.js';
import { IC } from './icons.js';
import { toggleMusic, isMusicOn, sfx } from './audio.js';
const hex = n => '#' + n.toString(16).padStart(6, '0');

export function initMenu(levels, current, openAtStart, hooks = {}) {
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
      <header><h1>Lantern Run</h1><span class="tot">${IC.star} ${total} / ${levels.length * 3}</span><span class="tot gm">${IC.sun} ${levels.reduce((a, _, i) => a + gemsOf(i), 0)} / ${levels.length * 3}</span><button class="home" title="Home">${IC.home}</button><button class="gear" title="Settings">${IC.gear}</button><button class="close">Keep playing ${IC.play}</button></header>
      <div class="body"><div class="cards">${levels.map((lv, i) => {
        const st = starsOf(i), t = lv.theme;
        return `<button class="lc${i === current ? ' cur' : ''}${prog[i] ? ' won' : ''}" data-i="${i}" style="--c:${hex(t.grass)};--d:${hex(t.dirt)}">
          <span class="thumb" style="background-image:url(${art(lv)})"><b>${wl(i)}</b>${prog[i] ? `<i class="ok">${IC.check}</i>` : ''}${i === current ? '<i class="here">Playing</i>' : ''}</span>
          <span class="nm">${lv.name}</span><span class="meta"><em>${t.label}</em></span><span class="meta m2"><span class="st">${IC.star.repeat(st)}${IC.starOff.repeat(3 - st)}</span><span class="gd">${IC.sun.repeat(gemsOf(i))}${IC.sunOff.repeat(3 - gemsOf(i))}</span></span></button>`;
      }).join('')}</div>
      <aside class="pv"><div class="big"></div><div class="info"><small class="wl"></small><h2></h2><div class="bst"></div><div class="row"><span class="btm"></span><span class="cn"></span><span class="sn"></span></div>
        <button class="play">Play ${IC.play}</button></div></aside></div>
      <footer>Arrow keys choose · Enter play · Esc close</footer></div>`;
    showSign(sel);
  }
  function showSign(i) {
    sel = i; const lv = levels[i], p = load()[i], st = starsOf(i);
    root.querySelectorAll('.lc').forEach(c => c.classList.toggle('sel', +c.dataset.i === i));
    root.querySelector('.big').style.backgroundImage = `url(${art(lv)})`;
    root.querySelector('.wl').textContent = `World ${wl(i)} · ${lv.theme.label}`;
    root.querySelector('.pv h2').textContent = lv.name;
    root.querySelector('.bst').innerHTML = [0, 1, 2].map(k => k < st ? IC.star : IC.starOff).join('');
    root.querySelector('.btm').innerHTML = IC.clock + (best(i) ? ' Best ' + fmt(best(i)) : ' No time yet');
    root.querySelector('.cn').innerHTML = IC.coin + (p ? ` ${p.coins}/${p.total}` : ' Not cleared');
    root.querySelector('.sn').innerHTML = `${IC.sun} ${gemsOf(i)}/3`;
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
    #menu.panel{padding:0;background:#6ec6ff url(assets/sky.webp) center/cover}
    #menu.panel::before{content:"";position:absolute;inset:0;background:repeating-conic-gradient(from 0deg at 50% 120%,#ffffff14 0 6deg,#0000 6deg 12deg),linear-gradient(#3a6ad855,#2b1d3a99)}
    #menu .ls{position:absolute;inset:0;display:flex;flex-direction:column;color:#fff;font-family:Fredoka,system-ui,sans-serif;padding:18px 24px;gap:14px}
    #menu header{display:flex;align-items:center;gap:12px}
    #menu header h1{margin:0 8px 0 0;font:700 38px Fredoka;color:#ffd84a;-webkit-text-stroke:7px #2b1d3a;paint-order:stroke fill;text-shadow:0 5px 0 #2b1d3a;letter-spacing:.5px}
    #menu .tot{background:#fffdf5;color:#2b1d3a;border:3px solid #2b1d3a;border-radius:999px;padding:4px 14px;font-weight:700;box-shadow:0 4px 0 #2b1d3a}
    #menu .tot{color:#e08a00}#menu .tot.gm{color:#ff8a2a}
    #menu button{font-family:inherit}
    #menu header .home{margin-left:auto}
    #menu .close,#menu .home,#menu .gear{background:#fffdf5;color:#2b1d3a;border:3px solid #2b1d3a;border-radius:16px;padding:8px 16px;font:700 17px Fredoka;cursor:pointer;box-shadow:0 5px 0 #2b1d3a;transition:transform .08s}
    #menu .home,#menu .gear{width:48px;height:48px;padding:0;font-size:24px;line-height:1}
    #menu .close{background:#ff8a2a;color:#fff;-webkit-text-stroke:0}
    #menu .close:active,#menu .home:active,#menu .gear:active{transform:translateY(4px);box-shadow:0 1px 0 #2b1d3a}
    #menu .body{flex:1;display:flex;gap:20px;min-height:0}
    #menu .cards{flex:1;display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:16px;overflow:auto;padding:6px 8px 14px;align-content:start;touch-action:pan-y;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;min-height:0}
    #menu .lc{all:unset;cursor:pointer;background:#fffdf5;color:#2b1d3a;border:3px solid #2b1d3a;border-radius:18px;padding:6px;display:flex;flex-direction:column;gap:4px;box-shadow:0 6px 0 #2b1d3a;transition:transform .12s}
    #menu .lc:hover,#menu .lc.sel{transform:translateY(-4px) rotate(-1deg)}#menu .lc.sel{background:#fff3c4;box-shadow:0 6px 0 #2b1d3a,0 0 0 4px var(--c)}
    #menu .thumb{position:relative;height:88px;border-radius:12px;border:3px solid #2b1d3a;background:center 70%/cover}
    #menu .thumb b{position:absolute;left:6px;top:6px;background:#ffd84a;color:#2b1d3a;border:2.5px solid #2b1d3a;border-radius:10px;min-width:26px;text-align:center;font:700 16px Fredoka;padding:0 5px;box-shadow:0 3px 0 #2b1d3a}
    #menu .thumb .ok{position:absolute;right:6px;top:6px;background:#3fc95a;color:#fff;border:2.5px solid #2b1d3a;border-radius:50%;width:24px;height:24px;display:grid;place-items:center;font:700 14px Fredoka;font-style:normal}
    #menu .thumb .here{position:absolute;left:6px;bottom:6px;background:#ff8a2a;color:#fff;border:2px solid #2b1d3a;border-radius:999px;padding:0 8px;font:700 11px Fredoka;font-style:normal}
    #menu .nm{font-weight:700;font-size:16px;padding:0 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#menu .meta{display:flex;justify-content:space-between;align-items:center;padding:0 4px;font-size:12px;color:#6a5a80;white-space:nowrap}#menu .m2{background:#f1e8d4;border:2px solid #2b1d3a;border-radius:999px;padding:1px 8px;margin:2px 0 2px;font-size:13px}#menu .lc .gd{font-size:12px;color:#ffb000;-webkit-text-stroke:.5px #2b1d3a}#menu .lc .gd s{color:#ddd3c0;-webkit-text-stroke:0;text-decoration:none}#menu .meta em{display:flex;align-items:center;gap:5px}#menu .meta em::before{content:'';width:10px;height:10px;border-radius:50%;background:var(--c);border:2px solid #2b1d3a}#menu .meta em{font-style:normal}
    #menu .st{color:#ffb000;-webkit-text-stroke:.6px #2b1d3a}#menu .st s{text-decoration:none;color:#ddd3c0;-webkit-text-stroke:0}
    #menu .pv{width:min(36%,420px);background:#fffdf5;color:#2b1d3a;border:4px solid #2b1d3a;border-radius:24px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 8px 0 #2b1d3a}
    #menu .big{height:46%;background:center 70%/cover;border-bottom:4px solid #2b1d3a}
    #menu .info{padding:14px 20px;display:flex;flex-direction:column;gap:8px;flex:1}#menu .wl{color:#8a7aa0;font-weight:700;letter-spacing:.5px;text-transform:uppercase;font-size:12px}
    #menu .pv h2{margin:0;font:700 30px Fredoka}#menu .bst span{font-size:40px;color:#e8dfcc;margin-right:2px;-webkit-text-stroke:2px #2b1d3a}#menu .bst span.on{color:#ffd84a}
    #menu .pv .row{display:flex;gap:8px;flex-wrap:wrap}#menu .pv .row span{background:#f1e8d4;border:2px solid #2b1d3a;border-radius:999px;padding:3px 12px;font-weight:600;font-size:14px}
    #menu .play{margin-top:auto;background:#ff8a2a;color:#fff;border:4px solid #2b1d3a;border-radius:18px;padding:12px;font:700 26px Fredoka;cursor:pointer;box-shadow:0 7px 0 #2b1d3a;-webkit-text-stroke:5px #2b1d3a;paint-order:stroke fill;transition:transform .08s}
    #menu .play:hover{transform:translateY(-2px)}#menu .play:active{transform:translateY(6px);box-shadow:0 1px 0 #2b1d3a}
    #menu footer{text-align:center;font-size:13px;font-weight:600;text-shadow:0 2px 0 #2b1d3a}
    @media (max-width:760px){#menu .body{flex-direction:column}#menu .pv{width:auto;flex-direction:row;height:150px}#menu .big{height:auto;width:40%;border-bottom:0;border-right:4px solid #2b1d3a}#menu .info{padding:10px}#menu .pv h2{font-size:20px}#menu .bst span{font-size:24px}#menu .cards{grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:12px}#menu .thumb{height:62px}}
    @media (max-height:520px){#menu .ls{padding:8px 14px;gap:8px}#menu header h1{font-size:24px;-webkit-text-stroke:5px #2b1d3a}#menu .close,#menu .home,#menu .gear{padding:4px 12px;font-size:14px}#menu .home,#menu .gear{width:38px;height:38px;font-size:19px}#menu .tot{font-size:13px;padding:2px 10px}#menu .body{flex-direction:row}#menu .pv{width:38%;height:auto;flex-direction:column}#menu .big{height:32%;width:auto;border-right:0;border-bottom:4px solid #2b1d3a}#menu .info{padding:6px 12px;gap:4px}#menu .pv h2{font-size:18px}#menu .bst span{font-size:22px}#menu .play{padding:6px;font-size:19px}#menu .cards{grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px}#menu .thumb{height:54px}#menu footer{display:none}}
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
    if (e.code !== 'Escape' && e.code !== 'KeyM') return;
    const sp = document.getElementById('settings'), hm = document.getElementById('home');
    if (sp && !sp.hidden) sp.hidden = true;
    else if ((hm && !hm.hidden) || !done.hidden) return;
    else if (open) api.close();
    else if (!pause.hidden) pause.hidden = true;
    else if (e.code === 'KeyM') api.open(); else api.pause();
  });
  document.getElementById('menuBtn').innerHTML = IC.menu;
  done.querySelector('.levels').innerHTML = IC.grid + ' Levels'; done.querySelector('.retry').innerHTML = IC.retry + ' Replay'; done.querySelector('.next').innerHTML = 'Next ' + IC.next;
  document.getElementById('menuBtn').addEventListener('click', () => api.pause());

  const api = {
    isOpen: () => open || !done.hidden,
    open() { render(); root.hidden = false; open = true; },
    close() { root.hidden = true; open = false; },
    complete(coins, total, deaths, time = 0, newBest = false) {
      const prog = load(), old = prog[current];
      prog[current] = { coins: Math.max(coins, old?.coins || 0), total };
      localStorage.setItem(KEY, JSON.stringify(prog));
      const st = 1 + (coins / total >= 0.5) + (coins >= total);
      done.querySelector('.bigstars').innerHTML = [0, 1, 2].map(k => `<span class="${k < st ? 'on' : ''}" style="animation-delay:${0.25 + k * 0.2}s">${k < st ? IC.star : IC.starOff}</span>`).join('');
      done.querySelector('.stats').innerHTML =
        `<div>${IC.coin}<b>${coins}<small>/${total}</small></b>coins</div><div>${IC.clock}<b>${fmt(time)}</b>${newBest ? '<em>new best!</em>' : 'time'}</div><div>${IC.sun}<b>${api.gems?.got ?? 0}<small>/3</small></b>sun coins</div><div>${IC.flag}<b>${deaths}</b>falls</div>`;
      done.querySelector('.next').hidden = current >= levels.length - 1;
      done.hidden = false;
    },
  };
  // ---------- Home screen + settings ----------
  const home = document.createElement('div'); home.id = 'home'; home.className = 'panel'; home.hidden = true;
  home.innerHTML = `<div class="hs">
    <div class="logo"><svg class="lantern" viewBox="0 0 64 80"><path d="M32 4v8" stroke="#2b1d3a" stroke-width="4" stroke-linecap="round"/><rect x="18" y="12" width="28" height="8" rx="4" fill="#ff8a2a" stroke="#2b1d3a" stroke-width="4"/><rect x="14" y="20" width="36" height="42" rx="12" fill="#ffd84a" stroke="#2b1d3a" stroke-width="4"/><path d="M32 30c6 7 6 14 0 20-6-6-6-13 0-20z" fill="#ff7a1a"/><rect x="18" y="62" width="28" height="8" rx="4" fill="#ff8a2a" stroke="#2b1d3a" stroke-width="4"/></svg><h1>Lantern<br>Run</h1></div>
    <div class="hbtns"><button class="btn solo">${IC.play}<span>Solo</span></button><button class="btn online" disabled>${IC.cloud}<span>Online</span><em>Coming soon</em></button><button class="btn hset">${IC.gear}<span>Settings</span></button></div>
    <small class="ver">${IC.star} ${levels.reduce((a, _, i) => a + starsOf(i), 0)} / ${levels.length * 3}</small></div>`;
  const setp = document.createElement('div'); setp.id = 'settings'; setp.className = 'panel'; setp.hidden = true;
  document.body.append(home, setp);
  const rows = [
    ['music', IC.music + 'Music', () => isMusicOn(), () => { toggleMusic(); hooks.paintMusic?.(); }],
    ['sfx', IC.speaker + 'Sound effects', () => settings.sfx, () => { settings.sfx = !settings.sfx; }],
    ['shake', IC.shake + 'Screen shake', () => settings.shake, () => { settings.shake = !settings.shake; }],
    ['big', IC.hand + 'Big touch buttons', () => settings.bigButtons, () => { settings.bigButtons = !settings.bigButtons; document.body.classList.toggle('bigbtn', settings.bigButtons); }],
    ['q', IC.sparkle + 'High graphics', () => settings.quality !== 'low', () => { settings.quality = settings.quality === 'low' ? 'high' : 'low'; setp.querySelector('.note').hidden = false; }],
  ];
  function renderSettings() {
    setp.innerHTML = `<div class="card sc"><h1>Settings</h1>${rows.map(([k, l, g]) => `<button class="tg${g() ? ' on' : ''}" data-k="${k}"><span>${l}</span><i><b></b></i></button>`).join('')}
      <p class="note" hidden>Graphics change applies after reload.</p>
      <div class="btns"><button class="reset">${IC.trash} Reset progress</button><button class="primary back">${IC.check} Done</button></div></div>`;
  }
  setp.addEventListener('click', e => {
    const t = e.target.closest('.tg');
    if (t) { const r = rows.find(r => r[0] === t.dataset.k); r[3](); saveSettings(); t.classList.toggle('on', r[2]()); sfx('coin'); }
    if (e.target.closest('.reset')) {
      const b = e.target.closest('.reset');
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to erase'; return; }
      Object.keys(localStorage).filter(k => /^(lanternrun\.progress|gems_|best_)/.test(k)).forEach(k => localStorage.removeItem(k));
      b.textContent = 'Progress erased';
    }
    if (e.target.closest('.back')) { setp.hidden = true; if (!root.hidden) render(); }
  });
  home.addEventListener('click', e => {
    if (e.target.closest('.solo')) { home.hidden = true; api.open(); }
    if (e.target.closest('.hset')) api.settings();
  });
  root.addEventListener('click', e => {
    if (e.target.closest('.home')) { root.hidden = true; open = false; api.home(); }
    if (e.target.closest('.gear')) api.settings();
  });
  const pause = document.getElementById('pause');
  pause.innerHTML = `<div class="card"><h1>Paused</h1><small class="pl">World ${wl(current)} · ${levels[current].name}</small>
    <button class="btn orange resume">${IC.play} Resume</button><button class="btn sky restart">${IC.retry} Restart</button>
    <div class="sub"><button class="btn sun lvls">${IC.grid}Levels</button><button class="btn gset">${IC.gear}Settings</button><button class="btn ghome">${IC.home}Home</button></div></div>`;
  pause.addEventListener('click', e => {
    if (e.target === pause || e.target.closest('.resume')) pause.hidden = true;
    if (e.target.closest('.restart')) go(current);
    if (e.target.closest('.lvls')) { pause.hidden = true; api.open(); }
    if (e.target.closest('.gset')) api.settings();
    if (e.target.closest('.ghome')) location.href = location.pathname;
  });
  api.pause = () => { pause.hidden = false; pause.querySelector('.resume').focus({ preventScroll: true }); };
  api.home = () => { home.hidden = false; };
  api.settings = () => { renderSettings(); setp.hidden = false; };
  const base = api.isOpen; api.isOpen = () => base() || !home.hidden || !setp.hidden || !pause.hidden;
  if (openAtStart) api.home();
  return api;
}
