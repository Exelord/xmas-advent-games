// Life for the avatars: every face on the site blinks, wiggles its ears,
// looks around, waves, and now and then plays with whoever stands next to it
// (a wave back, a high-five, a snowball, a hop together). Calm and sparse, a
// silent-night pace.
//
// Battery: nothing loops. One gentle timer picks a face that is on screen and
// plays a short one-shot Web Animation on transform/opacity, then everything
// is still again. Faces off screen (IntersectionObserver), a hidden tab and
// prefers-reduced-motion get no animation at all.

import { isCalm, onCalm, isCovered } from './calm.js';

const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const ok = typeof document !== 'undefined' && typeof IntersectionObserver === 'function' && !!Element.prototype.animate && !calm;

const all = new Set();       // every living face we know about
const seen = new Set();      // the ones on screen now
const busyUntil = new WeakMap();
let io = null, timer = 0, blinkTimer = 0, lastInput = Date.now(), sweeps = 0;

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = list => list[Math.floor(Math.random() * list.length)];
const now = () => performance.now();
const EASE = 'cubic-bezier(.45,0,.35,1)';

/** Let an avatar element (one holding an .av-svg) come alive. kind 'gift':
 *  a present (or a tree with .tree-gift presents) that hops and glints now and then. */
export function bringToLife(el, kind = 'face') {
  if (!ok || !el) return el;
  if (!io) start();
  el.dataset.life = kind;
  all.add(el);
  io.observe(el);
  return el;
}

function start() {
  io = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (e.isIntersecting) { seen.add(e.target); greet(e.target); } else seen.delete(e.target);
    }
    wake();
  });
  document.addEventListener('visibilitychange', () => (document.hidden ? sleep() : wake()));
  // waking from calm: everyone back on the quick pace at once
  onCalm(c => { if (!c) for (const el of all) dueAt.delete(el); });
  for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(ev, () => { lastInput = Date.now(); }, { passive: true, capture: true });
  // tap a face: it giggles (a little squish)
  addEventListener('pointerdown', ev => {
    const a = ev.target?.closest?.('[data-life="face"]');
    if (a && free(a)) squish(a);
  }, { passive: true });
}

/** The first time a face comes into view it says hello (a few per page, staggered),
 *  so the faces are clearly alive the moment you look. */
const greeted = new WeakSet();
let greetings = 0, greetAt = 0;
function greet(el) {
  if (greeted.has(el) || el.dataset.life !== 'face' || greetings >= 10 || document.hidden) return;
  greeted.add(el);
  greetings++;
  greetAt = Math.max(greetAt, now()) + rnd(350, 700);
  const delay = greetAt - now() + 300;
  hold(el, delay + 1900);
  setTimeout(() => {
    if (!el.isConnected || !seen.has(el)) return;
    if (el.closest('.ft-face:not(.on), .tt-faces, .crowd-member.dim')) blink(el, true);
    else if (Math.random() < 0.65) wave(el, Math.random() < 0.5 ? 1 : -1);
    else hop(el);
  }, delay);
}

function sleep() { clearTimeout(timer); clearTimeout(blinkTimer); timer = blinkTimer = 0; }
function wake() {
  if (document.hidden || !seen.size) return sleep();
  if (!timer) timer = setTimeout(act, 300);
  if (!blinkTimer) blinkTimer = setTimeout(blinkSome, rnd(600, 1600));
}

/** Faces on screen right now; forget the ones that left the page. */
function alive() {
  if (++sweeps % 20 === 0) for (const el of all) if (!el.isConnected) { all.delete(el); seen.delete(el); io.unobserve(el); }
  const out = [];
  // a card or show on top: the faces under it rest (each move redraws the
  // screen, and nobody sees them behind the card); the card's own faces play
  const cards = isCovered() ? document.querySelectorAll('body > .overlay, body > .jy') : [];
  const top = cards[cards.length - 1];
  for (const el of seen) {
    if (top && !top.contains(el)) continue;
    if (!el.isConnected) { seen.delete(el); all.delete(el); io.unobserve(el); continue; }
    if (el.dataset.life === 'face' && el.offsetWidth < 14) continue;
    out.push(el);
  }
  return out;
}

