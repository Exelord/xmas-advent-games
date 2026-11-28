// All sound is synthesised with the Web Audio API, so there are no audio files
// and no licences to track. The menu tune is "Jingle Bells" (James Lord
// Pierpont, 1857), which is in the public domain.

import { getSetting, setSetting } from './store.js';

let ctx = null;
let master = null;
let musicGain = null;
let sfxGain = null;

// sound level: 2 = music + effects, 1 = effects only, 0 = silent
export function level() { return getSetting('sound') ?? 2; }

export function cycleLevel() {
  const next = (level() + 2) % 3; // 2 -> 1 -> 0 -> 2
  setSetting('sound', next);
  applyLevel();
  return next;
}

function applyLevel() {
  if (!ctx) return;
  const l = level();
  sfxGain.gain.value = l >= 1 ? 0.9 : 0;
  musicGain.gain.value = l >= 2 ? 0.22 : 0;
}

/** Must be called from a user gesture at least once (browsers block autoplay). */
export function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.8;
    master.connect(ctx.destination);
    sfxGain = ctx.createGain();
    sfxGain.connect(master);
    musicGain = ctx.createGain();
    musicGain.connect(master);
    applyLevel();
  }
  if (ctx.state === 'suspended') ctx.resume();
}

const PENTA = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0];

function tone({ freq = 440, type = 'sine', dur = 0.2, vol = 0.3, attack = 0.005, slideTo = null, when = 0, out = sfxGain }) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.05);
}

let noiseBuf = null;
function noise({ dur = 0.15, vol = 0.3, filter = 3000, type = 'highpass', when = 0 }) {
  if (!ctx) return;
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + when;
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = filter;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(sfxGain);
  s.start(t);
  s.stop(t + dur + 0.05);
}

function bellNote(freq, when = 0, vol = 0.25, out = sfxGain, dur = 1.2) {
  tone({ freq, type: 'sine', dur, vol, when, out });
  tone({ freq: freq * 2.76, type: 'sine', dur: dur * 0.4, vol: vol * 0.25, when, out });
  tone({ freq: freq * 5.4, type: 'sine', dur: dur * 0.15, vol: vol * 0.1, when, out });
}

let chimeStep = 0;

export const sfx = {
  tap() { tone({ freq: 660, type: 'triangle', dur: 0.08, vol: 0.15, slideTo: 880 }); },
  pop() { tone({ freq: 400 + Math.random() * 200, type: 'sine', dur: 0.12, vol: 0.4, slideTo: 1200 }); noise({ dur: 0.05, vol: 0.12, filter: 2000 }); },
  /** rising pentatonic chime, so streaks of taps make a little melody */
  chime() { bellNote(PENTA[chimeStep++ % PENTA.length], 0, 0.22, sfxGain, 0.8); },
  resetChime() { chimeStep = 0; },
  note(i) { bellNote(PENTA[((i % PENTA.length) + PENTA.length) % PENTA.length], 0, 0.22, sfxGain, 0.8); },
  bonus() { [0, 2, 4, 7].forEach((n, i) => bellNote(PENTA[n], i * 0.08, 0.2, sfxGain, 0.9)); },
  soft() { tone({ freq: 220, type: 'sine', dur: 0.15, vol: 0.18, slideTo: 160 }); },
  whoosh() { noise({ dur: 0.35, vol: 0.18, filter: 800, type: 'bandpass' }); },
  munch() { for (let i = 0; i < 3; i++) noise({ dur: 0.06, vol: 0.25, filter: 1200, type: 'bandpass', when: i * 0.12 }); },
  burp() { tone({ freq: 110, type: 'sawtooth', dur: 0.35, vol: 0.2, slideTo: 70 }); },
  giggle() { [0, 1, 2, 3].forEach(i => tone({ freq: 900 + (i % 2) * 200, type: 'sine', dur: 0.07, vol: 0.15, when: i * 0.08 })); },
  drum() { tone({ freq: 160, type: 'sine', dur: 0.3, vol: 0.7, slideTo: 50 }); noise({ dur: 0.08, vol: 0.2, filter: 1500, type: 'lowpass' }); },
  bell() { bellNote(1318.51, 0, 0.3, sfxGain, 1.0); bellNote(1975.5, 0.02, 0.12, sfxGain, 0.6); },
  sleigh() { for (let i = 0; i < 4; i++) noise({ dur: 0.07, vol: 0.18, filter: 6000, when: i * 0.04 }); },
  stamp() { tone({ freq: 300, type: 'triangle', dur: 0.1, vol: 0.3, slideTo: 200 }); noise({ dur: 0.04, vol: 0.1, filter: 4000 }); },
  thud() { tone({ freq: 120, type: 'sine', dur: 0.2, vol: 0.4, slideTo: 60 }); },
  tick() { tone({ freq: 1200, type: 'square', dur: 0.03, vol: 0.05 }); },
  count() { tone({ freq: 523, type: 'triangle', dur: 0.18, vol: 0.25 }); },
  go() { tone({ freq: 784, type: 'triangle', dur: 0.35, vol: 0.3 }); tone({ freq: 1046, type: 'triangle', dur: 0.35, vol: 0.2, when: 0.05 }); },
  win() {
    const seq = [0, 2, 4, 5, 7, 9];
    seq.forEach((n, i) => bellNote(PENTA[n], i * 0.11, 0.22, sfxGain, 1.0));
  },
  locked() { tone({ freq: 300, type: 'sine', dur: 0.12, vol: 0.15 }); tone({ freq: 250, type: 'sine', dur: 0.15, vol: 0.15, when: 0.12 }); },
};

