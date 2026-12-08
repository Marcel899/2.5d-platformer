// Level select + level-complete panels. Choosing a level reloads with ?level=N.
const KEY = 'lanternrun.progress';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const hex = n => '#' + n.toString(16).padStart(6, '0');

export function initMenu(levels, current, openAtStart) {
  const root = document.getElementById('menu');
  const done = document.getElementById('done');
  let open = false;

  function render() {
    const prog = load();
    root.querySelector('.grid').innerHTML = levels.map((lv, i) => {
      const p = prog[i], t = lv.theme;
      const stars = p ? 1 + (p.coins / p.total >= 0.5) + (p.coins >= p.total) : 0;
      return `<button class="lvl${i === current ? ' cur' : ''}${p ? ' won' : ''}" data-i="${i}"
        style="--sky:${hex(t.fog)};--sky2:${hex(t.sky === 0xffffff ? 0x5ab8ff : t.sky)};--g:${hex(t.grass)};--gd:${hex(t.drip)};--d:${hex(t.dirt)};--u:${hex(t.under)}">
        <span class="art"${t.skyImg ? ` style="background:url(assets/${t.skyImg}) 30% 70%/cover"` : i === 0 || t.label === 'Meadow' ? ' style="background:url(assets/sky.webp) 30% 70%/cover"' : ''}><span class="badge">${i + 1}</span>${p ? '<span class="tick">✓</span>' : ''}${best(i) ? `<span class="bt">⏱ ${fmt(best(i))}</span>` : ''}</span>
        <span class="t">${lv.name}</span>
        <span class="row"><span class="th">${t.label}</span><span class="stars">${'★'.repeat(stars)}<i>${'★'.repeat(3 - stars)}</i></span></span>
      </button>`;
    }).join('');
  }
  const best = i => parseFloat(localStorage.getItem('best_' + i)) || 0;
  const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const go = i => { location.search = '?level=' + (i + 1); };
  root.addEventListener('click', e => {
    const b = e.target.closest('.lvl'); if (b) go(+b.dataset.i);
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
        `<div><b>${coins}<small>/${total}</small></b>coins</div><div><b>${fmt(time)}</b>${newBest ? '<em>new best!</em>' : 'time'}</div><div><b>${deaths}</b>falls</div>`;
      done.querySelector('.next').hidden = current >= levels.length - 1;
      done.hidden = false;
    },
  };
  if (openAtStart) api.open();
  return api;
}
