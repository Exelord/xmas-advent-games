// Illustrated scenery for the snowy trail: the little village under the moon
// at the top, pines along the path and the big tree at the end. All static
// SVG (no animation loops); the only motion is a few CSS opacity twinkles on
// the big tree once Christmas Eve has opened.

const NS = 'http://www.w3.org/2000/svg';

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

/** one snowy pine: tiers of green with snow on every ledge */
function pineShape(x, y, s, dark = '#1d4a43', light = '#2a6458') {
  const t = (w, top, h) => {
    const l = x - w / 2, r = x + w / 2, b = top + h;
    return `<path d="M${x} ${top} L${r} ${b} Q${x} ${b + h * .18} ${l} ${b} Z" fill="${dark}"/>`
      + `<path d="M${x} ${top} L${x + w * .5} ${b} Q${x + w * .28} ${b + h * .1} ${x} ${b + h * .02} Z" fill="${light}" opacity=".55"/>`
      + `<path d="M${l + w * .08} ${b - h * .06} Q${l + w * .3} ${b + h * .16} ${x} ${b + h * .06} Q${r - w * .3} ${b + h * .16} ${r - w * .08} ${b - h * .06} Q${x} ${b + h * .02} ${l + w * .08} ${b - h * .06} Z" fill="#eef3fb"/>`;
  };
  return `<rect x="${x - s * .07}" y="${y - s * .16}" width="${s * .14}" height="${s * .18}" fill="#3a2a2a"/>`
    + t(s * .95, y - s * .62, s * .48)
    + t(s * .72, y - s * .88, s * .4)
    + t(s * .48, y - s * 1.08, s * .32)
    + `<path d="M${x} ${y - s * 1.08} l${s * .07} ${s * .1} q${-s * .07} ${s * .04} ${-s * .14} 0 Z" fill="#eef3fb"/>`;
}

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
  s += `<circle cx="548" cy="58" r="42" fill="url(#dc-moon)"/>`
    + `<circle cx="548" cy="58" r="24" fill="#fdf2d2"/>`
    + `<circle cx="540" cy="53" r="4.5" fill="#efdcae" opacity=".7"/><circle cx="555" cy="65" r="3" fill="#efdcae" opacity=".6"/>`;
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
    + `<path d="M389 42 l3 7 7 1 -5 5 1.5 7 -6.5 -3.5 -6.5 3.5 1.5 -7 -5 -5 7 -1 Z" fill="#f2c14e"/>`
    + `<rect x="406" y="124" width="52" height="30" fill="#3d3354"/><path d="M402 126 L430 106 L462 126 Z" fill="#eef3fb"/>`
    + `<circle cx="432" cy="138" r="14" fill="url(#dc-glow)"/><rect x="424" y="132" width="16" height="12" rx="2" fill="#ffd27a"/>`;
  s += cottage(505, 150, 54, 36, { body: '#4a3550' });
  s += cottage(572, 146, 40, 28, { body: '#3a3d62', door: false });
  // little pines between the houses
  s += pineShape(206, 162, 34, '#1f3f55', '#2c5a6a') + pineShape(470, 150, 30, '#1f3f55', '#2c5a6a') + pineShape(610, 148, 28, '#1f3f55', '#2c5a6a');
  // the near snowy hill in front, where the trail starts
  s += `<path d="M0 198 Q120 172 260 186 Q400 200 520 184 Q660 166 800 188 V240 H0 Z" fill="url(#dc-near)"/>`;
  s += pineShape(70, 196, 58) + pineShape(118, 192, 40) + pineShape(706, 192, 60) + pineShape(752, 198, 42);
  // a few sparkles on the snow
  for (const [x, y] of [[180, 205], [340, 214], [452, 200], [600, 210], [250, 226], [540, 228]]) s += `<circle cx="${x}" cy="${y}" r="1.6" fill="#fff"/>`;
  return svg('0 0 800 240', s, 'village', { preserveAspectRatio: 'xMidYMax slice' });
}

/** A pine (or two) by the path; `n` picks the variety so the trail does not repeat. */
export function trailPines(n) {
  const kinds = [
    () => pineShape(30, 76, 64),
    () => pineShape(22, 78, 46) + pineShape(52, 80, 62),
    () => pineShape(30, 78, 54) + `<circle cx="58" cy="74" r="9" fill="#eef3fb"/><circle cx="58" cy="60" r="6.5" fill="#eef3fb"/><circle cx="56" cy="58" r="1" fill="#1a2147"/><circle cx="60" cy="58" r="1" fill="#1a2147"/><path d="M58 61 l5 1 -5 1 Z" fill="#f08a3c"/><path d="M52 65 h12" stroke="#c8423c" stroke-width="2.5" stroke-linecap="round"/>`,
    () => pineShape(40, 80, 70),
    () => pineShape(18, 80, 40) + pineShape(44, 78, 56),
  ];
  return svg('0 0 80 84', kinds[n % kinds.length](), 'trail-pines');
}