// ---------------- menu music ----------------

const N = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, G3: 196, C3: 130.81, F3: 174.61, D3: 146.83 };
// Jingle Bells chorus: [note, beats]
const MELODY = [
  ['E5', 1], ['E5', 1], ['E5', 2], ['E5', 1], ['E5', 1], ['E5', 2],
  ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', 0.5], ['E5', 4],
  ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', 0.5], ['F5', 1], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5],
  ['E5', 1], ['D5', 1], ['D5', 1], ['E5', 1], ['D5', 2], ['G5', 2],
  ['E5', 1], ['E5', 1], ['E5', 2], ['E5', 1], ['E5', 1], ['E5', 2],
  ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', 0.5], ['E5', 4],
  ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', 0.5], ['F5', 1], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5],
  ['G5', 1], ['G5', 1], ['F5', 1], ['D5', 1], ['C5', 4],
  [null, 4],
];
// one bass note per bar (4 beats)
const BASS = ['C3', 'C3', 'C3', 'C3', 'F3', 'C3', 'D3', 'G3', 'C3', 'C3', 'C3', 'C3', 'F3', 'C3', 'G3', 'C3', null];

let musicTimer = null;
let musicStart = 0;
let musicPos = 0;
const BEAT = 60 / 120;

function scheduleMusic() {
  if (!ctx) return;
  const ahead = ctx.currentTime + 0.4;
  const total = MELODY.reduce((s, m) => s + m[1], 0);
  while (musicStart + musicPos * BEAT < ahead) {
    // find event at musicPos
    let acc = 0;
    const loopPos = musicPos % total;
    const loopBase = musicPos - loopPos;
    for (const [n, b] of MELODY) {
      if (Math.abs(acc - loopPos) < 1e-6) {
        const when = musicStart + (loopBase + acc) * BEAT - ctx.currentTime;
        if (n) bellNote(N[n], Math.max(0, when), 0.28, musicGain, b * BEAT * 1.6);
        if (acc % 4 === 0) {
          const bn = BASS[acc / 4];
          if (bn) tone({ freq: N[bn], type: 'triangle', dur: BEAT * 3.5, vol: 0.25, attack: 0.02, when: Math.max(0, when), out: musicGain });
        }
        musicPos = loopBase + acc + b;
        break;
      }
      acc += b;
    }
    if (acc >= total) musicPos = loopBase + total; // safety
  }
}

export function startMusic() {
  if (!ctx || musicTimer) return;
  musicStart = ctx.currentTime + 0.1;
  musicPos = 0;
  musicTimer = setInterval(scheduleMusic, 120);
  scheduleMusic();
}

export function stopMusic() {
  clearInterval(musicTimer);
  musicTimer = null;
}

export function musicPlaying() { return !!musicTimer; }

export function audioTime() { return ctx ? ctx.currentTime : performance.now() / 1000; }
