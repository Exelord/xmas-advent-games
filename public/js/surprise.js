// Filip's little surprises on the snowy trail.
//
// Every day Filip (Pip) hides one small surprise somewhere along the part of
// the trail the family has already walked: a snowman peeking out of a drift,
// bunny ears in the snow, a fallen star, a lost mitten... Tap it and it comes
// out to say hello, with a short note from Filip. Each day brings another one,
// so the little ones want to come back and look.
//
// Rules: it never covers a door, a story page, a pawn, the friends or the
// little scenes by the path (placeSurprise() checks), it only sits on the
// walked trail (never next to a door that is still closed), and it only moves
// while on screen. With reduced motion it simply stands still.

import { h, sparkle } from './fx.js';
import { artURL } from './art.js';
import { sfx } from './audio.js';
import { t } from './i18n.js';
import * as store from './store.js';

// The surprises. `who` is the drawing that hides; `cover` is what it hides
// behind (a drift of snow or a pine); `sound` is played when it is found.
const KINDS = {
  snowman: { who: 'snowman', cover: 'drift', sound: () => sfx.pop() },
  bunny: { who: 'bunny', cover: 'drift', sound: () => sfx.giggle() },
  star: { who: 'star', cover: 'drift', sound: () => sfx.bonus() },
  fox: { who: 'fox', cover: 'pine', sound: () => { sfx.whoosh(); sfx.pop(); } },
  mitten: { who: 'mitten', cover: 'none', sound: () => sfx.giggle() },
  bell: { who: 'bell', cover: 'none', sound: () => sfx.bell() },
  owl: { who: 'owl', cover: 'pine', sound: () => { sfx.note(0); setTimeout(() => sfx.note(-2), 260); } },
  gift: { who: 'gift', cover: 'drift', sound: () => sfx.win() },
  penguin: { who: 'penguin', cover: 'drift', sound: () => sfx.whoosh() },
  cookie: { who: 'cookie', cover: 'none', sound: () => sfx.munch() },
  bird: { who: 'bird', cover: 'none', sound: () => { sfx.chime(); setTimeout(() => sfx.chime(), 180); setTimeout(() => sfx.chime(), 360); } },
  snowflake: { who: 'snowflake', cover: 'none', sound: () => sfx.chime() },
  santa: { who: 'santa', cover: 'pine', sound: () => { sfx.sleigh(); setTimeout(() => sfx.bell(), 200); } },
};

// one after another so two days in a row are never alike; Christmas Eve is Santa
const ORDER = ['snowman', 'star', 'bunny', 'mitten', 'fox', 'bell', 'gift', 'owl', 'cookie', 'penguin', 'bird', 'snowflake'];
export const kindFor = day => (day >= 24 ? 'santa' : ORDER[(day - 1) % ORDER.length]);

// a small, steady random number per day, so the spot stays put all day
function seeded(seed) {
  let s = (seed * 2654435761) >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x ^= x + Math.imul(x ^ (x >>> 7), 61 | x); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}

const DRIFT = '<svg class="sp-drift" viewBox="0 0 100 36" aria-hidden="true"><ellipse cx="50" cy="25" rx="47" ry="10" fill="#8ea4d6" opacity=".55"/>'
  + '<path d="M4 24 Q8 10 24 12 Q34 2 50 8 Q64 0 76 10 Q94 8 96 24 Q50 32 4 24 Z" fill="#eef3fb"/>'
  + '<path d="M24 13 Q30 9 36 9 M62 6 Q68 5 72 8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>';

const img = (name, cls) => {
  const i = h('img', { class: cls, src: artURL(name), alt: '', draggable: 'false', decoding: 'async' });
  i.setAttribute('aria-hidden', 'true');
  return i;
};

function found() {
  const f = store.getSetting('surprises');
  return Array.isArray(f) ? f : [];
}

let surpriseIO = null;

/** Today's surprise for the trail, or null before the first door. drawTrail()
 *  places it (placeSurprise) once the trail is laid out. */
export function trailSurprise(day) {
  if (!day) return null;
  const kind = kindFor(day), k = KINDS[kind];
  const label = t('surpriseLabel');
  const el = h('button', { class: `surprise s-${kind} cover-${k.cover}` + (found().includes(day) ? ' seen' : ''), type: 'button', 'aria-label': label, title: label },
    k.cover === 'pine' ? img('pine', 'sp-pine') : null,
    // in a drift it hides in a little hole: only the top of it peeks out
    k.cover === 'drift' ? h('span', { class: 'sp-hole' }, h('span', { class: 'sp-who' }, img(k.who, 'sp-art'))) : h('span', { class: 'sp-who' }, img(k.who, 'sp-art')),
    k.cover === 'drift' ? h('span', { class: 'sp-cover', html: DRIFT }) : null,
    k.cover === 'none' ? h('span', { class: 'sp-shadow' }) : null);
  el.dataset.day = day;
  el.addEventListener('click', e => { e.stopPropagation(); reveal(el, day, kind); });
  surpriseIO?.disconnect();
  if ('IntersectionObserver' in window) {
    surpriseIO = new IntersectionObserver(([e]) => el.classList.toggle('on', e.isIntersecting));
    surpriseIO.observe(el);
  } else el.classList.add('on');
  return el;
}

