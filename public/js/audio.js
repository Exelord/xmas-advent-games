// All sound is synthesised with the Web Audio API, so there are no audio files
// and no licences to track. The carols are public domain (carols.js) and the
// band that plays them lives in band.js. The menu tune is "Jingle Bells".

import { getSetting, setSetting } from './store.js';
import { SONGS as CAROLS } from './carols.js';
import { KOLEDY, POLISH } from './carols-pl.js';
import { lang, onLangChange } from './i18n.js';

// In Polish every carol is swapped for an old Polish kolęda (carols-pl.js).
const SONGS = { ...CAROLS, ...KOLEDY };
/** The carol that really plays for a name, in the current language. */
export function carolName(name) {
  if (typeof name !== 'string') return name;
  return (lang() === 'pl' && POLISH[name]) || name;
}
import { createMixer, createReverb, arrange, prepare, warmupJobs, passVariant, playEvent, playNote, noteMidi, midiFreq } from './band.js';

let ctx = null;
let master = null;
let musicGain = null;
let sfxGain = null;
let musicRev = null; // music's reverb send, follows the music volume
let mixer = null;
let revFill = () => {};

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
// Safari leaves the context 'interrupted' (not 'suspended') after the page was
// in the background or a call came in, so anything not running gets resumed.
const asleep = () => ctx && ctx.state !== 'running' && ctx.state !== 'closed';
function wake() {
  clearTimeout(sleepTimer);
  if (asleep() && !document.hidden && level() >= 1) ctx.resume().catch(() => {});
}
// Phones only let a context resume inside a tap: after coming back to the
// page, the first touch anywhere brings the sound back.
for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) {
  addEventListener(ev, () => { if (asleep() && level() >= 1) { ctx.resume().catch(() => {}); if (!music) sleepSoon(); } }, { capture: true, passive: true });
}
function sleepSoon(ms = 4000) {
  clearTimeout(sleepTimer);
  sleepTimer = setTimeout(() => { if (ctx && ctx.state === 'running' && (!music || level() < 2 || document.hidden)) ctx.suspend(); }, ms);
}
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) { clearTimeout(sleepTimer); ctx.suspend(); if (music) { clearInterval(music.timer); music.timer = null; } }
  else if (music && level() >= 2) { wake(); if (!music.timer) music.timer = setInterval(scheduleMusic, 100); }
});

function applyLevel() {
  if (!ctx) return;
  const l = level();
  if (l === 0) { clearTimeout(sleepTimer); ctx.suspend(); } else if (music && l >= 2) wake(); else sleepSoon();
  sfxGain.gain.value = l >= 1 ? 0.9 : 0;
  const mv = l >= 2 ? (musicQuiet ? 0.55 : 1) : 0;
  musicGain.gain.setTargetAtTime(mv, ctx.currentTime, 0.05);
  musicRev.gain.setTargetAtTime(mv, ctx.currentTime, 0.05);
}

/** Must be called from a user gesture at least once (browsers block autoplay). */
export function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    // a gentle limiter keeps the band and the effects from ever clipping
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 4;
    comp.attack.value = 0.004; comp.release.value = 0.25;
    comp.connect(ctx.destination);
    master = ctx.createGain();
    master.gain.value = 0.85;
    master.connect(comp);
    sfxGain = ctx.createGain();
    sfxGain.connect(master);
    musicGain = ctx.createGain();
    musicGain.connect(master);
    // one shared hall reverb: the music sends to it, effects a little too
    const reverb = createReverb(ctx, true);
    revFill = reverb.fill;
    const revOut = ctx.createGain(); revOut.gain.value = 0.55;
    reverb.connect(revOut).connect(master);
    musicRev = ctx.createGain();
    musicRev.connect(reverb);
    const sfxRev = ctx.createGain(); sfxRev.gain.value = 0.12;
    sfxGain.connect(sfxRev).connect(reverb);
    mixer = createMixer(ctx, musicGain, musicRev);
    applyLevel();
    // build the reverb and the band's samples bit by bit while the page is idle
    const jobs = [reverb.fill, ...warmupJobs(ctx)];
    const idle = window.requestIdleCallback || (fn => setTimeout(fn, 200));
    const next = () => { const job = jobs.shift(); if (!job) return; job(); idle(next); };
    idle(next);
  }
  if (asleep()) ctx.resume().catch(() => {});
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
// A carol from carols.js is arranged once by the band (band.js) into three
// passes and scheduled a little ahead of time, like a tracker reading its
// pattern. Each play gets its own gain per track so it can fade out cleanly.

const arranged = new Map();
function arrangement(name, song) {
  const key = typeof name === 'object' ? song : name;
  if (!arranged.has(key)) arranged.set(key, arrange(song));
  return arranged.get(key);
}

let asked = null; // the name startMusic was given, before the language swap
let music = null; // { name, song, arr, start, pass, idx, inIntro, timer, dests }

