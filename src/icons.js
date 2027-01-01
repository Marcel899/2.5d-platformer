// UI icons, all vector so they stay sharp at any size: flat colour discs with a white glyph, and flat items.
const ORB = { blue: '#3b82e0', green: '#2f9d57', red: '#d8434e', yellow: '#dd8500', purple: '#8453d6', grey: '#8f8ab3' };
// --ob lets a container recolour its discs. The glyph is edged in the disc colour so touching parts stay apart.
const orb = (glyph, col = 'blue') => {
  const c = `var(--ob,${ORB[col]})`;
  return `<svg class="ico orb" viewBox="0 0 40 40"><circle cx="20" cy="20" r="19" style="fill:${c}"/><g fill="#fff" style="stroke:${c};--hole:${c}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" paint-order="stroke">${glyph}</g></svg>`;
};
// glyphs drawn in a 40x40 box, sized to sit inside the orb (about 12..28)
const G = {
  play: '<path d="M15.5 12.2c0-1.1 1.2-1.8 2.2-1.2l10 6.8c.9.6.9 1.9 0 2.5l-10 6.8c-1 .6-2.2-.1-2.2-1.2z"/>',
  pause: '<rect x="13" y="11.5" width="5" height="17" rx="2"/><rect x="22" y="11.5" width="5" height="17" rx="2"/>',
  gear: '<path transform="translate(20 20) scale(.7) translate(-20 -20)" d="M17.6 7h4.8l.7 3.3 2.4 1 2.8-1.8 3.4 3.4-1.8 2.8 1 2.4 3.3.7v4.8l-3.3.7-1 2.4 1.8 2.8-3.4 3.4-2.8-1.8-2.4 1-.7 3.3h-4.8l-.7-3.3-2.4-1-2.8 1.8-3.4-3.4 1.8-2.8-1-2.4L7 22.4v-4.8l3.3-.7 1-2.4-1.8-2.8 3.4-3.4 2.8 1.8 2.4-1z"/><circle cx="20" cy="20" r="3.2" style="fill:var(--hole)" stroke="none"/>',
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
  star: '<path d="M20 10.5l2.9 5.9 6.5.9-4.7 4.5 1.1 6.4L20 25.2l-5.8 3 1.1-6.4-4.7-4.5 6.5-.9z"/>',
  trophy: '<path d="M14 11h12v5a6 6 0 01-12 0z"/><path d="M14 13h-3c0 3 1.5 4.5 3.5 4.5M26 13h3c0 3-1.5 4.5-3.5 4.5" fill="none" stroke="#fff" stroke-width="2"/><path d="M18 22h4l.6 3.5h-5.2z"/><rect x="14.5" y="25.5" width="11" height="3.5" rx="1.4"/>',
  people: '<circle cx="16" cy="15.5" r="3.6"/><circle cx="25" cy="16.5" r="3"/><path d="M9.5 28c0-4.4 2.9-7.2 6.5-7.2s6.5 2.8 6.5 7.2z"/><path d="M21.5 28c.2-3.6 1.6-6 3.5-6s3.3 2.4 3.5 6z"/>',
  enter: '<path d="M21 11h6.5a1.5 1.5 0 011.5 1.5v15a1.5 1.5 0 01-1.5 1.5H21"/><path d="M11 20h10M17 15.5l4.5 4.5-4.5 4.5" fill="none" stroke-width="6.5"/><path d="M11 20h10M17 15.5l4.5 4.5-4.5 4.5" fill="none" stroke="#fff" stroke-width="3"/>',
  globe: '<circle cx="20" cy="20" r="9.5"/><path d="M10.5 20h19M20 10.5c-3.3 3-3.3 16 0 19M20 10.5c3.3 3 3.3 16 0 19" fill="none" style="stroke:var(--hole)" stroke-width="1.8"/>',
  link: '<path d="M18 22l4-4" fill="none" stroke-width="6"/><path d="M18 22l4-4" fill="none" stroke="#fff" stroke-width="2.6"/><path d="M17.5 17.5l-2.8 2.8a3.5 3.5 0 005 5l2.8-2.8M22.5 22.5l2.8-2.8a3.5 3.5 0 00-5-5l-2.8 2.8" fill="none" stroke-width="6"/><path d="M17.5 17.5l-2.8 2.8a3.5 3.5 0 005 5l2.8-2.8M22.5 22.5l2.8-2.8a3.5 3.5 0 00-5-5l-2.8 2.8" fill="none" stroke="#fff" stroke-width="2.6"/>',
  more: '<circle cx="13" cy="20" r="2.8"/><circle cx="20" cy="20" r="2.8"/><circle cx="27" cy="20" r="2.8"/>',
};

