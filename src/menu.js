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
      const p = prog[i];
      return `<button class="lvl${i === current ? ' cur' : ''}" data-i="${i}" style="--c:${hex(lv.theme.grass)};--b:${hex(lv.theme.dirt)}">
        <span class="n">${i + 1}</span><span class="t">${lv.name}</span><span class="th">${lv.theme.label}</span>
        <span class="s">${p ? `✓ ${p.coins}/${p.total}` : ''}</span></button>`;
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
