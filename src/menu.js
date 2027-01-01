// Level select + level-complete panels. Choosing a level reloads with ?level=N.
const KEY = 'lanternrun.progress';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
import { settings, saveSettings } from './settings.js';
import { IC, GL } from './icons.js';
import { toggleMusic, isMusicOn, sfx } from './audio.js';
const hex = n => '#' + n.toString(16).padStart(6, '0');

export function initMenu(levels, current, openAtStart, hooks = {}) {
  const root = document.getElementById('menu');
  const done = document.getElementById('done');
  let open = false;

  // not in a level yet: point at the first one not cleared
  const next = hooks.playing ? current : Math.max(0, levels.findIndex((_, i) => !load()[i]));
  let sel = next;
  // level select: the chosen level on the left, one card per world (two levels each) on the right.
  // Hover / arrow keys pick a level, click or Enter / the Play button starts it.
  // small pre-made thumbnails: the full paintings are up to 4096 px wide, and 36 of them at once can
  // run an iPad out of image memory (the level list then never shows)
  const art = (lv, size = 's') => `assets/thumbs/${(lv.theme.skyImg || 'sky.webp').replace('.webp', '')}-${size}.webp`;
  document.body.style.setProperty('--art', `url(${art(hooks.coop?.[hooks.coopIdx] || levels[current], 'm')})`); // strip on the pause and result cards
  const gemsOf = i => { try { return JSON.parse(localStorage.getItem('gems_' + i) || '[]').length; } catch { return 0; } };
  const wl = i => `${levels[i].world}-${i % 2 + 1}`;
  const starsOf = i => { const p = load()[i]; return p ? 1 + (p.coins / p.total >= 0.5) + (p.coins >= p.total) : 0; };
  function render() {
    const total = levels.reduce((a, _, i) => a + starsOf(i), 0);
    const tile = i => `<button class="lc" data-i="${i}"><span class="nm">${levels[i].name}</span>
      <span class="gt"><span>${IC.star.repeat(starsOf(i))}${IC.starOff.repeat(3 - starsOf(i))}</span>${starsOf(i) || gemsOf(i) ? `<span>${IC.sun}${gemsOf(i)}/3</span>` : ''}</span>${i === next ? `<i class="here">${hooks.playing ? 'Playing' : 'Next'}</i>` : ''}</button>`;
    root.innerHTML = `<div class="glow"></div><div class="ls">
      <header><button class="home" title="Home" aria-label="Home">${IC.home}</button><h1>Levels</h1><span class="tot">${IC.star} ${total} / ${levels.length * 3}</span><span class="tot">${IC.sun} ${levels.reduce((a, _, i) => a + gemsOf(i), 0)} / ${levels.length * 3}</span><button class="gear" title="Settings" aria-label="Settings">${IC.gear}</button>${hooks.playing ? '<button class="btn close">Keep playing</button>' : ''}</header>
      <div class="body"><aside class="pv"><div class="big"></div><div class="info"><span class="wl"></span><h2></h2><div class="bst"></div><p class="tip"></p>
        <dl><div><dt>Coins</dt><dd class="cns"></dd></div><div><dt>Sun coins</dt><dd class="suns"></dd></div><div><dt>Best time</dt><dd class="btm"></dd></div></dl>
        <button class="btn green play">${GL.play} Play</button></div></aside>
      <div class="cards">${levels.map((lv, i) => i % 2 ? '' : `<section class="wd"><div class="wh" style="background-image:url(${art(lv)})"><span>${lv.world} · ${lv.theme.label}</span>${starsOf(i) + starsOf(i + 1) ? `<span>${IC.star}${starsOf(i) + starsOf(i + 1)}/6</span>` : ''}</div><div class="two">${tile(i)}${levels[i + 1] ? tile(i + 1) : ''}</div></section>`).join('')}</div></div></div>`;
    showSign(sel);
  }
  function showSign(i) {
    sel = i; const lv = levels[i], p = load()[i], st = starsOf(i);
    root.querySelectorAll('.lc').forEach(c => c.classList.toggle('sel', +c.dataset.i === i));
    for (const c of ['.big', '.glow']) root.querySelector(c).style.backgroundImage = `url(${art(lv, 'm')})`;
    root.querySelector('.wl').textContent = `World ${wl(i)} · ${lv.theme.label}`;
    root.querySelector('.pv h2').textContent = lv.name;
    root.querySelector('.bst').innerHTML = [0, 1, 2].map(k => k < st ? IC.star : IC.starOff).join('');
    root.querySelector('.tip').textContent = ['Reach the flag for your first star', 'Get half the coins for 2 stars', 'Get every coin for 3 stars', 'All stars won!'][st];
    root.querySelector('.pv dl').hidden = !p && !gemsOf(i); // nothing to show before the first try
    root.querySelector('.btm').textContent = best(i) ? fmt(best(i)) : '–';
    root.querySelector('.cns').textContent = p ? `${p.coins} / ${p.total}` : '–';
    root.querySelector('.suns').innerHTML = [0, 1, 2].map(k => k < gemsOf(i) ? IC.sun : IC.sunOff).join('');
  }
  // scrolls the list only: scrollIntoView also shifts the whole panel on small screens
  const reveal = () => { const c = root.querySelector('.cards'), w = root.querySelector('.lc.sel').closest('.wd'); c.scrollTop += w.getBoundingClientRect().top - c.getBoundingClientRect().top - (c.clientHeight - w.offsetHeight) / 2; };
  addEventListener('keydown', e => {
    if (!open) return;
    const wds = [...root.querySelectorAll('.wd')], cols = 2 * wds.filter(w => w.offsetTop === wds[0].offsetTop).length; // levels per row
    const mv = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.code];
    if (mv) { e.preventDefault(); showSign(Math.max(0, Math.min(levels.length - 1, sel + mv))); reveal(); }
    if (e.code === 'Enter') go(sel);
  });
  // only a mouse that really moved: the list scrolling under a resting one must not change the pick
  root.addEventListener('mousemove', e => { const n = (e.movementX || e.movementY) && e.target.closest('.lc'); if (n && +n.dataset.i !== sel) showSign(+n.dataset.i); });