const free = el => (busyUntil.get(el) || 0) < now();
const hold = (el, ms) => busyUntil.set(el, now() + ms);
const part = (el, cls) => el.querySelector('.' + cls);
const parts = (el, cls) => [...el.querySelectorAll('.' + cls)];
/** the character inside the frame (body + head + mittens); the round frame never moves */
const svg = el => [...el.querySelectorAll('.av-char-b, .av-char')];
/** sleeping faces (grey on the family tree, offline relatives) only doze */
const dozy = el => !!el.closest('.ft-face:not(.on), .tt-faces, .crowd-member.dim');

function run(node, frames, ms, delay = 0) {
  if (Array.isArray(node)) { node.forEach(n => run(n, frames, ms, delay)); return null; }
  if (!node) return null;
  return node.animate(frames, { duration: ms, delay, easing: EASE });
}

// ------------------------------------------------------------------ blinking

const isFace = el => el.dataset.life === 'face';

function blinkSome() {
  blinkTimer = 0;
  const faces = alive().filter(isFace);
  if (!faces.length) return;
  // a couple of faces blink per beat, so a crowd never blinks in step
  const n = Math.min(faces.length, 1 + (faces.length > 6 ? 1 : 0));
  for (let i = 0; i < n; i++) {
    const el = pick(faces);
    if (free(el)) blink(el, Math.random() < 0.2);
  }
  blinkTimer = setTimeout(blinkSome, rnd(1200, 3000) * (isCalm() ? 2 : 1) / Math.min(1.5, Math.sqrt(Math.max(1, faces.length / 3))));
}

function blink(el, twice = false, delay = 0) {
  const eyes = part(el, 'av-eyes.can-blink');
  if (!eyes) return;
  const f = twice
    ? [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.1)', offset: .2 }, { transform: 'scaleY(1)', offset: .4 }, { transform: 'scaleY(.1)', offset: .6 }, { transform: 'scaleY(1)' }]
    : [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.1)', offset: .45 }, { transform: 'scaleY(1)' }];
  eyes.animate(f, { duration: twice ? 420 : 200, delay, easing: 'ease-in-out' });
}

// ------------------------------------------------------------------ solo moves

/** Eyes slide to one side and back; dx in viewBox units (+ = right). */
function look(el, dx, ms = 1600, delay = 0) {
  run(part(el, 'av-look'), [
    { transform: 'translate(0,0)' }, { transform: `translate(${dx}px,0)`, offset: .18 },
    { transform: `translate(${dx}px,0)`, offset: .82 }, { transform: 'translate(0,0)' }], ms, delay);
}

function tilt(el, deg, ms = 1500, delay = 0) {
  run(part(el, 'av-head'), [
    { transform: 'rotate(0)' }, { transform: `rotate(${deg}deg)`, offset: .25 },
    { transform: `rotate(${deg}deg)`, offset: .75 }, { transform: 'rotate(0)' }], ms, delay);
}

function lookAround(el) {
  const d = Math.random() < 0.5 ? -1 : 1;
  run(part(el, 'av-look'), [
    { transform: 'translate(0,0)' }, { transform: `translate(${d * 3}px,0)`, offset: .2 },
    { transform: `translate(${d * 3}px,0)`, offset: .45 }, { transform: `translate(${-d * 3}px,0)`, offset: .6 },
    { transform: `translate(${-d * 3}px,0)`, offset: .85 }, { transform: 'translate(0,0)' }], 2400);
  tilt(el, d * 4, 2400);
  hold(el, 2500);
}