// ---------------------------------------------------------------- trail friends

const INK = '#3b2a4d';
const SNOW = '#eef3fb';
/** a soft drift of snow for a little scene to stand in */
const drift = (cx, cy, rx, ry = 9) => `<ellipse cx="${cx}" cy="${cy + 3}" rx="${rx}" ry="${ry}" fill="#8ea4d6" opacity=".55"/><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${SNOW}"/>`;
/** two dot eyes, rosy cheeks and a smile: every friend by the path is friendly */
const face = (x, y, s = 1, smile = true) => `<circle cx="${x - 4 * s}" cy="${y}" r="${1.6 * s}" fill="${INK}"/><circle cx="${x + 4 * s}" cy="${y}" r="${1.6 * s}" fill="${INK}"/>`
  + `<circle cx="${x - 7 * s}" cy="${y + 3.5 * s}" r="${2.2 * s}" fill="#f19aa4" opacity=".75"/><circle cx="${x + 7 * s}" cy="${y + 3.5 * s}" r="${2.2 * s}" fill="#f19aa4" opacity=".75"/>`
  + (smile ? `<path d="M${x - 2.5 * s} ${y + 3 * s} q${2.5 * s} ${2.6 * s} ${5 * s} 0" fill="none" stroke="${INK}" stroke-width="${1.3 * s}" stroke-linecap="round"/>` : '');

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

function snowman(x, y) {
  return `<circle cx="${x}" cy="${y - 16}" r="17" fill="${SNOW}" stroke="#b9c8e6" stroke-width="2"/>`
    + `<circle cx="${x}" cy="${y - 42}" r="12.5" fill="${SNOW}" stroke="#b9c8e6" stroke-width="2"/>`
    + `<path d="M${x - 12} ${y - 30} q12 7 24 0 l-1 5 q-11 5 -22 0 Z" fill="#c8423c"/><path d="M${x + 6} ${y - 27} l4 12 l5 -2 l-4 -11 Z" fill="#c8423c"/>`
    + `<path d="M${x - 10} ${y - 52} h20 v-3 h-4 v-12 h-12 v12 h-4 Z" fill="#2b2440"/><rect x="${x - 6}" y="${y - 58}" width="12" height="3" fill="#c8423c"/>`
    + face(x, y - 44, .9, false)
    + `<path d="M${x} ${y - 41} l9 2 -9 2 Z" fill="#f08a3c"/>`
    + `<circle cx="${x}" cy="${y - 18}" r="1.8" fill="${INK}"/><circle cx="${x}" cy="${y - 10}" r="1.8" fill="${INK}"/>`
    + `<path d="M${x - 16} ${y - 26} l-14 -10 M${x - 25} ${y - 32} l-3 -7" stroke="#5b3a2a" stroke-width="2.5" stroke-linecap="round" fill="none"/>`
    + `<path d="M${x + 16} ${y - 26} l14 -9 M${x + 25} ${y - 31} l4 -6" stroke="#5b3a2a" stroke-width="2.5" stroke-linecap="round" fill="none"/>`;
}

function bunny(x, y) {
  return `<ellipse cx="${x - 6}" cy="${y - 38}" rx="5" ry="13" fill="#fbf7f2" stroke="${INK}" stroke-width="1.8" transform="rotate(-12 ${x - 6} ${y - 38})"/>`
    + `<ellipse cx="${x - 6}" cy="${y - 38}" rx="2" ry="8" fill="#f6b9c0" transform="rotate(-12 ${x - 6} ${y - 38})"/>`
    + `<ellipse cx="${x + 7}" cy="${y - 37}" rx="5" ry="13" fill="#fbf7f2" stroke="${INK}" stroke-width="1.8" transform="rotate(14 ${x + 7} ${y - 37})"/>`
    + `<ellipse cx="${x + 7}" cy="${y - 37}" rx="2" ry="8" fill="#f6b9c0" transform="rotate(14 ${x + 7} ${y - 37})"/>`
    + `<ellipse cx="${x}" cy="${y - 10}" rx="15" ry="12" fill="#fbf7f2" stroke="${INK}" stroke-width="1.8"/>`
    + `<circle cx="${x}" cy="${y - 22}" r="11" fill="#fbf7f2" stroke="${INK}" stroke-width="1.8"/>`
    + face(x, y - 22, .8, false) + `<path d="M${x - 1.5} ${y - 19.5} h3 l-1.5 1.8 Z" fill="#e7709a"/>`
    + `<circle cx="${x + 14}" cy="${y - 6}" r="4.5" fill="#fff" stroke="${INK}" stroke-width="1.5"/>`;
}