;  const best = i => parseFloat(localStorage.getItem('best_' + i)) || 0;
  const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  // in a room the whole team follows whoever picks a level
  // in a room the host decides: their pick takes everyone along, a guest's pick is just for them
  const lead = () => hooks.net?.room() && hooks.net.isHost();
  const go = i => { if (lead()) hooks.net.lead({ k: 'go', level: i + 1 }, '?level=' + (i + 1)); else location.search = '?level=' + (i + 1); };
  const goCoop = n => { if (lead()) hooks.net.lead({ k: 'go', coop: n }, '?coop=' + n); else location.search = '?coop=' + n; };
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
    if (e.target.matches?.('input') && e.code !== 'Escape') return; // typing a name or a room code
    const sp = document.getElementById('settings'), hm = document.getElementById('home'), op = document.getElementById('online');
    if (sp && !sp.hidden) sp.hidden = true;
    else if (op && !op.hidden) { op.hidden = true; if (!hooks.playing) hm.hidden = false; }
    else if ((hm && !hm.hidden) || !done.hidden) return;
    else if (open) api.close();
    else if (!pause.hidden) pause.hidden = true;
    else if (e.code === 'KeyM') api.open(); else api.pause();
  });
  document.getElementById('menuBtn').innerHTML = IC.pause;
  done.querySelector('.levels').innerHTML = GL.grid + ' Levels'; done.querySelector('.retry').innerHTML = GL.retry + ' Replay'; done.querySelector('.next').innerHTML = 'Next ' + GL.next;
  done.querySelector('.levels').className = 'btn purple levels'; done.querySelector('.retry').className = 'btn blue retry'; done.querySelector('.next').className = 'btn green next';
  document.getElementById('menuBtn').addEventListener('click', () => api.pause());

  const api = {
    isOpen: () => open || !done.hidden,
    open() { render(); root.hidden = false; open = true; reveal(); },
    close() { root.hidden = true; open = false; if (!hooks.playing) api.home(); },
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
  // glows sit on the painted lanterns: x, y in % of the painting
  home.innerHTML = `<div class="hbg">${[[13.6, 28.5], [21.5, 47], [78.3, 36], [83.6, 43]].map(([x, y], i) => `<i style="left:${x}%;top:${y}%;animation-delay:${-i * 0.9}s"></i>`).join('')}</div>
    <div class="hs"><h1><img src="assets/logo.webp" alt="Lantern Run" width="1400" height="383"></h1>
    <div class="hbtns"><button class="btn solo">${GL.play}<span>Play<small>World ${wl(next)} · ${levels[next].name}</small></span></button><button class="btn online">${GL.people}<span>Friends</span></button><button class="btn hset">${GL.gear}<span>Settings</span></button></div></div>
    <div class="ver">${IC.star} ${levels.reduce((a, _, i) => a + starsOf(i), 0)} / ${levels.length * 3}</div>`;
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
      <div class="btns"><button class="btn red reset">${GL.trash} Reset progress</button><button class="btn green back">Done</button></div></div>`;
  }
  setp.addEventListener('click', e => {
    const t = e.target.closest('.tg');
    if (t) { const r = rows.find(r => r[0] === t.dataset.k); r[3](); saveSettings(); t.classList.toggle('on', r[2]()); }
    if (e.target.closest('.reset')) {
      const b = e.target.closest('.reset');
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to erase'; return; }
      Object.keys(localStorage).filter(k => /^(lanternrun\.progress|gems_|best_)/.test(k)).forEach(k => localStorage.removeItem(k));
      b.textContent = 'Progress erased';
    }
    if (e.target.closest('.back')) { setp.hidden = true; if (!root.hidden) render(); }
  });
  // ---------- Online (same Wi-Fi) ----------
  const onl = document.createElement('div'); onl.id = 'online'; onl.className = 'panel'; onl.hidden = true; document.body.append(onl);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function renderOnline() {
    const net = hooks.net, st = net?.status() || 'offline', room = net?.room(), ppl = net?.everyone() || [], coop = hooks.coop || [];
    const where = lv => lv >= 1000 ? 'playing ' + (coop[lv - 1000]?.name || '') : lv >= 0 ? 'playing level ' + (lv + 1) : 'in the menu';
    const name = `<label class="nm">Your name <input class="oname" maxlength="16" value="${esc(net.name)}" autocomplete="off"></label>
      <div class="ocol-pick"><b>Your colour</b>${net.colors.map(c => `<button class="sw${c === net.color() ? ' on' : ''}" data-c="${c}" style="background:${c}" aria-label="Colour ${c}"></button>`).join('')}</div>`;
    const err = net.note() && st !== 'online' ? `<p class="oerr">${esc(net.note())}</p>` : '';
    let html;
    if (!room) html = `<div class="card oc"><h1>Play online</h1>${name}
      <div class="och-list">
        <button class="och ohost">${IC.people}<span><b>Create a room</b><small>You get a 4-letter code to give your friends</small></span></button>
        <div class="och">${IC.enter}<span><b>Join a friend</b><small>Type the code shown on your friend's screen</small>
          <span class="orow"><input class="ocode" maxlength="4" placeholder="ABCD" autocapitalize="characters" autocomplete="off" spellcheck="false"><button class="btn blue ojoin">Join</button></span></span></div>
        <button class="och oquick">${IC.globe}<span><b>Quick match</b><small>Play with anyone else who is looking right now</small></span></button>
      </div>${err}
      <p class="hint">Up to 4 players · iPads, phones and computers · needs internet</p>
      <div class="btns"><button class="btn blue oback">Back</button></div></div>`;
    else {
      const ok = st === 'online', slots = Math.max(0, 3 - ppl.length), host = room.host;
      const hostP = ppl.find(p => net.isHostId(p.id)), hostName = host ? '' : esc(hostP?.name || 'the host');
      const pk = host ? net.pick() : (hostP?.pk || 0), tab = sessionStorage.getItem('lanternrun.otab') || (coop[pk - 1]?.chain ? 'chain' : pk < 0 ? 'solo' : 'team');
      const card = (L, i, big) => `<button class="lcard${big ? ' big' : ''}${pk === i + 1 ? ' on' : ''}${host && !big ? ' oc-pick' : ''}" data-n="${i + 1}"${host && !big ? '' : ' tabindex="-1"'}>
        <img src="${art(L, 's')}" alt="" loading="lazy"><b class="no">${L.tag.split(' ')[1]}</b>${localStorage.getItem('best_coop' + i) ? `<i class="st">${IC.star}</i>` : ''}
        <span><b>${esc(L.name)}</b>${big ? `<small>${esc(L.hint)}</small>` : ''}</span></button>`;
      const pickL = pk > 0 ? coop[pk - 1] : null;
      const nextUp = pickL ? card(pickL, pk - 1, true) : pk < 0 ? `<div class="lcard big solo"><span><b>Normal levels</b><small>${host ? 'You' : hostName} will pick one on the map</small></span></div>` : '';
      // right side. Host: pick a game (tabs + picture cards), then press Start. Guest: see what's next and say you're ready.
      const hostLv = hostP && hostP.lv >= 0 ? hostP.lv : null;
      const side = host ? `<div class="otabs">${[['team', 'Team levels'], ['chain', 'Chained'], ['solo', 'Normal levels']].map(([k, t]) => `<button class="otab${tab === k ? ' on' : ''}" data-t="${k}">${t}</button>`).join('')}</div>
        ${tab === 'solo' ? `<button class="lcard big solo oc-pick${pk < 0 ? ' on' : ''}" data-n="-1"><span><b>Normal levels together</b><small>You pick a level on the map, everyone comes along. Coins and gems are your own.</small></span></button>`
          : `<p class="otip">${tab === 'chain' ? 'Everyone is tied together by a chain · hold ⬇ to brace' : 'Switches, plates and doors that need the whole team'}</p><div class="lgrid">${coop.map((L, i) => !!L.chain === (tab === 'chain') ? card(L, i) : '').join('')}</div>`}
        <div class="ostart">${nextUp ? nextUp.replace('lcard big', 'lcard big mini') : ''}<button class="btn green ogo"${ok && pk ? '' : ' disabled'}>${GL.play}<span>Start${ppl.length ? '' : ' alone'}</span><small class="dyn-ready"></small></button></div>`
      : !ok ? `<div class="owait"><div class="spin"></div><b>Connecting to the room…</b><small class="dyn-note"></small></div>`
      : hostLv !== null ? `<div class="owait go"><b>${hostName} is playing</b><big>${hostLv >= 1000 ? esc(coop[hostLv - 1000]?.name || 'a team level') : 'Level ' + (hostLv + 1)}</big>
          <button class="btn green ojoingame" data-lv="${hostLv}">${GL.play}<span>Join the game</span></button><small>Next time ${hostName} picks a level you'll come along automatically.</small></div>`
      : `<div class="owait g"><small class="up">Up next</small>${nextUp || `<div class="dots"><i></i><i></i><i></i></div><b>${hostName} is choosing a level…</b>`}
          <button class="btn ${net.ready() ? 'blue on' : 'green'} oready">${net.ready() ? GL.check + '<span>Ready!</span>' : GL.hand + '<span>I\'m ready</span>'}</button>
          <small>${net.ready() ? `Waiting for ${hostName} to press Start…` : `Tap when you're set. ${hostName} starts the game and you jump in automatically.`}</small></div>`;
      const av = (c) => `<i class="av" style="--c:${c}"><s></s><s></s></i>`;
      html = `<div class="card oc in"><h1>${room.quick ? 'Public room' : host ? 'Your room' : hostName + '\'s room'}</h1><div class="ogrid"><div class="ocol">
        <div class="ocode-big"><small>${room.quick ? 'Public room' : 'Room code'}</small><b>${room.code}</b>${room.quick ? '' : `<button class="btn yellow oshare">${GL.link}<span>Send invite link</span></button>`}</div>
        <p class="ostat ${ok ? 'ok' : ''}"><span class="dot${ok ? '' : ' wait'}"></span><span class="dyn-stat"></span></p>
        <b class="osub">Players <small>${ppl.length + 1} / 4</small></b>
        <div class="ppl"><div class="pp me" data-id="${esc(net.id())}">${av(net.color())}<b>${esc(net.name)}${host ? ' <u>host</u>' : ''}</b><span class="emo"></span><em>${host ? 'you' : net.ready() ? '<q>Ready</q>' : 'you'}</em></div>${ppl.map(p => `<div class="pp" data-id="${esc(p.id)}">${av(p.color)}<b>${esc(p.name)}${net.isHostId(p.id) ? ' <u>host</u>' : ''}</b><span class="emo"></span><em></em></div>`).join('')}${'<div class="pp empty"><i class="av"></i><b>Free spot</b></div>'.repeat(slots)}</div>
        <div class="oemo">${net.emotes.map((e, i) => `<button data-e="${i}" aria-label="Emote ${e}">${e}</button>`).join('')}</div>
        <details class="ome"${net.name.startsWith('Player ') ? ' open' : ''}><summary>${av(net.color())} Your name and colour</summary>${name}</details></div>
        <div class="ocol">${side}</div></div>
        <div class="btns"><button class="btn blue oback">Back</button><button class="btn red oleave">Leave room</button></div></div>`;
      // live bits (ping, where everyone is) are written in place below, so the buttons never get rebuilt under a finger
      dyn = () => {
        const sEl = onl.querySelector('.dyn-stat'); if (!sEl) return;
        const t = !ok ? (net.note() || 'Connecting…') : host ? (ppl.length ? 'Room open · you are the host' : 'Room open · waiting for friends') : 'Connected' + (net.viaRelay?.() ? ' · relay' : net.rtt() ? ' · ' + net.rtt() + ' ms' : '');
        if (sEl.textContent !== t) sEl.textContent = t;
        const nEl = onl.querySelector('.dyn-note'); if (nEl && nEl.textContent !== (net.note() || '')) nEl.textContent = net.note() || '';
        for (const p of net.everyone()) {
          const row = onl.querySelector(`.pp[data-id="${CSS.escape(p.id)}"]`); if (!row) continue;
          const w = p.lv < 0 && p.rd && !net.isHostId(p.id) ? '<q>Ready</q>' : esc(where(p.lv)), e = row.querySelector('em'); if (e.innerHTML !== w) e.innerHTML = w;
        }
        for (const row of onl.querySelectorAll('.pp[data-id]')) { const m = net.emoteOf(row.dataset.id) || '', e = row.querySelector('.emo'); if (e.textContent !== m) { e.textContent = m; e.classList.toggle('on', !!m); } }
        const rEl = onl.querySelector('.dyn-ready'); if (rEl) { const g = net.everyone().filter(p => !net.isHostId(p.id) && p.lv < 0), r = g.filter(p => p.rd).length, t = g.length ? `${r} / ${g.length} ready` : ''; if (rEl.textContent !== t) rEl.textContent = t; onl.querySelector('.ogo')?.classList.toggle('pulse', g.length > 0 && r === g.length); }
      };
    }
    if (html !== lastOnl) { lastOnl = html; onl.innerHTML = html; } // only repaint when the layout changed (taps never land on a stale button)
    if (room) dyn(); else dyn = () => {};
  }
  let lastOnl = '', dyn = () => {};
  const busy = () => onl.contains(document.activeElement) && document.activeElement.matches('input');
  hooks.net?.onChange(() => { if (!onl.hidden && !busy()) renderOnline(); });
  setInterval(() => { if (!onl.hidden && !busy()) renderOnline(); }, 1500);
  onl.addEventListener('change', e => { if (e.target.matches('.oname')) hooks.net.setName(e.target.value); });
  onl.addEventListener('input', e => { if (e.target.matches('.ocode')) e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); });
  onl.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.ocode')) onl.querySelector('.ojoin').click(); });
  onl.addEventListener('click', e => {
    const nm = onl.querySelector('.oname'); if (nm && e.target.closest('button')) hooks.net.setName(nm.value);
    if (e.target.closest('.ohost') && !e.target.closest('.ojoin')) { hooks.net.host(); renderOnline(); }
    if (e.target.closest('.oquick')) { hooks.net.quick(); renderOnline(); }
    if (e.target.closest('.ojoin')) { const c = onl.querySelector('.ocode'); if (hooks.net.join(c.value)) renderOnline(); else { c.classList.add('bad'); c.focus(); } }
    const jg = e.target.closest('.ojoingame'); if (jg) { const lv = +jg.dataset.lv; location.search = lv >= 1000 ? '?coop=' + (lv - 999) : '?level=' + (lv + 1); }
    if (e.target.closest('.oleave')) { hooks.net.leave(); renderOnline(); }
    const sw = e.target.closest('.ocol-pick .sw'); if (sw) { hooks.net.setColor(sw.dataset.c); lastOnl = ''; renderOnline(); }
    if (e.target.closest('.oshare')) {
      const url = location.origin + location.pathname + '?join=' + hooks.net.room().code, b = e.target.closest('.oshare');
      const done = t => { b.querySelector('span').textContent = t; setTimeout(() => { lastOnl = ''; renderOnline(); }, 1800); };
      if (navigator.share) navigator.share({ title: 'Lantern Run', text: 'Play Lantern Run with me! Room ' + hooks.net.room().code, url }).catch(() => {});
      else navigator.clipboard?.writeText(url).then(() => done('Link copied!'), () => done(url));
    }
    const ot = e.target.closest('.otab'); if (ot) { sessionStorage.setItem('lanternrun.otab', ot.dataset.t); renderOnline(); }
    const cp = e.target.closest('.oc-pick'); if (cp) { hooks.net.setPick(+cp.dataset.n); renderOnline(); }
    if (e.target.closest('.ogo')) { const n = hooks.net.pick(); if (n > 0) goCoop(n); else if (n < 0) { onl.hidden = true; home.hidden = true; api.open(); } }
    if (e.target.closest('.oready')) { hooks.net.setReady(!hooks.net.ready()); renderOnline(); }
    const em = e.target.closest('.oemo button'); if (em) { hooks.net.emote(+em.dataset.e); dyn(); }
    if (e.target.closest('.oback')) { onl.hidden = true; if (!hooks.playing) home.hidden = false; }
  });
  home.addEventListener('click', e => {
    if (e.target.closest('.online')) { renderOnline(); onl.hidden = false; }
    if (e.target.closest('.solo')) { home.hidden = true; api.open(); }
    if (e.target.closest('.hset')) api.settings();
  });
  root.addEventListener('click', e => {
    if (e.target.closest('.home')) { root.hidden = true; open = false; api.home(); }
    if (e.target.closest('.gear')) api.settings();
  });
  const pause = document.getElementById('pause');
  const CI = hooks.coopIdx ?? -1, CL = CI >= 0 ? hooks.coop[CI] : null;
  pause.innerHTML = `<div class="card"><h1>Paused</h1><small class="pl">${CL ? CL.tag + ' · ' + CL.name : 'World ' + wl(current) + ' · ' + levels[current].name}</small>
    <button class="btn green resume">${GL.play} Resume</button><button class="btn blue restart">${GL.retry} Restart</button>
    <div class="sub"><button class="tile lvls">${IC.grid}<span>Levels</span></button><button class="tile gset">${IC.gear}<span>Settings</span></button><button class="tile groom" hidden>${IC.people}<span>Room</span></button><button class="tile ghome">${IC.home}<span>Home</span></button></div></div>`;
  pause.addEventListener('click', e => {
    if (e.target === pause || e.target.closest('.resume')) pause.hidden = true;
    // restarting a team level takes everyone (it needs the whole team); a normal level restarts just for you
    if (e.target.closest('.restart')) { if (CL) goCoop(CI + 1); else location.search = '?level=' + (current + 1); }
    if (e.target.closest('.groom')) { pause.hidden = true; lastOnl = ''; renderOnline(); onl.hidden = false; }
    if (e.target.closest('.lvls')) { pause.hidden = true; api.open(); }
    if (e.target.closest('.gset')) api.settings();
    if (e.target.closest('.ghome')) location.href = location.pathname;
  });
  api.pause = () => { pause.querySelector('.groom').hidden = !hooks.net?.room(); pause.hidden = false; pause.querySelector('.resume').focus({ preventScroll: true }); };
  api.home = () => { home.hidden = false; };
  api.settings = () => { renderSettings(); setp.hidden = false; };
  api.covers = () => open || !home.hidden; // a full-screen page hides the game completely
  const base = api.isOpen; api.isOpen = () => base() || !home.hidden || !setp.hidden || !pause.hidden || !onl.hidden;
  // one soft click for every UI button
  document.addEventListener('pointerdown', e => { if (e.target.closest('.btn,.tile,.lc,.tg,#menuBtn,#musicBtn,#menu .home,#menu .gear')) sfx('ui'); });
  if (openAtStart) { api.home(); if (hooks.net?.room()) { renderOnline(); onl.hidden = false; } }
  return api;
}