function wiggleEars(el) {
  const ears = parts(el, 'av-ears');
  if (!ears.length) return nod(el);
  for (const e of ears) run(e, [
    { transform: 'rotate(0)' }, { transform: 'rotate(-5deg)', offset: .15 }, { transform: 'rotate(5deg)', offset: .3 },
    { transform: 'rotate(-4deg)', offset: .45 }, { transform: 'rotate(3deg)', offset: .6 }, { transform: 'rotate(0)' }], 1000);
  blink(el, false, 600);
  hold(el, 1100);
}

function nod(el) {
  run(part(el, 'av-head'), [
    { transform: 'translateY(0)' }, { transform: 'translateY(3px) rotate(2deg)', offset: .3 },
    { transform: 'translateY(0)', offset: .55 }, { transform: 'translateY(2px) rotate(-1deg)', offset: .75 }, { transform: 'translateY(0)' }], 1300);
  hold(el, 1400);
}

function hop(el, delay = 0, high = 7) {
  run(svg(el), [
    { transform: 'translateY(0) scale(1,1)' },
    { transform: 'translateY(0) scale(1.06,.92)', offset: .15 },
    { transform: `translateY(-${high}px) scale(.96,1.05)`, offset: .45 },
    { transform: 'translateY(0) scale(1.05,.94)', offset: .78 },
    { transform: 'translateY(0) scale(1,1)' }], 760, delay);
  hold(el, 800 + delay);
}

function squish(el) {
  run(svg(el), [
    { transform: 'scale(1,1)' }, { transform: 'scale(1.1,.88)', offset: .3 },
    { transform: 'scale(.95,1.06)', offset: .6 }, { transform: 'scale(1,1)' }], 520);
  blink(el, true, 80);
  hold(el, 600);
}

/** A mitten pops up on one side (+1 right, -1 left) and waves. */
function wave(el, side = 1, delay = 0, ms = 1700) {
  const hand = part(el, 'av-hand.' + (side > 0 ? 'r' : 'l'));
  if (!hand) return;
  const r = d => `rotate(${side * d}deg)`;
  run(hand, [
    { opacity: 0, transform: `translate(0,14px) ${r(0)}` },
    { opacity: 1, transform: `translate(0,-16px) ${r(-6)}`, offset: .14 },
    { opacity: 1, transform: `translate(0,-16px) ${r(16)}`, offset: .28 },
    { opacity: 1, transform: `translate(0,-16px) ${r(-8)}`, offset: .42 },
    { opacity: 1, transform: `translate(0,-16px) ${r(16)}`, offset: .56 },
    { opacity: 1, transform: `translate(0,-16px) ${r(-4)}`, offset: .72 },
    { opacity: 0, transform: `translate(0,14px) ${r(0)}` }], ms, delay);
  tilt(el, side * 5, ms, delay);
  run(part(el, 'av-mouth'), [{ transform: 'scale(1)' }, { transform: 'scale(1.15,1.3)', offset: .3 }, { transform: 'scale(1.15,1.3)', offset: .7 }, { transform: 'scale(1)' }], ms, delay);
  hold(el, ms + delay + 100);
}

function yawn(el) {
  run(part(el, 'av-mouth'), [
    { transform: 'scale(1,1)' }, { transform: 'scale(1.3,2.4)', offset: .35 },
    { transform: 'scale(1.3,2.4)', offset: .6 }, { transform: 'scale(1,1)' }], 2200);
  run(part(el, 'av-eyes'), [
    { transform: 'scaleY(1)' }, { transform: 'scaleY(.15)', offset: .3 },
    { transform: 'scaleY(.15)', offset: .7 }, { transform: 'scaleY(1)' }], 2200);
  run(part(el, 'av-head'), [
    { transform: 'rotate(0) translateY(0)' }, { transform: 'rotate(-4deg) translateY(-2px)', offset: .35 },
    { transform: 'rotate(-4deg) translateY(-2px)', offset: .6 }, { transform: 'rotate(0) translateY(0)' }], 2200);
  hold(el, 2400);
}

