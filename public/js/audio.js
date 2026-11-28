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

// A running AudioContext keeps the phone's audio hardware awake even when
// silent, so it sleeps whenever nothing can be heard: sound off, the page
// hidden, or no music and no sound effect for a few seconds.
let sleepTimer = null;
function wake() {
  clearTimeout(sleepTimer);
  if (ctx && ctx.state === 'suspended' && !document.hidden && level() >= 1) ctx.resume();
}
function sleepSoon(ms = 4000) {
  clearTimeout(sleepTimer);
  sleepTimer = setTimeout(() => { if (ctx && ctx.state === 'running' && (!music || level() < 2 || document.hidden)) ctx.suspend(); }, ms);
}
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) { clearTimeout(sleepTimer); ctx.suspend(); }
  else if (music && level() >= 2) wake();
});

function applyLevel() {
  if (!ctx) return;
  const l = level();
  if (l === 0) { clearTimeout(sleepTimer); ctx.suspend(); } else if (music && l >= 2) wake(); else sleepSoon();
  sfxGain.gain.value = l >= 1 ? 0.9 : 0;
  musicGain.gain.value = l >= 2 ? (musicQuiet ? 0.5 : 0.9) : 0;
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
  if (!music) sleepSoon();
}

const PENTA = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0];

function tone({ freq = 440, type = 'sine', dur = 0.2, vol = 0.3, attack = 0.005, slideTo = null, when = 0, out = sfxGain }) {
  if (!ctx || level() === 0) return;
  if (out === sfxGain) { wake(); if (!music) sleepSoon(); }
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
  if (ctx && level() >= 1) { wake(); if (!music) sleepSoon(); }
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

// ---------------- music ----------------
// A tiny tracker: carols are written as bars of "note:beats" with one chord per
// bar, then arranged with a lead, bells, an oom-pah bass, arpeggios and drums,
// in the bouncy style of 90s Christmas games. All carols are public domain.

import { SONGS } from './carols.js';

const NOTE_INDEX = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function noteFreq(n) {
  const m = /^([A-G])([#b]?)(\d)$/.exec(n);
  if (!m) return null;
  let semi = NOTE_INDEX[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  const midi = (Number(m[3]) + 1) * 12 + semi;
  return 440 * 2 ** ((midi - 69) / 12);
}
const CHORD_ROOT = { C: 0, 'C#': 1, Db: 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };
function chordNotes(ch, octave) {
  const m = /^([A-G][#b]?)(m?)/.exec(ch);
  const root = CHORD_ROOT[m[1]];
  const third = m[2] ? 3 : 4;
  const base = (octave + 1) * 12 + root;
  return [base, base + third, base + 7].map(x => 440 * 2 ** ((x - 69) / 12));
}

function compile(song) {
  const events = [];
  const bpb = song.beats || 4;
  let t = 0;
  song.bars.forEach(([chord, mel], bi) => {
    const start = bi * bpb;
    // melody
    let mt = start;
    for (const tok of mel.trim().split(/\s+/)) {
      const [n, d] = tok.split(':');
      const dur = Number(d);
      if (n !== 'R') events.push({ t: mt, kind: 'lead', f: noteFreq(n), dur });
      mt += dur;
    }
    // bass: oom-pah
    const [r, , fifth] = chordNotes(chord, 2);
    for (let b = 0; b < bpb; b++) {
      const f = b % 2 === 0 ? r : fifth / 2 * (bpb === 3 ? 2 : 1);
      events.push({ t: start + b, kind: 'bass', f: b === 0 ? r : (bpb === 3 ? fifth : (b === 2 ? r * 2 : fifth)), dur: 0.45 });
    }
    // arpeggio in eighths
    const tri = chordNotes(chord, 4);
    for (let e = 0; e < bpb * 2; e++) events.push({ t: start + e / 2, kind: 'arp', f: tri[e % 3] * (e % 6 >= 3 ? 2 : 1), dur: 0.22 });
    // drums
    for (let b = 0; b < bpb; b++) {
      if (b === 0 || (bpb === 4 && b === 2)) events.push({ t: start + b, kind: 'kick' });
      events.push({ t: start + b + 0.5, kind: 'hat' });
      if (bpb === 4 && (b === 1 || b === 3)) events.push({ t: start + b, kind: 'snare' });
    }
    t = start + bpb;
  });
  events.sort((a, b) => a.t - b.t);
  return { events, length: t };
}
const compiled = new Map();

let music = null; // { song, data, start, idx, loop, timer }

function playEvent(ev, when, style, spb) {
  const out = musicGain;
  const d = ev.dur * spb;
  switch (ev.kind) {
    case 'lead':
      if (style === 'musicbox') { bellNote(ev.f, when, 0.32, out, Math.max(0.6, d * 1.5)); }
      else {
        tone({ freq: ev.f, type: 'square', dur: Math.max(0.12, d * 0.9), vol: 0.07, attack: 0.01, when, out });
        bellNote(ev.f * 2, when, style === 'bells' ? 0.16 : 0.07, out, Math.max(0.4, d));
      }
      break;
    case 'bass':
      tone({ freq: ev.f, type: style === 'musicbox' ? 'sine' : 'triangle', dur: d, vol: style === 'musicbox' ? 0.18 : 0.26, attack: 0.01, when, out });
      break;
    case 'arp':
      tone({ freq: ev.f, type: style === 'musicbox' ? 'sine' : 'triangle', dur: d, vol: style === 'musicbox' ? 0.05 : 0.04, attack: 0.005, when, out });
      break;
    case 'kick':
      if (style !== 'musicbox') tone({ freq: 140, type: 'sine', dur: 0.18, vol: 0.35, slideTo: 45, when, out });
      break;
    case 'snare':
      if (style === 'tracker') noiseTo(out, { dur: 0.1, vol: 0.08, filter: 1800, type: 'highpass', when });
      break;
    case 'hat':
      if (style !== 'musicbox') noiseTo(out, { dur: 0.04, vol: 0.05, filter: 7000, type: 'highpass', when });
      break;
  }
}

function noiseTo(out, { dur, vol, filter, type, when }) {
  if (!ctx) return;
  if (!noiseBuf) noise({ dur: 0.001, vol: 0.0001 });
  const t = ctx.currentTime + when;
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = type; f.frequency.value = filter;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(out);
  s.start(t); s.stop(t + dur + 0.05);
}

function scheduleMusic() {
  if (!ctx || !music) return;
  const { data, song } = music;
  const spb = 60 / song.bpm;
  const ahead = ctx.currentTime + 0.35;
  for (;;) {
    const ev = data.events[music.idx];
    const at = music.start + (music.loop * data.length + ev.t) * spb;
    if (at > ahead) break;
    playEvent(ev, Math.max(0, at - ctx.currentTime), song.style, spb);
    music.idx++;
    if (music.idx >= data.events.length) { music.idx = 0; music.loop++; }
  }
}

/** Play a carol (name from carols.js or a song object). Volume is lower in games. */
export function startMusic(name = 'jingle', { quiet = false } = {}) {
  if (!ctx) return;
  // a carol name from carols.js, or a song object a game brings itself
  const song = typeof name === 'object' ? name : (SONGS[name] || SONGS.jingle);
  if (music && music.name === name) { setMusicQuiet(quiet); return; }
  stopMusic();
  if (!compiled.has(name)) compiled.set(name, compile(song));
  music = { name, song, data: compiled.get(name), start: ctx.currentTime + 0.15, idx: 0, loop: 0 };
  setMusicQuiet(quiet);
  music.timer = setInterval(scheduleMusic, 100);
  if (level() >= 2) wake();
  scheduleMusic();
}

function setMusicQuiet(q) {
  if (!musicGain) return;
  musicQuiet = q;
  applyLevel();
}
let musicQuiet = false;

export function stopMusic() {
  if (!music) return;
  clearInterval(music.timer);
  music = null;
  sleepSoon();
}

export function musicPlaying() { return !!music; }

/** Melody notes of a carol, for games that let you play the tune yourself. */
export function carolNotes(name) {
  const song = typeof name === 'object' ? name : SONGS[name];
  if (!song) return [];
  const out = [];
  for (const [, mel] of song.bars) for (const tok of mel.trim().split(/\s+/)) { const [n] = tok.split(':'); if (n !== 'R') out.push(noteFreq(n)); }
  return out;
}

export function playBell(freq) { bellNote(freq, 0, 0.3, sfxGain, 1.0); }

export function audioTime() { return ctx ? ctx.currentTime : performance.now() / 1000; }
