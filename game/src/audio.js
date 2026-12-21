// Procedural WebAudio for The Glasshouse at Midnight: rain hush, a soft
// night pad, and small wooden/brass interface sounds. No audio files.
// Everything is created lazily on the first user gesture, and the whole
// module is a no-op until then (and whenever muted).

let ctx = null;
let master = null;
let muted = false;
let ambienceStarted = false;

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.9;
}
export function isMuted() { return muted; }

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.9;
  master.connect(ctx.destination);
  startAmbience();
  return true;
}

// Rain: filtered noise, breathing slowly. Pad: two detuned triangles on a
// low minor chord, quiet enough to forget until it stops.
function startAmbience() {
  if (ambienceStarted || !ctx) return;
  ambienceStarted = true;
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.72 + white * 0.28; // soften toward brown-ish noise
    data[i] = last * 0.9;
  }
  const rain = ctx.createBufferSource();
  rain.buffer = buffer; rain.loop = true;
  const rainFilter = ctx.createBiquadFilter();
  rainFilter.type = 'bandpass'; rainFilter.frequency.value = 1600; rainFilter.Q.value = 0.45;
  const rainGain = ctx.createGain(); rainGain.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.018;
  lfo.connect(lfoGain); lfoGain.connect(rainGain.gain);
  rain.connect(rainFilter); rainFilter.connect(rainGain); rainGain.connect(master);
  rain.start(); lfo.start();

  const padGain = ctx.createGain(); padGain.gain.value = 0.016;
  const padFilter = ctx.createBiquadFilter();
  padFilter.type = 'lowpass'; padFilter.frequency.value = 620;
  for (const freq of [110, 164.81, 261.63, 329.63]) { // A2 E3 C4 E4
    const osc = ctx.createOscillator();
    osc.type = 'triangle'; osc.frequency.value = freq;
    osc.detune.value = (Math.random() - 0.5) * 7;
    osc.connect(padFilter); osc.start();
  }
  padFilter.connect(padGain); padGain.connect(master);
  const swell = ctx.createOscillator(); swell.frequency.value = 0.045;
  const swellGain = ctx.createGain(); swellGain.gain.value = 0.007;
  swell.connect(swellGain); swellGain.connect(padGain.gain);
  swell.start();
}

function tone(freq, { type = 'sine', dur = 0.18, gain = 0.12, at = 0, slide = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst({ dur = 0.12, gain = 0.1, freq = 2400, q = 0.8, at = 0, type = 'bandpass' } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + at;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type; filter.frequency.value = freq; filter.Q.value = q;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start(t0);
}

// One entry point: the shell passes logic event names straight through.
export function play(event) {
  if (!ensure() || muted) return;
  switch (event) {
    case 'click': tone(660, { type: 'triangle', dur: 0.07, gain: 0.05 }); break;
    case 'step':
      noiseBurst({ dur: 0.14, gain: 0.06, freq: 420, type: 'lowpass' });
      noiseBurst({ dur: 0.14, gain: 0.05, freq: 380, type: 'lowpass', at: 0.16 });
      break;
    case 'pickup':
      tone(784, { type: 'triangle', dur: 0.14, gain: 0.1 });
      tone(1175, { type: 'triangle', dur: 0.2, gain: 0.09, at: 0.08 });
      break;
    case 'unlock':
      noiseBurst({ dur: 0.06, gain: 0.12, freq: 3200 });
      tone(392, { type: 'square', dur: 0.1, gain: 0.035, at: 0.05 });
      tone(587, { type: 'triangle', dur: 0.26, gain: 0.11, at: 0.13 });
      tone(880, { type: 'triangle', dur: 0.34, gain: 0.09, at: 0.22 });
      break;
    case 'rattle':
      for (let i = 0; i < 3; i++) noiseBurst({ dur: 0.05, gain: 0.09, freq: 2600 + i * 300, at: i * 0.09 });
      tone(196, { type: 'triangle', dur: 0.16, gain: 0.06 });
      break;
    case 'fail':
      tone(220, { type: 'triangle', dur: 0.2, gain: 0.08, slide: -60 });
      break;
    case 'snip':
      noiseBurst({ dur: 0.07, gain: 0.14, freq: 4200 });
      noiseBurst({ dur: 0.07, gain: 0.12, freq: 3600, at: 0.14 });
      noiseBurst({ dur: 0.09, gain: 0.1, freq: 900, type: 'lowpass', at: 0.24 });
      break;
    case 'oil':
      tone(330, { type: 'sine', dur: 0.3, gain: 0.07, slide: 160 });
      noiseBurst({ dur: 0.24, gain: 0.04, freq: 1100 });
      break;
    case 'splash':
      noiseBurst({ dur: 0.55, gain: 0.13, freq: 900, q: 0.5 });
      noiseBurst({ dur: 0.8, gain: 0.07, freq: 1700, q: 0.4, at: 0.12 });
      tone(523, { type: 'sine', dur: 0.4, gain: 0.05, at: 0.2 });
      tone(784, { type: 'sine', dur: 0.5, gain: 0.04, at: 0.38 });
      break;
    case 'rustle':
      noiseBurst({ dur: 0.32, gain: 0.07, freq: 2800, q: 0.4 });
      break;
    case 'chime':
      tone(1047, { type: 'sine', dur: 0.5, gain: 0.08 });
      tone(1568, { type: 'sine', dur: 0.6, gain: 0.05, at: 0.1 });
      break;
    case 'bloom':
      [523, 659, 784, 1047, 1319].forEach((f, i) =>
        tone(f, { type: 'sine', dur: 0.7, gain: 0.09, at: i * 0.13 }));
      noiseBurst({ dur: 0.7, gain: 0.04, freq: 3400, q: 0.4 });
      break;
    case 'escape':
      [392, 523, 659, 784, 1047].forEach((f, i) =>
        tone(f, { type: 'triangle', dur: 0.8, gain: 0.11, at: i * 0.16 }));
      noiseBurst({ dur: 1.1, gain: 0.08, freq: 1200, q: 0.4, at: 0.1 });
      break;
    default:
      tone(660, { type: 'triangle', dur: 0.07, gain: 0.04 });
  }
}
