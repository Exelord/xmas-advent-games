// The little Christmas band behind every carol.
//
// It works like a 90s music tracker: every instrument is a short sample, and
// notes are that sample played faster or slower. The samples are not files;
// they are synthesised once, on first use, from a recipe of partials (music
// box tines, celesta, glockenspiel, church bells, harp, soft bass, flute, warm
// strings, a choir "aah", a gentle organ, sleigh bells...). Playing a sample
// costs the browser almost nothing, which keeps phones cool, and it sounds far
// rounder than raw oscillators.
//
// The arranger turns a carol from carols.js (melody + chords) into a full
// arrangement for one of the STYLES below: lead, a harmony voice, bell fills,
// a voice-led pad, bass, accompaniment and percussion. Each time the carol
// loops it changes a little (first pass light, then fuller, then the tune moves
// to another instrument), so it doesn't get tiring in a 45 second round.

// ------------------------------------------------------------------ samples

const PSR = 32000; // sample rate for pitched samples (plenty for these timbres)

const NOTE_INDEX = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function noteMidi(n) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(n);
  if (!m) return null;
  return (Number(m[3]) + 1) * 12 + NOTE_INDEX[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
export const midiFreq = m => 440 * 2 ** ((m - 69) / 12);

// tiny deterministic random, so every load sounds the same
let seed = 12345;
function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }

/** Sum of decaying sine partials: [ratio, amp, t60 seconds, detuneHz]. */
function additive(f, sr, { partials, len, attack = 0.002, click = 0, clickTone = 0.6 }) {
  const n = Math.ceil(len * sr);
  const out = new Float32Array(n);
  for (const [ratio, amp, t60, det = 0] of partials) {
    const fr = f * ratio + det;
    if (fr >= sr * 0.45 || fr <= 0) continue;
    const w = 2 * Math.PI * fr / sr;
    const c2 = 2 * Math.cos(w);
    const ph = rnd() * Math.PI * 2;
    let y1 = Math.sin(ph - w), y2 = Math.sin(ph - 2 * w);
    const k = 10 ** (-3 / (t60 * sr));
    let a = amp;
    const end = Math.min(n, Math.ceil(t60 * 1.2 * sr));
    for (let i = 0; i < end; i++) {
      const y = c2 * y1 - y2; y2 = y1; y1 = y;
      out[i] += y * a; a *= k;
    }
  }
  if (click) { // a soft hammer or pluck noise at the very start
    let lp = 0;
    const cn = Math.min(n, Math.floor(sr * 0.012));
    for (let i = 0; i < cn; i++) { lp += (rnd() * 2 - 1 - lp) * clickTone; out[i] += lp * click * (1 - i / cn) ** 2; }
  }
  const an = Math.floor(attack * sr);
  for (let i = 0; i < an; i++) out[i] *= i / an;
  const fn = Math.min(n, Math.floor(sr * 0.02));
  for (let i = 0; i < fn; i++) out[n - 1 - i] *= i / fn;
  return normalize(out);
}

/**
 * A steady tone that loops seamlessly: every partial is a whole number of Hz
 * and the loop is exactly one second, so the waveform repeats perfectly.
 * partials: [harmonic, amp, detuneHz]. Returns the real root used.
 */
function looped(f, sr, { partials, breath = 0, breathTone = 0.3 }) {
  const root = Math.max(1, Math.round(f));
  const n = sr; // one second
  const out = new Float32Array(n);
  for (const [h, amp, det = 0] of partials) {
    const fr = Math.round(root * h) + det;
    if (fr >= sr * 0.45 || fr <= 0) continue;
    const w = 2 * Math.PI * fr / sr, c2 = 2 * Math.cos(w);
    const ph = rnd() * Math.PI * 2;
    // recurrence oscillator; re-anchored every 4096 samples so it stays exact
    for (let i0 = 0; i0 < n; i0 += 4096) {
      let y1 = Math.sin(w * (i0 - 1) + ph) * amp, y2 = Math.sin(w * (i0 - 2) + ph) * amp;
      const e = Math.min(n, i0 + 4096);
      for (let i = i0; i < e; i++) { const y = c2 * y1 - y2; y2 = y1; y1 = y; out[i] += y; }
    }
  }
  if (breath) { // airy noise, faded so the loop point is invisible
    let lp = 0, hp = 0;
    const tmp = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = rnd() * 2 - 1; lp += (x - lp) * breathTone; hp += (lp - hp) * 0.02; tmp[i] = lp - hp; }
    const fade = Math.floor(sr * 0.05);
    for (let i = 0; i < n; i++) {
      let v = tmp[i];
      if (i < fade) v = v * (i / fade) + tmp[n - fade + i] * (1 - i / fade);
      out[i] += v * breath;
    }
  }
  return { data: normalize(out), root };
}

function normalize(a, peak = 0.9) {
  let m = 0;
  for (let i = 0; i < a.length; i++) { const v = Math.abs(a[i]); if (v > m) m = v; }
  if (m > 0) { const k = peak / m; for (let i = 0; i < a.length; i++) a[i] *= k; }
  return a;
}

// A sawtooth or pulse spectrum, softened by a gentle low-pass.
function spectrum(f, { n = 24, shape = 'saw', cutoff = 2000, duty = 0.25 }) {
  const out = [];
  for (let h = 1; h <= n; h++) {
    if (f * h > 9000) break;
    let a = shape === 'saw' ? 1 / h : Math.abs(Math.sin(Math.PI * h * duty)) / h;
    a /= 1 + (f * h / cutoff) ** 2;
    if (a > 0.002) out.push([h, a]);
  }
  return out;
}

