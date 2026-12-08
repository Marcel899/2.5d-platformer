// Tiny WebAudio synth for game SFX (no audio files). Starts on the first key/tap (browser autoplay rule).
let ctx = null, master = null;
function init() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain(); master.gain.value = 0.35; master.connect(ctx.destination);
}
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
  if (!ctx || ctx.state !== 'running' || !SFX[name]) return;
  try { SFX[name](); } catch { /* ignore audio errors */ }
}