function sled(x, y) {
  return `<path d="M${x - 26} ${y - 4} h46 q8 0 8 -8" fill="none" stroke="#b87a14" stroke-width="3" stroke-linecap="round"/>`
    + `<path d="M${x - 20} ${y - 4} v-6 M${x + 12} ${y - 4} v-6" stroke="#b87a14" stroke-width="3"/>`
    + `<rect x="${x - 26}" y="${y - 15}" width="44" height="7" rx="3" fill="#c8423c" stroke="${INK}" stroke-width="1.6"/>`
    + `<rect x="${x - 18}" y="${y - 35}" width="20" height="20" rx="3" fill="#2f7d64" stroke="${INK}" stroke-width="1.6"/><path d="M${x - 8} ${y - 35} v20 M${x - 18} ${y - 25} h20" stroke="#f2c14e" stroke-width="3"/>`
    + `<path d="M${x - 8} ${y - 35} q-7 -8 -9 -1 q4 3 9 1 q7 -8 9 -1 q-4 3 -9 1" fill="#f2c14e" stroke="${INK}" stroke-width="1.2"/>`
    + `<rect x="${x + 3}" y="${y - 28}" width="13" height="13" rx="2" fill="#e7709a" stroke="${INK}" stroke-width="1.6"/><path d="M${x + 9.5} ${y - 28} v13" stroke="#fff" stroke-width="2.5"/>`
    + `<path d="M${x - 19} ${y - 36} q10 -5 20 0" fill="none" stroke="${SNOW}" stroke-width="4" stroke-linecap="round"/>`
    + `<path d="M${x + 22} ${y - 10} q14 -6 22 -18" fill="none" stroke="#c8423c" stroke-width="2" stroke-linecap="round"/>`;
}

function fenceBird(x, y) {
  let s = '';
  for (const dx of [-30, 0, 30]) s += `<rect x="${x + dx - 4}" y="${y - 30}" width="8" height="30" rx="2" fill="#7a5640"/><ellipse cx="${x + dx}" cy="${y - 31}" rx="6" ry="3.5" fill="${SNOW}"/>`;
  s += `<rect x="${x - 36}" y="${y - 22}" width="72" height="5" rx="2" fill="#8d6650"/><rect x="${x - 36}" y="${y - 12}" width="72" height="5" rx="2" fill="#8d6650"/>`
    + `<path d="M${x - 36} ${y - 22} q36 -5 72 0" fill="none" stroke="${SNOW}" stroke-width="3" stroke-linecap="round"/>`;
  // a little robin on the middle post
  s += `<ellipse cx="${x}" cy="${y - 42}" rx="10" ry="9" fill="#7a5640" stroke="${INK}" stroke-width="1.6"/>`
    + `<path d="M${x - 7} ${y - 40} q7 9 14 0 q-2 -6 -7 -6 q-5 0 -7 6 Z" fill="#e2603f"/>`
    + `<path d="M${x + 9} ${y - 44} l6 1.5 -6 1.5 Z" fill="#f2a53c"/>`
    + `<circle cx="${x + 4}" cy="${y - 46}" r="1.5" fill="${INK}"/><circle cx="${x + 3}" cy="${y - 42}" r="1.8" fill="#f19aa4" opacity=".75"/>`
    + `<path d="M${x - 9} ${y - 44} l-8 -4 l2 6 Z" fill="#5b3f30"/>`;
  return s;
}

function fox(x, y) {
  return `<path d="M${x + 12} ${y - 8} q22 -2 20 -22 q-2 -8 -8 -4 q4 14 -14 18 Z" fill="#e2763a" stroke="${INK}" stroke-width="1.6"/><path d="M${x + 30} ${y - 30} q-4 -4 -6 -2 q3 4 4 8 q3 -2 2 -6 Z" fill="#fff"/>`
    + `<ellipse cx="${x}" cy="${y - 12}" rx="14" ry="12" fill="#e2763a" stroke="${INK}" stroke-width="1.6"/><ellipse cx="${x}" cy="${y - 9}" rx="7" ry="8" fill="#fff4e6"/>`
    + `<path d="M${x - 13} ${y - 28} l-3 -14 l11 7 Z M${x + 13} ${y - 28} l3 -14 l-11 7 Z" fill="#e2763a" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`
    + `<path d="M${x - 15} ${y - 30} q15 -10 30 0 q-2 12 -15 15 q-13 -3 -15 -15 Z" fill="#e2763a" stroke="${INK}" stroke-width="1.6"/>`
    + `<path d="M${x - 9} ${y - 22} q9 10 18 0 q-4 7 -9 7 q-5 0 -9 -7 Z" fill="#fff4e6"/>`
    + face(x, y - 27, .75, false) + `<circle cx="${x}" cy="${y - 18}" r="2" fill="${INK}"/>`;
}