const item = d => `<svg class="ico item" viewBox="0 0 40 40">${d}</svg>`;
const star = (fill, shine) => item(`<path d="M20 5l4.5 9.2 10.2 1.3-7.5 7 1.9 10.1L20 27.7l-9.1 4.9 1.9-10.1-7.5-7 10.2-1.3z" fill="${fill}" stroke="${fill}" stroke-width="5" stroke-linejoin="round"/><path d="M12.5 17l5-.7 2.2-4.5" fill="none" stroke="${shine}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`);
const sun = (ray, core) => item(`<g stroke="${ray}" stroke-width="5" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M20 5v3" transform="rotate(${a} 20 20)"/>`).join('')}</g><circle cx="20" cy="20" r="9.5" fill="${core}"/>`);
const coin = item('<circle cx="20" cy="20" r="16.5" fill="#f39a00"/><circle cx="20" cy="20" r="12" fill="#ffc933"/><rect x="17.5" y="13" width="5" height="14" rx="2.5" fill="#fff3c4"/>');
const clock = item('<rect x="16" y="2" width="8" height="6" rx="2" fill="#5b9df0"/><circle cx="20" cy="22" r="15.5" fill="#5b9df0"/><circle cx="20" cy="22" r="11" fill="#fff"/><path d="M20 15.5V22l4.5 3" fill="none" stroke="#231f45" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>');
const flag = item('<path d="M10.5 36V5" stroke="#a9a4c6" stroke-width="4" stroke-linecap="round"/><path d="M12.5 6c6-3.5 12 3.5 22 0v16c-10 3.5-16-3.5-22 0z" fill="#3fbf6c"/>');

export const IC = {
  play: orb(G.play, 'green'), pause: orb(G.pause), gear: orb(G.gear), close: orb(G.close, 'red'), check: orb(G.check, 'green'),
  music: orb(G.music), musicOff: orb(G.musicOff, 'grey'), speaker: orb(G.sound), info: orb(G.more), trophy: orb(G.trophy, 'yellow'),
  home: orb(G.home), retry: orb(G.retry, 'green'), next: orb(G.next, 'yellow'), grid: orb(G.grid, 'purple'), menu: orb(G.more),
  shake: orb(G.shake, 'purple'), hand: orb(G.hand, 'yellow'), sparkle: orb(G.sparkle, 'green'), trash: orb(G.trash, 'red'), cloud: orb(G.cloud, 'grey'), people: orb(G.people, 'green'), enter: orb(G.enter), globe: orb(G.globe, 'purple'), link: orb(G.link, 'yellow'),
  star: star('#ffb31f', '#fff3c4'), starOff: star('#d3cfe4', '#eceaf5'), sun: sun('#ff8a1f', '#ffc933'), sunOff: sun('#d3cfe4', '#d3cfe4'), coin, clock, flag,
};
// one-colour glyphs for inside buttons (--b is the button's own colour)
export const GL = Object.fromEntries(Object.entries(G).map(([k, g]) => [k, `<svg class="gl" viewBox="9 9 22 22"><g fill="currentColor" style="--hole:var(--b)">${g.replaceAll('#fff', 'currentColor')}</g></svg>`]));
