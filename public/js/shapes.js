// The shared drawings: one star, one Christmas tree, one pine, one present.
// Everything that shows one of these (game sprites, the trail, the family
// tree, story pictures, avatar hats, the welcome page) draws it from here,
// only moved and scaled, so a star is the same star everywhere.
//
// No imports: art.js (the sprite library), avatar.js and decor.js all build
// on this file.

export const INK = '#3b2a4d';
export const SW = 3.2;

export const st = (fill, extra = '') => `fill="${fill}" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round" stroke-linecap="round" ${extra}`;
export const line = (w = SW, c = INK) => `fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;

/** a little happy face: shiny eyes, rosy cheeks, a smile */
export function face(x, y, k = 1, { mouth = 'smile', blush = true, sleepy = false } = {}) {
  const ex = 7.5 * k, er = 3.6 * k;
  let s = '';
  if (sleepy) {
    s += `<path d="M${x - ex - er} ${y} q${er} ${er * 1.1} ${er * 2} 0 M${x + ex - er} ${y} q${er} ${er * 1.1} ${er * 2} 0" ${line(2.4 * k)}/>`;
  } else {
    s += `<ellipse cx="${x - ex}" cy="${y}" rx="${er * .9}" ry="${er * 1.1}" fill="${INK}"/><ellipse cx="${x + ex}" cy="${y}" rx="${er * .9}" ry="${er * 1.1}" fill="${INK}"/>`
      + `<circle cx="${x - ex + er * .35}" cy="${y - er * .45}" r="${er * .38}" fill="#fff"/><circle cx="${x + ex + er * .35}" cy="${y - er * .45}" r="${er * .38}" fill="#fff"/>`;
  }
  if (blush) s += `<ellipse cx="${x - ex - 4 * k}" cy="${y + 6 * k}" rx="${4 * k}" ry="${2.6 * k}" fill="#ff8fa3" opacity=".75"/><ellipse cx="${x + ex + 4 * k}" cy="${y + 6 * k}" rx="${4 * k}" ry="${2.6 * k}" fill="#ff8fa3" opacity=".75"/>`;
  if (mouth === 'smile') s += `<path d="M${x - 4 * k} ${y + 5 * k} q${4 * k} ${4.5 * k} ${8 * k} 0" ${line(2.4 * k)}/>`;
  else if (mouth === 'open') s += `<path d="M${x - 4.5 * k} ${y + 4.5 * k} q${4.5 * k} ${8 * k} ${9 * k} 0 Z" fill="#c8423c" stroke="${INK}" stroke-width="${2 * k}" stroke-linejoin="round"/>`;
  else if (mouth === 'o') s += `<ellipse cx="${x}" cy="${y + 7 * k}" rx="${2.6 * k}" ry="${3.2 * k}" fill="#c8423c" stroke="${INK}" stroke-width="${1.8 * k}"/>`;
  return s;
}

/** a shine on a round thing */
export const shine = (x, y, r = 6) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .6}" transform="rotate(-35 ${x} ${y})" fill="#fff" opacity=".7"/>`;

export const starPath = (cx, cy, R, r, n = 5) => {
  let d = '';
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + i * Math.PI / n, rr = i % 2 ? r : R;
    d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rr).toFixed(1) + ' ' + (cy + Math.sin(a) * rr).toFixed(1);
  }
  return d + 'Z';
};

/** move and scale a drawing made in a 100x100 box so its centre (50, cy) lands on (x, y) and it is `size` across */
export const place = (inner, x, y, size, cy = 50) => `<g transform="translate(${+(x).toFixed(2)} ${+(y).toFixed(2)}) scale(${+(size / 100).toFixed(4)}) translate(-50 -${cy})">${inner}</g>`;

// ---------------------------------------------------------------- the star

// the star's outline, in its 100x100 box: soft round points
const STAR_D = starPath(50, 54, 46 * .86, 46 * .46);
const STAR_GOLD = '#ffd23f';

/** The star (Gwiazdka / Spark): soft points, a shine and a happy face, in a 100x100 box.
 *  look: 'face' (the friend herself), 'plain' (no face), 'empty' (an outline still waiting for her). */
