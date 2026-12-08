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
        <span class="art"><span class="badge">${i + 1}</span>${p ? '<span class="tick">✓</span>' : ''}</span>
        <span class="t">${lv.name}</span>
        <span class="row"><span class="th">${t.label}</span><span class="stars">${'★'.repeat(stars)}<i>${'★'.repeat(3 - stars)}</i></span></span>
      </button>`;
    }).join('');
  }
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
    complete(coins, total, deaths) {
      const prog = load(), old = prog[current];
      prog[current] = { coins: Math.max(coins, old?.coins || 0), total };
      localStorage.setItem(KEY, JSON.stringify(prog));
      done.querySelector('.stats').textContent = `● ${coins}/${total} coins · ${deaths} falls`;
      done.querySelector('.next').hidden = current >= levels.length - 1;
      done.hidden = false;
    },
  };
  if (openAtStart) api.open();
  return api;
}