// Instruments. center = the MIDI note the instrument likes to sit around.
// shot: one-shot sample (rings out on its own); loop: sustained, shaped by an
// envelope. ring: let it ring past the note's length (bells).
export const INST = {
  musicbox: { center: 81, gain: 0.75, ring: 1.6, shot: f => ({ len: 2.6, click: 0.08, partials: [[1, 1, 2.6], [2, 0.08, 1.4], [3, 0.05, 0.6], [6.27, 0.2, 0.35], [17.55, 0.05, 0.07]] }) },
  celesta: { center: 79, gain: 0.8, ring: 1.4, shot: f => ({ len: 2.4, click: 0.1, partials: [[1, 1, 2.4], [2, 0.3, 1.0], [3, 0.08, 0.5], [4, 0.1, 0.35], [8, 0.03, 0.1]] }) },
  glock: { center: 86, gain: 0.55, ring: 1.4, shot: f => ({ len: 2.2, click: 0.12, clickTone: 0.9, partials: [[1, 1, 2.2], [2.76, 0.35, 0.6], [5.4, 0.15, 0.25], [8.93, 0.06, 0.12]] }) },
  bells: { center: 67, gain: 0.7, ring: 3, shot: f => ({ len: 4, click: 0.05, partials: [[0.5, 0.35, 3.8], [1, 1, 3.2], [1.19, 0.35, 2.2], [1.5, 0.3, 2], [2, 0.5, 1.6], [2.52, 0.18, 1.1], [3, 0.14, 0.8], [4.17, 0.08, 0.5], [1, 0.4, 3, 1.2]] }) },
  harp: { center: 67, gain: 0.85, ring: 1.2, shot: f => ({ len: 2.4, attack: 0.003, click: 0.04, partials: [1, 2, 3, 4, 5, 6, 7, 8].map(h => [h, Math.abs(Math.sin(h * 0.9)) / h ** 1.3, 2.4 / (1 + 0.45 * (h - 1))]) }) },
  pizz: { center: 60, gain: 0.8, ring: 0.2, shot: f => ({ len: 0.7, attack: 0.004, partials: [1, 2, 3, 4, 5, 6].map(h => [h, 1 / h, 0.55 / (1 + 0.5 * (h - 1))]) }) },
  marimba: { center: 72, gain: 0.9, ring: 0.4, shot: f => ({ len: 1.1, attack: 0.002, click: 0.05, partials: [[1, 1, 0.9], [3.93, 0.18, 0.18], [9.9, 0.04, 0.05]] }) },
  epiano: { center: 72, gain: 0.8, ring: 0.6, shot: f => ({ len: 2.2, attack: 0.003, click: 0.03, partials: [[1, 1, 2.2], [2, 0.32, 1.1], [3, 0.1, 0.6], [4, 0.04, 0.3], [7.02, 0.06, 0.1], [1, 0.25, 2, 0.8]] }) },
  bass: { center: 43, gain: 1, ring: 0.15, shot: f => ({ len: 1.8, attack: 0.006, partials: [[1, 1, 1.8], [2, 0.45, 1.1], [3, 0.18, 0.6], [4, 0.08, 0.35], [5, 0.04, 0.2]] }) },
  flute: { center: 76, gain: 0.55, attack: 0.05, release: 0.12, vib: 14, loop: f => ({ breath: 0.08, partials: [[1, 1], [2, 0.18], [3, 0.07], [4, 0.025]] }) },
  recorder: { center: 74, gain: 0.55, attack: 0.03, release: 0.08, vib: 8, loop: f => ({ breath: 0.06, breathTone: 0.5, partials: [[1, 1], [2, 0.06], [3, 0.16], [4, 0.02], [5, 0.04]] }) },
  chip: { center: 76, gain: 0.5, attack: 0.008, release: 0.07, vib: 10, loop: f => ({ partials: [...spectrum(f, { shape: 'pulse', duty: 0.25, cutoff: 2600 }), ...spectrum(f, { shape: 'pulse', duty: 0.25, cutoff: 2600, n: 6 }).map(([h, a]) => [h, a * 0.5, 1])] }) },
  strings: { center: 64, gain: 0.6, attack: 0.28, release: 0.5, vib: 6, loop: f => ({ partials: [-1, 0, 1].flatMap(d => spectrum(f, { cutoff: 1500, n: 18 }).map(([h, a]) => [h, a, d])) }) },
  choir: { center: 64, gain: 0.5, attack: 0.4, release: 0.7, vib: 5, loop: f => ({ breath: 0.015, partials: [-1, 0, 1].flatMap(d => {
    const out = [];
    for (let h = 1; h <= 16; h++) {
      const fr = f * h;
      if (fr > 5000) break;
      const g = (c, w) => Math.exp(-(((fr - c) / w) ** 2));
      out.push([h, (0.15 / h + g(700, 160) + 0.6 * g(1150, 180) + 0.25 * g(2800, 300)) / Math.sqrt(h), d]);
    }
    return out;
  }) }) },
  organ: { center: 62, gain: 0.45, attack: 0.05, release: 0.18, loop: f => ({ partials: [[0.5, 0.3], [1, 1], [2, 0.5], [3, 0.22], [4, 0.2], [6, 0.08], [8, 0.06]] }) },
};

