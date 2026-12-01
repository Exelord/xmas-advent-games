// Illustrated scenery for the snowy trail: the little village under the moon
// at the top, pines along the path and the big tree at the end. All static
// SVG (no animation loops); the only motion is a few CSS opacity twinkles on
// the big tree once Christmas Eve has opened.

import { artURL } from './art.js';
import { pine, FAR_GREENS, starAt, tree, TREE_BOX, GIFT_COLORS, GIFT_SHAPES } from './shapes.js';

const NS = 'http://www.w3.org/2000/svg';

/** a drawing from art.js (the one shared library) standing on (x, y), `size` across */
const pic = (name, x, y, size, extra = '') => `<image href="${artURL(name)}" x="${+(x - size / 2).toFixed(1)}" y="${+(y - size).toFixed(1)}" width="${size}" height="${size}"${extra}/>`;

// every drawing gets its own gradient ids: several villages can be on the page
// at once (welcome, cards, trail), and a browser may otherwise paint one
// drawing's glow with another drawing's gradient, clipped to the wrong box
let uid = 0;

function svg(viewBox, inner, cls, extra = {}) {
  const n = ++uid;
  inner = inner.replace(/dc-/g, `dc${n}-`);
  const el = document.createElementNS(NS, 'svg');
  el.setAttribute('viewBox', viewBox);
  el.setAttribute('class', cls);
  el.setAttribute('aria-hidden', 'true');
  el.setAttribute('focusable', 'false');
  for (const [k, v] of Object.entries(extra)) el.setAttribute(k, v);
  el.innerHTML = inner;
  return el;
}

// ---------------------------------------------------------------- pieces

/** a cottage with a snowy roof, warm windows and a curl of smoke */
function cottage(x, y, w, h, { body = '#3d3354', roof = 'tri', door = true, smoke = true } = {}) {
  const top = y - h;
  const rh = w * .55;
  let s = '';
  if (smoke) s += `<path d="M${x + w * .28} ${top - rh * .55} q-10 -16 4 -30 q12 -12 -2 -28" fill="none" stroke="#c9d6f0" stroke-width="4" stroke-linecap="round" opacity=".28"/>`
    + `<rect x="${x + w * .22}" y="${top - rh * .62}" width="${w * .14}" height="${rh * .5}" fill="#4a2f35"/>`
    + `<rect x="${x + w * .2}" y="${top - rh * .66}" width="${w * .18}" height="${w * .06}" rx="2" fill="#eef3fb"/>`;
  // walls
  s += `<rect x="${x - w / 2}" y="${top}" width="${w}" height="${h}" fill="${body}"/>`;
  s += `<rect x="${x - w / 2}" y="${top}" width="${w * .18}" height="${h}" fill="#000" opacity=".12"/>`;
  // roof with a thick snow blanket
  s += `<path d="M${x - w * .62} ${top + 2} L${x} ${top - rh} L${x + w * .62} ${top + 2} Z" fill="#5a3140"/>`;
  s += `<path d="M${x - w * .66} ${top + 4} Q${x - w * .6} ${top - 6} ${x - w * .5} ${top - rh * .2} L${x} ${top - rh - 5} L${x + w * .5} ${top - rh * .2} Q${x + w * .6} ${top - 6} ${x + w * .66} ${top + 4} Q${x + w * .5} ${top + 12} ${x + w * .36} ${top + 3} Q${x + w * .2} ${top + 13} ${x} ${top + 4} Q${x - w * .2} ${top + 14} ${x - w * .38} ${top + 3} Q${x - w * .52} ${top + 12} ${x - w * .66} ${top + 4} Z" fill="#eef3fb"/>`;
  // windows glowing: a soft pool of light, then the warm panes
  const win = (cx, cy, ww, wh) => `<circle cx="${cx}" cy="${cy}" r="${ww * 1.6}" fill="url(#dc-glow)"/>`
    + `<rect x="${cx - ww / 2}" y="${cy - wh / 2}" width="${ww}" height="${wh}" rx="2" fill="#ffd27a"/>`
    + `<rect x="${cx - ww / 2}" y="${cy + wh * .1}" width="${ww}" height="${wh * .4}" fill="#ffad4d" opacity=".6"/>`
    + `<path d="M${cx} ${cy - wh / 2}V${cy + wh / 2}M${cx - ww / 2} ${cy}H${cx + ww / 2}" stroke="#5a3140" stroke-width="2"/>`
    + `<rect x="${cx - ww / 2 - 2}" y="${cy + wh / 2 - 1}" width="${ww + 4}" height="4" rx="2" fill="#eef3fb"/>`;
  if (door) {
    s += win(x - w * .22, top + h * .42, w * .22, h * .3);
    s += `<rect x="${x + w * .08}" y="${y - h * .55}" width="${w * .24}" height="${h * .55}" rx="${w * .12}" fill="#2a1e2c"/>`
      + `<circle cx="${x + w * .2}" cy="${y - h * .6}" r="3" fill="#ffd27a"/>`;
  } else {
    s += win(x, top + h * .45, w * .3, h * .36);
  }
  return s;
}