let noteTimer = 0;
function reveal(el, day, kind) {
  const list = found();
  const first = !list.includes(day);
  if (first) store.setSetting('surprises', [...list, day].slice(-40));
  KINDS[kind].sound();
  // play the "found you" animation again on every tap
  el.classList.remove('found');
  void el.offsetWidth;
  el.classList.add('found', 'seen');
  const trail = el.closest('.trail');
  const tb = trail.getBoundingClientRect(), eb = el.getBoundingClientRect();
  const ex = eb.left - tb.left, ey = eb.top - tb.top;
  sparkle(trail, ex + eb.width / 2, ey + eb.height * .4, 10);
  // Filip's little note, on a paper tag above the surprise; it fades by itself
  trail.querySelector('.surprise-note')?.remove();
  const n = found().length;
  const note = h('div', { class: 'surprise-note', role: 'status' },
    img('elf', 'sp-note-elf'),
    h('span', { class: 'sp-note-text' },
      h('b', {}, t('surprise_' + kind)),
      h('small', {}, t('surpriseCount', { n }))));
  trail.append(note);
  const w = note.offsetWidth, tw = trail.clientWidth;
  note.style.left = Math.max(6, Math.min(tw - w - 6, ex + eb.width / 2 - w / 2)) + 'px';
  note.style.top = Math.max(0, ey - note.offsetHeight - 8) + 'px';
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => { note.classList.add('bye'); setTimeout(() => note.remove(), 600); }, 4200);
}

/** Put today's surprise in the snow beside the walked trail, at most a few
 *  stops before today's door, away from the road and from everything else on
 *  it. The spot is picked by the day, so it stays put all day. Called by
 *  drawTrail's paint(). */
export function placeSurprise(trail, box, road) {
  const el = trail.querySelector('.surprise');
  if (!el || !road) return;
  el.classList.remove('placed');
  const day = +el.dataset.day;
  const rnd = seeded(day * 7919 + 13);
  const top = r => r.top - box.top, bottom = r => r.bottom - box.top;
  // the snow the family has already walked past: from the story's start (or
  // a few stops back) down to today's stop, never further down the trail
  const intro = trail.querySelector('.story.intro');
  const stops = [...trail.querySelectorAll('.stop')];
  const hereIdx = stops.findIndex(s => s.classList.contains('here'));
  if (hereIdx < 0) return;
  const from = Math.max(intro ? bottom(intro.getBoundingClientRect()) : 0, hereIdx >= 4 ? top(stops[hereIdx - 4].getBoundingClientRect()) : 0);
  const upto = bottom(stops[hereIdx].getBoundingClientRect());
  const stopTops = stops.slice(0, hereIdx + 1).map(s => top(s.getBoundingClientRect()));
  const W = el.offsetWidth || 80, H = el.offsetHeight || 72;
  // everything the surprise must keep clear of
  const avoid = [...trail.querySelectorAll('.story, .door-spot, .trail-deco, .pawn, .party, .village, .big-tree')]
    .map(e => e.getBoundingClientRect()).filter(r => r.width && r.height)
    .map(r => ({ l: r.left - box.left - 10, r: r.right - box.left + 10, t: r.top - box.top - 10, b: r.bottom - box.top + 10 }));
  // the road near there, sampled once
  const roadPts = [];
  for (let l = 0; l <= road.total; l += 10) { const p = road.point(l); if (p.y > from - 120 && p.y < upto + 120) roadPts.push(p); }
  const clear = (x, y) => {
    const r = { l: x, r: x + W, t: y, b: y + H };
    if (avoid.some(a => a.l < r.r && a.r > r.l && a.t < r.b && a.b > r.t)) return false;
    const cx = x + W / 2, cy = y + H / 2;
    // half the snowy road is ~32px wide; keep the whole surprise off it
    return roadPts.every(p => Math.abs(p.y - cy) > H / 2 + 34 || Math.abs(p.x - cx) > W / 2 + 34);
  };
  const spots = [];
  for (let y = from + 6; y + H <= upto; y += 12) for (let x = 8; x + W <= box.width - 8; x += 12) if (clear(x, y)) spots.push([x, y]);
  if (!spots.length) return;
  const [x, y] = spots[Math.floor(rnd() * spots.length)];
  // it hangs on the stop it stands by, so it moves with the page if a
  // picture or a font arrives a moment later
  let i = 0;
  while (i + 1 < stopTops.length && stopTops[i + 1] <= y + H / 2) i++;
  const stop = stops[i], s = stop.getBoundingClientRect();
  if (el.parentNode !== stop) stop.append(el);
  el.style.left = (x - (s.left - box.left)) + 'px';
  el.style.top = (y - top(s)) + 'px';
  el.classList.add('placed');
}