const sampleCache = new Map(); // "inst:rootMidi" -> { buffer, root, loop }

function rootFor(midi) { return Math.max(24, Math.min(108, 12 * Math.round((midi - 60) / 12) + 60)); }

function getSample(c, name, midi) {
  const root = rootFor(midi);
  const key = name + ':' + root;
  let s = sampleCache.get(key);
  if (s) return s;
  const inst = INST[name];
  // looped roots must be even whole Hz (so the organ's half-frequency
  // partial is whole too)
  let f = midiFreq(root);
  let data, rootHz = f, loop = false;
  if (inst.loop) {
    const r = looped(Math.round(f / 2) * 2, PSR, inst.loop(f));
    data = r.data; rootHz = r.root; loop = true;
  } else {
    data = additive(f, PSR, inst.shot(f));
  }
  const buffer = c.createBuffer(1, data.length, PSR);
  buffer.getChannelData(0).set(data);
  s = { buffer, root: rootHz, loop };
  sampleCache.set(key, s);
  return s;
}

// ------------------------------------------------------------- percussion

function perc(c) {
  if (perc.cache) return perc.cache;
  const sr = Math.min(48000, c.sampleRate);
  const make = (len, fn) => {
    const n = Math.ceil(len * sr), d = new Float32Array(n);
    fn(d, n);
    const b = c.createBuffer(1, n, sr);
    b.getChannelData(0).set(normalize(d));
    return b;
  };
  const env = (i, t60, attack = 0.001) => { const t = i / sr; return (t < attack ? t / attack : 1) * 10 ** (-3 * t / t60); };
  const P = {};
  P.kick = make(0.45, (d, n) => { let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr; const f = 45 + 75 * Math.exp(-t / 0.03); ph += 2 * Math.PI * f / sr; d[i] = Math.sin(ph) * env(i, 0.38, 0.002) + (i < sr * 0.004 ? (rnd() * 2 - 1) * 0.15 : 0); } });
  P.timp = make(1.4, (d, n) => { const ps = [[1, 1, 1.3], [1.5, 0.45, 0.9], [2, 0.3, 0.7], [2.44, 0.15, 0.5]]; let lp = 0; for (let i = 0; i < n; i++) { const t = i / sr; let v = 0; for (const [r, a, t60] of ps) v += Math.sin(2 * Math.PI * 98 * r * t * (1 + 0.01 * Math.exp(-t / 0.1))) * a * 10 ** (-3 * t / t60); lp += ((rnd() * 2 - 1) - lp) * 0.08; d[i] = v * (t < 0.004 ? t / 0.004 : 1) + lp * env(i, 0.1) * 0.6; } });
  const noisy = (len, t60, hpK, lpK, attack = 0.001, tone = 0, toneF = 190) => make(len, (d, n) => { let lp = 0, hp = 0; for (let i = 0; i < n; i++) { const x = rnd() * 2 - 1; lp += (x - lp) * lpK; hp += (lp - hp) * hpK; const t = i / sr; d[i] = (lp - hp) * env(i, t60, attack) + (tone ? Math.sin(2 * Math.PI * toneF * t) * tone * env(i, t60 * 0.5) : 0); } });
  P.brush = noisy(0.35, 0.28, 0.08, 0.5, 0.004, 0.2);
  P.snare = noisy(0.3, 0.2, 0.12, 0.7, 0.001, 0.5, 200);
  P.hat = noisy(0.12, 0.06, 0.5, 0.95);
  P.shaker = noisy(0.16, 0.1, 0.4, 0.9, 0.015);
  const jingle = (count, spread, t60) => make(t60 + spread + 0.05, (d, n) => {
    for (let j = 0; j < count; j++) {
      const at = Math.floor(rnd() * spread * sr);
      const fs = [3000 + rnd() * 2500, 5200 + rnd() * 3000, 7600 + rnd() * 3500];
      for (const f of fs) {
        const w = 2 * Math.PI * f / sr, a0 = 0.3 + rnd() * 0.5, tt = t60 * (0.5 + rnd() * 0.7);
        for (let i = at; i < n; i++) { const t = (i - at) / sr; d[i] += Math.sin(w * (i - at)) * a0 * 10 ** (-3 * t / tt); }
      }
    }
    let hp = 0, lp = 0;
    for (let i = 0; i < n; i++) { const x = rnd() * 2 - 1; lp += (x - lp) * 0.9; hp += (lp - hp) * 0.4; d[i] += (lp - hp) * 0.5 * env(i, 0.06); }
  });
  P.sleigh = [jingle(7, 0.035, 0.22), jingle(7, 0.035, 0.22), jingle(6, 0.03, 0.2)];
  P.tamb = jingle(4, 0.015, 0.12);
  P.triangle = make(2.6, (d, n) => { const ps = [[1, 1, 2.4], [2.76, 0.5, 1.6], [5.4, 0.3, 1], [8.93, 0.2, 0.6]]; for (let i = 0; i < n; i++) { const t = i / sr; let v = 0; for (const [r, a, t60] of ps) v += Math.sin(2 * Math.PI * 2200 * r * t) * a * 10 ** (-3 * t / t60); d[i] = v * (t < 0.001 ? t / 0.001 : 1); } });
  const block = f => make(0.2, (d, n) => { for (let i = 0; i < n; i++) { const t = i / sr; d[i] = (Math.sin(2 * Math.PI * f * t) + 0.4 * Math.sin(2 * Math.PI * f * 2.3 * t)) * env(i, 0.07, 0.0005); } });
  P.clipHi = block(1050);
  P.clipLo = block(820);
  perc.cache = P;
  return P;
}

