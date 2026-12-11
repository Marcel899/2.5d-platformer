import { settings } from './settings.js';
// Tiny WebAudio synth for game SFX (no audio files). Starts on the first key/tap (browser autoplay rule).
let ctx = null, master = null, musicGain = null;
const samples = {}; // name -> AudioBuffer (assets/sfx/*.mp3)
const SAMPLE_FILES = { ui: 'ui.mp3', gameover: 'gameover.mp3', bonus: 'bonus.mp3', start: 'start.mp3', monster: 'monster.mp3' };
let onReady = [];
function init() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain(); master.gain.value = 0.35; master.connect(ctx.destination);
  musicGain = ctx.createGain(); musicGain.gain.value = musicOn ? 0.9 : 0; musicGain.connect(master);
  for (const [k, f] of Object.entries(SAMPLE_FILES)) {
    fetch('assets/sfx/' + f).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).then(buf => {
      samples[k] = buf; if (k === 'start') { onReady.forEach(fn => fn()); onReady = []; }
    }).catch(() => {});
  }
  startMusic();
}
// play a recorded sound; long clips are cut short with a fade
function sample(name, { vol = 0.8, maxDur = 0, rate = 1 } = {}) {
  const buf = samples[name]; if (!buf) return false;
  const s = ctx.createBufferSource(), g = ctx.createGain(), now = ctx.currentTime;
  s.buffer = buf; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(master); s.start(now);
  if (maxDur) { g.gain.setValueAtTime(vol, now + maxDur - 0.25); g.gain.linearRampToValueAtTime(0.0001, now + maxDur); s.stop(now + maxDur + 0.05); }
  return true;
}
export function whenAudioReady(fn) { if (samples.start) fn(); else onReady.push(fn); }

// ---- background music: a small bouncy loop (bass + chords + lead), scheduled ahead on the audio clock
let musicOn = localStorage.getItem('music') !== 'off';
// background music: looping recorded track, chosen per level (setMusicTrack), streamed through musicGain
let track = 1, musicSrc = null;
export function setMusicTrack(n) { track = n; }
function startMusic() {
  if (musicSrc) return;
  fetch(`assets/sfx/music${track}.mp3`).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).then(buf => {
    if (musicSrc) return;
    musicSrc = ctx.createBufferSource(); musicSrc.buffer = buf; musicSrc.loop = true;
    musicSrc.connect(musicGain); musicSrc.start();
  }).catch(() => {});
}
export function toggleMusic() {
  musicOn = !musicOn; localStorage.setItem('music', musicOn ? 'on' : 'off');
  if (musicGain) musicGain.gain.setTargetAtTime(musicOn ? 0.9 : 0, ctx.currentTime, 0.1);
  return musicOn;
}
export const isMusicOn = () => musicOn;
['keydown', 'pointerdown', 'touchstart'].forEach(e => addEventListener(e, init, { passive: true }));

// one shaped oscillator note: freq can glide from f0 to f1
function tone({ type = 'square', f0, f1 = f0, t = 0, dur = 0.12, vol = 0.5, attack = 0.005 }) {
  const o = ctx.createOscillator(), g = ctx.createGain(), now = ctx.currentTime + t;
  o.type = type; o.frequency.setValueAtTime(f0, now);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, now + dur);
  g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(vol, now + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  o.connect(g).connect(master); o.start(now); o.stop(now + dur + 0.02);
}
function noise({ t = 0, dur = 0.15, vol = 0.4, freq = 1200, q = 0.8 }) {
  const n = ctx.sampleRate * dur, buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), now = ctx.currentTime + t;
  s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
  s.connect(f).connect(g).connect(master); s.start(now);
}

