// Player settings, saved in localStorage. Music on/off lives in audio.js (key 'music').
const KEY = 'lanternrun.settings';
const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
export const settings = Object.assign({ sfx: true, shake: true, quality: 'high', bigButtons: false }, saved);
export const saveSettings = () => localStorage.setItem(KEY, JSON.stringify(settings));