// --------------------------------------------------------------- the mixer

const TRACKS = {
  lead: { pan: 0, rev: 0.2, vol: 1 },
  counter: { pan: -0.28, rev: 0.32, vol: 1 },
  fill: { pan: 0.32, rev: 0.45, vol: 1 },
  pad: { pan: 0.08, rev: 0.5, vol: 1 },
  bass: { pan: 0, rev: 0.06, vol: 1 },
  acc: { pan: 0.22, rev: 0.3, vol: 1 },
  bell: { pan: -0.12, rev: 0.6, vol: 1 },
  drums: { pan: 0, rev: 0.1, vol: 1 },
  jingle: { pan: 0.35, rev: 0.2, vol: 1 },
};

/** Reverb impulse: a soft, dark hall, like a snowy church. */
function impulse(c, seconds = 2.4) {
  const sr = c.sampleRate, n = Math.floor(seconds * sr);
  const b = c.createBuffer(2, n, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    let lp = 0;
    const pre = Math.floor(0.018 * sr);
    for (let i = pre; i < n; i++) {
      const t = (i - pre) / sr;
      const k = 0.65 - 0.5 * (i / n); // darker as it fades
      lp += ((rnd() * 2 - 1) - lp) * k;
      d[i] = lp * Math.exp(-t * 3.2) * (t < 0.01 ? t / 0.01 : 1);
    }
  }
  return b;
}

/**
 * Builds the band's mixer on an audio context. out: where the music goes
 * (it should already follow the music volume). revIn: the shared reverb input
 * (its send level should follow the music volume too).
 */
export function createMixer(c, out, revIn) {
  const pan = p => {
    if (c.createStereoPanner) { const s = c.createStereoPanner(); s.pan.value = p; return s; }
    return c.createGain();
  };
  const tracks = {};
  for (const [k, cfg] of Object.entries(TRACKS)) {
    const g = c.createGain(); g.gain.value = cfg.vol;
    const p = pan(cfg.pan);
    const send = c.createGain(); send.gain.value = cfg.rev;
    g.connect(p).connect(out);
    p.connect(send).connect(revIn);
    tracks[k] = g;
  }
  // a soft tempo echo on the lead (dotted eighth), darker on each repeat
  const echo = c.createDelay(2);
  const fb = c.createGain(); fb.gain.value = 0.3;
  const tone = c.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 2400;
  const echoSend = c.createGain(); echoSend.gain.value = 0;
  const echoPan = pan(0.3);
  tracks.lead.connect(echoSend).connect(echo);
  echo.connect(tone).connect(fb).connect(echo);
  tone.connect(echoPan).connect(out);
  // one slow vibrato shared by all sustained notes
  const lfo = c.createOscillator(); lfo.frequency.value = 5.2; lfo.start();
  return { c, tracks, echo, echoSend, lfo };
}

/** The hall reverb. lazy: leave it silent until fill() is called (in idle time). */
export function createReverb(c, lazy = false) {
  const conv = c.createConvolver();
  conv.fill = () => { if (!conv.buffer) conv.buffer = impulse(c); };
  if (!lazy) conv.fill();
  return conv;
}

// -------------------------------------------------------------- note player

/** Play one pitched note. dur in seconds; returns nothing. */
export function playNote(mx, track, name, midi, when, dur, vel, dest) {
  const c = mx.c, inst = INST[name];
  const s = getSample(c, name, midi);
  const src = c.createBufferSource();
  src.buffer = s.buffer;
  const rate = midiFreq(midi) / s.root;
  src.playbackRate.value = rate;
  const g = c.createGain();
  const v = vel * inst.gain;
  const t = when;
  if (s.loop) {
    src.loop = true;
    const a = Math.min(inst.attack, dur * 0.5), r = inst.release;
    g.gain.value = 0; // (the default 1 would click on the very first sample)
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + a);
    g.gain.setValueAtTime(v, t + Math.max(a, dur));
    g.gain.setTargetAtTime(0, t + Math.max(a, dur), r / 3);
    src.start(t, rnd() * 0.5);
    src.stop(t + Math.max(a, dur) + r * 1.5);
    if (inst.vib && dur > 0.35 && src.detune) { // vibrato fades in on long notes
      const vg = c.createGain();
      vg.gain.value = 0;
      vg.gain.setValueAtTime(0, t);
      vg.gain.linearRampToValueAtTime(0, t + 0.18);
      vg.gain.linearRampToValueAtTime(inst.vib, t + 0.5);
      mx.lfo.connect(vg).connect(src.detune);
      src.onended = () => { try { mx.lfo.disconnect(vg); vg.disconnect(); } catch {} };
    }
  } else {
    const len = s.buffer.duration / rate;
    const end = Math.min(len, dur + inst.ring);
    g.gain.value = v;
    g.gain.setValueAtTime(v, t);
    if (end < len) g.gain.setTargetAtTime(0, t + end, 0.05);
    src.start(t);
    src.stop(t + Math.min(len, end + 0.3));
  }
  src.connect(g).connect(dest || mx.tracks[track]);
}