const SFX = {
  jump: () => tone({ type: 'square', f0: 260, f1: 620, dur: 0.14, vol: 0.18 }),
  walljump: () => tone({ type: 'square', f0: 330, f1: 760, dur: 0.13, vol: 0.18 }),
  land: () => noise({ dur: 0.07, vol: 0.25, freq: 500 }),
  dash: () => { noise({ dur: 0.18, vol: 0.35, freq: 2400, q: 0.6 }); tone({ type: 'sawtooth', f0: 500, f1: 180, dur: 0.15, vol: 0.08 }); },
  coin: (p = 1) => { tone({ type: 'square', f0: 988 * p, dur: 0.07, vol: 0.16 }); tone({ type: 'square', f0: 1319 * p, t: 0.07, dur: 0.22, vol: 0.16 }); },
  stomp: () => { tone({ type: 'triangle', f0: 520, f1: 120, dur: 0.16, vol: 0.4 }); noise({ dur: 0.08, vol: 0.3, freq: 800 }); },
  spring: () => tone({ type: 'sine', f0: 180, f1: 900, dur: 0.3, vol: 0.4 }),
  hurt: () => { tone({ type: 'sawtooth', f0: 440, f1: 90, dur: 0.4, vol: 0.18 }); noise({ dur: 0.2, vol: 0.2, freq: 400 }); },
  power: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone({ type: 'triangle', f0: f, t: i * 0.05, dur: 0.18, vol: 0.28 })),
  shieldpop: () => { tone({ type: 'sine', f0: 1200, f1: 300, dur: 0.25, vol: 0.35 }); noise({ dur: 0.12, vol: 0.3, freq: 3000 }); },
  splash:() => noise({ dur: 0.35, vol: 0.45, freq: 900, q: 0.5 }),
  checkpoint: () => [523, 659, 784].forEach((f, i) => tone({ type: 'triangle', f0: f, t: i * 0.08, dur: 0.25, vol: 0.3 })),
  bump: () => tone({ type: 'square', f0: 180, f1: 120, dur: 0.08, vol: 0.25 }),
  brick: () => { noise({ dur: 0.22, vol: 0.45, freq: 700, q: 0.6 }); tone({ type: 'square', f0: 160, f1: 60, dur: 0.15, vol: 0.15 }); },
  sprout: () => tone({ type: 'triangle', f0: 300, f1: 900, dur: 0.45, vol: 0.25 }),
  grow: () => [262, 330, 392, 523, 659, 784].forEach((f, i) => tone({ type: 'square', f0: f, t: i * 0.045, dur: 0.08, vol: 0.13 })),
  shrink: () => [784, 659, 523, 392, 330].forEach((f, i) => tone({ type: 'square', f0: f, t: i * 0.05, dur: 0.08, vol: 0.13 })),
  gem: () => [784, 988, 1175, 1568, 1976].forEach((f, i) => tone({ type: 'triangle', f0: f, t: i * 0.07, dur: 0.3, vol: 0.22 })),
  switch: () => { tone({ type: 'square', f0: 220, f1: 110, dur: 0.12, vol: 0.3 }); tone({ type: 'triangle', f0: 660, t: 0.1, dur: 0.2, vol: 0.2 }); },
  switchoff: () => tone({ type: 'triangle', f0: 660, f1: 220, dur: 0.3, vol: 0.22 }),
  tick: () => tone({ type: 'square', f0: 1400, dur: 0.03, vol: 0.08 }),
  fireball: () => { noise({ dur: 0.12, vol: 0.25, freq: 1800 }); tone({ type: 'sawtooth', f0: 700, f1: 300, dur: 0.1, vol: 0.08 }); },
  melt: () => { noise({ dur: 0.4, vol: 0.35, freq: 3000, q: 0.4 }); tone({ type: 'sine', f0: 900, f1: 300, dur: 0.35, vol: 0.15 }); },
  poundstart: () => tone({ type: 'triangle', f0: 600, f1: 900, dur: 0.12, vol: 0.18 }),
  pound: () => { noise({ dur: 0.25, vol: 0.55, freq: 300, q: 0.5 }); tone({ type: 'sine', f0: 140, f1: 50, dur: 0.3, vol: 0.45 }); },
  spin: () => { for (let i = 0; i < 4; i++) noise({ t: i * 0.06, dur: 0.07, vol: 0.2, freq: 2200 + i * 300 }); tone({ type: 'triangle', f0: 400, f1: 1200, dur: 0.3, vol: 0.18 }); },
  boost: () => { tone({ type: 'sawtooth', f0: 300, f1: 1200, dur: 0.25, vol: 0.12 }); noise({ dur: 0.25, vol: 0.25, freq: 2600 }); },
  goal: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone({ type: 'square', f0: f, t: i * 0.11, dur: i === 5 ? 0.5 : 0.14, vol: 0.14 })),
};

export function sfx(name, p) {
  if (!ctx || ctx.state !== 'running' || !settings.sfx) return;
  try {
    // recorded clips where we have them, synth as fallback
    if (name === 'power' && sample('bonus', { vol: 0.7, maxDur: 1.6 })) return;
    if (name === 'bonus' && sample('bonus', { vol: 0.6, maxDur: 1.2, rate: 1.15 })) return;
    if (name === 'hurt' && sample('gameover', { vol: 0.6, maxDur: 1.4 })) return;
    if (name === 'goal' && sample('bonus', { vol: 0.8 })) return;
    if (name === 'ui' && sample('ui', { vol: 0.7 })) return;
    if (name === 'start' && sample('start', { vol: 0.6, maxDur: 2.5 })) return;
    if (name === 'monster' && sample('monster', { vol: 0.45, maxDur: 0.9 })) return;
    if (name === 'checkpoint') sample('ui', { vol: 0.5, rate: 1.2 });
    SFX[name]?.(p);
  } catch { /* ignore audio errors */ }
}