export function star(look = 'face', fill = STAR_GOLD) {
  if (look === 'empty') return `<path d="${STAR_D}" fill="#fff4dc" fill-opacity=".3" stroke="#c9d6f0" stroke-width="7" stroke-linejoin="round" opacity=".85"/>`;
  return `<path d="${STAR_D}" fill="${INK}" stroke="${INK}" stroke-width="${9 + SW * 2}" stroke-linejoin="round"/>`
    + `<path d="${STAR_D}" fill="${fill}" stroke="${fill}" stroke-width="9" stroke-linejoin="round"/>`
    + `<path d="M34 34 l6 -8" ${line(3)} stroke="#fff" opacity=".7"/>`
    + (look === 'face' ? face(50, 56, 1.05) : '');
}
/** the star `size` across, centred on (x, y) */
export const starAt = (x, y, size, look, fill) => place(star(look, fill), x, y, size, 54);

// ---------------------------------------------------------------- the tree

// The Christmas tree is drawn in a 220x272 box standing on y = 258.
// Three snowy tiers with an ink outline; a pine is the same tree without
// anything on it.
const TIERS = [[128, 196, 100], [82, 156, 84], [42, 112, 70]];
const GREENS = ['#1f5a49', '#246652', '#2a735c'];

function tiers(greens = GREENS, snow = '#eef3fb', ink = INK) {
  let s = `<rect x="98" y="226" width="24" height="34" rx="3" fill="#6b4330" stroke="${ink}" stroke-width="${SW}"/>`;
  TIERS.forEach(([top, w, h], i) => {
    const l = 110 - w / 2, r = 110 + w / 2, b = top + h;
    s += `<path d="M110 ${top} C${110 + w * .1} ${top + h * .3} ${r - w * .1} ${b - h * .2} ${r} ${b} Q110 ${b + 16} ${l} ${b} C${l + w * .1} ${b - h * .2} ${110 - w * .1} ${top + h * .3} 110 ${top} Z" fill="${greens[i]}" stroke="${ink}" stroke-width="${SW}" stroke-linejoin="round"/>`
      + `<path d="M${l + 4} ${b - 2} Q${l + w * .22} ${b + 12} ${110} ${b + 6} Q${r - w * .22} ${b + 12} ${r - 4} ${b - 2} Q110 ${b + 2} ${l + 4} ${b - 2} Z" fill="${snow}" opacity=".95"/>`;
  });
  return s;
}

export const TREE_BOX = '0 0 220 272';
const BAUBLES = ['#c8423c', '#f2c14e', '#4a7fd4', '#e7709a', '#f2f2f2', '#c8423c', '#f2c14e', '#4a7fd4'];
/** where the baubles hang (the family tree hangs faces there instead) */
export const BAUBLE_SPOTS = [[78, 132], [140, 126], [110, 100], [60, 178], [160, 170], [104, 162], [84, 212], [138, 214]];
const LIGHTS = [[70, 120], [96, 128], [124, 128], [150, 118], [48, 190], [74, 200], [100, 206], [126, 206], [152, 200], [176, 192], [62, 162], [88, 170], [116, 172], [144, 164], [96, 90], [124, 92]];

/** The Christmas tree, in its 220x272 box.
 *  lit: lights on, the star shining. bare: no baubles or lights (faces hang there).
 *  top: 'star' (the star herself), 'empty' (her outline, still waiting), or 'none'.
 *  deco: false leaves it a plain snowy pine (no garlands, baubles, lights or star).
 *  glow: a warm glow behind a lit tree. ids: prefix for the gradient id. */
