// UI icons, all vector so they stay sharp at any size. Style follows the reference sheet:
// glossy orbs with a dark navy rim, a light inner ring and a top shine, white glyphs with a thin navy edge.
const N = '#0e1d52';
let uid = 0;
const ORB = {
  blue: ['#7cc4ff', '#2f7bf5', '#1846c0'], green: ['#a6f07a', '#3cc43a', '#1f8a1c'], red: ['#ff9a8a', '#ef3b35', '#a81c1c'],
  yellow: ['#ffe98a', '#ffc21a', '#d98a00'], purple: ['#d6a4ff', '#9b52f0', '#5f22b0'], grey: ['#eef0f6', '#a8acc0', '#6a6e88'],
};
const orb = (glyph, col = 'blue', glyphFill = '#fff') => {
  const [l, m, d] = ORB[col], id = 'o' + (uid++);
  return `<svg class="ico orb" viewBox="0 0 40 40"><defs>
    <linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${l}"/><stop offset=".5" stop-color="${m}"/><stop offset="1" stop-color="${d}"/></linearGradient>
    <radialGradient id="${id}h" cx=".5" cy="0" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
    <circle cx="20" cy="20.8" r="18.6" fill="${N}"/><circle cx="20" cy="20" r="18.6" fill="${N}"/>
    <circle cx="20" cy="20" r="16.2" fill="url(#${id})"/>
    <circle cx="20" cy="20" r="15" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1"/>
    <ellipse cx="20" cy="12" rx="11" ry="6" fill="url(#${id}h)"/>
    <g fill="${glyphFill}" stroke="${N}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" paint-order="stroke">${glyph}</g></svg>`;
};
// glyphs drawn in a 40x40 box, sized to sit inside the orb (about 12..28)
const G = {
  play: '<path d="M15.5 12.2c0-1.1 1.2-1.8 2.2-1.2l10 6.8c.9.6.9 1.9 0 2.5l-10 6.8c-1 .6-2.2-.1-2.2-1.2z"/>',
  pause: '<rect x="13" y="11.5" width="5" height="17" rx="2"/><rect x="22" y="11.5" width="5" height="17" rx="2"/>',
  gear: '<path transform="translate(20 20) scale(.7) translate(-20 -20)" d="M17.6 7h4.8l.7 3.3 2.4 1 2.8-1.8 3.4 3.4-1.8 2.8 1 2.4 3.3.7v4.8l-3.3.7-1 2.4 1.8 2.8-3.4 3.4-2.8-1.8-2.4 1-.7 3.3h-4.8l-.7-3.3-2.4-1-2.8 1.8-3.4-3.4 1.8-2.8-1-2.4L7 22.4v-4.8l3.3-.7 1-2.4-1.8-2.8 3.4-3.4 2.8 1.8 2.4-1z"/><circle cx="20" cy="20" r="3.2" fill="#2f7bf5" stroke="${N}" stroke-width="1.6"/>',
  music: '<path d="M16.5 25V13.5l11-2.5v12" fill="none" stroke-width="5"/><path d="M16.5 25V13.5l11-2.5v12" fill="none" stroke="#fff" stroke-width="2.4"/><ellipse cx="14" cy="25.5" rx="3.6" ry="3"/><ellipse cx="25" cy="23" rx="3.6" ry="3"/>',
  musicOff: '<path d="M16.5 25V13.5l11-2.5v12" fill="none" stroke-width="5"/><path d="M16.5 25V13.5l11-2.5v12" fill="none" stroke="#fff" stroke-width="2.4"/><ellipse cx="14" cy="25.5" rx="3.6" ry="3"/><ellipse cx="25" cy="23" rx="3.6" ry="3"/><path d="M11 11l18 18" stroke="#fff" stroke-width="3" fill="none"/>',
  sound: '<path d="M11 17h4l6-5v16l-6-5h-4z"/><path d="M24 16q2.5 4 0 8M27 13q5 7 0 14" fill="none" stroke="#fff" stroke-width="2.4"/>',
  check: '<path d="M12.5 20.5l5 5 10-11" fill="none" stroke-width="7"/><path d="M12.5 20.5l5 5 10-11" fill="none" stroke="#fff" stroke-width="3.6"/>',
  close: '<path d="M14 14l12 12M26 14L14 26" fill="none" stroke-width="7.5"/><path d="M14 14l12 12M26 14L14 26" fill="none" stroke="#fff" stroke-width="4"/>',
  home: '<path d="M20 10.5l-9.5 8.2h2.8V28h5v-5.5h3.4V28h5v-9.3h2.8z"/>',
  retry: '<path d="M27.5 19.5a7.5 7.5 0 11-2.6-5.7l-2.4 2.4h7V9.2l-2.3 2.3A10.7 10.7 0 1030.7 19.5z"/>',
  next: '<path d="M11.5 12.5v15l8.5-7.5zM20.5 12.5v15l8.5-7.5z"/>',
  grid: '<rect x="12" y="12" width="6.8" height="6.8" rx="2"/><rect x="21.2" y="12" width="6.8" height="6.8" rx="2"/><rect x="12" y="21.2" width="6.8" height="6.8" rx="2"/><rect x="21.2" y="21.2" width="6.8" height="6.8" rx="2"/>',
  shake: '<rect x="15.5" y="11" width="9" height="18" rx="2.4"/><path d="M11.5 15.5l-1.8 4.5 1.8 4.5M28.5 15.5l1.8 4.5-1.8 4.5" fill="none" stroke="#fff" stroke-width="2.2"/>',
  hand: '<path d="M15.5 28.5V17a1.8 1.8 0 013.6 0v3.5-6a1.8 1.8 0 013.6 0v6-4.3a1.8 1.8 0 013.6 0v8c0 3.6-2.2 6.3-5.8 6.3h-.9c-1.8 0-3.1-.9-4.4-2.7l-2.6-3.9a1.7 1.7 0 012.7-2z"/>',
  sparkle: '<path d="M20 10l2.3 7.7 7.7 2.3-7.7 2.3L20 30l-2.3-7.7L10 20l7.7-2.3z"/>',
  trash: '<path d="M14 16h12l-1 11.5a1.8 1.8 0 01-1.8 1.6h-6.4a1.8 1.8 0 01-1.8-1.6z"/><rect x="12" y="12.5" width="16" height="2.8" rx="1.4"/>',
  cloud: '<path d="M14.5 27a4.6 4.6 0 01-.5-9.2 6.2 6.2 0 0112-.9 4.1 4.1 0 01.5 10.1z"/>',
  star: '<path d="M20 10.5l2.9 5.9 6.5.9-4.7 4.5 1.1 6.4L20 25.2l-5.8 3 1.1-6.4-4.7-4.5 6.5-.9z" fill="#ffc21a"/>',
  trophy: '<path d="M14 11h12v5a6 6 0 01-12 0z"/><path d="M14 13h-3c0 3 1.5 4.5 3.5 4.5M26 13h3c0 3-1.5 4.5-3.5 4.5" fill="none" stroke="#fff" stroke-width="2"/><path d="M18 22h4l.6 3.5h-5.2z"/><rect x="14.5" y="25.5" width="11" height="3.5" rx="1.4"/>',
  people: '<circle cx="16" cy="15.5" r="3.6"/><circle cx="25" cy="16.5" r="3"/><path d="M9.5 28c0-4.4 2.9-7.2 6.5-7.2s6.5 2.8 6.5 7.2z"/><path d="M21.5 28c.2-3.6 1.6-6 3.5-6s3.3 2.4 3.5 6z"/>',
  enter: '<path d="M21 11h6.5a1.5 1.5 0 011.5 1.5v15a1.5 1.5 0 01-1.5 1.5H21"/><path d="M11 20h10M17 15.5l4.5 4.5-4.5 4.5" fill="none" stroke-width="6.5"/><path d="M11 20h10M17 15.5l4.5 4.5-4.5 4.5" fill="none" stroke="#fff" stroke-width="3"/>',
  globe: '<circle cx="20" cy="20" r="9.5"/><path d="M10.5 20h19M20 10.5c-3.3 3-3.3 16 0 19M20 10.5c3.3 3 3.3 16 0 19" fill="none" stroke="#9b52f0" stroke-width="1.8"/>',
  link: '<path d="M18 22l4-4" fill="none" stroke-width="6"/><path d="M18 22l4-4" fill="none" stroke="#fff" stroke-width="2.6"/><path d="M17.5 17.5l-2.8 2.8a3.5 3.5 0 005 5l2.8-2.8M22.5 22.5l2.8-2.8a3.5 3.5 0 00-5-5l-2.8 2.8" fill="none" stroke-width="6"/><path d="M17.5 17.5l-2.8 2.8a3.5 3.5 0 005 5l2.8-2.8M22.5 22.5l2.8-2.8a3.5 3.5 0 00-5-5l-2.8 2.8" fill="none" stroke="#fff" stroke-width="2.6"/>',
  more: '<circle cx="13" cy="20" r="2.8"/><circle cx="20" cy="20" r="2.8"/><circle cx="27" cy="20" r="2.8"/>',
};