const DEFS = `<defs>
  <radialGradient id="dc-glow"><stop offset="0" stop-color="#ffc35a" stop-opacity=".55"/><stop offset="1" stop-color="#ffc35a" stop-opacity="0"/></radialGradient>
  <radialGradient id="dc-moon"><stop offset=".25" stop-color="#fff6dc" stop-opacity=".5"/><stop offset="1" stop-color="#fff6dc" stop-opacity="0"/></radialGradient>
  <linearGradient id="dc-near" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9f0fb"/><stop offset=".55" stop-color="#bccbe8"/><stop offset="1" stop-color="#8fa5d3"/></linearGradient>
  <linearGradient id="dc-mid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7f97cb"/><stop offset="1" stop-color="#5470ad"/></linearGradient>
</defs>`;

// ---------------------------------------------------------------- scenes

/** The village under the moon: the top of the trail, where the story begins. */
export function village() {
  let s = DEFS;
  // the moon
  s += `<circle cx="548" cy="58" r="42" fill="url(#dc-moon)"/>` + pic('moon', 548, 88, 60);
  // far blue hills with a dark fringe of forest
  s += `<path d="M0 150 Q90 112 190 132 T390 120 T600 128 T800 112 V240 H0 Z" fill="#2a427d"/>`;
  for (let i = 0; i < 26; i++) {
    const x = 8 + i * 31 + (i % 3) * 6, y = 136 - Math.sin(i * 1.7) * 8;
    s += `<path d="M${x} ${y - 20 - (i % 4) * 3} L${x + 7} ${y} H${x - 7} Z" fill="#203466"/>`;
  }
  // the village on its ridge
  s += `<path d="M0 178 Q140 140 300 152 Q420 160 520 146 Q660 128 800 160 V240 H0 Z" fill="url(#dc-mid)"/>`;
  s += cottage(250, 160, 50, 34, { body: '#463858' });
  s += cottage(318, 156, 42, 30, { body: '#3b3a5e', door: false, smoke: false });
  // the little church with its bell tower and a gold star
  s += `<rect x="372" y="104" width="34" height="50" fill="#41385c"/>`
    + `<path d="M366 106 L389 62 L412 106 Z" fill="#5a3140"/><path d="M366 108 Q372 100 377 96 L389 60 L401 96 Q406 100 412 108 Q400 112 389 106 Q378 112 366 108 Z" fill="#eef3fb"/>`
    + `<circle cx="389" cy="122" r="16" fill="url(#dc-glow)"/><path d="M382 132 V122 a7 7 0 0 1 14 0 V132 Z" fill="#ffd27a"/>`
    + starAt(389, 50, 22)
    + `<rect x="406" y="124" width="52" height="30" fill="#3d3354"/><path d="M402 126 L430 106 L462 126 Z" fill="#eef3fb"/>`
    + `<circle cx="432" cy="138" r="14" fill="url(#dc-glow)"/><rect x="424" y="132" width="16" height="12" rx="2" fill="#ffd27a"/>`;
  s += cottage(505, 150, 54, 36, { body: '#4a3550' });
  s += cottage(572, 146, 40, 28, { body: '#3a3d62', door: false });
  // little pines between the houses
  s += pine(206, 162, 38, FAR_GREENS) + pine(470, 150, 34, FAR_GREENS) + pine(610, 148, 31, FAR_GREENS);
  // the near snowy hill in front, where the trail starts
  s += `<path d="M0 198 Q120 172 260 186 Q400 200 520 184 Q660 166 800 188 V240 H0 Z" fill="url(#dc-near)"/>`;
  s += pine(70, 196, 65) + pine(118, 192, 45) + pine(706, 192, 67) + pine(752, 198, 47);
  // a few sparkles on the snow
  for (const [x, y] of [[180, 205], [340, 214], [452, 200], [600, 210], [250, 226], [540, 228]]) s += `<circle cx="${x}" cy="${y}" r="1.6" fill="#fff"/>`;
  return svg('0 0 800 240', s, 'village', { preserveAspectRatio: 'xMidYMax slice' });
}

// ---------------------------------------------------------------- trail friends

const INK = '#3b2a4d';
const SNOW = '#eef3fb';
/** a soft drift of snow for a little scene to stand in */
const drift = (cx, cy, rx, ry = 9) => `<ellipse cx="${cx}" cy="${cy + 3}" rx="${rx}" ry="${ry}" fill="#8ea4d6" opacity=".55"/><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${SNOW}"/>`;

