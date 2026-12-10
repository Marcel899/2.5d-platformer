// Cartoon icon set: flat colour fills, thick ink outline, a small highlight. 32x32 viewBox.
const K = '#2b1d3a';
const ic = (body, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 32 32" stroke="${K}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
const hl = (d) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="2" opacity=".75"/>`;

export const IC = {
  play: ic(`<path d="M9 5.5c0-1.6 1.7-2.5 3-1.7l14 9.6c1.2.8 1.2 2.6 0 3.4l-14 9.6c-1.3.9-3-.1-3-1.7z" fill="#fff"/>`),
  home: ic(`<path d="M4 15L16 4l12 11" fill="none" stroke-width="3.2"/><path d="M7 13v13h18V13L16 5z" fill="#ffd84a"/><path d="M13 26v-7h6v7" fill="#ff8a2a"/><rect x="20" y="5" width="4" height="6" fill="#e05a3a"/>`),
  gear: ic(`<path d="M13.5 3h5l.8 3.6 2.6 1.1 3.1-2 3.5 3.5-2 3.1 1.1 2.6 3.4.8v5l-3.4.8-1.1 2.6 2 3.1-3.5 3.5-3.1-2-2.6 1.1-.8 3.4h-5l-.8-3.4-2.6-1.1-3.1 2-3.5-3.5 2-3.1-1.1-2.6L2 18.5v-5l3.6-.8 1.1-2.6-2-3.1 3.5-3.5 3.1 2 2.6-1.1z" fill="#b8c4d8"/><circle cx="16" cy="16" r="4.5" fill="#fff"/>`),
  close: ic(`<circle cx="16" cy="16" r="13" fill="#ff5a5a"/><path d="M11 11l10 10M21 11L11 21" stroke="#fff" stroke-width="3.6"/>`),
  music: ic(`<path d="M12 22V7l14-3v15" fill="none" stroke-width="3.4"/><path d="M12 7l14-3v4l-14 3z" fill="#ff8a2a"/><ellipse cx="8.5" cy="22.5" rx="4.5" ry="3.8" fill="#ff8a2a"/><ellipse cx="22.5" cy="19.5" rx="4.5" ry="3.8" fill="#ff8a2a"/>`),
  musicOff: ic(`<path d="M12 22V7l14-3v15" fill="none" stroke-width="3.4" opacity=".45"/><ellipse cx="8.5" cy="22.5" rx="4.5" ry="3.8" fill="#c8bed8"/><ellipse cx="22.5" cy="19.5" rx="4.5" ry="3.8" fill="#c8bed8"/><path d="M4 4l24 24" stroke="#ff5a5a" stroke-width="4"/>`),
  menu: ic(`<rect x="4" y="5" width="24" height="5.5" rx="2.7" fill="#7fd06a"/><rect x="4" y="13.3" width="24" height="5.5" rx="2.7" fill="#ffd84a"/><rect x="4" y="21.6" width="24" height="5.5" rx="2.7" fill="#3aa8e8"/>`),
  star: ic(`<path d="M16 3l3.9 8 8.6 1.1-6.3 6 1.6 8.6L16 22.5l-7.8 4.2 1.6-8.6-6.3-6 8.6-1.1z" fill="#ffd84a"/>${hl('M10 13.5l4-.5 1.6-3.5')}`),
  starOff: ic(`<path d="M16 3l3.9 8 8.6 1.1-6.3 6 1.6 8.6L16 22.5l-7.8 4.2 1.6-8.6-6.3-6 8.6-1.1z" fill="#e8dfcc"/>`),
  sun: ic(`<path d="M16 2v4M16 26v4M2 16h4M26 16h4M6 6l2.8 2.8M23.2 23.2L26 26M6 26l2.8-2.8M23.2 8.8L26 6" stroke="#ff9a1a" stroke-width="3.2"/><circle cx="16" cy="16" r="7.5" fill="#ffd84a"/><circle cx="13.5" cy="15" r="1" fill="${K}" stroke="none"/><circle cx="18.5" cy="15" r="1" fill="${K}" stroke="none"/><path d="M13.5 18.5q2.5 2 5 0" fill="none" stroke-width="1.8"/>`),
  sunOff: ic(`<path d="M16 2v4M16 26v4M2 16h4M26 16h4M6 6l2.8 2.8M23.2 23.2L26 26M6 26l2.8-2.8M23.2 8.8L26 6" stroke="#d8cfb8" stroke-width="3.2"/><circle cx="16" cy="16" r="7.5" fill="#ece4d2" stroke="#b8ae98"/>`),
  coin: ic(`<ellipse cx="16" cy="16" rx="11.5" ry="13" fill="#ffc928"/><ellipse cx="16" cy="16" rx="6.5" ry="8" fill="#ffdf6a" stroke="#d89a00" stroke-width="2"/><path d="M16 11v10" stroke="#d89a00" stroke-width="3"/>${hl('M8.5 11q1.5-4 5-5.5')}`),
  clock: ic(`<rect x="13" y="1.5" width="6" height="4" rx="1.5" fill="#ff8a2a"/><circle cx="16" cy="17.5" r="12" fill="#3aa8e8"/><circle cx="16" cy="17.5" r="8.2" fill="#fff" stroke="none"/><path d="M16 12v5.5l4 2.5" fill="none" stroke-width="3"/>`),
  flag: ic(`<path d="M8 29V4" stroke-width="3.4"/><path d="M9 5c5-3 9 3 17 0v12c-8 3-12-3-17 0z" fill="#3fc95a"/>${hl('M12 7q3-1 5 1')}`),
  cloud: ic(`<path d="M9 25a6 6 0 01-.5-12 8 8 0 0115.5 1.5A5.3 5.3 0 0124 25z" fill="#fff"/>`),
  retry: ic(`<path d="M25 16a9 9 0 11-3-6.7" fill="none" stroke-width="4.4" stroke="${K}"/><path d="M25 16a9 9 0 11-3-6.7" fill="none" stroke-width="2" stroke="#fff"/><path d="M20 4l5.5 5.5-7 2.2z" fill="#fff"/>`),
  next: ic(`<path d="M5 6.5c0-1.4 1.6-2.2 2.7-1.4L19 13.5c1 .7 1 2.3 0 3L7.7 24.9C6.6 25.7 5 24.9 5 23.5z" fill="#fff"/><rect x="21" y="5" width="5.5" height="22" rx="2.5" fill="#fff"/>`),
  grid: ic(`<rect x="4" y="4" width="10" height="10" rx="3" fill="#ffd84a"/><rect x="18" y="4" width="10" height="10" rx="3" fill="#ff8a2a"/><rect x="4" y="18" width="10" height="10" rx="3" fill="#3aa8e8"/><rect x="18" y="18" width="10" height="10" rx="3" fill="#7fd06a"/>`),
  check: ic(`<path d="M7 16.5l6 6L25.5 9" fill="none" stroke="${K}" stroke-width="6.5"/><path d="M7 16.5l6 6L25.5 9" fill="none" stroke="#fff" stroke-width="3"/>`),
  lock: ic(`<path d="M10 14v-4a6 6 0 0112 0v4" fill="none" stroke-width="3.4"/><rect x="6" y="14" width="20" height="15" rx="4" fill="#ffd84a"/><circle cx="16" cy="20.5" r="2" fill="${K}"/>`),
  speaker: ic(`<path d="M4 12h6l7-6v20l-7-6H4z" fill="#ffd84a"/><path d="M21 11q3 5 0 10M24.5 8q5.5 8 0 16" fill="none" stroke-width="3"/>`),
  shake: ic(`<rect x="9" y="5" width="14" height="22" rx="3.5" fill="#3aa8e8"/><rect x="12" y="8" width="8" height="12" rx="1.5" fill="#fff"/><path d="M4 11l-1.5 5L4 21M28 11l1.5 5L28 21" fill="none" stroke-width="2.6"/>`),
  hand: ic(`<path d="M11 28V11a2.5 2.5 0 015 0v6-9a2.5 2.5 0 015 0v9-6a2.5 2.5 0 015 0v10c0 6-3 10-9 10h-2c-3 0-5-1-7-4l-4-6a2.5 2.5 0 014-3l3 3" fill="#ffd0a0"/>`),
  sparkle: ic(`<path d="M16 3l3 9.5 9.5 3.5-9.5 3.5L16 29l-3-9.5L3.5 16l9.5-3.5z" fill="#9ae8ff"/>`),
  trash: ic(`<path d="M7 9h18l-1.5 18a2 2 0 01-2 2h-11a2 2 0 01-2-2z" fill="#fff"/><path d="M4 8h24M12 8V4h8v4" fill="none" stroke-width="3"/><path d="M13 14v10M19 14v10" stroke-width="2.4"/>`),
  trophy: ic(`<path d="M9 4h14v8a7 7 0 01-14 0z" fill="#ffd84a"/><path d="M9 7H4c0 5 2 7 5 7M23 7h5c0 5-2 7-5 7" fill="none" stroke-width="2.8"/><path d="M13 27h6l-1-8h-4z" fill="#ff8a2a"/><rect x="9" y="26" width="14" height="3.5" rx="1.5" fill="#ff8a2a"/>`),
};