function mailbox(x, y) {
  return `<rect x="${x - 3}" y="${y - 30}" width="6" height="30" fill="#5b3a2a"/>`
    + `<path d="M${x - 16} ${y - 30} v-14 a16 12 0 0 1 32 0 v14 Z" fill="#c8423c" stroke="${INK}" stroke-width="1.8"/>`
    + `<path d="M${x - 17} ${y - 46} q4 -12 17 -12 q13 0 17 12 q-8 -3 -17 -2 q-9 -1 -17 2 Z" fill="${SNOW}"/>`
    + `<path d="M${x + 16} ${y - 44} v-14 h10 v6 h-10" fill="#f2c14e" stroke="${INK}" stroke-width="1.5"/>`
    + `<rect x="${x - 12}" y="${y - 40}" width="14" height="9" rx="1.5" fill="#fffdf7" stroke="${INK}" stroke-width="1.2" transform="rotate(-8 ${x - 5} ${y - 36})"/><path d="M${x - 12} ${y - 40} l7 5 7 -6" fill="none" stroke="${INK}" stroke-width="1" transform="rotate(-8 ${x - 5} ${y - 36})"/>`;
}

function penguin(x, y) {
  return `<ellipse cx="${x}" cy="${y - 18}" rx="14" ry="18" fill="#2b2f4f" stroke="${INK}" stroke-width="1.6"/>`
    + `<ellipse cx="${x}" cy="${y - 14}" rx="9" ry="13" fill="#fbf7f2"/>`
    + `<circle cx="${x}" cy="${y - 36}" r="11" fill="#2b2f4f" stroke="${INK}" stroke-width="1.6"/><ellipse cx="${x}" cy="${y - 34}" rx="7.5" ry="6.5" fill="#fbf7f2"/>`
    + face(x, y - 36, .7, false) + `<path d="M${x - 3} ${y - 33} h6 l-3 3.5 Z" fill="#f2a53c"/>`
    + `<path d="M${x - 9} ${y - 44} q9 -10 18 0 Z" fill="#c8423c"/><circle cx="${x}" cy="${y - 49}" r="3.5" fill="#fff"/>`
    + `<path d="M${x - 12} ${y - 27} q-8 6 -6 14 M${x + 12} ${y - 27} q8 6 6 14" fill="none" stroke="#2b2f4f" stroke-width="5" stroke-linecap="round"/>`
    + `<ellipse cx="${x - 6}" cy="${y}" rx="5" ry="2.5" fill="#f2a53c"/><ellipse cx="${x + 6}" cy="${y}" rx="5" ry="2.5" fill="#f2a53c"/>`;
}

const TRAIL_FRIENDS = [
  lit => drift(60, 86, 46) + pineShape(30, 88, 50) + lamp(74, 86, lit),
  () => drift(60, 88, 44) + snowman(62, 88) + pineShape(98, 88, 34),
  () => drift(58, 88, 40, 10) + pineShape(88, 86, 44) + bunny(46, 90),
  lit => drift(56, 88, 40) + lamp(28, 86, lit) + mailbox(72, 88),
  () => drift(60, 88, 50) + fenceBird(56, 88),
  () => drift(56, 88, 44) + pineShape(22, 86, 40) + sled(62, 88),
  () => drift(60, 88, 44) + pineShape(96, 86, 52) + fox(50, 90),
  lit => drift(60, 88, 46) + penguin(40, 88) + lamp(84, 86, lit),
];

/** A little scene by the path: a lamp, a snowman, a bunny, a fox... `n` picks
 *  one so the walk never repeats; lamps are lit once the trail reaches them. */
export function trailFriend(n, lit) {
  const defs = `<defs><radialGradient id="dc-lamp"><stop offset="0" stop-color="#ffd27a" stop-opacity=".7"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient></defs>`;
  return svg('0 0 120 100', defs + TRAIL_FRIENDS[n % TRAIL_FRIENDS.length](lit), 'trail-friend');
}

/** The big tree at the end of the trail. Lit once Christmas Eve opens.
 *  bare: no baubles or fairy lights (the family tree hangs faces there instead).
 *  gifts: how many presents to pile under it (the family's presents won);
 *  left out, the usual three. */
