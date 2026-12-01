// Avatars: cosy Christmas characters drawn as small inline SVGs.
//
// A character is still { name, face, hat, color } so the server, the scores
// and every game keep working. `face` is a kind emoji (the old faces were just
// that), optionally followed by a short code of looks:
//
//   '🦊'          a fox with the default looks (every old character)
//   '🧑2513104'   kind + skin, hair, hair colour, eyes, mouth, extra, scarf
//
// One base-36 digit per look, so a face always fits the server's 16 chars.
// `hat` is a hat id ('santa', 'elf', ...); old emoji hats are mapped.
// `color` is the player's colour: the badge behind them and their scarf.

import { bringToLife } from './life.js';
import { starAt } from './shapes.js';

const OUT = '#4a2c2a';      // soft brown outline
const INK = '#2b1a17';      // eyes
const MOUTH = '#8a2b36';
const CHEEK = '#ff7d8f';

// ------------------------------------------------------------------ options

export const KINDS = ['🧑', '🧝', '⛄', '🍪', '🦌', '🐧', '🐻‍❄️', '🦊', '🐰', '🐱', '🐶', '🦉', '🐭', '🐼', '🐯', '🐨', '🐷', '🐵', '🐸'];
/** kinds where skin and hair can be picked */
export const PEOPLE = new Set(['🧑', '🧝']);

export const SKINS = ['#ffe3cc', '#f8c9a0', '#e8ac7e', '#c68a5e', '#98623f', '#6a4029'];
export const HAIR_STYLES = 8;     // short, tuft, bob, long, pigtails, bun, curly, grandpa
export const HAIR_COLORS = ['#3a2418', '#7a4524', '#c0612b', '#ecc565', '#f2ede4', '#a3a7ad', '#e0607e', '#5b8fe0'];
export const EYES = 6;            // dots, sparkly, happy, wink, sleepy, stars
export const MOUTHS = 6;          // smile, grin, oh, tongue, cat, toothy
export const EXTRAS = 6;          // none, glasses, freckles, beard, moustache, heart cheeks
export const SCARVES = 6;         // stripes, knit, snowflakes, candy cane, bow tie, jumper
export const HATS = ['none', 'santa', 'elf', 'beanie', 'bobble', 'muffs', 'antlers', 'crown', 'top', 'bow', 'holly', 'star'];

const LEGACY_HATS = { '🎩': 'top', '👑': 'crown', '🧢': 'bobble', '🎀': 'bow', '🎓': 'top' };
const KEYS = ['skin', 'hair', 'hairColor', 'eyes', 'mouth', 'extra', 'scarf'];
const DEFAULTS = { skin: 1, hair: 0, hairColor: 1, eyes: 0, mouth: 0, extra: 0, scarf: 0 };
const LIMITS = { skin: SKINS.length, hair: HAIR_STYLES, hairColor: HAIR_COLORS.length, eyes: EYES, mouth: MOUTHS, extra: EXTRAS, scarf: SCARVES };

/** Split a stored face into { kind, skin, hair, ... }. Unknown faces become a person. */
export function parseFace(face) {
  const s = String(face || '');
  const m = s.match(/^(.*?)([0-9a-z]*)$/u);
  let kind = m ? m[1] : s;
  const code = m ? m[2] : '';
  if (!KINDS.includes(kind)) kind = KINDS.includes(s) ? s : '🧑';
  const look = { kind };
  KEYS.forEach((k, i) => {
    const v = parseInt(code[i], 36);
    look[k] = Number.isFinite(v) && v < LIMITS[k] ? v : DEFAULTS[k];
  });
  return look;
}

/** Turn looks back into the stored face string. */
export function faceCode(look) {
  return look.kind + KEYS.map(k => (look[k] ?? DEFAULTS[k]).toString(36)).join('');
}

/** The kind emoji of a stored face (for names). */
export function kindOf(face) { return parseFace(face).kind; }

/** Hat id, with old emoji hats mapped. */
export function hatId(hat) {
  if (!hat) return 'none';
  if (LEGACY_HATS[hat]) return LEGACY_HATS[hat];
  return HATS.includes(hat) ? hat : 'none';
}

/** An emoji that stands for a hat, for games that throw hats around. */
export function hatEmoji(hat) {
  return { santa: '🎅', elf: '🧝', crown: '👑', top: '🎩', bow: '🎀', star: '⭐', antlers: '🦌', holly: '🌿' }[hatId(hat)] || '🎩';
}

/**
 * What must be unique inside a family: the kind for animals and snowmen (no two
 * cats), and kind + skin + hair for people and elves, so two people can both be
 * people but never look the same.
 */
export function faceKey(face) {
  const l = parseFace(face);
  return PEOPLE.has(l.kind) ? `${l.kind}${l.skin}${l.hair}${l.hairColor}` : l.kind;
}

// ------------------------------------------------------------------ colour helpers