const star = fill => `<svg class="ico item" viewBox="0 0 40 40"><path d="M20 3.5l4.9 10 11 1.4-8 7.6 2 10.9L20 28.1l-9.9 5.3 2-10.9-8-7.6 11-1.4z" fill="${N}" stroke="${N}" stroke-width="5" stroke-linejoin="round" transform="translate(0 1.2)"/>
  <path d="M20 3.5l4.9 10 11 1.4-8 7.6 2 10.9L20 28.1l-9.9 5.3 2-10.9-8-7.6 11-1.4z" fill="${fill}" stroke="${N}" stroke-width="2.6" stroke-linejoin="round"/>
  <path d="M13.5 16.5l5-.7 2-4.2" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".75"/></svg>`;
const sun = on => {
  const c = on ? ['#ffe680', '#ffb000', '#ff8a00'] : ['#eef0f6', '#c8ccd8', '#a8acc0'];
  const rays = w => `<g stroke-width="${w}" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M20 4.5v3.5" transform="rotate(${a} 20 20)"/>`).join('')}</g>`;
  return `<svg class="ico item" viewBox="0 0 40 40"><g stroke="${N}">${rays(7.5)}</g><g stroke="${c[2]}">${rays(3.6)}</g>
    <circle cx="20" cy="20" r="10" fill="${c[1]}" stroke="${N}" stroke-width="2.6"/><circle cx="20" cy="20" r="6.2" fill="${c[0]}"/><ellipse cx="17" cy="15.5" rx="3.2" ry="1.8" fill="#fff" opacity=".7"/></svg>`;
};
const coin = `<svg class="ico item" viewBox="0 0 40 40"><circle cx="20" cy="21" r="16" fill="${N}"/><circle cx="20" cy="20" r="16" fill="${N}"/><circle cx="20" cy="20" r="13.6" fill="#ffc21a"/>
  <circle cx="20" cy="20" r="10" fill="#ffd84a" stroke="#d98a00" stroke-width="2"/><rect x="17.6" y="13" width="4.8" height="14" rx="2.4" fill="#fff4b0" stroke="#d98a00" stroke-width="1.8"/>
  <path d="M10 15a11 11 0 016-6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".8"/></svg>`;