export function bigTree(lit, { bare = false, gifts = null } = {}) {
  const bauble = ['#c8423c', '#f2c14e', '#4a7fd4', '#e7709a', '#f2f2f2', '#c8423c', '#f2c14e', '#4a7fd4'];
  let s = `<defs><radialGradient id="dc-treeglow"><stop offset="0" stop-color="#ffd27a" stop-opacity=".5"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient></defs>`;
  if (lit) s += `<ellipse cx="110" cy="150" rx="110" ry="140" fill="url(#dc-treeglow)"/>`;
  s += `<ellipse cx="110" cy="262" rx="92" ry="12" fill="#000" opacity=".18"/>`;
  s += `<rect x="98" y="226" width="24" height="32" rx="3" fill="#5b3a2a"/>`;
  const tier = (top, w, h, k) => {
    const l = 110 - w / 2, r = 110 + w / 2, b = top + h;
    return `<path d="M110 ${top} C${110 + w * .1} ${top + h * .3} ${r - w * .1} ${b - h * .2} ${r} ${b} Q110 ${b + 16} ${l} ${b} C${l + w * .1} ${b - h * .2} ${110 - w * .1} ${top + h * .3} 110 ${top} Z" fill="${k}"/>`
      + `<path d="M${l + 4} ${b - 2} Q${l + w * .22} ${b + 12} ${110} ${b + 6} Q${r - w * .22} ${b + 12} ${r - 4} ${b - 2} Q110 ${b + 2} ${l + 4} ${b - 2} Z" fill="#eef3fb" opacity=".95"/>`;
  };
  s += tier(128, 196, 100, '#1f5a49') + tier(82, 156, 84, '#246652') + tier(42, 112, 70, '#2a735c');
  // garlands
  s += `<path d="M58 118 Q112 140 160 112" fill="none" stroke="#f2c14e" stroke-width="2.5" opacity="${lit ? .95 : .4}"/>`
    + `<path d="M36 196 Q110 228 186 192" fill="none" stroke="#f2c14e" stroke-width="2.5" opacity="${lit ? .95 : .4}"/>`
    + `<path d="M50 160 Q118 186 172 150" fill="none" stroke="#e7709a" stroke-width="2" opacity="${lit ? .8 : .3}"/>`;
  // baubles
  const spots = [[78, 132], [140, 126], [110, 100], [60, 178], [160, 170], [104, 162], [84, 212], [138, 214]];
  if (!bare) spots.forEach(([x, y], i) => {
    s += `<circle cx="${x}" cy="${y}" r="7" fill="${bauble[i]}"${lit ? '' : ' opacity=".55"'}/>`
      + `<circle cx="${x - 2.4}" cy="${y - 2.4}" r="2" fill="#fff" opacity=".7"/>`;
  });
  // fairy lights: tiny warm dots, a few of them twinkle when lit
  const lights = [[70, 120], [96, 128], [124, 128], [150, 118], [48, 190], [74, 200], [100, 206], [126, 206], [152, 200], [176, 192], [62, 162], [88, 170], [116, 172], [144, 164], [96, 90], [124, 92]];
  // (the twinkling ones share one group, so the lit tree runs a single light animation: battery)
  let tw = '';
  if (!bare) lights.forEach(([x, y], i) => {
    const dot = `<circle cx="${x}" cy="${y}" r="${lit ? 2.6 : 2}" fill="${lit ? '#fff2b8' : '#9aa7c4'}"/>`;
    if (lit && i % 3 === 0) tw += dot; else s += dot;
  });
  if (tw) s += `<g class="tl">${tw}</g>`;
  // the star on top: just an outline until Spark is home
  const star = 'M110 6 l8 17 18.5 2 -14 12.5 4 18.5 -16.5 -9.5 -16.5 9.5 4 -18.5 -14 -12.5 18.5 -2 Z';
  s += lit
    ? `<circle cx="110" cy="34" r="34" fill="url(#dc-treeglow)"/><path class="tstar" d="${star}" fill="#ffd54f" stroke="#fff3c4" stroke-width="2" stroke-linejoin="round"/>`
    : `<path d="${star}" fill="none" stroke="#c9d6f0" stroke-width="2.5" stroke-linejoin="round" opacity=".7"/>`;
  // presents waiting underneath
  const gift = (x, w, h, c, rib) => `<g class="tree-gift" style="transform-origin:${x + w / 2}px 258px"><rect x="${x}" y="${258 - h}" width="${w}" height="${h}" rx="2" fill="${c}"/>`
    + `<rect x="${x + w / 2 - 2.5}" y="${258 - h}" width="5" height="${h}" fill="${rib}"/><rect x="${x}" y="${258 - h * .62}" width="${w}" height="4" fill="${rib}"/>`
    + `<path d="M${x + w / 2} ${258 - h} q-8 -9 -11 -1 q4 4 11 1 q8 -9 11 -1 q-4 4 -11 1" fill="${rib}"/></g>`;
  if (gifts == null) s += gift(44, 34, 24, '#c8423c', '#f2c14e') + gift(140, 30, 30, '#3f6fc0', '#eef3fb') + gift(170, 22, 18, '#2e8a5f', '#c8423c');
  else s += giftPile(gifts);
  return svg('0 0 220 272', s, 'big-tree-art' + (lit ? ' lit' : '') + (bare ? ' bare' : ''));
}