/** a lamp post; its lantern is lit once the trail has reached it */
function lamp(x, y, lit) {
  let s = '';
  if (lit) s += `<circle cx="${x}" cy="${y - 62}" r="30" fill="url(#dc-lamp)"/><ellipse cx="${x}" cy="${y + 1}" rx="26" ry="7" fill="#ffe3a8" opacity=".45"/>`;
  s += `<rect x="${x - 2.5}" y="${y - 54}" width="5" height="54" rx="2" fill="#2b2440"/>`
    + `<rect x="${x - 6}" y="${y - 4}" width="12" height="5" rx="2" fill="#2b2440"/>`
    + `<path d="M${x - 9} ${y - 54} h18 l-3 -16 h-12 Z" fill="${lit ? '#ffd27a' : '#5d6b99'}" stroke="#2b2440" stroke-width="2.5" stroke-linejoin="round"/>`
    + `<path d="M${x - 11} ${y - 70} L${x} ${y - 80} L${x + 11} ${y - 70} Z" fill="#2b2440"/>`
    + `<path d="M${x - 12} ${y - 69} Q${x - 8} ${y - 75} ${x - 3} ${y - 79} Q${x} ${y - 82} ${x + 3} ${y - 79} Q${x + 8} ${y - 75} ${x + 12} ${y - 69} Q${x + 6} ${y - 72} ${x} ${y - 70} Q${x - 6} ${y - 72} ${x - 12} ${y - 69} Z" fill="${SNOW}"/>`
    + `<path d="M${x - 2} ${y - 46} q-10 4 -12 12" fill="none" stroke="#c8423c" stroke-width="3" stroke-linecap="round"/>`
    + `<path d="M${x + 2} ${y - 46} q10 4 12 12" fill="none" stroke="#c8423c" stroke-width="3" stroke-linecap="round"/>`
    + `<circle cx="${x}" cy="${y - 47}" r="3.5" fill="#c8423c"/>`;
  return s;
}

function snowman(x, y) { return pic('snowman', x, y + 4, 56); }

function bunny(x, y) { return pic('bunny', x, y + 2, 50); }

function sled(x, y) {
  return pic('sleigh', x, y + 4, 58) + pic('gift', x - 6, y - 16, 26) + pic('prize1', x + 10, y - 14, 20);
}

function fenceBird(x, y) {
  let s = '';
  for (const dx of [-30, 0, 30]) s += `<rect x="${x + dx - 4}" y="${y - 30}" width="8" height="30" rx="2" fill="#7a5640"/><ellipse cx="${x + dx}" cy="${y - 31}" rx="6" ry="3.5" fill="${SNOW}"/>`;
  s += `<rect x="${x - 36}" y="${y - 22}" width="72" height="5" rx="2" fill="#8d6650"/><rect x="${x - 36}" y="${y - 12}" width="72" height="5" rx="2" fill="#8d6650"/>`
    + `<path d="M${x - 36} ${y - 22} q36 -5 72 0" fill="none" stroke="${SNOW}" stroke-width="3" stroke-linecap="round"/>`;
  // a little bird on the middle post
  s += pic('bird', x, y - 24, 30);
  return s;
}

function fox(x, y) { return pic('fox', x, y + 4, 50); }

function mailbox(x, y) { return pic('mailbox', x, y + 2, 50); }

function penguin(x, y) { return pic('penguin', x, y + 2, 46); }

const TRAIL_FRIENDS = [
  lit => drift(60, 86, 46) + pine(30, 88, 56) + lamp(74, 86, lit),
  () => drift(60, 88, 44) + snowman(62, 88) + pine(98, 88, 38),
  () => drift(58, 88, 40, 10) + pine(88, 86, 49) + bunny(46, 90),
  lit => drift(56, 88, 40) + lamp(28, 86, lit) + mailbox(72, 88),
  () => drift(60, 88, 50) + fenceBird(56, 88),
  () => drift(56, 88, 44) + pine(22, 86, 45) + sled(62, 88),
  () => drift(60, 88, 44) + pine(96, 86, 58) + fox(50, 90),
  lit => drift(60, 88, 46) + penguin(40, 88) + lamp(84, 86, lit),
];

/** A little scene by the path: a lamp, a snowman, a bunny, a fox... `n` picks
 *  one so the walk never repeats; lamps are lit once the trail reaches them. */
export function trailFriend(n, lit) {
  const defs = `<defs><radialGradient id="dc-lamp"><stop offset="0" stop-color="#ffd27a" stop-opacity=".7"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient></defs>`;
  return svg('0 0 120 100', defs + TRAIL_FRIENDS[n % TRAIL_FRIENDS.length](lit), 'trail-friend');
}