function hex(c) {
  const m = /^#?([0-9a-f]{6})$/i.exec(c || '');
  const n = parseInt(m ? m[1] : 'e63946', 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}
function mix(a, b, t) {
  const A = hex(a), B = hex(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
const shade = (c, t) => mix(c, '#000000', t);
const tint = (c, t) => mix(c, '#ffffff', t);

// ------------------------------------------------------------------ kinds
// Each kind: fur colour, where the eyes and mouth sit, and pieces drawn behind
// the head (ears), on the face (muzzle, markings) and on top (nose).
// Heads are centred at (50, 50), about 26 across the radius.

const o = `stroke="${OUT}" stroke-width="2.2" stroke-linejoin="round"`;
const head = (fill, rx = 26, ry = 25, cy = 50) => `<ellipse cx="50" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${o}/>`;
const nose = (fill, r = 3.6, y = 57) => `<ellipse cx="50" cy="${y}" rx="${r * 1.2}" ry="${r}" fill="${fill}" ${o} stroke-width="1.6"/><ellipse cx="${48.6}" cy="${y - 1.2}" rx="1.3" ry="0.9" fill="#fff" opacity=".7"/>`;
const whiskers = y => `<g stroke="${OUT}" stroke-width="1.2" stroke-linecap="round" opacity=".6"><path d="M34 ${y}l-10 -2M34 ${y + 3}l-10 2M66 ${y}l10 -2M66 ${y + 3}l10 2"/></g>`;
const ear = (x, y, r, fill, inner) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${o}/>` + (inner ? `<circle cx="${x}" cy="${y}" r="${r * 0.55}" fill="${inner}"/>` : '');
const pointy = (side, fill, inner, tip) => {
  const s = side;  // -1 left, 1 right
  const p = (x, y) => `${50 + s * x} ${y}`;
  return `<path d="M${p(10, 30)} L${p(24, 10)} L${p(26, 36)} Z" fill="${fill}" ${o}/>` +
    (tip ? `<path d="M${p(19.5, 17)} L${p(24, 10)} L${p(24.8, 20)} Z" fill="${tip}"/>` : '') +
    (inner ? `<path d="M${p(14, 30)} L${p(22.5, 17)} L${p(23.5, 33)} Z" fill="${inner}"/>` : '');
};

const KIND = {
  '🧑': { person: true },
  '🧝': { person: true, elf: true },
  '⛄': {
    top: 25, mouthColor: INK,
    head: () => head('#fbfdff') + `<path d="M30 60 Q50 80 70 60 Q66 74 50 75 Q34 74 30 60Z" fill="#dbe7f5"/>`,
    nose: () => `<path d="M50 54 L66 58 L50 61 Z" fill="#ff8c2b" ${o} stroke-width="1.6"/>`,
  },
  '🍪': {
    top: 25, mouthColor: '#fff',
    head: () => head('#c97a3d') + `<path d="M31 42 q4 -6 8 0 t8 0 t8 0 t8 0 t8 0" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>` +
      `<circle cx="50" cy="69" r="2" fill="#e63946"/>`,
    cheek: '#ff6b6b',
  },
  '🦌': {
    top: 25,
    back: () => `<g fill="#8a5a33" ${o}><path d="M34 30 C26 18 24 10 28 4 C30 10 32 12 34 12 C33 7 35 3 38 2 C38 9 38 14 40 20 Z"/><path d="M66 30 C74 18 76 10 72 4 C70 10 68 12 66 12 C67 7 65 3 62 2 C62 9 62 14 60 20 Z"/></g>` +
      `<g ${o}><ellipse cx="22" cy="40" rx="10" ry="5" transform="rotate(-25 22 40)" fill="#a8703f"/><ellipse cx="78" cy="40" rx="10" ry="5" transform="rotate(25 78 40)" fill="#a8703f"/></g>`,
    head: () => head('#b07a46') + `<ellipse cx="50" cy="62" rx="14" ry="10" fill="#f1d6b0"/>`,
    nose: () => nose('#e63946', 4.6, 57) + `<circle cx="50" cy="57" r="8" fill="#ff3b4e" opacity=".18"/>`,
    mouthY: 66,
  },
  '🐧': {
    top: 25, eyeY: 47,
    head: () => head('#2e3350') + `<path d="M50 44 C45 35 31 37 32 52 C33 66 42 72 50 72 C58 72 67 66 68 52 C69 37 55 35 50 44Z" fill="#fff"/>`,
    nose: () => `<path d="M44 56 L56 56 L50 63 Z" fill="#ffa62b" ${o} stroke-width="1.6"/>`,
    mouthY: 67,
  },
  '🐻‍❄️': {
    top: 25,
    back: () => ear(30, 30, 8, '#f7f3ec', '#e8d8c6') + ear(70, 30, 8, '#f7f3ec', '#e8d8c6'),
    head: () => head('#f7f3ec') + `<ellipse cx="50" cy="61" rx="12" ry="9" fill="#fff" ${o} stroke-width="1.4"/>`,
    nose: () => nose('#3a2a2a', 3.4, 57),
    mouthY: 64,
  },
  '🦊': {
    top: 25,
    back: () => pointy(-1, '#ef8a3a', '#fff1e0', '#3a2418') + pointy(1, '#ef8a3a', '#fff1e0', '#3a2418'),
    head: () => head('#ef8a3a') + `<path d="M24 52 C30 58 40 56 50 64 C60 56 70 58 76 52 C74 66 62 75 50 75 C38 75 26 66 24 52Z" fill="#fff8ee"/>`,
    nose: () => nose('#3a2a2a', 3, 60),
    mouthY: 66,
  },
  '🐰': {
    top: 27, overEars: true,
    back: () => `<g ${o}><ellipse cx="38" cy="14" rx="7" ry="20" fill="#f4efe9" transform="rotate(-10 38 14)"/><ellipse cx="62" cy="14" rx="7" ry="20" fill="#f4efe9" transform="rotate(10 62 14)"/></g>` +
      `<ellipse cx="38" cy="15" rx="3.4" ry="14" fill="#ffc2cf" transform="rotate(-10 38 15)"/><ellipse cx="62" cy="15" rx="3.4" ry="14" fill="#ffc2cf" transform="rotate(10 62 15)"/>`,
    head: () => head('#f4efe9'),
    nose: () => `<path d="M46.5 56 L53.5 56 L50 59.5 Z" fill="#ff8fab" ${o} stroke-width="1.2"/>` + whiskers(59),
    mouthY: 63,
  },
  '🐱': {
    top: 25,
    back: () => pointy(-1, '#f2a65a', '#ffd0b5') + pointy(1, '#f2a65a', '#ffd0b5'),
    head: () => head('#f2a65a') + `<g fill="#d27a35"><path d="M46 26 L50 36 L54 26Z"/><path d="M38 28 L42 35 L44 27Z"/><path d="M62 28 L58 35 L56 27Z"/></g>` +
      `<ellipse cx="50" cy="62" rx="11" ry="8" fill="#fff4e6"/>`,
    nose: () => `<path d="M47 57 L53 57 L50 60 Z" fill="#ff8fab" ${o} stroke-width="1.2"/>` + whiskers(60),
    mouthY: 63,
  },
  '🐶': {
    top: 25,
    back: () => `<g ${o}><path d="M27 32 C14 30 10 50 16 62 C20 68 28 62 30 52 Z" fill="#8a5a35"/><path d="M73 32 C86 30 90 50 84 62 C80 68 72 62 70 52 Z" fill="#8a5a35"/></g>`,
    head: () => head('#e2ad72') + `<ellipse cx="60" cy="43" rx="8" ry="7" fill="#c98d52"/><ellipse cx="50" cy="62" rx="13" ry="9.5" fill="#fbe7cc"/>`,
    nose: () => nose('#3a2a2a', 4, 57),
    mouthY: 65,
  },
  '🦉': {
    top: 25, eyeY: 47, eyeDX: 11, eyeDisc: '#f8ecd2',
    back: () => `<g fill="#86562f" ${o}><path d="M28 36 L22 16 L40 28Z"/><path d="M72 36 L78 16 L60 28Z"/></g>`,
    head: () => head('#9c6b43') + `<path d="M30 64 Q50 80 70 64 Q64 76 50 76 Q36 76 30 64Z" fill="#c69a6a"/>`,
    nose: () => `<path d="M46 54 L54 54 L50 62 Z" fill="#ffb02e" ${o} stroke-width="1.4"/>`,
    mouthY: 67, cheekY: 62,
  },
  '🐭': {
    top: 27,
    back: () => ear(26, 28, 13, '#b9b3ae', '#ffc2cf') + ear(74, 28, 13, '#b9b3ae', '#ffc2cf'),
    head: () => head('#c3bdb7'),
    nose: () => `<circle cx="50" cy="58" r="3.4" fill="#ff8fab" ${o} stroke-width="1.2"/>` + whiskers(59),
    mouthY: 64,
  },
  '🐼': {
    top: 25, eyeRing: true,
    back: () => ear(29, 30, 8, '#2e2b2b') + ear(71, 30, 8, '#2e2b2b'),
    head: () => head('#fbfaf7') + `<g fill="#2e2b2b"><ellipse cx="39" cy="49" rx="7" ry="9" transform="rotate(30 39 49)"/><ellipse cx="61" cy="49" rx="7" ry="9" transform="rotate(-30 61 49)"/></g>`,
    nose: () => nose('#2e2b2b', 3.2, 58),
    mouthY: 64,
  },
  '🐯': {
    top: 25,
    back: () => ear(30, 30, 8, '#f39a35', '#fff1dd') + ear(70, 30, 8, '#f39a35', '#fff1dd'),
    head: () => head('#f39a35') + `<g fill="#3a2418"><path d="M46 25 L50 35 L54 25Z"/><path d="M25 46 L35 48 L25 52Z"/><path d="M75 46 L65 48 L75 52Z"/><path d="M27 56 L35 56 L28 60Z"/><path d="M73 56 L65 56 L72 60Z"/></g>` +
      `<ellipse cx="50" cy="62" rx="13" ry="9" fill="#fff8ee"/>`,
    nose: () => nose('#ff8fab', 3, 57) + whiskers(61),
    mouthY: 65,
  },
  '🐨': {
    top: 27,
    back: () => ear(25, 34, 13, '#a6adb6', '#f3f1ee') + ear(75, 34, 13, '#a6adb6', '#f3f1ee'),
    head: () => head('#aab1ba'),
    nose: () => `<ellipse cx="50" cy="57" rx="6" ry="7.5" fill="#3a3436" ${o} stroke-width="1.4"/><ellipse cx="48" cy="54" rx="1.6" ry="1.2" fill="#fff" opacity=".6"/>`,
    mouthY: 67,
  },
  '🐷': {
    top: 25,
    back: () => `<g fill="#f3a0ad" ${o}><path d="M28 36 L26 18 L42 28Z"/><path d="M72 36 L74 18 L58 28Z"/></g>`,
    head: () => head('#f8b9c2'),
    nose: () => `<ellipse cx="50" cy="59" rx="9" ry="6.5" fill="#f28c9c" ${o} stroke-width="1.6"/><ellipse cx="46.5" cy="59" rx="1.6" ry="2.4" fill="#a8485a"/><ellipse cx="53.5" cy="59" rx="1.6" ry="2.4" fill="#a8485a"/>`,
    mouthY: 68,
  },
  '🐵': {
    top: 25,
    back: () => ear(22, 50, 8, '#8b5a3c', '#e8c39a') + ear(78, 50, 8, '#8b5a3c', '#e8c39a'),
    head: () => head('#8b5a3c') + `<path d="M50 38 C46 32 32 34 32 46 C32 52 34 56 34 60 C36 70 44 74 50 74 C56 74 64 70 66 60 C66 56 68 52 68 46 C68 34 54 32 50 38Z" fill="#ecc89f"/>`,
    nose: () => `<g fill="${OUT}"><ellipse cx="47.5" cy="58" rx="1.3" ry="1.8"/><ellipse cx="52.5" cy="58" rx="1.3" ry="1.8"/></g>`,
    mouthY: 64,
  },
  '🐸': {
    top: 30, eyeY: 34, eyeDX: 13,
    back: () => `<g fill="#6cc06a" ${o}><circle cx="37" cy="34" r="10"/><circle cx="63" cy="34" r="10"/></g>`,
    head: () => head('#6cc06a', 27, 22, 54) + `<circle cx="37" cy="34" r="8.5" fill="#fff"/><circle cx="63" cy="34" r="8.5" fill="#fff"/>`,
    nose: () => `<g fill="#3c7a3a"><circle cx="47" cy="52" r="1.2"/><circle cx="53" cy="52" r="1.2"/></g>`,
    mouthY: 60, mouthW: 10, cheekY: 58,
  },
};

// ------------------------------------------------------------------ faces

function eye(x, y, type, side, ring) {
  const r = ring ? `<circle cx="${x}" cy="${y}" r="5.6" fill="#fff"/>` : '';
  const dot = (rx = 3.3, ry = 4) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${INK}"/><circle cx="${x + rx * 0.35}" cy="${y - ry * 0.4}" r="${rx * 0.38}" fill="#fff"/>`;
  const arc = (up = true) => `<path d="M${x - 4} ${y + (up ? 1.5 : -1)} Q${x} ${y + (up ? -4 : 3.5)} ${x + 4} ${y + (up ? 1.5 : -1)}" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`;
  switch (type) {
    case 1: return r + `<ellipse cx="${x}" cy="${y}" rx="4.6" ry="5.4" fill="${INK}"/><circle cx="${x + 1.6}" cy="${y - 2}" r="1.9" fill="#fff"/><circle cx="${x - 1.6}" cy="${y + 2}" r="0.9" fill="#fff"/>`;
    case 2: return r + arc(true);
    case 3: return r + (side > 0 ? arc(true) : dot());
    case 4: return r + arc(false) + `<path d="M${x - 4} ${y - 1} l-1.5 -1.5" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>`;
    case 5: {
      const pts = [];
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 2.2 : 5;
        pts.push((x + Math.cos(a) * rr).toFixed(1) + ' ' + (y + Math.sin(a) * rr).toFixed(1));
      }
      return r + `<path d="M${pts.join(' L')}Z" fill="#ffc93c" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>`;
    }
    default: return r + dot();
  }
}

function mouth(y, type, w = 6, color = MOUTH) {
  const line = c => `fill="none" stroke="${c}" stroke-width="2.3" stroke-linecap="round"`;
  const ink = color === MOUTH ? OUT : color;
  switch (type) {
    case 1: return `<path d="M${50 - w - 1} ${y - 1} Q50 ${y + 11} ${50 + w + 1} ${y - 1} Z" fill="${color === MOUTH ? MOUTH : ink}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/>` +
      (color === MOUTH ? `<path d="M${50 - 3.5} ${y + 5} Q50 ${y + 2} ${50 + 3.5} ${y + 5} Q50 ${y + 8} ${50 - 3.5} ${y + 5}Z" fill="#ff8fa0"/>` : '');
    case 2: return `<ellipse cx="50" cy="${y + 2}" rx="3" ry="3.6" fill="${color === MOUTH ? MOUTH : ink}" stroke="${ink}" stroke-width="1.4"/>`;
    case 3: return `<path d="M51 ${y + 1.5} q0 6 3.2 6 q3.2 0 3.2 -6 Z" fill="#ff7d93" stroke="${OUT}" stroke-width="1.2"/>` + `<path d="M${50 - w} ${y} Q50 ${y + 5} ${50 + w} ${y}" ${line(ink)}/>`;
    case 4: return `<path d="M${50 - w} ${y} Q${50 - w / 2} ${y + 4} 50 ${y} Q${50 + w / 2} ${y + 4} ${50 + w} ${y}" ${line(ink)}/>`;
    case 5: return `<path d="M${50 - w - 1} ${y - 1} Q50 ${y + 10} ${50 + w + 1} ${y - 1} Z" fill="${color === MOUTH ? MOUTH : ink}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/>` +
      `<path d="M${50 - w} ${y - 0.4} L${50 + w} ${y - 0.4} L${50 + w - 1.4} ${y + 2.4} L${50 - w + 1.4} ${y + 2.4}Z" fill="#fff"/>`;
    default: return `<path d="M${50 - w} ${y} Q50 ${y + 6} ${50 + w} ${y}" ${line(ink)}/>`;
  }
}

const heart = (x, y, s, fill) => `<path d="M${x} ${y + s * 0.9} C${x - s * 1.4} ${y - s * 0.1} ${x - s * 0.7} ${y - s} ${x} ${y - s * 0.3} C${x + s * 0.7} ${y - s} ${x + s * 1.4} ${y - s * 0.1} ${x} ${y + s * 0.9}Z" fill="${fill}"/>`;

// ------------------------------------------------------------------ hair (people)

function hairBack(style, c) {
  const f = `fill="${c}" ${o}`;
  switch (style) {
    case 2: return `<path d="M22 50 C20 26 34 18 50 18 C66 18 80 26 78 50 L78 66 C70 70 30 70 22 66Z" ${f}/>`;
    case 3: return `<path d="M22 48 C20 24 34 17 50 17 C66 17 80 24 78 48 L80 86 C66 92 34 92 20 86Z" ${f}/>`;
    case 4: return `<g ${f}><circle cx="19" cy="52" r="10"/><circle cx="81" cy="52" r="10"/></g>`;
    case 5: return `<circle cx="50" cy="17" r="10" ${f}/>`;
    case 6: return `<g ${f}>${[[26, 38], [24, 52], [28, 64], [74, 38], [76, 52], [72, 64], [34, 26], [66, 26], [50, 21]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9"/>`).join('')}</g>`;
    default: return '';
  }
}

function hairFront(style, c) {
  const f = `fill="${c}" ${o}`;
  const shine = `<path d="M38 26 Q46 22 54 23" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".35"/>`;
  switch (style) {
    case 1: return `<path d="M24 50 C22 30 34 21 50 21 C66 21 78 30 76 50 C74 42 70 37 64 35 C58 39 42 39 36 35 C30 38 26 43 24 50Z" ${f}/>` +
      `<path d="M42 24 L46 10 L50 22 L56 12 L57 25Z" ${f}/>`;
    case 2: return `<path d="M24 48 C23 28 36 21 50 21 C64 21 77 28 76 48 C74 40 72 38 70 37 L30 37 C28 38 26 40 24 48Z" ${f}/>` + shine;
    case 3: return `<path d="M24 52 C22 30 34 21 50 21 C66 21 78 30 76 52 C72 40 62 32 50 31 C40 32 30 38 24 52Z" ${f}/>` + shine;
    case 4: return `<path d="M24 50 C22 30 34 21 50 21 C66 21 78 30 76 50 C72 40 60 33 50 33 C40 33 28 40 24 50Z" ${f}/>` +
      `<g fill="#e63946"><circle cx="26" cy="47" r="2.6"/><circle cx="74" cy="47" r="2.6"/></g>`;
    case 5: return `<path d="M24 50 C22 30 34 22 50 22 C66 22 78 30 76 50 C72 38 60 32 50 32 C40 32 28 38 24 50Z" ${f}/>` + shine;
    case 6: return `<g ${f}>${[[33, 33], [42, 28], [50, 27], [58, 28], [67, 33]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7.5"/>`).join('')}</g>`;
    case 7: return `<g ${f}><path d="M24 52 C22 44 25 38 30 37 C31 42 30 48 28 54Z"/><path d="M76 52 C78 44 75 38 70 37 C69 42 70 48 72 54Z"/></g>` +
      `<path d="M40 30 Q47 26 54 27" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".55"/>`;
    default: return `<path d="M24 50 C22 30 34 21 50 21 C66 21 78 30 76 50 C74 40 68 35 60 33 C54 38 40 38 34 35 C29 39 26 44 24 50Z" ${f}/>` + shine;
  }
}

// ------------------------------------------------------------------ scarf + body

function body(scarf, color, uid) {
  const dark = shade(color, 0.22), light = tint(color, 0.75);
  const knit = '#f5ead6';
  let out = '';
  // the jumper
  const jumper = scarf === 5 ? color : knit;
  out += `<path d="M12 104 C14 84 30 76 50 76 C70 76 86 84 88 104Z" fill="${jumper}" ${o}/>`;
  if (scarf === 5) {
    out += `<path d="M18 92 L24 88 L30 92 L36 88 L42 92 L48 88 L54 92 L60 88 L66 92 L72 88 L78 92 L84 88" fill="none" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/>` +
      `<path d="M38 77 Q50 84 62 77" fill="none" stroke="${dark}" stroke-width="4" stroke-linecap="round"/>`;
    return out;
  }
  if (scarf === 4) {
    out += `<path d="M38 78 L50 86 L62 78" fill="#fff" ${o} stroke-width="1.6"/>` +
      `<path d="M50 84 L38 78 L38 92 Z M50 84 L62 78 L62 92 Z" fill="${color}" ${o} stroke-width="1.8"/><circle cx="50" cy="85" r="3.4" fill="${dark}" ${o} stroke-width="1.6"/>`;
    return out;
  }
  const pat = `sc${uid}`;
  const defs = {
    0: `<pattern id="${pat}" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="${color}"/><rect width="3.4" height="8" fill="#fff"/></pattern>`,
    1: `<pattern id="${pat}" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="${color}"/><path d="M0 4 L2 1 L4 4" fill="none" stroke="${dark}" stroke-width=".9"/></pattern>`,
    2: `<pattern id="${pat}" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="${color}"/><circle cx="2" cy="2" r="1.3" fill="#fff"/><circle cx="6" cy="6" r="1.3" fill="${light}"/></pattern>`,
    3: `<pattern id="${pat}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="#fff"/><rect width="3.4" height="7" fill="#e63946"/></pattern>`,
  };
  out += `<defs>${defs[scarf] || defs[0]}</defs>`;
  // tail, then the wrap around the neck
  out += `<path d="M58 82 L70 82 L72 100 L60 100Z" fill="url(#${pat})" ${o} stroke-width="1.8"/>` +
    `<path d="M61 100 l0 3 M65 100 l0 3 M69 100 l0 3" stroke="${scarf === 3 ? '#e63946' : color}" stroke-width="1.6" stroke-linecap="round"/>` +
    `<rect x="27" y="73" width="46" height="12" rx="6" fill="url(#${pat})" ${o} stroke-width="1.8"/>`;
  return out;
}

// ------------------------------------------------------------------ hats
// `t` is the top of the head (y). Hats may poke out of the round badge.

function hatSvg(hat, t, color) {
  const dark = shade(color, 0.25);
  switch (hat) {
    case 'santa': return `<path d="M26 ${t + 8} C30 ${t - 14} 50 ${t - 22} 66 ${t - 18} C76 ${t - 15} 82 ${t - 6} 84 ${t + 4} L74 ${t + 8} Z" fill="#d7263d" ${o}/>` +
      `<path d="M40 ${t - 10} Q54 ${t - 18} 66 ${t - 14}" fill="none" stroke="#fff" stroke-width="2" opacity=".3" stroke-linecap="round"/>` +
      `<rect x="22" y="${t + 2}" width="56" height="11" rx="5.5" fill="#fff" ${o}/><circle cx="84" cy="${t + 5}" r="6" fill="#fff" ${o}/>`;
    case 'elf': return `<path d="M27 ${t + 8} C32 ${t - 10} 40 ${t - 26} 22 ${t - 34} C46 ${t - 34} 66 ${t - 16} 73 ${t + 8} Z" fill="#2fa34f" ${o}/>` +
      `<path d="M25 ${t + 3} L75 ${t + 3} L76 ${t + 12} L24 ${t + 12} Z" fill="#e63946" ${o}/><path d="M24 ${t + 8} L76 ${t + 8}" stroke="#fff" stroke-width="2" stroke-dasharray="4 3"/>` +
      `<circle cx="22" cy="${t - 34}" r="4.6" fill="#ffd34d" ${o} stroke-width="1.6"/>`;
    case 'beanie': return `<path d="M25 ${t + 10} C24 ${t - 14} 76 ${t - 14} 75 ${t + 10} Z" fill="${dark}" ${o}/>` +
      `<path d="M38 ${t - 4} L38 ${t + 6} M50 ${t - 7} L50 ${t + 6} M62 ${t - 4} L62 ${t + 6}" stroke="#000" stroke-width="1.4" opacity=".18"/>` +
      `<rect x="23" y="${t + 4}" width="54" height="11" rx="4" fill="#f5ead6" ${o}/><path d="M30 ${t + 6}v7M36 ${t + 6}v7M42 ${t + 6}v7M48 ${t + 6}v7M54 ${t + 6}v7M60 ${t + 6}v7M66 ${t + 6}v7M72 ${t + 6}v7" stroke="#c9b99c" stroke-width="1.2"/>`;
    case 'bobble': return `<path d="M25 ${t + 10} C24 ${t - 16} 76 ${t - 16} 75 ${t + 10} Z" fill="${color}" ${o}/>` +
      `<path d="M27 ${t} L73 ${t} M29 ${t - 7} L71 ${t - 7}" stroke="#fff" stroke-width="3.4"/>` +
      `<circle cx="50" cy="${t - 15}" r="8.5" fill="#fff" ${o}/><rect x="23" y="${t + 4}" width="54" height="10" rx="4" fill="${dark}" ${o}/>`;
    case 'muffs': return `<path d="M22 ${t + 26} C20 ${t - 12} 80 ${t - 12} 78 ${t + 26}" fill="none" stroke="${dark}" stroke-width="5" stroke-linecap="round"/>` +
      `<g fill="#fff" ${o}><circle cx="22" cy="${t + 28}" r="9.5"/><circle cx="78" cy="${t + 28}" r="9.5"/></g><g fill="${color}"><circle cx="22" cy="${t + 28}" r="5"/><circle cx="78" cy="${t + 28}" r="5"/></g>`;
    case 'antlers': return `<g fill="#9a6538" ${o}><path d="M36 ${t + 4} C30 ${t - 8} 28 ${t - 16} 31 ${t - 22} C33 ${t - 16} 35 ${t - 14} 37 ${t - 14} C36 ${t - 19} 38 ${t - 23} 41 ${t - 24} C41 ${t - 16} 41 ${t - 10} 42 ${t - 2} Z"/>` +
      `<path d="M64 ${t + 4} C70 ${t - 8} 72 ${t - 16} 69 ${t - 22} C67 ${t - 16} 65 ${t - 14} 63 ${t - 14} C64 ${t - 19} 62 ${t - 23} 59 ${t - 24} C59 ${t - 16} 59 ${t - 10} 58 ${t - 2} Z"/></g>` +
      `<path d="M24 ${t + 14} C26 ${t - 2} 74 ${t - 2} 76 ${t + 14}" fill="none" stroke="#e63946" stroke-width="4" stroke-linecap="round"/>` +
      `<g fill="#2fa34f"><ellipse cx="45" cy="${t + 2}" rx="4" ry="2.2" transform="rotate(-20 45 ${t + 2})"/><ellipse cx="55" cy="${t + 2}" rx="4" ry="2.2" transform="rotate(20 55 ${t + 2})"/></g><circle cx="50" cy="${t + 3}" r="2.6" fill="#e63946"/>`;
    case 'crown': return `<path d="M30 ${t + 8} L28 ${t - 14} L39 ${t - 4} L50 ${t - 18} L61 ${t - 4} L72 ${t - 14} L70 ${t + 8} Z" fill="#ffc93c" ${o}/>` +
      `<path d="M30 ${t + 2} L70 ${t + 2}" stroke="#e8a317" stroke-width="2"/><circle cx="50" cy="${t - 3}" r="3.2" fill="#e63946" ${o} stroke-width="1.2"/>` +
      `<circle cx="39" cy="${t + 3}" r="2.2" fill="#2a9d8f"/><circle cx="61" cy="${t + 3}" r="2.2" fill="#457bf5"/><g fill="#fff8d6"><circle cx="28" cy="${t - 14}" r="2.2"/><circle cx="50" cy="${t - 18}" r="2.2"/><circle cx="72" cy="${t - 14}" r="2.2"/></g>`;
    case 'top': return `<rect x="34" y="${t - 22}" width="32" height="30" rx="3" fill="#2b2a33" ${o}/><rect x="34" y="${t - 2}" width="32" height="6" fill="#d7263d"/>` +
      `<ellipse cx="50" cy="${t + 8}" rx="26" ry="5" fill="#2b2a33" ${o}/><g fill="#2fa34f"><ellipse cx="60" cy="${t - 1}" rx="4" ry="2" transform="rotate(-30 60 ${t - 1})"/></g><circle cx="57" cy="${t + 1}" r="2" fill="#e63946"/>`;
    case 'bow': return `<g transform="translate(64 ${t + 2}) rotate(15)"><path d="M0 0 L-14 -9 L-14 9 Z M0 0 L14 -9 L14 9 Z" fill="#e63946" ${o}/><circle r="4.4" fill="#ff5a6e" ${o} stroke-width="1.6"/></g>`;
    case 'holly': return `<g transform="translate(36 ${t + 4}) rotate(-15)"><path d="M0 0 C-6 -4 -14 -2 -18 2 C-14 3 -12 6 -14 9 C-8 6 -4 6 0 0Z" fill="#2fa34f" ${o} stroke-width="1.6"/>` +
      `<path d="M0 0 C6 -4 14 -2 18 2 C14 3 12 6 14 9 C8 6 4 6 0 0Z" fill="#228a40" ${o} stroke-width="1.6"/><g fill="#e63946" ${o} stroke-width="1.2"><circle cx="-2" cy="-3" r="3"/><circle cx="3" cy="-4" r="3"/><circle cx="0.5" cy="1" r="3"/></g></g>`;
    // the same star as everywhere else (shapes.js), on a little gold headband
    case 'star': return `<path d="M24 ${t + 14} C26 ${t - 2} 74 ${t - 2} 76 ${t + 14}" fill="none" stroke="#e8a317" stroke-width="3.4" stroke-linecap="round"/>` +
      `<line x1="50" y1="${t + 2}" x2="50" y2="${t - 8}" stroke="#e8a317" stroke-width="2"/><circle cx="50" cy="${t - 16}" r="12" fill="#ffd84d" opacity=".35"/>` +
      starAt(50, t - 15, 24);
    default: return '';
  }
}

/** a hat on its own (the elf hat in the games is Filip's hat), top of the head at y = 14 */
export function hatMarkup(hat, color = '#e63946') { return hatSvg(hatId(hat), 14, color); }

// ------------------------------------------------------------------ render

let uidSeq = 0;

/** The SVG markup of a character (a 100x100 badge; hats may poke out the top). */
export function avatarSvg(ch, { blink = true, bare = false } = {}) {
  if (bare) blink = false;
  const look = parseFace(ch.face);
  const k = KIND[look.kind] || KIND['🧑'];
  const color = /^#[0-9a-f]{6}$/i.test(ch.color || '') ? ch.color : '#e63946';
  const hat = hatId(ch.hat);
  const uid = ++uidSeq;
  const skin = k.person ? SKINS[look.skin] : null;
  const hairC = HAIR_COLORS[look.hairColor];
  const eyeY = k.eyeY ?? (k.person ? 50 : 48);
  const dx = k.eyeDX ?? 9.5;
  const mouthY = k.mouthY ?? (k.person ? 61 : 63);
  const top = k.top ?? 25;

  let s = '';
  // badge (a bare character, the drawing art.js uses everywhere else, has no badge and no jumper)
  if (!bare) s += `<defs><radialGradient id="bg${uid}" cx="38%" cy="30%" r="75%"><stop offset="0" stop-color="${tint(color, 0.5)}"/><stop offset="1" stop-color="${color}"/></radialGradient>` +
    `<clipPath id="cl${uid}"><circle cx="50" cy="50" r="50"/></clipPath></defs>`;
  if (!bare) s += `<circle cx="50" cy="50" r="50" fill="url(#bg${uid})"/>`;
  if (!bare) s += `<g fill="#fff" opacity=".35"><circle cx="16" cy="30" r="1.6"/><circle cx="86" cy="22" r="1.3"/><circle cx="82" cy="62" r="1.6"/><circle cx="12" cy="64" r="1.2"/><circle cx="26" cy="12" r="1"/></g>`;

  // body (clipped to the badge)
  // the character moves inside its round frame (life.js), the frame itself stays still:
  // av-char-b is the body (clipped by the frame), av-char the head and mittens
  const still = 'style="transform-origin:50px 100px"';
  if (!bare) s += `<g clip-path="url(#cl${uid})"><g class="av-char-b" ${still}>${k.person ? hairBack(look.hair, hairC) : ''}${body(look.scarf, color, uid)}</g></g>`;
  s += `<g class="av-char" ${still}>`;

  // head (a little big, for a cosy chibi look)
  // Parts that come alive (life.js) sit in their own groups, each with its
  // pivot: av-head (tilts on the neck), av-ears, av-look > av-eyes, av-mouth, av-hat.
  const pivot = (x, y) => `style="transform-origin:${x}px ${y}px"`;
  s += `<g class="av-head" ${pivot(50, 74)}><g transform="translate(50 47) scale(1.08) translate(-50 -47)">`;
  if (k.person) {
    if (k.elf) s += `<g class="av-ears" ${pivot(50, 50)}><g fill="${skin}" ${o}><path d="M27 46 L8 36 L26 58Z"/><path d="M73 46 L92 36 L74 58Z"/></g><g fill="${CHEEK}" opacity=".35"><path d="M24 48 L13 40 L24 54Z"/><path d="M76 48 L87 40 L76 54Z"/></g></g>`;
    else s += `<g fill="${skin}" ${o}><circle cx="25" cy="52" r="5"/><circle cx="75" cy="52" r="5"/></g>`;
    s += `<rect x="44" y="68" width="12" height="8" fill="${shade(skin, 0.08)}"/>`;
    s += `<ellipse cx="50" cy="50" rx="25" ry="25.5" fill="${skin}" ${o}/>`;
  } else {
    if (k.back) s += `<g class="av-ears" ${pivot(50, 44)}>${k.back()}</g>`;
    s += k.head();
  }

  // cheeks
  const cy = k.cheekY ?? eyeY + 8;
  if (look.extra === 5) s += heart(50 - dx - 4, cy, 3.4, '#ff4d6d') + heart(50 + dx + 4, cy, 3.4, '#ff4d6d');
  else s += `<g fill="${k.cheek || CHEEK}" opacity=".45"><ellipse cx="${50 - dx - 4}" cy="${cy}" rx="4.6" ry="3.2"/><ellipse cx="${50 + dx + 4}" cy="${cy}" rx="4.6" ry="3.2"/></g>`;
  if (look.extra === 2) s += `<g fill="#b8693a" opacity=".75">${[-1, 1].map(sd => `<circle cx="${50 + sd * (dx + 2)}" cy="${cy - 1.5}" r=".9"/><circle cx="${50 + sd * (dx + 5)}" cy="${cy - 2.5}" r=".9"/><circle cx="${50 + sd * (dx + 4.5)}" cy="${cy + 0.8}" r=".9"/>`).join('')}</g>`;

  // eyes (life.js makes them blink together and look at neighbours)
  if (k.eyeDisc) s += `<g fill="${k.eyeDisc}" ${o} stroke-width="1.4"><circle cx="${50 - dx}" cy="${eyeY}" r="8.4"/><circle cx="${50 + dx}" cy="${eyeY}" r="8.4"/></g>`;
  // a living wink-face keeps both eyes open and really winks now and then (life.js)
  const winker = blink && look.eyes === 3;
  const eyeL = eye(50 - dx, eyeY, winker ? 0 : look.eyes, -1, k.eyeRing), eyeR = eye(50 + dx, eyeY, winker ? 0 : look.eyes, 1, k.eyeRing);
  const canBlink = look.eyes === 0 || look.eyes === 1 || look.eyes === 3 || look.eyes === 5;
  const one = (side, e) => `<g class="av-eye ${side}" ${pivot(side === 'l' ? 50 - dx : 50 + dx, eyeY)}>${e}</g>`;
  s += blink ? `<g class="av-look"><g class="av-eyes${canBlink ? ' can-blink' : ''}" ${pivot(50, eyeY)}>${one('l', eyeL)}${one('r', eyeR)}</g></g>` : eyeL + eyeR;

  // beard sits under the mouth and nose
  if (look.extra === 3) s += `<path d="M26 54 C28 66 34 82 50 84 C66 82 72 66 74 54 C68 62 60 60 50 60 C40 60 32 62 26 54Z" fill="#fbfbf8" ${o} stroke-width="1.8"/>`;
  if (k.person) s += `<ellipse cx="50" cy="${eyeY + 6}" rx="2.6" ry="2" fill="${shade(skin, 0.14)}"/>`;
  const m = mouth(mouthY, look.mouth, k.mouthW ?? 6, k.mouthColor || MOUTH);
  s += blink ? `<g class="av-mouth" ${pivot(50, mouthY + 1)}>${m}</g>` : m;
  if (k.nose) s += blink ? `<g class="av-nose">${k.nose()}</g>` : k.nose();
  if (look.extra === 4) {
    const mc = k.person ? hairC : '#5a3a26';
    s += `<path d="M50 ${mouthY - 3} C46 ${mouthY - 6} 40 ${mouthY - 5} 37 ${mouthY - 1} C41 ${mouthY - 2} 45 ${mouthY - 1} 50 ${mouthY - 1} C55 ${mouthY - 1} 59 ${mouthY - 2} 63 ${mouthY - 1} C60 ${mouthY - 5} 54 ${mouthY - 6} 50 ${mouthY - 3}Z" fill="${mc}" ${o} stroke-width="1.4"/>`;
  }
  if (look.extra === 1) s += `<g fill="#fff" fill-opacity=".18" stroke="${OUT}" stroke-width="1.9"><circle cx="${50 - dx}" cy="${eyeY}" r="7"/><circle cx="${50 + dx}" cy="${eyeY}" r="7"/></g><path d="M${50 - dx + 7} ${eyeY - 1} Q50 ${eyeY - 4} ${50 + dx - 7} ${eyeY - 1}" fill="none" stroke="${OUT}" stroke-width="1.9"/>`;

  if (k.person) s += hairFront(look.hair, hairC);
  const hs = hatSvg(hat, k.person ? 22 : top, color);
  if (hs) s += blink ? `<g class="av-hat${hat === 'antlers' ? ' av-ears' : ''}" ${pivot(50, (k.person ? 22 : top) + 10)}>${hs}</g>` : hs;
  s += `</g></g>`;
  // two mittens, tucked away until someone waves, high-fives or throws a snowball
  if (blink) s += [1, -1].map(sd => `<g class="av-hand ${sd > 0 ? 'r' : 'l'}" ${pivot(50 + sd * 33, 100)} opacity="0"><g transform="translate(${50 + sd * 34} 84) scale(${sd * 1.35} 1.35)">` +
    `<path d="M-6 -1 C-12 -2 -12 -9 -7 -9 L-5 -8 Z" fill="#f5ead6" ${o} stroke-width="1.8"/>` +
    `<rect x="-7" y="-15" width="14" height="19" rx="7" fill="#f5ead6" ${o} stroke-width="1.8"/><path d="M-3 -9 l3 -3 l3 3" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round"/>` +
    `<rect x="-7.5" y="2" width="15" height="6" rx="3" fill="${color}" ${o} stroke-width="1.6"/></g></g>`).join('');
  s += `</g>`;
  if (bare) return s;
  return `<svg class="av-svg" data-kind="${look.kind}" viewBox="0 0 100 100" overflow="visible" aria-hidden="true">${s}</svg>`;
}

/** Render a character as a round badge `size` px across. It comes alive
 *  (blinks, waves, plays with its neighbours) unless opts.blink is false. */
export function avatarEl(ch, size = 64, opts) {
  const el = document.createElement('div');
  el.className = 'avatar';
  el.style.width = el.style.height = size + 'px';
  el.innerHTML = avatarSvg(ch, opts);
  if (opts?.blink !== false) bringToLife(el);
  return el;
}
