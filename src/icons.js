// UI icons. Sprites cut from the reference sheet (assets/ui/*.webp) where one exists; everything
// else is drawn to match: a glossy orb with a navy outline and a white glyph, or a small item.
const N = '#0e1d52'; // navy ink
let uid = 0;
const spr = (name, cls = '') => `<img class="ico spr ${cls}" src="assets/ui/${name}.webp" alt="" draggable="false">`;

// glossy orb, same build as the sprite buttons: dark rim, coloured body, top shine, white glyph
const ORB = { blue: ['#5fb0ff', '#2a6ff0', '#1846c0'], green: ['#8ef06a', '#3cc43a', '#22891f'], red: ['#ff8a7a', '#ef3b35', '#a81c1c'],
  yellow: ['#ffe680', '#ffc21a', '#d98a00'], purple: ['#d39aff', '#9a4ef0', '#6626b8'], grey: ['#e8e8f0', '#a8acc0', '#70748c'] };
const orb = (glyph, col = 'blue') => {
  const [l, m, d] = ORB[col], id = 'o' + (uid++);
  return `<svg class="ico orb" viewBox="0 0 40 40"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${l}"/><stop offset=".55" stop-color="${m}"/><stop offset="1" stop-color="${d}"/></linearGradient></defs>
    <circle cx="20" cy="20" r="18.5" fill="${N}"/><circle cx="20" cy="20" r="16" fill="url(#${id})"/><circle cx="20" cy="20" r="15" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.2"/>
    <ellipse cx="20" cy="11" rx="10" ry="4.5" fill="#fff" opacity=".35"/>
    <g fill="#fff" stroke="${N}" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" transform="translate(0 .6)" opacity=".25">${glyph}</g>
    <g fill="#fff" stroke="none">${glyph}</g></svg>`;
};
const G = {
  home: '<path d="M20 9.5L9.5 18.5h3v10h5.5v-6h4v6h5.5v-10h3z"/>',
  retry: '<path d="M27.5 19.5a7.5 7.5 0 11-2.6-5.7l-2.4 2.4h7V9.2l-2.3 2.3A10.7 10.7 0 1030.7 19.5z"/>',
  next: '<path d="M11 11.5v17l11-8.5zM22 11.5v17l11-8.5z" transform="translate(-2.5 0)"/>',
  grid: '<rect x="11" y="11" width="7.5" height="7.5" rx="2"/><rect x="21.5" y="11" width="7.5" height="7.5" rx="2"/><rect x="11" y="21.5" width="7.5" height="7.5" rx="2"/><rect x="21.5" y="21.5" width="7.5" height="7.5" rx="2"/>',
  menu: '<rect x="11" y="12" width="18" height="3.6" rx="1.8"/><rect x="11" y="18.2" width="18" height="3.6" rx="1.8"/><rect x="11" y="24.4" width="18" height="3.6" rx="1.8"/>',
  shake: '<rect x="15" y="10" width="10" height="20" rx="2.6"/><path d="M10.5 15l-2 5 2 5M29.5 15l2 5-2 5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  hand: '<path d="M15 29V16a2 2 0 014 0v4-7a2 2 0 014 0v7-5a2 2 0 014 0v9c0 4-2.5 7-6.5 7h-1c-2 0-3.5-1-5-3l-3-4.5a1.9 1.9 0 013-2.3z"/>',
  sparkle: '<path d="M20 8.5l2.6 8.9 8.9 2.6-8.9 2.6L20 31.5l-2.6-8.9L8.5 20l8.9-2.6z"/>',
  trash: '<path d="M13 15h14l-1.2 13.5a2 2 0 01-2 1.8h-7.6a2 2 0 01-2-1.8z"/><rect x="10.5" y="11" width="19" height="3" rx="1.5"/><rect x="17" y="8.5" width="6" height="3" rx="1.2"/>',
  cloud: '<path d="M14 27.5a5 5 0 01-.6-10 6.8 6.8 0 0113.2 1.2 4.4 4.4 0 01-.1 8.8z"/>',
  play: '<path d="M15 11.5v17l13-8.5z"/>',
  musicOff: '<path d="M17 25V13.5l11-2.5v11" fill="none" stroke="#fff" stroke-width="2.6"/><circle cx="14.5" cy="25.5" r="3.2"/><circle cx="25.5" cy="22.5" r="3.2"/>',
};