const clock = `<svg class="ico item" viewBox="0 0 40 40"><rect x="16" y="2.5" width="8" height="5.5" rx="2" fill="#ffc21a" stroke="${N}" stroke-width="2.4"/><circle cx="20" cy="22" r="14" fill="#2a6ff0" stroke="${N}" stroke-width="2.8"/><circle cx="20" cy="22" r="10" fill="#fff"/><path d="M20 15.5V22l4.5 3" fill="none" stroke="${N}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="14" cy="13.5" rx="4" ry="2" fill="#fff" opacity=".45"/></svg>`;
const flag = `<svg class="ico item" viewBox="0 0 40 40"><path d="M11 36V5" stroke="${N}" stroke-width="5" stroke-linecap="round"/><path d="M11 36V5" stroke="#d0d4e8" stroke-width="2" stroke-linecap="round"/><path d="M12.5 6.5c6-3.5 11 3.5 21 0v15c-10 3.5-15-3.5-21 0z" fill="#3cc43a" stroke="${N}" stroke-width="2.6" stroke-linejoin="round"/><path d="M16 9.5q4-1.5 6.5 1" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/></svg>`;
const crown = `<svg class="ico item" viewBox="0 0 60 44"><path d="M8 36L5 12l13 10 12-17 12 17 13-10-3 24z" fill="#ffc21a" stroke="${N}" stroke-width="3.2" stroke-linejoin="round"/>
  <path d="M10 33l-2-15 10 8 12-16 12 16 10-8-2 15z" fill="#ffd84a"/><rect x="7" y="33" width="46" height="7" rx="3" fill="#e8a010" stroke="${N}" stroke-width="3"/>
  <circle cx="5" cy="11" r="3.6" fill="#ffd84a" stroke="${N}" stroke-width="2.4"/><circle cx="30" cy="4.5" r="3.6" fill="#ffd84a" stroke="${N}" stroke-width="2.4"/><circle cx="55" cy="11" r="3.6" fill="#ffd84a" stroke="${N}" stroke-width="2.4"/>
  <circle cx="30" cy="27" r="3.8" fill="#ef3b35" stroke="${N}" stroke-width="2"/><path d="M14 22l6 5" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".7"/></svg>`;

export const IC = {
  play: orb(G.play, 'green'), pause: orb(G.pause), gear: orb(G.gear), close: orb(G.close, 'red'), check: orb(G.check, 'green'),
  music: orb(G.music), musicOff: orb(G.musicOff, 'grey'), speaker: orb(G.sound), info: orb(G.more), trophy: orb(G.trophy, 'yellow'),
  home: orb(G.home), retry: orb(G.retry, 'green'), next: orb(G.next, 'yellow'), grid: orb(G.grid, 'purple'), menu: orb(G.more),
  shake: orb(G.shake, 'purple'), hand: orb(G.hand, 'yellow'), sparkle: orb(G.sparkle, 'green'), trash: orb(G.trash, 'red'), cloud: orb(G.cloud, 'grey'), people: orb(G.people, 'green'), enter: orb(G.enter), globe: orb(G.globe, 'purple'), link: orb(G.link, 'yellow'),
  star: star('#ffc21a'), starOff: star('#d8dbe8'), sun: sun(true), sunOff: sun(false), coin, clock, flag, crown,
};
// white glyphs for inside the glossy pill buttons
export const GL = Object.fromEntries(Object.entries(G).map(([k, g]) => [k, `<svg class="gl" viewBox="9 9 22 22"><g fill="#fff" stroke="${N}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" paint-order="stroke">${g}</g></svg>`]));