export function playPerc(mx, name, when, vel, track = 'drums', dest) {
  const c = mx.c, P = perc(c);
  let b = P[name];
  if (Array.isArray(b)) b = b[Math.floor(rnd() * b.length)];
  if (!b) return;
  const src = c.createBufferSource();
  src.buffer = b;
  if (name === 'sleigh' || name === 'tamb') src.playbackRate.value = 0.96 + rnd() * 0.08;
  const g = c.createGain();
  g.gain.value = vel;
  src.connect(g).connect(dest || mx.tracks[track]);
  src.start(when);
}

/** Warm up the samples a song needs (a few milliseconds each). */
export function prepare(c, arr) {
  for (const [name, midi] of arr.samples) getSample(c, name, midi);
  perc(c);
}

/**
 * Small jobs that build the drum kit and the common instrument samples ahead
 * of time, meant to run one per idle moment, so starting a carol never stalls.
 */
export function warmupJobs(c) {
  const jobs = [() => perc(c)];
  for (const [name, inst] of Object.entries(INST)) {
    for (let r = rootFor(inst.center - 12); r <= rootFor(inst.center + 12); r += 12) jobs.push(() => getSample(c, name, r));
  }
  return jobs;
}

// ------------------------------------------------------------------ chords

const PC = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
const QUALITY = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], dim: [0, 3, 6], sus4: [0, 5, 7], sus2: [0, 2, 7], aug: [0, 4, 8], 6: [0, 4, 7, 9] };

function parseChord(name) {
  const m = /^([A-G][#b]?)(maj7|m7|m|7|dim|sus4|sus2|aug|6)?(?:\/([A-G][#b]?))?$/.exec(name);
  if (!m) return null;
  const root = PC[m[1]];
  const ivs = QUALITY[m[2] || ''];
  return { root, pcs: ivs.map(i => (root + i) % 12), bass: m[3] ? PC[m[3]] : root, fifth: (root + ivs[2]) % 12 };
}

/** Lowest MIDI note >= lo with pitch class pc. */
const atOrAbove = (pc, lo) => lo + ((pc - lo) % 12 + 12) % 12;

function voicings(ch, lo, hi) {
  const out = [];
  for (let base = lo; base <= hi - 7; base++) {
    if (!ch.pcs.includes(((base % 12) + 12) % 12)) continue;
    const v = ch.pcs.map(pc => atOrAbove(pc, base)).sort((a, b) => a - b);
    if (v[v.length - 1] <= hi) out.push(v);
  }
  return out;
}

function closest(cands, prev) {
  if (!prev) return cands[Math.floor(cands.length / 2)];
  let best = cands[0], bs = Infinity;
  for (const v of cands) {
    let s = 0;
    for (let i = 0; i < Math.min(v.length, prev.length); i++) s += Math.abs(v[i] - prev[i]);
    if (s < bs) { bs = s; best = v; }
  }
  return best;
}

// ------------------------------------------------------------------ styles
//
// lead: the tune's first instrument; alt: who takes the tune on the third
// pass; counter: the harmony voice; fill: bell answers in long notes;
// pad / bass / acc: accompaniment; bassPat / accPat / perc: patterns.

export const STYLES = {
  // bouncy sleigh ride: flute and glockenspiel over oom-pah, sleigh bells
  sleigh: { lead: 'flute', alt: 'glock', counter: 'celesta', fill: 'glock', pad: 'strings', bass: 'bass', bassPat: 'oompah', acc: 'pizz', accPat: 'stab', perc: 'sleigh', echo: 0.08, bpm: 1 },
  // 90s PC game: soft pulse lead with echo, marimba arpeggios, a busy drum kit
  tracker: { lead: 'chip', alt: 'celesta', counter: 'flute', fill: 'glock', pad: 'strings', bass: 'bass', bassPat: 'walk', acc: 'marimba', accPat: 'arp', perc: 'tracker', echo: 0.2 },
  // a gentle bell waltz: celesta, harp, strings, triangle
  waltz: { lead: 'celesta', alt: 'glock', counter: 'flute', fill: 'musicbox', pad: 'strings', bass: 'bass', bassPat: 'oompah', acc: 'harp', accPat: 'stab', perc: 'bells', echo: 0.06 },
  // a lullaby: music box, choir, rolling harp, no drums
  musicbox: { lead: 'musicbox', alt: 'celesta', counter: 'flute', fill: 'celesta', pad: 'choir', bass: 'bass', bassPat: 'long', acc: 'harp', accPat: 'roll', perc: 'shimmer', echo: 0.1 },
  // a church hymn: organ, flute, bells on the phrases, timpani
  hymn: { lead: 'flute', alt: 'glock', counter: 'strings', fill: 'celesta', pad: 'organ', bass: 'bass', bassPat: 'halves', acc: 'harp', accPat: 'roll', perc: 'hymn', echo: 0.05 },
  // a happy march: glockenspiel, pizzicato, snare and hooves
  march: { lead: 'glock', alt: 'flute', counter: 'recorder', fill: 'celesta', pad: 'strings', bass: 'bass', bassPat: 'oompah', acc: 'pizz', accPat: 'stab', perc: 'march', echo: 0.06 },
  // an old English folk band: recorder, harp, tambourine, frame drum
  folk: { lead: 'recorder', alt: 'flute', counter: 'harp', fill: 'glock', pad: 'strings', bass: 'pizz', bassPat: 'oompah', acc: 'harp', accPat: 'roll', perc: 'folk', echo: 0.06 },
  // Christmas Eve: celesta over choir and harp, bells far away
  nocturne: { lead: 'celesta', alt: 'flute', counter: 'strings', fill: 'musicbox', pad: 'choir', bass: 'bass', bassPat: 'long', acc: 'harp', accPat: 'roll', perc: 'nocturne', echo: 0.12 },
};

// ---------------------------------------------------------------- arranger

function parseSong(song) {
  const bpb = song.beats || 4;
  const chords = [], notes = [];
  song.bars.forEach(([ch, mel], bi) => {
    const start = bi * bpb;
    const names = String(ch).trim().split(/\s+/);
    const seg = bpb / names.length;
    names.forEach((nm, i) => { const p = parseChord(nm); if (p) chords.push({ t: start + i * seg, len: seg, bar: bi, ...p }); });
    let t = start;
    for (const tok of mel.trim().split(/\s+/)) {
      const [n, d] = tok.split(':');
      const dur = Number(d);
      if (n !== 'R') notes.push({ t, dur, m: noteMidi(n), bar: bi });
      t += dur;
    }
  });
  return { bpb, chords, notes, bars: song.bars.length, length: song.bars.length * bpb };
}

function chordAt(P, t) {
  let c = P.chords[0];
  for (const ch of P.chords) { if (ch.t <= t + 1e-6) c = ch; else break; }
  return c;
}

const median = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)] ?? 60; };
const octShift = (center, med) => 12 * Math.round((center - med) / 12);