function scheduleMusic() {
  if (!ctx || !music || ctx.state !== 'running') return;
  const { arr, song } = music;
  const spb = 60 / song.bpm;
  const now = ctx.currentTime;
  const ahead = now + 0.3;
  for (let guard = 0; guard < 400; guard++) {
    const list = music.inIntro ? arr.intro : arr.passes[passVariant(music.pass)];
    if (music.idx >= list.length) {
      if (music.inIntro) music.inIntro = false; else music.pass++;
      music.idx = 0;
      continue;
    }
    const ev = list[music.idx];
    const beat = music.inIntro ? ev.t : arr.introLen + music.pass * arr.length + ev.t;
    const at = music.start + beat * spb;
    if (at > ahead) break;
    music.idx++;
    if (at < now - 0.05) continue; // fell behind (tab was busy): skip, never pile up
    playEvent(mixer, ev, Math.max(now, at), spb, music.dests);
  }
}

/** Play a carol (name from carols.js or a song object). Volume is lower in games. */
export function startMusic(name = 'jingle', { quiet = false } = {}) {
  if (!ctx) return;
  asked = name;
  name = carolName(name);
  const song = typeof name === 'object' ? name : (SONGS[name] || SONGS.jingle);
  if (music && music.name === name) { setMusicQuiet(quiet); return; }
  stopMusic();
  const arr = arrangement(name, song);
  const dests = {};
  for (const [k, node] of Object.entries(mixer.tracks)) { const g = ctx.createGain(); g.connect(node); dests[k] = g; }
  mixer.echo.delayTime.value = Math.min(1.5, 0.75 * 60 / song.bpm);
  mixer.echoSend.gain.setTargetAtTime(arr.style.echo || 0, ctx.currentTime, 0.05);
  const m = music = { name, song, arr, dests, start: 0, pass: 0, idx: 0, inIntro: arr.intro.length > 0, timer: null };
  setMusicQuiet(quiet);
  if (level() >= 2) wake();
  // build the samples this carol needs just after the tap that started it,
  // so the screen can update first, then start the band
  setTimeout(() => {
    if (music !== m) return;
    prepare(ctx, arr);
    revFill();
    m.start = ctx.currentTime + 0.1;
    if (!document.hidden) m.timer = setInterval(scheduleMusic, 100);
    scheduleMusic();
  }, 0);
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
  // fade what's already scheduled, then let go of it
  const dests = Object.values(music.dests);
  if (ctx) {
    const t = ctx.currentTime;
    for (const g of dests) { g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 0.25); }
    setTimeout(() => dests.forEach(g => g.disconnect()), 2000);
  }
  music = null;
  sleepSoon();
}

export function musicPlaying() { return !!music; }

// switching language swaps the carol that is playing (Polish kolędy)
onLangChange(() => { if (music && asked) startMusic(asked, { quiet: musicQuiet }); });

/** Melody notes of a carol, for games that let you play the tune yourself. */
export function carolNotes(name) {
  const song = typeof name === 'object' ? name : SONGS[carolName(name)];
  if (!song) return [];
  const out = [];
  for (const [, mel] of song.bars) for (const tok of mel.trim().split(/\s+/)) { const [n] = tok.split(':'); if (n !== 'R') out.push(midiFreq(noteMidi(n))); }
  return out;
}

/** A glockenspiel note on the effects bus (for games where you play the tune). */
export function playBell(freq) {
  if (!ctx || level() === 0) return;
  wake(); if (!music) sleepSoon();
  const midi = 69 + 12 * Math.log2(freq / 440);
  playNote(mixer, 'fill', 'celesta', midi + 12, ctx.currentTime, 0.6, 0.5, sfxGain);
  playNote(mixer, 'fill', 'glock', midi + 12, ctx.currentTime, 0.4, 0.22, sfxGain);
}

export function audioTime() { return ctx ? ctx.currentTime : performance.now() / 1000; }

/**
 * Render a carol to an AudioBuffer without playing it (for the jukebox page
 * and for checking levels). Uses the same band and the same mix.
 */
export async function renderCarol(name, seconds = 30, sampleRate = 44100) {
  const song = typeof name === 'object' ? name : SONGS[carolName(name)];
  const oc = new OfflineAudioContext(2, Math.ceil(seconds * sampleRate), sampleRate);
  const comp = oc.createDynamicsCompressor();
  comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.25;
  comp.connect(oc.destination);
  const m = oc.createGain(); m.gain.value = 0.85; m.connect(comp);
  const rev = createReverb(oc); const ro = oc.createGain(); ro.gain.value = 0.55; rev.connect(ro).connect(m);
  const mx = createMixer(oc, m, rev);
  const arr = arrange(song);
  const spb = 60 / song.bpm;
  mx.echo.delayTime.value = Math.min(1.5, 0.75 * spb);
  mx.echoSend.gain.value = arr.style.echo || 0;
  let beat = 0;
  for (const ev of arr.intro) playEvent(mx, ev, 0.05 + ev.t * spb, spb);
  beat = arr.introLen;
  for (let p = 0; (beat + p * arr.length) * spb < seconds; p++) {
    for (const ev of arr.passes[passVariant(p)]) {
      const at = 0.05 + (beat + p * arr.length + ev.t) * spb;
      if (at < seconds) playEvent(mx, ev, at, spb);
    }
  }
  return oc.startRendering();
}