const star = (fill, eye = false) => `<svg class="ico item" viewBox="0 0 40 40"><path d="M20 3.5l4.9 10 11 1.4-8 7.6 2 10.9L20 28.1l-9.9 5.3 2-10.9-8-7.6 11-1.4z" fill="${N}" stroke="${N}" stroke-width="4" stroke-linejoin="round"/>
  <path d="M20 3.5l4.9 10 11 1.4-8 7.6 2 10.9L20 28.1l-9.9 5.3 2-10.9-8-7.6 11-1.4z" fill="${fill}"/><path d="M13.5 16.5l5-.7 2-4.2" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".7"/></svg>`;
const sun = (on) => {
  const c = on ? ['#ffe680', '#ffb000', '#ff8a00'] : ['#eef0f6', '#c8ccd8', '#a8acc0'];
  return `<svg class="ico item" viewBox="0 0 40 40"><g stroke="${N}" stroke-width="7.5" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M20 4.5v3.5" transform="rotate(${a} 20 20)"/>`).join('')}</g>
    <g stroke="${c[2]}" stroke-width="3.6" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M20 4.5v3.5" transform="rotate(${a} 20 20)"/>`).join('')}</g>
    <circle cx="20" cy="20" r="10" fill="${c[1]}" stroke="${N}" stroke-width="2.6"/><circle cx="20" cy="20" r="6.2" fill="${c[0]}"/><ellipse cx="17" cy="15.5" rx="3.2" ry="1.8" fill="#fff" opacity=".7"/></svg>`;
};
const clock = `<svg class="ico item" viewBox="0 0 40 40"><rect x="16" y="2.5" width="8" height="5.5" rx="2" fill="#ffc21a" stroke="${N}" stroke-width="2.4"/><circle cx="20" cy="22" r="14" fill="#2a6ff0" stroke="${N}" stroke-width="2.8"/><circle cx="20" cy="22" r="10" fill="#fff"/><path d="M20 15.5V22l4.5 3" fill="none" stroke="${N}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="14" cy="13.5" rx="4" ry="2" fill="#fff" opacity=".45"/></svg>`;
const flag = `<svg class="ico item" viewBox="0 0 40 40"><path d="M11 36V5" stroke="${N}" stroke-width="5" stroke-linecap="round"/><path d="M11 36V5" stroke="#d0d4e8" stroke-width="2" stroke-linecap="round"/><path d="M12.5 6.5c6-3.5 11 3.5 21 0v15c-10 3.5-15-3.5-21 0z" fill="#3cc43a" stroke="${N}" stroke-width="2.6" stroke-linejoin="round"/><path d="M16 9.5q4-1.5 6.5 1" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/></svg>`;

export const IC = {
  // cut from the sheet
  play: spr('play'), pause: spr('pause'), gear: spr('gear'), close: spr('close'), check: spr('check'), music: spr('music'), speaker: spr('sound'),
  info: spr('info'), help: spr('help'), trophy: spr('trophy'), starOrb: spr('star'), crown: spr('crown'), more: spr('more'),
  coin: spr('coin'), coins: spr('coins'), lock: spr('lock'), key: spr('key'), shield: spr('shield'), leaf: spr('leaf'),
  gemBlue: spr('gem_blue'), gemGreen: spr('gem_green'), gemPurple: spr('gem_purple'),
  // drawn to match
  home: orb(G.home), retry: orb(G.retry, 'green'), next: orb(G.next, 'yellow'), grid: orb(G.grid, 'purple'), menu: orb(G.menu),
  shake: orb(G.shake, 'purple'), hand: orb(G.hand, 'yellow'), sparkle: orb(G.sparkle, 'green'), trash: orb(G.trash, 'red'),
  cloud: orb(G.cloud, 'grey'), musicOff: orb(G.musicOff, 'grey'), playOrb: orb(G.play, 'green'),
  star: star('#ffc21a'), starOff: star('#d8dbe8'), sun: sun(true), sunOff: sun(false), clock, flag,
};
// plain white glyphs for inside glossy pill buttons
export const GL = Object.fromEntries(Object.entries({ ...G, gear: '<path d="M17.6 7h4.8l.7 3.3 2.4 1 2.8-1.8 3.4 3.4-1.8 2.8 1 2.4 3.3.7v4.8l-3.3.7-1 2.4 1.8 2.8-3.4 3.4-2.8-1.8-2.4 1-.7 3.3h-4.8l-.7-3.3-2.4-1-2.8 1.8-3.4-3.4 1.8-2.8-1-2.4L7 22.4v-4.8l3.3-.7 1-2.4-1.8-2.8 3.4-3.4 2.8 1.8 2.4-1z"/><circle cx="20" cy="20" r="4.6" fill="' + N + '"/>' })
  .map(([k, g]) => [k, `<svg class="gl" viewBox="6 6 28 28"><g fill="#fff" stroke="${N}" stroke-width="3.2" stroke-linejoin="round" paint-order="stroke">${g}</g></svg>`]));