export function tree({ lit = true, bare = false, deco = true, top = lit ? 'star' : 'empty', glow = lit, ids = 'tr' } = {}) {
  let s = '';
  if (glow) s += `<defs><radialGradient id="${ids}-glow"><stop offset="0" stop-color="#ffd27a" stop-opacity=".5"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient></defs>`
    + `<ellipse cx="110" cy="150" rx="110" ry="140" fill="url(#${ids}-glow)"/>`;
  s += `<ellipse cx="110" cy="262" rx="92" ry="12" fill="#000" opacity=".18"/>`;
  s += tiers();
  if (!deco) return s;
  // garlands
  s += `<path d="M58 118 Q112 140 160 112" fill="none" stroke="#f2c14e" stroke-width="2.5" opacity="${lit ? .95 : .4}"/>`
    + `<path d="M36 196 Q110 228 186 192" fill="none" stroke="#f2c14e" stroke-width="2.5" opacity="${lit ? .95 : .4}"/>`
    + `<path d="M50 160 Q118 186 172 150" fill="none" stroke="#e7709a" stroke-width="2" opacity="${lit ? .8 : .3}"/>`;
  if (!bare) BAUBLE_SPOTS.forEach(([x, y], i) => {
    s += `<g${lit ? '' : ' opacity=".6"'}><circle cx="${x}" cy="${y}" r="7.5" fill="${BAUBLES[i]}" stroke="${INK}" stroke-width="2"/>`
      + `<rect x="${x - 2.5}" y="${y - 10.5}" width="5" height="4" rx="1" fill="#f2c14e" stroke="${INK}" stroke-width="1.4"/>`
      + `<circle cx="${x - 2.6}" cy="${y - 2.6}" r="2" fill="#fff" opacity=".75"/></g>`;
  });
  // fairy lights: tiny warm dots; when lit a few twinkle (one shared group: battery)
  let tw = '';
  if (!bare) LIGHTS.forEach(([x, y], i) => {
    const dot = `<circle cx="${x}" cy="${y}" r="${lit ? 2.6 : 2}" fill="${lit ? '#fff2b8' : '#9aa7c4'}"/>`;
    if (lit && i % 3 === 0) tw += dot; else s += dot;
  });
  if (tw) s += `<g class="tl">${tw}</g>`;
  // the star on top
  if (top === 'star') s += (glow ? `<circle cx="110" cy="34" r="34" fill="url(#${ids}-glow)"/>` : '') + `<g class="tstar">${starAt(110, 30, 58)}</g>`;
  else if (top === 'empty') s += starAt(110, 30, 58, 'empty');
  return s;
}

/** A tree as a picture in a 100x100 box (for sprites and little pictures). */
export const treeIn100 = opts => `<svg x="-2" y="-4" width="104" height="108" viewBox="${TREE_BOX}" overflow="visible">${tree(opts)}</svg>`;

/** A snowy pine: the same tree with nothing on it. Stands on (x, y), `h` tall. */
export function pine(x, y, h, greens, snow) {
  const k = h / 230;
  return `<g transform="translate(${+(x - 110 * k).toFixed(2)} ${+(y - 260 * k).toFixed(2)}) scale(${+k.toFixed(4)})">${tiers(greens, snow)}</g>`;
}
/** far away pines: the same pine in the blue of the distance */
export const FAR_GREENS = ['#1f3f55', '#24485f', '#2c5a6a'];

// ---------------------------------------------------------------- the present

/** wrapping paper, ribbon and the paper's shade, in the order presents use them */
export const GIFT_COLORS = [
  ['#ff5d73', '#ffd23f', '#c8323f'],
  ['#5aa6ff', '#ff8fb1', '#2f6fd0'],
  ['#3cb371', '#ff5d73', '#1f7a4a'],
  ['#b07bff', '#ffd23f', '#6f45c8'],
  ['#ffc93c', '#e8473f', '#c88a10'],
  ['#ff8fb1', '#5aa6ff', '#d0507a'],
  ['#eef3fb', '#c8423c', '#a9b6cf'],
  ['#2f9e9e', '#f2c14e', '#1d6b6b'],
];
export const GIFT_GOLD = ['#ffcf3a', '#fff3c4', '#b8860b'];

/** The present in other shapes, same paper, bow and face, for the pile under
 *  the tree: 'tall', 'flat', 'small' boxes and a round 'hatbox'. */