// ---------------------------------------------------------------- presents under the tree

const WRAPS = ['#c8423c', '#3f6fc0', '#2e8a5f', '#e7709a', '#f2c14e', '#8a5ad4', '#e98a3a', '#eef3fb', '#1f7a7a'];
const RIBBONS = ['#f2c14e', '#eef3fb', '#c8423c', '#2e8a5f', '#e7709a'];

/** One present standing on y = base, centred on x: the kind picks the shape
 *  (box, tall box, flat box, round hat box, striped, dotted, star-topped). */
function present(i, x, base, w) {
  // steps that share no factor with the list length walk through every colour
  const c = WRAPS[(i * 5 + 2) % WRAPS.length];
  let rib = RIBBONS[(i * 3) % RIBBONS.length];
  if (rib === c) rib = c === '#eef3fb' ? '#c8423c' : '#eef3fb';
  const kind = i % 7;
  let pw = w, ph = w * .82;
  if (kind === 1) { pw = w * .74; ph = w * 1.12; }
  if (kind === 2) { pw = w * 1.12; ph = w * .55; }
  const l = x - pw / 2, t = base - ph, rb = Math.max(1.6, w * .15);
  const bow = (bx, by, k = 1) => `<path d="M${bx} ${by} q${-w * .3 * k} ${-w * .3 * k} ${-w * .36 * k} ${-w * .04 * k} q${w * .12 * k} ${w * .14 * k} ${w * .36 * k} ${w * .04 * k} q${w * .3 * k} ${-w * .3 * k} ${w * .36 * k} ${-w * .04 * k} q${-w * .12 * k} ${w * .14 * k} ${-w * .36 * k} ${w * .04 * k}Z" fill="${rib}"/><circle cx="${bx}" cy="${by}" r="${rb * .55}" fill="${rib}"/>`;
  let g = '';
  if (kind === 3) {
    // a round hat box with a lid
    const ry = pw * .16;
    g += `<path d="M${l} ${t + ry} V${base - ry} A${pw / 2} ${ry} 0 0 0 ${l + pw} ${base - ry} V${t + ry}Z" fill="${c}"/>`
      + `<rect x="${l}" y="${base - ph * .55}" width="${pw}" height="${rb}" fill="${rib}" opacity=".9"/>`
      + `<ellipse cx="${x}" cy="${t + ry}" rx="${pw / 2 + 1}" ry="${ry}" fill="${c}"/><ellipse cx="${x}" cy="${t + ry}" rx="${pw / 2 + 1}" ry="${ry}" fill="#fff" opacity=".22"/>`
      + bow(x, t + ry * .6);
    return g;
  }
  g += `<rect x="${l}" y="${t}" width="${pw}" height="${ph}" rx="${Math.min(2.5, w * .08)}" fill="${c}"/>`;
  if (kind === 4) for (let sx = l + pw * .12; sx < l + pw; sx += pw * .26) g += `<rect x="${sx}" y="${t}" width="${pw * .1}" height="${ph}" fill="#fff" opacity=".28"/>`;
  if (kind === 5) for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) g += `<circle cx="${l + pw * (.2 + q * .3)}" cy="${t + ph * (.22 + r * .3)}" r="${w * .05}" fill="#fff" opacity=".45"/>`;
  // a lid line on top, then the ribbons
  g += `<rect x="${l - .8}" y="${t}" width="${pw + 1.6}" height="${Math.max(2, ph * .16)}" fill="#000" opacity=".12"/>`;
  if (kind !== 2) g += `<rect x="${x - rb / 2}" y="${t}" width="${rb}" height="${ph}" fill="${rib}"/>`;
  if (kind !== 1) g += `<rect x="${l}" y="${t + ph * .45}" width="${pw}" height="${rb}" fill="${rib}"/>`;
  if (kind === 6) {
    // a little gold star instead of a bow
    const r = w * .22, cy = t - r * .6;
    let d = '';
    for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * .45 : r; d += (k ? 'L' : 'M') + (x + Math.cos(a) * rr).toFixed(1) + ' ' + (cy + Math.sin(a) * rr).toFixed(1); }
    g += `<path d="${d}Z" fill="#f2c14e" stroke="#d99a1c" stroke-width=".8"/>`;
  } else g += bow(x, t);
  return g;
}