/**
 * Turn a song into three arranged passes. Each event:
 * { t (beats), d (beats), k: 'note' | 'perc', tr: track, i: instrument / drum, m: midi, v: velocity }
 */
export function arrange(song) {
  const P = parseSong(song);
  const st = { ...STYLES[song.style] || STYLES.tracker };
  for (const k of ['lead', 'alt', 'counter', 'fill', 'pad', 'bass', 'acc', 'perc']) if (song[k]) st[k] = song[k];
  const { bpb } = P;
  const sub = bpb === 6 ? 1 : 0.5; // smallest accompaniment step (an eighth)
  const strong = b => b === 0 || (bpb === 4 && b === 2) || (bpb === 6 && b === 3);
  const med = median(P.notes.map(n => n.m));

  // a second voice a third or sixth from the tune, from the chord's own
  // notes: under it (harmony) or over it (descant)
  const voiceLine = dir => {
    const line = [];
    let prev = null;
    for (const n of P.notes) {
      const ch = chordAt(P, n.t);
      if (!ch) continue;
      let best = null, bs = Infinity;
      for (let d = 3; d <= 9; d++) {
        const c = n.m + dir * d;
        if (!ch.pcs.includes(((c % 12) + 12) % 12)) continue;
        const s = (prev == null ? 0 : Math.abs(c - prev) * 0.6) + ([3, 4, 8, 9].includes(d) ? 0 : 2.5);
        if (s < bs) { bs = s; best = c; }
      }
      if (best != null) { line.push({ ...n, m: best }); prev = best; }
    }
    return line;
  };
  const harmony = voiceLine(-1);
  const descant = voiceLine(1);

  const passes = [0, 1, 2].map(variant => {
    const ev = [];
    const note = (tr, i, m, t, d, v) => ev.push({ k: 'note', tr, i, m, t, d, v });
    const hit = (i, t, v, tr = 'drums') => ev.push({ k: 'perc', tr, i, t, v });
    const leadInst = variant === 2 ? st.alt : st.lead;
    const ls = octShift(INST[leadInst].center, med);

    // lead
    for (const n of P.notes) {
      const beat = n.t - n.bar * bpb;
      const acc = beat === 0 ? 1.08 : strong(beat) ? 1.02 : 0.94;
      note('lead', leadInst, n.m + ls, n.t, n.dur * (INST[leadInst].loop ? 0.94 : 1), 0.55 * acc);
    }
    // second voice: harmony on the fuller passes
    if (variant >= 1 && harmony.length) {
      const ci = st.counter;
      // under the tune if the instrument is happy there, otherwise over it
      let line = harmony, cs = ls;
      if (median(harmony.map(h => h.m)) + cs < INST[ci].center - 10) line = descant;
      if (median(line.map(h => h.m)) + cs > INST[ci].center + 14) cs -= 12;
      for (const h of line) note('counter', ci, h.m + cs, h.t, h.dur * 0.94, INST[ci].loop ? 0.26 : 0.3);
    }
    // bell answers inside long notes and rests
    if (variant >= 1) {
      const fi = st.fill;
      const top = med + octShift(INST[fi].center, med);
      const gaps = [];
      for (let i = 0; i < P.notes.length; i++) {
        const n = P.notes[i], next = P.notes[i + 1];
        const end = next ? next.t : P.length;
        if (end - n.t >= 2 && end - n.t - 1 >= 1) gaps.push([n.t + 1, end]);
      }
      for (const [from, to] of gaps) {
        const ch = chordAt(P, from);
        const tones = voicings(ch, top - 4, top + 12)[0] || [];
        if (!tones.length) continue;
        let run = [...tones, tones[0] + 12];
        if (variant === 2) run = run.reverse(); // falling on the third pass
        for (let k = 0, t = from; t < to - 0.01 && k < run.length; k++, t += sub) note('fill', fi, run[k], t, sub, 0.3 - k * 0.025);
      }
    }

    // pad, voice-led
    let prev = null;
    for (const ch of P.chords) {
      const v = closest(voicings(ch, 52, 72), prev);
      prev = v;
      if (variant === 0 && st.perc !== 'shimmer' && st.perc !== 'nocturne' && st.perc !== 'hymn') {
        // first pass: pad only every other bar for air, unless it's a slow style
        if (ch.bar % 2 === 1 && ch.t === ch.bar * bpb) continue;
      }
      for (const m of v) note('pad', st.pad, m, ch.t, ch.len, 0.13);
    }

    // bass
    let prevRoot = null;
    P.chords.forEach((ch, ci) => {
      const root = atOrAbove(ch.bass, 38);
      const fifth = atOrAbove(ch.fifth, 38) > root + 7 ? atOrAbove(ch.fifth, 38) - 12 : atOrAbove(ch.fifth, 38);
      const fifthUp = fifth < root ? fifth + 12 : fifth;
      const next = P.chords[ci + 1] || P.chords[0];
      const nextRoot = atOrAbove(next.bass, 38);
      const bv = 0.4;
      const bi = st.bass;
      const altBar = ch.bar % 2 === 1 && prevRoot === ch.root;
      switch (st.bassPat) {
        case 'oompah':
          for (let b = 0; b < ch.len; b += bpb === 3 ? 3 : 2) note('bass', bi, b === 0 ? (altBar && bpb === 3 ? fifth : root) : fifth, ch.t + b, bpb === 3 ? 1 : 1, bv);
          break;
        case 'walk':
          if (ch.len >= 4) {
            const approach = nextRoot + (nextRoot > root ? -1 : 1);
            [root, root + 12, fifthUp, approach].forEach((m, i) => note('bass', bi, m, ch.t + i, i === 1 ? 0.45 : 0.85, i === 1 ? bv * 0.7 : bv));
          } else {
            for (let b = 0; b < ch.len; b++) note('bass', bi, b === 0 ? root : (b % 2 ? root + 12 : fifthUp), ch.t + b, 0.85, b ? bv * 0.75 : bv);
          }
          break;
        case 'halves':
          note('bass', bi, root, ch.t, Math.min(2, ch.len), bv);
          if (ch.len >= 4) note('bass', bi, fifth, ch.t + 2, 2, bv * 0.85);
          break;
        default: // long
          note('bass', bi, root, ch.t, ch.len, bv * 0.9);
          if (bpb === 6 && ch.len >= 6) note('bass', bi, fifth, ch.t + 3, 3, bv * 0.7);
      }
      prevRoot = ch.root;

      // accompaniment
      const ai = st.acc;
      if (st.accPat === 'stab') {
        const v = closest(voicings(ch, 55, 72), null).slice(0, 3);
        for (let b = 0; b < ch.len; b++) {
          const beat = (ch.t + b) % bpb;
          if (beat === 0 || (bpb === 4 && beat === 2)) continue;
          for (const m of v) note('acc', ai, m, ch.t + b, 0.45, variant === 0 ? 0.13 : 0.17);
        }
      } else if (st.accPat === 'arp') {
        const tones = voicings(ch, 60, 74)[0] || [];
        const run = [...tones, tones[0] + 12, tones[1] + 12];
        const seq = [0, 1, 2, 3, 4, 3, 2, 1];
        if (variant === 0 && ch.bar % 2 === 1) return;
        for (let e = 0; e * 0.5 < ch.len; e++) note('acc', ai, run[seq[e % seq.length]], ch.t + e * 0.5, 0.4, e % 2 ? 0.11 : 0.15);
      } else if (st.accPat === 'roll') {
        const r = atOrAbove(ch.root, 48);
        const t3 = ch.pcs[1], f5 = ch.fifth;
        const up = [r, atOrAbove(f5, r), r + 12, atOrAbove(t3, r + 12), atOrAbove(f5, r + 12)];
        const run = Math.round(bpb / sub) % 4 === 0 ? [...up, up[3], up[2], up[1]] : [...up, up[3]];
        const step = sub;
        for (let e = 0; e * step < ch.len - 1e-6; e++) {
          if (variant === 0 && e % 2 === 1 && bpb !== 6) continue;
          note('acc', ai, run[e % run.length], ch.t + e * step, step * 2, e === 0 ? 0.2 : 0.14);
        }
      }
    });

    // percussion
    const full = variant >= 1;
    for (let bar = 0; bar < P.bars; bar++) {
      const t0 = bar * bpb;
      const lastOfFour = bar % 4 === 3;
      for (let e = 0; e * sub < bpb; e++) {
        const b = e * sub, t = t0 + b;
        const onBeat = Number.isInteger(b) && (bpb !== 6 || b % 3 === 0);
        switch (st.perc) {
          case 'sleigh':
            hit('sleigh', t, onBeat ? 0.38 : 0.22, 'jingle');
            if (bpb === 3) {
              if (b === 0) hit('kick', t, 0.42);
              if (full && (b === 1 || b === 2)) hit('brush', t, 0.22);
            } else {
              if (b === 0 || b === 2) hit('kick', t, 0.42);
              if (full && (b === 1 || b === 3)) hit('brush', t, 0.32);
            }
            if (variant === 2 && Number.isInteger(b)) hit(b % 2 ? 'clipLo' : 'clipHi', t, 0.16);
            break;
          case 'tracker':
            if (bpb === 3) {
              if (b === 0) hit('kick', t, 0.45);
              if (full && b === 2) hit('snare', t, 0.25);
            } else {
              if (b === 0 || b === 2 || (bar % 2 === 1 && b === 2.5)) hit('kick', t, b === 2.5 ? 0.3 : 0.45);
              if (full && (b === 1 || b === 3) && !(lastOfFour && b === 3)) hit('snare', t, 0.3);
            }
            hit('hat', t, onBeat ? 0.16 : 0.1);
            break;
          case 'bells':
            if (b === 0) hit('kick', t, full ? 0.35 : 0.25);
            if (onBeat && b > 0) hit('shaker', t, full ? 0.14 : 0.08);
            if (full && b === 0 && bar % 4 === 0) hit('triangle', t, 0.12);
            if (variant === 2 && b === 0 && bar % 2 === 0) hit('sleigh', t, 0.22, 'jingle');
            break;
          case 'shimmer':
            if (full && b === 0 && bar % 4 === 0) hit('sleigh', t, 0.12, 'jingle');
            if (b === 0 && bar % 8 === 0) hit('triangle', t, 0.08);
            break;
          case 'hymn':
            if (full && b === 0 && bar % 4 === 0) hit('timp', t, 0.3);
            if (variant === 2 && onBeat && (b === 1 || b === 3)) hit('brush', t, 0.14);
            break;
          case 'march':
            if (b === 0 || (bpb === 4 && b === 2)) hit('kick', t, 0.4);
            if (full && onBeat && b > 0) hit('snare', t, b === 1 || b === 3 ? 0.22 : 0.12);
            if (variant === 2 && Number.isInteger(b)) hit(b % 2 ? 'clipLo' : 'clipHi', t, 0.14);
            if (full && b === 0 && bar % 4 === 0) hit('triangle', t, 0.1);
            break;
          case 'folk':
            if (b === 0 || (bpb === 4 && b === 2)) hit('kick', t, 0.42);
            if (onBeat && b > 0 && (bpb === 3 || b % 2 === 1)) hit('tamb', t, full ? 0.3 : 0.18, 'jingle');
            if (variant === 2 && !onBeat) hit('shaker', t, 0.08);
            break;
          case 'nocturne':
            if (full && b === 0 && bar % 4 === 0) hit('triangle', t, 0.07);
            break;
        }
      }
      // little snare run into every fourth bar
      if (full && lastOfFour && (st.perc === 'tracker' || st.perc === 'march') && bpb === 4) {
        [3, 3.25, 3.5, 3.75].forEach((t, i) => hit('snare', t0 + t, 0.14 + i * 0.05));
      }
    }
    // church bells ring in the phrases of hymns and Christmas Eve
    if ((st.perc === 'hymn' || st.perc === 'nocturne') && variant >= 1) {
      for (const ch of P.chords) if (ch.t === ch.bar * bpb && ch.bar % 4 === 0) note('bell', 'bells', atOrAbove(ch.root, 60), ch.t, 2, 0.22);
    }
    // a twinkle on the last bar, leading back into the tune
    if (variant >= 1) {
      const last = P.chords[P.chords.length - 1];
      const tones = voicings(last, 76, 96)[0] || [];
      const run = [...tones, ...tones.map(m => m + 12)].slice(0, 6);
      const start = P.length - Math.min(bpb, 1.5);
      run.forEach((m, i) => note('fill', 'celesta', m, start + i * 0.25, 0.25, 0.14));
    }
    ev.sort((a, b) => a.t - b.t);
    return ev;
  });

  // a one bar intro: a rising sparkle over the first chord
  const first = P.chords[0];
  const intro = [];
  if (first) {
    const tones = voicings(first, 72, 90)[0] || [];
    const run = [...tones, ...tones.map(m => m + 12)];
    const step = bpb / run.length;
    run.forEach((m, i) => intro.push({ k: 'note', tr: 'fill', i: 'celesta', m, t: i * step, d: step, v: 0.12 + i * 0.015 }));
    for (const m of closest(voicings(first, 52, 72), null)) intro.push({ k: 'note', tr: 'pad', i: st.pad, m, t: 0, d: bpb, v: 0.1 });
    intro.push({ k: 'perc', tr: 'jingle', i: 'sleigh', t: 0, v: 0.18 });
  }

  // which samples to warm up
  const samples = new Map();
  for (const ev of [...passes.flat(), ...intro]) if (ev.k === 'note') samples.set(ev.i + ':' + rootFor(ev.m), [ev.i, ev.m]);
  return { passes, intro, introLen: first ? bpb : 0, length: P.length, bpb, style: st, samples: [...samples.values()] };
}

/** Pass order: light, full, tune on another instrument, full, other... */
export const passVariant = n => (n === 0 ? 0 : n % 2 ? 1 : 2);

export function playEvent(mx, ev, when, spb, dests) {
  const d = dests ? dests[ev.tr] : null;
  if (ev.k === 'perc') playPerc(mx, ev.i, when, ev.v, ev.tr, d);
  else playNote(mx, ev.tr, ev.i, ev.m, when, ev.d * spb, ev.v * (0.94 + rnd() * 0.1), d);
}