/** The big tree at the end of the trail: the one tree (shapes.js), lit once
 *  Christmas Eve opens, when the star is home on top.
 *  bare: no baubles or fairy lights (the family tree hangs faces there instead).
 *  gifts: how many presents to pile under it (the family's presents won);
 *  left out, the usual three. */
export function bigTree(lit, { bare = false, gifts = null } = {}) {
  let s = tree({ lit, bare, ids: 'dc-tree' });
  s += gifts == null ? giftPile(3) : giftPile(gifts);
  return svg(TREE_BOX, s, 'big-tree-art' + (lit ? ' lit' : '') + (bare ? ' bare' : ''));
}

// ---------------------------------------------------------------- presents under the tree

// the presents under the tree are the same present as everywhere (art.js 'gift'), in many colours
// each present in the pile gets its own wrapping and shape (box, tall, flat, hat box, small)
const PILE_SHAPES = ['', ...GIFT_SHAPES];
// how tall each shape stands, out of its 100-unit drawing (to the top of the lid)
const PILE_TOP = { '': 63, tall: 67, flat: 41, small: 47, hatbox: 52 };
const pileShape = i => PILE_SHAPES[(i * 3 + 1) % PILE_SHAPES.length];
const giftGroup = (i, x, base, w) => {
  const sh = pileShape(i);
  const name = 'gift' + ((i * 5 + 2) % GIFT_COLORS.length) + (sh ? '-' + sh : '');
  return `<g class="tree-gift" style="transform-origin:${x.toFixed(1)}px ${base.toFixed(1)}px">`
    + `<image href="${artURL(name)}" x="${(x - w * .6).toFixed(1)}" y="${(base - w * 1.1).toFixed(1)}" width="${(w * 1.2).toFixed(1)}" height="${(w * 1.2).toFixed(1)}"/></g>`;
};

/** A pile of n presents under the tree, every one of them showing: rows from
 *  the floor up, each one shorter, every present resting on the two below it;
 *  presents get smaller as the pile grows. */
function giftPile(n) {
  if (n <= 0) return '';
  // two rows keep the pile below the faces hanging on the lowest branches;
  // a third only once the presents would get too small
  const rowsFor = w => { const c = Math.max(1, Math.floor(200 / (w * 1.08))); return (w < 20 ? [c, c - 1, c - 2] : [c, c - 1]).filter(x => x > 0); };
  let w = 46;
  while (w > 12 && rowsFor(w).reduce((a, b) => a + b, 0) < n) w--;
  const cap = rowsFor(w), rows = [];
  for (let left = n, r = 0; left > 0 && r < cap.length; r++) { rows.push(Math.min(cap[r], left)); left -= rows[r]; }
  const gap = w * 1.08, scale = w * 1.2 / 100;
  let i = 0, below = null;
  const layers = rows.map(c => {
    const xs = Array.from({ length: c }, (_, j) => 110 + (j - (c - 1) / 2) * gap);
    const items = xs.map(x => {
      let base = 262;
      // rest on the lower of the two presents underneath (or the one, at the ends)
      if (below) {
        const under = below.filter(u => Math.abs(u.x - x) < gap * .75);
        base = Math.max(...under.map(u => u.top)) + w * .08;
      }
      const k = i++;
      return { x, base, k, top: base - PILE_TOP[pileShape(k)] * scale };
    });
    below = items;
    return items.map(it => giftGroup(it.k, it.x, it.base, w)).join('');
  });
  // upper rows first, so the front row covers where they rest
  return layers.reverse().join('');
}

// ---------------------------------------------------------------- little icons

// the little pictures by the trail and in the story are the shared drawings too
const ICON_ART = { moon: 'moon', door: 'door', flake: 'snowflake', pip: 'elf', moss: 'reindeer', spark: 'star', shine: 'star', snow: 'snowflake' };

/** the story's picture symbols that have a drawing; anything else stays as it is */
const STORY_ART = { '🧝': 'pip', '🦌': 'moss', '⭐': 'spark', '🌟': 'shine', '🌙': 'moon', '❄️': 'snow' };
export function storyArt(sym) {
  return STORY_ART[sym] ? icon(STORY_ART[sym], 'story-art') : null;
}

/** a small picture, sized by CSS (1em by default) */
export function icon(name, cls = '') {
  const img = document.createElement('img');
  img.className = 'icon icon-' + name + (cls ? ' ' + cls : '');
  img.src = artURL(ICON_ART[name] || name);
  img.alt = '';
  img.draggable = false;
  img.decoding = 'async';
  img.setAttribute('aria-hidden', 'true');
  return img;
}