const giftGroup = (g, x, base) => `<g class="tree-gift" style="transform-origin:${x.toFixed(1)}px ${base.toFixed(1)}px">${g}</g>`;

/** A pile of n presents under the tree: up to four rows from the floor up,
 *  each a bit shorter; presents get smaller as the pile grows. About 38 at most show. */
function giftPile(n) {
  if (n <= 0) return '';
  const rowsFor = w => { const c = Math.max(1, Math.floor(200 / (w * 1.1))); return [c, c - 1, c - 2, c - 3].map(x => Math.max(1, x)); };
  let w = 30;
  while (w > 16 && rowsFor(w).reduce((a, b) => a + b, 0) < n) w--;
  const cap = rowsFor(w), rows = [];
  for (let left = n, r = 0; left > 0 && r < 4; r++) { rows.push(Math.min(cap[r], left)); left -= rows[r]; }
  let i = 0;
  const layers = rows.map((c, r) => {
    const base = 258 - r * w * .6, gap = w * 1.1;
    let g = '';
    for (let j = 0; j < c; j++) {
      const x = 110 + (j - (c - 1) / 2) * gap + (r % 2 ? w * .2 : 0);
      g += giftGroup(present(i++, x, base, w * (1 - r * .06)), x, base);
    }
    return g;
  });
  // upper rows first, so the front row covers where they rest
  return layers.reverse().join('');
}

// ---------------------------------------------------------------- little icons

