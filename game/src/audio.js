// audio.js — fully synthesized WebAudio sound for Thornveil Duels.
// No audio files: every effect is oscillators and filtered noise shaped in
// code (card slaps, spell chimes, clash thuds, hero hits, victory arpeggio).
// The context is created lazily on the first user gesture, and M / the speaker
// button mutes everything.

let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone({ freq = 440, end = null, type = 'sine', dur = 0.18, gain = 0.16, delay = 0 }) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (end) osc.frequency.exponentialRampToValueAtTime(Math.max(end, 1), t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise({ dur = 0.2, gain = 0.14, freq = 900, q = 0.8, delay = 0, type = 'bandpass' }) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, Math.max(1, ac.sampleRate * dur), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = q;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  hover() { tone({ freq: 660, dur: 0.05, gain: 0.03, type: 'triangle' }); },
  select() { tone({ freq: 523, end: 784, dur: 0.1, gain: 0.09, type: 'triangle' }); },
  draw() { noise({ dur: 0.16, gain: 0.07, freq: 2400, q: 0.5 }); },
  play() {
    noise({ dur: 0.14, gain: 0.16, freq: 700, q: 0.6 });
    tone({ freq: 196, end: 98, dur: 0.16, gain: 0.14, type: 'triangle' });
  },
  spell() {
    [880, 1174, 1568].forEach((f, i) => tone({ freq: f, dur: 0.24, gain: 0.07, delay: i * 0.07, type: 'sine' }));
    noise({ dur: 0.4, gain: 0.05, freq: 3200, q: 0.4 });
  },
  clash() {
    noise({ dur: 0.18, gain: 0.2, freq: 420, q: 0.7 });
    tone({ freq: 140, end: 60, dur: 0.22, gain: 0.18, type: 'square' });
  },
  heroHit() {
    tone({ freq: 110, end: 45, dur: 0.38, gain: 0.26, type: 'sawtooth' });
    noise({ dur: 0.3, gain: 0.18, freq: 300, q: 0.5, type: 'lowpass' });
  },
  heal() { [659, 880, 1318].forEach((f, i) => tone({ freq: f, dur: 0.3, gain: 0.06, delay: i * 0.09 })); },
  death() {
    tone({ freq: 392, end: 98, dur: 0.42, gain: 0.1, type: 'triangle' });
    noise({ dur: 0.35, gain: 0.08, freq: 500, type: 'lowpass' });
  },
  shield() { tone({ freq: 1568, end: 2093, dur: 0.16, gain: 0.07, type: 'sine' }); },
  buff() { tone({ freq: 440, end: 880, dur: 0.2, gain: 0.08, type: 'triangle' }); },
  turn() { tone({ freq: 587, dur: 0.14, gain: 0.09, type: 'triangle' }); tone({ freq: 880, dur: 0.18, gain: 0.09, delay: 0.12, type: 'triangle' }); },
  victory() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => tone({ freq: f, dur: 0.5, gain: 0.12, delay: i * 0.14, type: 'triangle' }));
    noise({ dur: 0.8, gain: 0.04, freq: 4200, q: 0.3, delay: 0.3 });
  },
  defeat() {
    [440, 349, 293, 220].forEach((f, i) => tone({ freq: f, dur: 0.55, gain: 0.11, delay: i * 0.2, type: 'triangle' }));
  },
};