export const GIFT_SHAPES = ['tall', 'flat', 'hatbox', 'small'];
export function giftShape([c, r, dark] = GIFT_COLORS[0], shape = 'tall') {
  const dims = { tall: [52, 56, .78], flat: [82, 30, .9], small: [56, 36, .8], hatbox: [64, 42, .86] }[shape] || [72, 52, 1];
  const [W, H, k] = dims, L = 50 - W / 2, R = 50 + W / 2, T = 92 - H, lidT = T - 11;
  // the bow, drawn for a lid at y 29 in the box, moved and sized for this lid
  const bow = `<g transform="translate(50 ${lidT + 1}) scale(${k}) translate(-50 -30)">`
    + `<path d="M50 30 C30 2 10 14 24 25 Q34 32 50 30 Z" ${st(r)}/><path d="M50 30 C70 2 90 14 76 25 Q66 32 50 30 Z" ${st(r)}/>`
    + `<path d="M50 30 C36 14 26 18 30 23 Q38 28 50 30 Z M50 30 C64 14 74 18 70 23 Q62 28 50 30 Z" fill="#fff" opacity=".35"/>`
    + `<circle cx="50" cy="29" r="7" ${st(r)}/></g>`;
  if (shape === 'hatbox') {
    const ry = 8;
    return `<path d="M${L} ${T} V${92 - ry} A${W / 2} ${ry} 0 0 0 ${R} ${92 - ry} V${T} Z" ${st(c)}/>`
      + `<path d="M${L} ${92 - ry - 10} A${W / 2} ${ry} 0 0 0 ${R} ${92 - ry - 10} V${92 - ry} A${W / 2} ${ry} 0 0 1 ${L} ${92 - ry} Z" fill="${dark}" opacity=".35"/>`
      + `<path d="M${L} ${T + H * .38} A${W / 2} ${ry} 0 0 0 ${R} ${T + H * .38} V${T + H * .38 + 8} A${W / 2} ${ry} 0 0 1 ${L} ${T + H * .38 + 8} Z" fill="${r}" stroke="${INK}" stroke-width="2.4"/>`
      + `<ellipse cx="50" cy="${T}" rx="${W / 2 + 5}" ry="${ry + 2}" ${st(c)}/><path d="M${L + 6} ${T - 3} Q${L + 16} ${T - 7} ${L + 26} ${T - 7}" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".75"/>`
      + bow + face(50, T + H * .38 + 22, .7);
  }
  return `<rect x="${L}" y="${T}" width="${W}" height="${H}" rx="8" ${st(c)}/>`
    + `<path d="M${L} ${92 - Math.min(20, H * .38)} H${R} V83 Q${R} 92 ${R - 9} 92 H${L + 9} Q${L} 92 ${L} 83 Z" fill="${dark}" opacity=".35"/>`
    + `<rect x="${L - 5}" y="${lidT}" width="${W + 10}" height="16" rx="6" ${st(c)}/>`
    + `<path d="M${L + 4} ${lidT + 4} Q${L + 14} ${lidT + 2} ${L + 24} ${lidT + 4}" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".75"/>`
    + `<rect x="${50 - 6 * k}" y="${lidT}" width="${12 * k}" height="${92 - lidT}" ${st(r)}/><rect x="${L - 5}" y="${T + H * .3}" width="${W + 10}" height="8" fill="${r}" stroke="${INK}" stroke-width="2.4" opacity=".95"/>`
    + bow + face(shape === 'flat' ? L + 16 : L + W * .25 + 2, 92 - Math.min(13, H * .3), shape === 'flat' ? .6 : .65);
}

/** The present, in a 100x100 box: shiny paper, a big bow and a happy face. */
export function gift([c, r, dark] = GIFT_COLORS[0]) {
  return `<rect x="14" y="40" width="72" height="52" rx="9" ${st(c)}/>`
    + `<path d="M14 72 H86 V83 Q86 92 77 92 H23 Q14 92 14 83 Z" fill="${dark}" opacity=".35"/>`
    + `<rect x="9" y="29" width="82" height="18" rx="7" ${st(c)}/>`
    + `<path d="M18 33 Q30 31 40 33" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".75"/><path d="M20 48 V64" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".5"/>`
    + `<rect x="43" y="29" width="14" height="63" ${st(r)}/><rect x="9" y="56" width="82" height="9" fill="${r}" stroke="${INK}" stroke-width="2.4" opacity=".95"/>`
    + `<path d="M50 30 C30 2 10 14 24 25 Q34 32 50 30 Z" ${st(r)}/><path d="M50 30 C70 2 90 14 76 25 Q66 32 50 30 Z" ${st(r)}/>`
    + `<path d="M50 30 C36 14 26 18 30 23 Q38 28 50 30 Z M50 30 C64 14 74 18 70 23 Q62 28 50 30 Z" fill="#fff" opacity=".35"/>`
    + `<circle cx="50" cy="29" r="7" ${st(r)}/>`
    + face(30, 80, .75);
}