const ICONS = {
  // a crescent moon with a tiny star: "sleeps until the first door"
  moon: '<path d="M19 2a14 14 0 1 0 11 22.5A11 11 0 0 1 19 2Z" fill="#f2c14e"/><path d="M26 6l1 2.2 2.4.3-1.8 1.6.5 2.3-2.1-1.2-2.1 1.2.5-2.3-1.8-1.6 2.4-.3Z" fill="#ffe7ad"/>',
  // a little arched door with a wreath: "next door"
  door: '<path d="M7 30V14a9 9 0 0 1 18 0v16Z" fill="#c8423c"/><path d="M7 30V14a9 9 0 0 1 18 0v16" fill="none" stroke="#7a2420" stroke-width="2"/><circle cx="16" cy="15" r="4.2" fill="none" stroke="#2f7d5a" stroke-width="2.6"/><circle cx="16" cy="11" r="1.2" fill="#f2c14e"/><circle cx="21" cy="22" r="1.3" fill="#f2c14e"/>',
  // a snowflake drawn with lines: chapters still to come
  flake: '<g stroke="#ffffff" stroke-width="2" stroke-linecap="round" fill="none"><path d="M16 3v26M4.7 9.5l22.6 13M4.7 22.5l22.6-13"/><path d="M12.5 5.5 16 8l3.5-2.5M12.5 26.5 16 24l3.5 2.5M5.2 13.7 8.6 15.7 8.4 11.6M26.8 18.3 23.4 16.3l.2 4.1M5.2 18.3l3.4-2 -.2 4.1M26.8 13.7l-3.4 2 .2-4.1"/></g>',
  // read aloud: a little speaker with sound waves
  speak: '<path d="M5 12h5l7-6v20l-7-6H5Z" fill="#5b5773"/><path d="M21 11.5a6 6 0 0 1 0 9M24.5 8a11 11 0 0 1 0 16" fill="none" stroke="#5b5773" stroke-width="2.4" stroke-linecap="round"/>',
  // the story's friends, drawn so they match the storybook pages
  // (the head first, then the pointy hat sitting on top of it, so the whole hat shows)
  pip: '<path d="M5.5 18 L1.5 14 L7.5 16.5Z M26.5 18 L30.5 14 L24.5 16.5Z" fill="#f1b98f"/>'
    + '<circle cx="16" cy="20.5" r="9" fill="#f6c9a2"/>'
    + '<path d="M7.5 14.5 Q11 7 16 3.2 Q21 7 24.5 14.5 Z" fill="#2f8a5a"/><path d="M16 3.2 Q21 7 24.5 14.5 H18.5 Q18 8 16 3.2 Z" fill="#237049"/>'
    + '<circle cx="16" cy="3.4" r="2.6" fill="#fff" stroke="#d6bf94" stroke-width=".7"/><rect x="6" y="13.2" width="20" height="4.2" rx="2.1" fill="#c8423c"/>'
    + '<circle cx="12.4" cy="19.6" r="1.4" fill="#2a1d1a"/><circle cx="19.6" cy="19.6" r="1.4" fill="#2a1d1a"/>'
    + '<circle cx="10.4" cy="22.8" r="1.9" fill="#ef8f86" opacity=".7"/><circle cx="21.6" cy="22.8" r="1.9" fill="#ef8f86" opacity=".7"/>'
    + '<path d="M13 23.6 Q16 26.4 19 23.6" fill="none" stroke="#2a1d1a" stroke-width="1.4" stroke-linecap="round"/>',
  moss: '<g fill="none" stroke="#8a5a34" stroke-width="2.2" stroke-linecap="round"><path d="M10 11 Q6 6 7 1.8M8 6.5 L4 4.5M21.5 11 Q26 6 25 1.8M24 6.5 L28 4.5"/></g>'
    + '<ellipse cx="7.5" cy="13.5" rx="3.4" ry="2" fill="#a86a3c" transform="rotate(-25 7.5 13.5)"/><ellipse cx="24.5" cy="13.5" rx="3.4" ry="2" fill="#a86a3c" transform="rotate(25 24.5 13.5)"/>'
    + '<path d="M9 15 Q9 8 16 8 Q23 8 23 15 L21.5 25 Q16 31 10.5 25 Z" fill="#b97a47"/><ellipse cx="16" cy="25" rx="5.6" ry="4.3" fill="#e6c09a"/>'
    + '<circle cx="12.8" cy="15.6" r="1.4" fill="#2a1d1a"/><circle cx="19.2" cy="15.6" r="1.4" fill="#2a1d1a"/>'
    + '<circle cx="16" cy="22.6" r="2.7" fill="#d63a33"/><circle cx="15.2" cy="21.8" r=".8" fill="#fff" opacity=".8"/>',
  spark: '<path d="M16 2.5 L19.9 10.6 L28.8 11.8 L22.3 18 L23.9 26.9 L16 22.6 L8.1 26.9 L9.7 18 L3.2 11.8 L12.1 10.6 Z" fill="#f6c443" stroke="#d99a1c" stroke-width="1.4" stroke-linejoin="round"/>'
    + '<circle cx="13.3" cy="15.4" r="1.3" fill="#5a3a06"/><circle cx="18.7" cy="15.4" r="1.3" fill="#5a3a06"/>'
    + '<path d="M13.8 18.6 Q16 20.6 18.2 18.6" fill="none" stroke="#5a3a06" stroke-width="1.2" stroke-linecap="round"/><circle cx="11.4" cy="17.8" r="1.2" fill="#f08a6a" opacity=".55"/><circle cx="20.6" cy="17.8" r="1.2" fill="#f08a6a" opacity=".55"/>',
  shine: '<circle cx="16" cy="16" r="15" fill="#ffd54f" opacity=".25"/><path d="M16 2.5 L19.9 10.6 L28.8 11.8 L22.3 18 L23.9 26.9 L16 22.6 L8.1 26.9 L9.7 18 L3.2 11.8 L12.1 10.6 Z" fill="#ffd54f" stroke="#fff3c4" stroke-width="1.4" stroke-linejoin="round"/>'
    + '<circle cx="13.3" cy="15.4" r="1.3" fill="#5a3a06"/><circle cx="18.7" cy="15.4" r="1.3" fill="#5a3a06"/><path d="M13.4 18.4 Q16 21.2 18.6 18.4" fill="none" stroke="#5a3a06" stroke-width="1.3" stroke-linecap="round"/>',
  snow: '<g stroke="#6f9be0" stroke-width="2.2" stroke-linecap="round" fill="none"><path d="M16 3v26M4.7 9.5l22.6 13M4.7 22.5l22.6-13"/><path d="M12.5 5.5 16 8l3.5-2.5M12.5 26.5 16 24l3.5 2.5M5.2 13.7 8.6 15.7 8.4 11.6M26.8 18.3 23.4 16.3l.2 4.1M5.2 18.3l3.4-2 -.2 4.1M26.8 13.7l-3.4 2 .2-4.1"/></g>',
};

/** the story's picture symbols that have a drawing; anything else stays as it is */
const STORY_ART = { '🧝': 'pip', '🦌': 'moss', '⭐': 'spark', '🌟': 'shine', '🌙': 'moon', '❄️': 'snow' };
export function storyArt(sym) {
  return STORY_ART[sym] ? icon(STORY_ART[sym], 'story-art') : null;
}

/** a small inline icon, sized by CSS (1em by default) */
export function icon(name, cls = '') {
  return svg('0 0 32 32', ICONS[name] || '', 'icon icon-' + name + (cls ? ' ' + cls : ''));
}