function doze(el) {
  // a sleepy head sinks, then blinks awake
  run(part(el, 'av-head'), [
    { transform: 'rotate(0) translateY(0)' }, { transform: 'rotate(6deg) translateY(3px)', offset: .5 },
    { transform: 'rotate(6deg) translateY(3px)', offset: .8 }, { transform: 'rotate(0) translateY(0)' }], 2600);
  run(part(el, 'av-eyes'), [
    { transform: 'scaleY(1)' }, { transform: 'scaleY(.12)', offset: .35 },
    { transform: 'scaleY(.12)', offset: .85 }, { transform: 'scaleY(1)' }], 2600);
  hold(el, 2800);
}

function shiver(el) {
  run(svg(el), [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => ({ transform: `translateX(${i === 0 || i === 8 ? 0 : (i % 2 ? 2 : -2)}px)` })), 700);
  blink(el, true, 700);
  hold(el, 1200);
}

// ------------------------------------------------------------------ more little moves

function wink(el) {
  run(part(el, 'av-eye.r'), [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.08)', offset: .25 }, { transform: 'scaleY(.08)', offset: .65 }, { transform: 'scaleY(1)' }], 700);
  smile(el, 700);
  tilt(el, 6, 800);
  hold(el, 900);
}

function smile(el, ms = 1400) {
  run(part(el, 'av-mouth'), [{ transform: 'scale(1,1)' }, { transform: 'scale(1.25,1.35)', offset: .25 }, { transform: 'scale(1.25,1.35)', offset: .75 }, { transform: 'scale(1,1)' }], ms);
  hold(el, ms + 100);
}

function giggle(el) {
  run(svg(el), [0, 1, 2, 3, 4, 5, 6].map(i => ({ transform: `translateY(${i % 2 ? -2 : 0}px) rotate(${i === 0 || i === 6 ? 0 : (i % 2 ? 2 : -2)}deg)` })), 900);
  run(part(el, 'av-eyes'), [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.35)', offset: .2 }, { transform: 'scaleY(.35)', offset: .8 }, { transform: 'scaleY(1)' }], 900);
  smile(el, 900);
  hold(el, 1000);
}

function lookUp(el) {
  run(part(el, 'av-look'), [{ transform: 'translate(0,0)' }, { transform: 'translate(1px,-3px)', offset: .2 }, { transform: 'translate(-1px,-3px)', offset: .8 }, { transform: 'translate(0,0)' }], 1800);
  run(part(el, 'av-head'), [{ transform: 'rotate(0)' }, { transform: 'rotate(-3deg) translateY(-1px)', offset: .25 }, { transform: 'rotate(-3deg) translateY(-1px)', offset: .75 }, { transform: 'rotate(0)' }], 1800);
  hold(el, 1900);
}

function sway(el, deg = 6, ms = 1600, times = 2) {
  const f = [{ transform: 'rotate(0)' }];
  for (let i = 1; i <= times * 2; i++) f.push({ transform: `rotate(${i % 2 ? -deg : deg}deg)`, offset: i / (times * 2 + 1) });
  f.push({ transform: 'rotate(0)' });
  run(svg(el), f, ms);
  hold(el, ms + 100);
}

function noseWiggle(el, scale = 1.3, ms = 900) {
  run(part(el, 'av-nose'), [{ transform: 'scale(1) rotate(0)' }, { transform: `scale(${scale}) rotate(-8deg)`, offset: .2 }, { transform: 'scale(1) rotate(6deg)', offset: .4 },
    { transform: `scale(${scale}) rotate(-6deg)`, offset: .6 }, { transform: 'scale(1) rotate(0)' }], ms);
  hold(el, ms + 100);
}

function chew(el, times = 4, ms = 1300) {
  const f = [{ transform: 'scale(1,1)' }];
  for (let i = 1; i <= times * 2; i++) f.push({ transform: i % 2 ? 'scale(1.1,1.6)' : 'scale(1,.8)', offset: i / (times * 2 + 1) });
  f.push({ transform: 'scale(1,1)' });
  run(part(el, 'av-mouth'), f, ms);
  hold(el, ms + 100);
}

/** something only this kind of character does */
const SPECIAL = {
  '🦌': el => { // Rudolph's nose glows bright, antlers give a shake
    run(part(el, 'av-nose'), [{ transform: 'scale(1)' }, { transform: 'scale(1.6)', offset: .2 }, { transform: 'scale(1.2)', offset: .4 }, { transform: 'scale(1.6)', offset: .6 }, { transform: 'scale(1)' }], 1400);
    wiggleEars(el); hold(el, 1500);
  },
  '🐧': el => { sway(el, 9, 1500, 3); wave(el, 1, 0, 900); wave(el, -1, 0, 900); }, // waddle and flap
  '🐸': el => { // ribbit: eyes pop up, mouth goes wide twice
    run(part(el, 'av-head'), [{ transform: 'translateY(0)' }, { transform: 'translateY(-3px)', offset: .2 }, { transform: 'translateY(0)', offset: .4 }, { transform: 'translateY(-3px)', offset: .6 }, { transform: 'translateY(0)' }], 1000);
    run(part(el, 'av-mouth'), [{ transform: 'scale(1)' }, { transform: 'scale(1.6,1.2)', offset: .2 }, { transform: 'scale(1)', offset: .4 }, { transform: 'scale(1.6,1.2)', offset: .6 }, { transform: 'scale(1)' }], 1000);
    hold(el, 1100);
  },
  '🐼': el => chew(el, 5, 1500), // munching bamboo
  '🐭': el => { noseWiggle(el, 1.25, 700); setTimeout(() => noseWiggle(el, 1.25, 700), 750); hold(el, 1500); }, // whisker twitch
  '🐰': el => { noseWiggle(el, 1.2, 600); wiggleEars(el); },
  '🐱': el => { noseWiggle(el, 1.15, 700); giggle(el); },
  '🐯': el => { smile(el, 1600); noseWiggle(el, 1.2, 800); },
  '🐨': el => { // ear flop
    for (const e of parts(el, 'av-ears')) run(e, [{ transform: 'scale(1) rotate(0)' }, { transform: 'scale(1.12,.9) rotate(6deg)', offset: .3 }, { transform: 'scale(.95,1.08) rotate(-6deg)', offset: .6 }, { transform: 'scale(1) rotate(0)' }], 1200);
    noseWiggle(el, 1.1, 1000); hold(el, 1300);
  },
  '🦊': el => { wink(el); },
  '⛄': el => { noseWiggle(el, 1.15, 1000); shiver(el); }, // cold carrot nose
  '🍪': el => { sway(el, 7, 1400, 3); smile(el, 1400); }, // gingerbread jig
  '🦉': el => { // head swivel
    run(part(el, 'av-head'), [{ transform: 'rotate(0)' }, { transform: 'rotate(-14deg)', offset: .3 }, { transform: 'rotate(14deg)', offset: .65 }, { transform: 'rotate(0)' }], 1600);
    lookAround(el);
  },
  '🐶': el => { chew(el, 6, 1100); wiggleEars(el); }, // happy panting
  '🐷': el => noseWiggle(el, 1.3, 1100), // snout wiggle
  '🐵': el => { wiggleEars(el); giggle(el); },
  '🐻‍❄️': el => { noseWiggle(el, 1.2, 800); lookUp(el); }, // sniff the snowy air
  '🧝': el => { wiggleEars(el); },
  '🧑': el => { // tips the hat
    run(part(el, 'av-hat'), [{ transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(-5px) rotate(-10deg)', offset: .35 }, { transform: 'translateY(-5px) rotate(-10deg)', offset: .6 }, { transform: 'translateY(0) rotate(0)' }], 1200);
    smile(el, 1200);
  },
};
const kindOfEl = el => el.querySelector('.av-svg')?.dataset.kind;

// ------------------------------------------------------------------ together

/** The nearest face on screen standing beside `el` (same row, close by). */
function neighbour(el, faces) {
  const a = el.getBoundingClientRect();
  const ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  let best = null, bestD = Infinity;
  for (const o of faces) {
    if (o === el || !free(o)) continue;
    const b = o.getBoundingClientRect();
    const dx = b.left + b.width / 2 - ax, dy = b.top + b.height / 2 - ay;
    const size = Math.max(a.width, b.width);
    if (Math.abs(dy) > size * 0.9 || Math.abs(dx) < size * 0.4 || Math.abs(dx) > size * 3.2) continue;
    const d = Math.hypot(dx, dy * 2);
    if (d < bestD) { bestD = d; best = { el: o, dx, dy, gap: Math.abs(dx) / size }; }
  }
  return best;
}

function waveHello(a, b, side) {
  look(a, side * 3, 1900);
  wave(a, side, 0);
  look(b, -side * 3, 1900, 600);
  wave(b, -side, 650);
}

function lookAtEachOther(a, b, side) {
  look(a, side * 3.2, 2000);
  tilt(a, side * 6, 2000);
  look(b, -side * 3.2, 1900, 250);
  tilt(b, -side * 6, 1900, 250);
  blink(a, false, 1100);
  blink(b, true, 1300);
  hold(a, 2100); hold(b, 2300);
}

function highFive(a, b, side, gap) {
  const lean = Math.min(8, gap * 5);
  const go = (el, s, delay) => {
    run(svg(el), [
      { transform: 'translateX(0) rotate(0)' },
      { transform: `translateX(${s * lean}px) rotate(${s * 6}deg)`, offset: .45 },
      { transform: `translateX(${s * lean}px) rotate(${s * 6}deg)`, offset: .6 },
      { transform: 'translateX(0) rotate(0)' }], 1300, delay);
    const hand = part(el, 'av-hand.' + (s > 0 ? 'r' : 'l'));
    run(hand, [
      { opacity: 0, transform: 'translate(0,14px) rotate(0)' },
      { opacity: 1, transform: `translate(${s * 9}px,-20px) rotate(${s * 30}deg)`, offset: .4 },
      { opacity: 1, transform: `translate(${s * 9}px,-20px) rotate(${s * 30}deg)`, offset: .62 },
      { opacity: 0, transform: 'translate(0,14px) rotate(0)' }], 1300, delay);
    look(el, s * 3, 1300, delay);
    hold(el, 1500 + delay);
  };
  go(a, side, 0);
  go(b, -side, 60);
  // a tiny gold star where the mittens meet
  setTimeout(() => {
    const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    if (!ra.width || !rb.width) return;
    const x = (ra.left + ra.right + rb.left + rb.right) / 4, y = Math.min(ra.top, rb.top) + ra.height * 0.4;
    pop('av-star', x, y, Math.max(10, ra.width * 0.32));
  }, 560);
  blink(a, true, 700); blink(b, true, 760);
}

function hopTogether(a, b) {
  hop(a, 0);
  hop(b, 220);
  setTimeout(() => { if (Math.random() < 0.5) { hop(a, 0, 5); hop(b, 200, 5); } }, 1100);
  hold(a, 2200); hold(b, 2400);
}

function snowball(a, b, side, again = true) {
  const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
  if (!ra.width || !rb.width) return;
  // wind up, throw
  run(svg(a), [
    { transform: 'rotate(0)' }, { transform: `rotate(${-side * 7}deg)`, offset: .4 },
    { transform: `rotate(${side * 6}deg)`, offset: .6 }, { transform: 'rotate(0)' }], 900);
  run(part(a, 'av-hand.' + (side > 0 ? 'r' : 'l')), [
    { opacity: 0, transform: 'translate(0,14px) rotate(0)' },
    { opacity: 1, transform: `translate(0,-6px) rotate(${-side * 30}deg)`, offset: .4 },
    { opacity: 1, transform: `translate(0,-10px) rotate(${side * 30}deg)`, offset: .62 },
    { opacity: 0, transform: 'translate(0,14px) rotate(0)' }], 900);
  look(a, side * 3, 1700);
  hold(a, 1800); hold(b, 2000);
  setTimeout(() => {
    const s = Math.max(6, ra.width * 0.17);
    const x0 = side > 0 ? ra.right - ra.width * 0.15 : ra.left + ra.width * 0.15, y0 = ra.top + ra.height * 0.55;
    const x1 = rb.left + rb.width / 2, y1 = rb.top + rb.height * 0.45;
    const ball = document.createElement('i');
    ball.className = 'av-snowball';
    Object.assign(ball.style, { width: s + 'px', height: s + 'px', left: x0 - s / 2 + 'px', top: y0 - s / 2 + 'px' });
    fxLayer().append(ball);
    const arc = Math.max(18, Math.abs(x1 - x0) * 0.35);
    const frames = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      frames.push({ transform: `translate(${(x1 - x0) * t}px, ${(y1 - y0) * t - arc * 4 * t * (1 - t)}px) rotate(${t * 300}deg)` });
    }
    const anim = ball.animate(frames, { duration: 620, easing: 'linear' });
    anim.onfinish = () => {
      ball.animate([{ transform: `translate(${x1 - x0}px,${y1 - y0}px) scale(1)`, opacity: 1 }, { transform: `translate(${x1 - x0}px,${y1 - y0}px) scale(2.2)`, opacity: 0 }], { duration: 260, easing: 'ease-out' }).onfinish = () => ball.remove();
      // poof! the friend gets a cold nose, and sometimes throws one back
      run(svg(b), [
        { transform: 'translateX(0) scale(1,1)' }, { transform: `translateX(${side * 4}px) scale(1.06,.92)`, offset: .25 },
        { transform: `translateX(${-side * 2}px) scale(.97,1.04)`, offset: .6 }, { transform: 'translateX(0) scale(1,1)' }], 600);
      blink(b, true, 60);
      if (again && Math.random() < 0.25) setTimeout(() => { if (b.isConnected && a.isConnected) snowball(b, a, -side, false); }, 900);
    };
  }, 430);
}

/** one fixed, contained layer for snowballs and stars, so they never restyle the page */
let layer = null;
function fxLayer() {
  if (!layer || !layer.isConnected) {
    layer = document.createElement('div');
    layer.className = 'av-fx';
    document.body.append(layer);
  }
  return layer;
}

function pop(cls, x, y, s) {
  const el = document.createElement('i');
  el.className = cls;
  Object.assign(el.style, { width: s + 'px', height: s + 'px', left: x - s / 2 + 'px', top: y - s / 2 + 'px' });
  fxLayer().append(el);
  el.animate([
    { transform: 'scale(0) rotate(0)', opacity: 1 }, { transform: 'scale(1.2) rotate(40deg)', opacity: 1, offset: .4 },
    { transform: 'scale(.6) rotate(80deg) translateY(-30%)', opacity: 0 }], { duration: 700, easing: 'ease-out' }).onfinish = () => el.remove();
}

// ------------------------------------------------------------------ the beat

/** Each face keeps its own clock: about every 3 seconds it does something,
 *  every face at its own moment, so the crowd never moves in step. One shared
 *  timer looks who is due. */
const dueAt = new WeakMap();
const due = el => {
  if (!dueAt.has(el)) dueAt.set(el, now() + rnd(150, 3000));
  return dueAt.get(el) <= now();
};
// calm (nobody touched the page for a while, see calm.js): about every 9 s
// instead, to save the battery; the first touch brings the 3 s pace back
const later = (el, a = 2500, b = 3500) => dueAt.set(el, now() + rnd(a, b) * (isCalm() ? 3 : 1));

function act() {
  timer = 0;
  const faces = alive();
  if (!faces.length || document.hidden) return;
  let ready = faces.filter(free);
  let budget = isCalm() ? 1 : 3;    // at most a few starts per beat, so it stays a gentle ripple
  for (const el of ready.filter(due).sort(() => Math.random() - 0.5)) {
    if (!budget || !free(el)) continue;
    budget--;
    if (!isFace(el)) { giftMove(el); later(el, 2600, 4200); continue; }
    const partner = doSomething(el, ready);
    later(el);
    if (partner) later(partner);
    ready = ready.filter(free);
  }
  timer = setTimeout(act, isCalm() ? rnd(900, 1300) : rnd(300, 450));
}

/** One move for this face; returns the friend it played with, if any. */
function doSomething(el, ready) {
  const idle = Date.now() - lastInput > 25000;
  if (dozy(el)) { (Math.random() < 0.5 ? doze : yawn)(el); return null; }
  const n = Math.random() < 0.45 ? neighbour(el, ready.filter(isFace)) : null;
  if (n) {
    const side = n.dx > 0 ? 1 : -1;
    const r = Math.random();
    if (dozy(n.el)) lookAtEachOther(el, n.el, side);
    else if (r < 0.3) waveHello(el, n.el, side);
    else if (r < 0.55) lookAtEachOther(el, n.el, side);
    else if (r < 0.8 && n.gap < 1.8) highFive(el, n.el, side, n.gap);
    else hopTogether(el, n.el);
    return n.el;
  }
  const special = SPECIAL[kindOfEl(el)];
  if (idle && Math.random() < 0.2) { yawn(el); return null; }
  if (special && Math.random() < 0.35) { special(el); return null; }
  pick([
    () => wiggleEars(el), lookAround, lookAround, () => wave(el, Math.random() < 0.5 ? 1 : -1), () => wave(el, Math.random() < 0.5 ? 1 : -1),
    () => hop(el), nod, yawn, shiver, wink, wink, smile, giggle, giggle, lookUp, () => sway(el, 5, 1400, 1),
  ])(el);
  return null;
}

// ------------------------------------------------------------------ presents

function giftMove(host) {
  const list = host.matches('.gift-slot') ? [host.firstElementChild] : [...host.querySelectorAll('.tree-gift')];
  const g = pick(list.filter(Boolean));
  hold(host, 1600);
  if (!g) return;
  const r = Math.random();
  const frames = r < 0.5
    ? [{ transform: 'translateY(0) scale(1,1)' }, { transform: 'translateY(0) scale(1.08,.9)', offset: .15 },
      { transform: 'translateY(-16%) scale(.95,1.06)', offset: .42 }, { transform: 'translateY(0) scale(1.06,.94)', offset: .7 }, { transform: 'translateY(0) scale(1,1)' }]
    : [{ transform: 'rotate(0)' }, { transform: 'rotate(-6deg)', offset: .2 }, { transform: 'rotate(5deg)', offset: .4 },
      { transform: 'rotate(-3deg)', offset: .6 }, { transform: 'rotate(2deg)', offset: .8 }, { transform: 'rotate(0)' }];
  g.animate(frames, { duration: 900, easing: EASE });
  // a glint on its bow
  setTimeout(() => {
    const b = g.getBoundingClientRect();
    if (b.width) pop('av-star', b.left + b.width * rnd(.3, .8), b.top + b.height * .1, Math.max(7, Math.min(16, b.width * .4)));
  }, 380);
}

/** for /dev.html and tests: play one move by name on avatar elements */
export const moves = { wink, smile, giggle, lookUp, sway, noseWiggle, chew, SPECIAL, blink, lookAround, wiggleEars, nod, hop, squish, wave, yawn, doze, shiver, waveHello, lookAtEachOther, highFive, hopTogether, snowball, giftMove };
