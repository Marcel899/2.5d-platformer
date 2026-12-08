// Tiny WebAudio synth for game SFX (no audio files). Starts on the first key/tap (browser autoplay rule).
let ctx = null, master = null, musicGain = null;
const samples = {}; // name -> AudioBuffer (assets/sfx/*.mp3)
const SAMPLE_FILES = { ui: 'ui.mp3', gameover: 'gameover.mp3', bonus: 'bonus.mp3', start: 'start.mp3', monster: 'monster.mp3' };
let onReady = [];
function init() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain(); master.gain.value = 0.35; master.connect(ctx.destination);
  musicGain = ctx.createGain(); musicGain.gain.value = musicOn ? 0.5 : 0; musicGain.connect(master);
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
const N = n => 440 * Math.pow(2, (n - 69) / 12); // MIDI note -> Hz
const BPM = 128, STEP = 60 / BPM / 4;            // 16th notes
const PROG = [[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59]]; // C  Am  F  G
const LEAD = [72, -1, 76, 79, 81, -1, 79, 76, 74, -1, 72, 74, 76, -1, -1, -1,
              72, -1, 76, 79, 84, -1, 81, 79, 77, -1, 76, 74, 72, -1, -1, -1,
              69, -1, 72, 76, 77, -1, 76, 72, 74, -1, 72, 69, 72, -1, -1, -1,
              71, -1, 74, 79, 83, -1, 81, 79, 77, 76, 74, 71, 72, -1, -1, -1];
let step = 0, nextT = 0, timer = 0;
function note(f, t, dur, type, vol) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(musicGain); o.start(t); o.stop(t + dur + 0.02);
}
function startMusic() {
  if (timer) return;
  nextT = ctx.currentTime + 0.1;
  timer = setInterval(() => {
    if (ctx.state !== 'running') return;
    while (nextT < ctx.currentTime + 0.2) {
      const bar = Math.floor(step / 16) % 4, s = step % 16, ch = PROG[bar];
      if (s % 4 === 0) note(N(ch[0] - 12), nextT, STEP * 3, 'triangle', 0.35);          // bass on the beat
      if (s % 4 === 2) note(N(ch[0]), nextT, STEP * 1.5, 'triangle', 0.18);              // off-beat bounce
      if (s % 8 === 4) ch.slice(1).forEach(n => note(N(n), nextT, STEP * 2, 'square', 0.025)); // chord stabs
      const l = LEAD[step % 64]; if (l > 0) note(N(l), nextT, STEP * 1.8, 'square', 0.05);
      if (s % 2 === 0) { // soft hi-hat tick
        const len = ctx.sampleRate * 0.03, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
        src.buffer = b; hp.type = 'highpass'; hp.frequency.value = 7000; g.gain.value = s % 4 === 0 ? 0.05 : 0.025;
        src.connect(hp).connect(g).connect(musicGain); src.start(nextT);
      }
      nextT += STEP; step++;
    }
  }, 50);
}
export function toggleMusic() {
  musicOn = !musicOn; localStorage.setItem('music', musicOn ? 'on' : 'off');
  if (musicGain) musicGain.gain.setTargetAtTime(musicOn ? 0.5 : 0, ctx.currentTime, 0.1);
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
  coin: () => { tone({ type: 'square', f0: 988, dur: 0.07, vol: 0.16 }); tone({ type: 'square', f0: 1319, t: 0.07, dur: 0.22, vol: 0.16 }); },
  stomp: () => { tone({ type: 'triangle', f0: 520, f1: 120, dur: 0.16, vol: 0.4 }); noise({ dur: 0.08, vol: 0.3, freq: 800 }); },
  spring: () => tone({ type: 'sine', f0: 180, f1: 900, dur: 0.3, vol: 0.4 }),
  hurt: () => { tone({ type: 'sawtooth', f0: 440, f1: 90, dur: 0.4, vol: 0.18 }); noise({ dur: 0.2, vol: 0.2, freq: 400 }); },
  power: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone({ type: 'triangle', f0: f, t: i * 0.05, dur: 0.18, vol: 0.28 })),
  shieldpop: () => { tone({ type: 'sine', f0: 1200, f1: 300, dur: 0.25, vol: 0.35 }); noise({ dur: 0.12, vol: 0.3, freq: 3000 }); },
  splash:() => noise({ dur: 0.35, vol: 0.45, freq: 900, q: 0.5 }),
  checkpoint: () => [523, 659, 784].forEach((f, i) => tone({ type: 'triangle', f0: f, t: i * 0.08, dur: 0.25, vol: 0.3 })),
  goal: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone({ type: 'square', f0: f, t: i * 0.11, dur: i === 5 ? 0.5 : 0.14, vol: 0.14 })),
};

export function sfx(name) {
  if (!ctx || ctx.state !== 'running') return;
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
    SFX[name]?.();
  } catch { /* ignore audio errors */ }
}
