// No emoji on screen: every emoji the site uses is shown as a storybook
// drawing instead (same ink outline and warm colours as art.js).
//
// The code keeps using emoji as short names for things ('🎁', '👍', '🔒'),
// and iconize() swaps any emoji that reaches the page for an <img> of its
// drawing. startIconizer() watches the page so text set later (game HUDs,
// floating points, i18n strings) is swapped too, before it is painted.
//
//   UI_DRAWINGS     drawings added to art.js (buttons, signs, little faces)
//   UI_EMOJI        emoji -> drawing name, merged into art.js
//   iconImg(emoji)  an <img class="ico"> for one emoji (or null)
//   iconize(node)   swap the emoji in a subtree
//   startIconizer() keep the whole page emoji free

import { artFor, artURL, registerArt } from './art.js';
import { INK, SW, st, line, shine, face, starAt } from './shapes.js';
import { avatarSvg, KINDS } from './avatar.js';

// the ink, strokes and the one star are shared with every other drawing (shapes.js)
// a thick ink stroke with a coloured stroke on top: chunky arrows, ticks, crosses
const chunky = (d, c, w = 12) => `<path d="${d}" ${line(w + SW * 2)}/><path d="${d}" ${line(w, c)}/>`;
const heartPath = (x, y, k) => `M${x} ${y + 30 * k} C${x - 20 * k} ${y + 15 * k} ${x - 30 * k} ${y + 4 * k} ${x - 27 * k} ${y - 8 * k} C${x - 24 * k} ${y - 20 * k} ${x - 8 * k} ${y - 23 * k} ${x} ${y - 11 * k} C${x + 8 * k} ${y - 23 * k} ${x + 24 * k} ${y - 20 * k} ${x + 27 * k} ${y - 8 * k} C${x + 30 * k} ${y + 4 * k} ${x + 20 * k} ${y + 15 * k} ${x} ${y + 30 * k} Z`;
const heart = (x, y, k, c = '#ff5d73') => `<path d="${heartPath(x, y, k)}" ${st(c)}/>`;
// a mitten-y hand with a thumb: open palm, the base of a few gestures
const SKIN = '#f8cfae';
const cuff = (x, y, w, c = '#e8473f') => `<rect x="${x}" y="${y}" width="${w}" height="14" rx="6" ${st(c)}/>`;

// a round little face for the emotes (warm cream, rosy cheeks)
function emote(kind) {
  const base = `<circle cx="50" cy="52" r="40" ${st('#ffd98a')}/>` + shine(32, 32, 7);
  const cheeks = `<ellipse cx="27" cy="62" rx="7" ry="4.4" fill="#ff8fa3" opacity=".8"/><ellipse cx="73" cy="62" rx="7" ry="4.4" fill="#ff8fa3" opacity=".8"/>`;
  const dotEyes = `<ellipse cx="37" cy="46" rx="4" ry="5" fill="${INK}"/><ellipse cx="63" cy="46" rx="4" ry="5" fill="${INK}"/><circle cx="38.5" cy="44" r="1.5" fill="#fff"/><circle cx="64.5" cy="44" r="1.5" fill="#fff"/>`;
  const happyEyes = `<path d="M30 48 q7 -9 14 0 M56 48 q7 -9 14 0" ${line(3.6)}/>`;
  const grin = `<path d="M36 60 Q50 78 64 60 Z" fill="#c8423c" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
  const smile = `<path d="M40 62 q10 9 20 0" ${line(3.4)}/>`;
  switch (kind) {
    case 'happy': return base + cheeks + dotEyes + smile;
    case 'grin': return base + cheeks + happyEyes + grin;
    case 'laugh': return base + cheeks + `<path d="M30 42 l10 5 l-10 5 M70 42 l-10 5 l10 5" ${line(3.6)}/>` + grin;
    case 'love': return base + cheeks + heart(37, 44, .28, '#ff5d73') + heart(63, 44, .28, '#ff5d73') + smile
      + heart(84, 20, .26, '#ff8fb1') + heart(14, 26, .2, '#ff8fb1');
    case 'party': return base + cheeks + happyEyes + grin
      + `<path d="M34 24 L52 2 L62 22 Z" ${st('#5aa6ff')}/><circle cx="52" cy="3" r="5" ${st('#ffd23f')}/><path d="M42 16 l8 3 M47 9 l6 3" ${line(3, '#ffd23f')}/>`;
    case 'dizzy': return base + `<path d="M31 40 l12 12 M43 40 l-12 12 M57 40 l12 12 M69 40 l-12 12" ${line(3.6)}/><ellipse cx="50" cy="66" rx="6" ry="7" fill="#c8423c" stroke="${INK}" stroke-width="3"/>`
      + `<path d="M74 16 q8 -6 14 2 q-6 10 -14 2" ${line(2.6, '#b07bff')}/>`;
    case 'silly': return `<g transform="rotate(180 50 52)">${base + cheeks + dotEyes + smile}</g>`;
    case 'think': return base + dotEyes + `<path d="M40 64 q8 -4 18 0" ${line(3.4)}/>`
      + `<path d="M66 70 q12 -4 14 6 q-2 8 -12 6 Z" ${st(SKIN)}/>`
      + `<path d="M78 8 q12 -2 12 8 q0 6 -8 8 v5" ${line(4.4)}/><circle cx="82" cy="35" r="2.8" fill="${INK}"/>`;
    case 'kiss': return base + cheeks + dotEyes.replace(/<ellipse cx="63"[^>]*\/>|<circle cx="64.5"[^>]*\/>/g, '') + `<path d="M56 46 q7 -6 14 0" ${line(3.6)}/>`
      + `<path d="M46 60 q6 2 0 5 q6 2 0 5" ${line(3.2)}/>` + heart(76, 76, .3, '#ff5d73');
    case 'sleep': return base + `<path d="M30 48 q7 6 14 0 M56 48 q7 6 14 0" ${line(3.6)}/><ellipse cx="50" cy="66" rx="5" ry="4" fill="#c8423c" stroke="${INK}" stroke-width="2.6"/>`
      + `<path d="M70 4 h14 l-14 14 h14" ${line(3.6, '#5aa6ff')}/>`;
  }
  return base;
}

// a medal on a ribbon
const medal = (c, rim, n) => `<path d="M30 4 L46 42 L56 38 L42 4 Z" ${st('#5aa6ff')}/><path d="M70 4 L54 42 L44 38 L58 4 Z" ${st('#ff5d73')}/>`
  + `<circle cx="50" cy="64" r="30" ${st(c)}/><circle cx="50" cy="64" r="21" fill="none" stroke="${rim}" stroke-width="4"/>`
  + shine(38, 52, 6)
  + (n ? `<text x="50" y="76" text-anchor="middle" font-family="Georgia, serif" font-weight="900" font-size="32" fill="${rim}" stroke="${INK}" stroke-width="1.6">${n}</text>`
    : starAt(50, 66, 32, 'plain', '#fff6c8'));

// a padlock, shut or open
const lock = open => (open
  ? `<path d="M30 46 V30 Q30 10 50 10 Q70 10 70 30 V32" ${line(9 + SW * 2)}/><path d="M30 46 V30 Q30 10 50 10 Q70 10 70 30 V32" ${line(9, '#c9cfdc')}/>`
  : `<path d="M30 46 V30 Q30 10 50 10 Q70 10 70 30 V46" ${line(9 + SW * 2)}/><path d="M30 46 V30 Q30 10 50 10 Q70 10 70 30 V46" ${line(9, '#c9cfdc')}/>`)
  + `<rect x="16" y="42" width="68" height="50" rx="10" ${st('#ffc93c')}/>` + shine(28, 52, 5)
  + `<circle cx="50" cy="62" r="7" fill="${INK}"/><path d="M50 64 V78" ${line(6)}/>`;

// a speaker with 0, 1 or 2 sound waves (0 = muted: a grey speaker with a big red cross).
// The waves are cream with an ink outline, so they show on the night-blue
// buttons (plain ink waves vanished there and every state looked muted).
const speaker = n => `<path d="M10 38 H28 L54 16 V84 L28 62 H10 Z" ${st(n ? '#ffc93c' : '#a9b2c8')}/>` + shine(20, 46, 4)
  + (n === 0 ? chunky('M66 36 L90 64 M90 36 L66 64', '#ff5d73', 9)
    : chunky('M64 37 Q73 50 64 63', '#fff4dc', 7) + (n > 1 ? chunky('M76 24 Q92 50 76 76', '#fff4dc', 7) : ''));

const envelope = (seal) => `<rect x="8" y="22" width="84" height="60" rx="8" ${st('#fff4dc')}/>`
  + `<path d="M10 26 L50 56 L90 26" ${line()}/><path d="M10 80 L38 50 M90 80 L62 50" ${line(2.6)}/>`
  + (seal ? heart(50, 56, .38, '#ff5d73') : '');

// a pointing hand: a mitten with one finger out (dir: 1 up, -1 down)
// The pointing hand is Phosphor's "HandPointing" (duotone), MIT licence,
// (c) 2023 Phosphor Icons, https://phosphoricons.com, in our colours.
const PH_HAND_FILL = 'M216,116v36a80,80,0,0,1-80,80c-44.18,0-55.81-24-93.32-90a20,20,0,0,1,34.64-20L96,152V44a20,20,0,0,1,40,0v56a20,20,0,0,1,40,0v16a20,20,0,0,1,40,0Z';
const PH_HAND_LINE = 'M196,88a27.86,27.86,0,0,0-13.35,3.39A28,28,0,0,0,144,74.7V44a28,28,0,0,0-56,0v80l-3.82-6.13A28,28,0,0,0,35.73,146l4.67,8.23C74.81,214.89,89.05,240,136,240a88.1,88.1,0,0,0,88-88V116A28,28,0,0,0,196,88Zm12,64a72.08,72.08,0,0,1-72,72c-37.63,0-47.84-18-81.68-77.68l-4.69-8.27,0-.05A12,12,0,0,1,54,121.61a11.88,11.88,0,0,1,6-1.6,12,12,0,0,1,10.41,6,1.76,1.76,0,0,0,.14.23l18.67,30A8,8,0,0,0,104,152V44a12,12,0,0,1,24,0v68a8,8,0,0,0,16,0V100a12,12,0,0,1,24,0v20a8,8,0,0,0,16,0v-4a12,12,0,0,1,24,0Z';
const pointer = (dir = 1) => `<g transform="${dir < 0 ? 'rotate(180 50 50)' : ''}"><g transform="translate(-4 -4) scale(.43)">`
  + `<path d="${PH_HAND_FILL}" fill="${SKIN}"/><path d="${PH_HAND_LINE}" fill="${INK}"/></g>`
  + `<path d="M24 14 l8 5 M18 30 h9 M64 8 l7 -5" ${line(3.4, '#ffc93c')}/></g>`

const D = {
  // --- buttons
  check: () => `<circle cx="50" cy="50" r="42" ${st('#3cb371')}/>` + shine(30, 30, 7) + chunky('M30 52 L45 66 L72 36', '#fff', 10),
  cross: () => `<circle cx="50" cy="50" r="42" ${st('#ff5d73')}/>` + shine(30, 30, 7) + chunky('M34 34 L66 66 M66 34 L34 66', '#fff', 10),
  plus: () => `<circle cx="50" cy="50" r="42" ${st('#ffc93c')}/>` + shine(30, 30, 7) + chunky('M50 28 V72 M28 50 H72', '#fff', 11),
  play: () => `<path d="M30 14 Q22 10 22 20 V80 Q22 90 30 86 L84 56 Q92 50 84 44 Z" ${st('#3cb371')}/>` + shine(34, 30, 6),
  back: () => chunky('M80 82 V54 Q80 34 58 34 H24', '#ffc93c', 12) + `<path d="M36 12 L10 34 L36 56 Z" ${st('#ffc93c')}/>`,
  again: () => `<path d="M80 46 A30 30 0 1 1 64 22" ${line(12 + SW * 2)}/><path d="M80 46 A30 30 0 1 1 64 22" ${line(12, '#5aa6ff')}/>`
    + `<path d="M54 4 L84 18 L58 40 Z" ${st('#5aa6ff')}/>`,
  thumbsUp: () => `<path d="M40 44 L50 14 Q54 6 62 10 Q68 14 64 28 L60 40 H82 Q92 40 90 52 L84 80 Q82 88 72 88 H40 Z" ${st(SKIN)}/>`
    + `<path d="M66 52 H86 M64 64 H84 M62 76 H80" ${line(2.6)}/>`
    + `<rect x="12" y="40" width="28" height="52" rx="6" ${st('#5aa6ff')}/><circle cx="26" cy="80" r="3.4" fill="#fff"/>`,
  pencil: () => `<g transform="rotate(45 50 50)"><rect x="38" y="4" width="24" height="64" rx="3" ${st('#ffc93c')}/><rect x="38" y="4" width="24" height="12" rx="3" ${st('#ff8fb1')}/>`
    + `<path d="M38 68 L50 94 L62 68 Z" ${st('#f6d9b0')}/><path d="M46 86 L50 94 L54 86 Z" fill="${INK}"/><path d="M50 18 V66" ${line(2.4)} opacity=".5"/></g>`,
  link: () => `<g transform="rotate(-40 50 50)"><rect x="8" y="34" width="46" height="32" rx="16" ${line(9 + SW * 2)}/><rect x="8" y="34" width="46" height="32" rx="16" ${line(9, '#5aa6ff')}/>`
    + `<rect x="46" y="34" width="46" height="32" rx="16" ${line(9 + SW * 2)}/><rect x="46" y="34" width="46" height="32" rx="16" ${line(9, '#ffc93c')}/>`
    + `<path d="M54 34 V40" ${line(9, '#5aa6ff')}/></g>`,
  share: () => `<path d="M14 54 V84 Q14 92 22 92 H78 Q86 92 86 84 V54" ${line(9 + SW * 2)}/><path d="M14 54 V84 Q14 92 22 92 H78 Q86 92 86 84 V54" ${line(9, '#5aa6ff')}/>`
    + chunky('M50 66 V22', '#ffc93c', 11) + `<path d="M28 34 L50 6 L72 34 Z" ${st('#ffc93c')}/>`,
  backspace: () => `<path d="M34 18 H86 Q94 18 94 26 V74 Q94 82 86 82 H34 L6 50 Z" ${st('#fff4dc')}/>` + chunky('M46 36 L72 64 M72 36 L46 64', '#ff5d73', 8),
  lock: () => lock(false),
  unlock: () => lock(true),
  key2: () => lock(false) + starAt(82, 18, 34, 'plain', '#fff6c8'),
  eye: () => `<path d="M6 50 Q50 4 94 50 Q50 96 6 50 Z" ${st('#fff')}/><circle cx="50" cy="50" r="20" ${st('#5aa6ff')}/><circle cx="50" cy="50" r="9" fill="${INK}"/><circle cx="56" cy="44" r="4" fill="#fff"/>`,
  eyeShut: () => `<path d="M8 44 Q50 84 92 44" ${line(6)}/><path d="M24 60 L16 72 M40 68 L36 82 M60 68 L64 82 M76 60 L84 72" ${line(4.4)}/>`,
  clipboard: () => `<rect x="16" y="14" width="68" height="80" rx="8" ${st('#c98a55')}/><rect x="26" y="26" width="48" height="60" rx="4" ${st('#fff')}/>`
    + `<rect x="34" y="6" width="32" height="16" rx="6" ${st('#c9cfdc')}/><path d="M34 44 H66 M34 56 H66 M34 68 H56" ${line(3)}/>`,
  // --- mail and messages
  envelope: () => envelope(false),
  loveLetter: () => envelope(true),
  chat: () => `<path d="M50 10 C24 10 8 26 8 46 C8 60 16 70 28 76 L22 94 L46 82 Q48 82 50 82 C76 82 92 66 92 46 C92 26 76 10 50 10 Z" ${st('#7bd88f')}/>`
    + `<circle cx="32" cy="46" r="5" fill="${INK}"/><circle cx="50" cy="46" r="5" fill="${INK}"/><circle cx="68" cy="46" r="5" fill="${INK}"/>`,
  mailbox: () => `<path d="M24 92 V40 Q24 12 50 12 Q76 12 76 40 V92 Z" ${st('#e8473f')}/><rect x="16" y="84" width="68" height="12" rx="4" ${st('#3b3a5a')}/>`
    + `<rect x="32" y="34" width="36" height="8" rx="4" fill="${INK}"/><rect x="38" y="52" width="24" height="18" rx="3" ${st('#fff4dc')}/>`
    + `<rect x="18" y="28" width="64" height="5" rx="2.5" fill="#ffd23f" stroke="${INK}" stroke-width="2"/>` + shine(36, 22, 5),
  // --- time
  clock: () => `<circle cx="22" cy="18" r="10" ${st('#ffc93c')}/><circle cx="78" cy="18" r="10" ${st('#ffc93c')}/><circle cx="50" cy="54" r="38" ${st('#ff5d73')}/>`
    + `<circle cx="50" cy="54" r="29" ${st('#fff4dc')}/><path d="M50 54 V34 M50 54 L64 62" ${line(4.4)}/><circle cx="50" cy="54" r="4" fill="${INK}"/>`,
  hourglass: () => `<rect x="20" y="6" width="60" height="12" rx="5" ${st('#c98a55')}/><rect x="20" y="82" width="60" height="12" rx="5" ${st('#c98a55')}/>`
    + `<path d="M28 18 Q28 42 50 50 Q28 58 28 82 H72 Q72 58 50 50 Q72 42 72 18 Z" ${st('#dff1ff')}/>`
    + `<path d="M36 26 H64 Q62 40 50 46 Q38 40 36 26 Z M34 80 Q38 66 50 62 Q62 66 66 80 Z" fill="#ffc93c"/>`,
  // --- medals
  medalGold: () => medal('#ffd23f', '#e0a400', 1),
  medalSilver: () => medal('#dfe5ee', '#9aa6b8', 2),
  medalBronze: () => medal('#e8a06a', '#b0643a', 3),
  medal: () => medal('#ffd23f', '#e0a400', 0),
  // --- people and hands
  family: () => `<circle cx="26" cy="44" r="18" ${st('#f8cfae')}/><path d="M10 40 Q12 22 26 24 Q40 22 42 40 Q34 30 26 34 Q18 30 10 40 Z" ${st('#7a4524')}/>`
    + `<circle cx="74" cy="44" r="18" ${st('#f0c09a')}/><path d="M56 46 Q54 22 74 24 Q94 22 92 46 Q88 32 74 32 Q60 32 56 46 Z" ${st('#c0612b')}/>`
    + `<path d="M8 96 Q8 66 26 66 Q44 66 44 96 Z M56 96 Q56 66 74 66 Q92 66 92 96 Z" ${st('#5aa6ff')}/>`
    + `<circle cx="50" cy="66" r="14" ${st('#ffe3cc')}/><path d="M36 64 Q38 50 50 52 Q62 50 64 64 Q56 58 50 60 Q44 58 36 64 Z" ${st('#ecc565')}/>`
    + `<path d="M36 98 Q36 80 50 80 Q64 80 64 98 Z" ${st('#ff5d73')}/>`
    + face(26, 46, .5, { blush: true }) + face(74, 46, .5) + face(50, 68, .42),
  wave: () => `<path d="M30 92 V60 L18 42 Q14 34 22 32 Q28 30 32 38 L36 46 V16 Q36 8 43 8 Q50 8 50 16 V40 V10 Q50 2 57 2 Q64 2 64 10 V40 V16 Q64 8 71 8 Q78 8 78 16 V44 V26 Q78 20 84 20 Q90 20 90 28 V62 Q90 92 64 92 Z" ${st(SKIN)}/>`
    + `<path d="M4 20 q-2 10 4 16 M96 6 q4 8 0 16" ${line(3, '#ffc93c')}/>`,
  clap: () => `<g transform="translate(4 14) scale(.78) rotate(-16 50 50)">${D.wave().replace(/<path d="M4 20[^>]*>/, '')}</g>`
    + `<g transform="translate(96 14) scale(-.78 .78) rotate(-16 50 50)">${D.wave().replace(/<path d="M4 20[^>]*>/, '')}</g>`
    + `<path d="M50 2 V12 M36 6 L41 14 M64 6 L59 14" ${line(4, '#ffc93c')}/>`,
  hug: () => heart(50, 48, 1.15, '#ff5d73') + shine(32, 34, 6) + face(50, 50, .9)
    + `<path d="M8 50 Q20 74 40 70" ${line(9 + SW * 2)}/><path d="M8 50 Q20 74 40 70" ${line(9, SKIN)}/>`
    + `<path d="M92 50 Q80 74 60 70" ${line(9 + SW * 2)}/><path d="M92 50 Q80 74 60 70" ${line(9, SKIN)}/>`,
  pointUp: () => pointer(1),
  pointDown: () => pointer(-1),
  baby: null, granny: null, // drawn as avatars (see AVATAR_EMOJI)
  // --- odds and ends
  party: () => `<path d="M8 92 L34 30 L70 66 Z" ${st('#ffc93c')}/><path d="M18 68 L46 80 M26 50 L58 66" ${line(4, '#ff5d73')}/>`
    + `<path d="M50 22 Q56 8 70 12 M66 36 Q80 26 92 34 M58 6 l4 6 M84 12 l-2 8" ${line(4, '#5aa6ff')}/>`
    + `<circle cx="82" cy="54" r="5" ${st('#ff5d73', 'stroke-width="2"')}/><circle cx="42" cy="10" r="4" ${st('#3cb371', 'stroke-width="2"')}/>`
    + `<rect x="70" y="72" width="9" height="9" rx="2" transform="rotate(30 74 76)" ${st('#b07bff', 'stroke-width="2"')}/>`,
  sleep: () => `<path d="M14 54 H44 L14 88 H44" ${line(10 + SW * 2)}/><path d="M14 54 H44 L14 88 H44" ${line(10, '#bfe3ff')}/>`
    + `<path d="M58 14 H84 L58 42 H84" ${line(8 + SW * 2)}/><path d="M58 14 H84 L58 42 H84" ${line(8, '#bfe3ff')}/>`,
  online: () => `<circle cx="50" cy="50" r="30" ${st('#3cb371')}/>` + shine(40, 40, 6),
  antenna: () => `<path d="M50 54 L30 94 M50 54 L70 94 M36 82 H64" ${line(5)}/><path d="M20 50 A34 34 0 0 1 72 16 Z" ${st('#c9cfdc')}/><circle cx="50" cy="40" r="6" ${st('#ff5d73')}/>`
    + `<path d="M74 34 q8 6 4 16 M84 26 q14 12 6 30" ${line(3.4, '#5aa6ff')}/>`,
  puff: () => `<path d="M8 40 H60 Q76 40 76 26 Q76 14 64 14 Q54 14 54 24 M8 58 H80 Q94 58 94 72 Q94 84 82 84 Q72 84 72 74 M16 76 H48" ${line(7 + SW * 2)}/>`
    + `<path d="M8 40 H60 Q76 40 76 26 Q76 14 64 14 Q54 14 54 24 M8 58 H80 Q94 58 94 72 Q94 84 82 84 Q72 84 72 74 M16 76 H48" ${line(7, '#e8f6ff')}/>`,
  heartGold: () => heart(50, 48, 1.4, '#ffd23f') + shine(30, 32, 7) + face(50, 50, 1),
  hearts: () => heart(36, 54, .95, '#ff5d73') + heart(70, 30, .7, '#ff8fb1') + face(36, 56, .7),
  starEmpty: () => starAt(50, 50, 96, 'empty'),
  holly: () => `<path d="M50 56 C40 34 18 30 8 40 C18 42 16 52 24 56 C20 62 26 70 34 66 C38 74 48 70 50 56 Z" ${st('#3cb371')}/>`
    + `<path d="M50 56 C60 34 82 30 92 40 C82 42 84 52 76 56 C80 62 74 70 66 66 C62 74 52 70 50 56 Z" ${st('#2f9e5b')}/>`
    + `<circle cx="42" cy="62" r="10" ${st('#e8323f')}/><circle cx="58" cy="62" r="10" ${st('#e8323f')}/><circle cx="50" cy="74" r="10" ${st('#e8323f')}/>` + shine(46, 70, 3),
  paw: () => `<path d="M50 50 C30 50 20 70 24 82 C28 94 42 88 50 88 C58 88 72 94 76 82 C80 70 70 50 50 50 Z" ${st('#c98a55')}/>`
    + `<ellipse cx="20" cy="44" rx="9" ry="12" ${st('#c98a55')}/><ellipse cx="38" cy="24" rx="9" ry="12" ${st('#c98a55')}/><ellipse cx="62" cy="24" rx="9" ry="12" ${st('#c98a55')}/><ellipse cx="80" cy="44" rx="9" ry="12" ${st('#c98a55')}/>`,
  comb: () => `<path d="M58 58 L86 90" ${line(12 + SW * 2)}/><path d="M58 58 L86 90" ${line(12, '#c98a55')}/>`
    + `<ellipse cx="40" cy="40" rx="32" ry="26" transform="rotate(40 40 40)" ${st('#ff8fb1')}/>`
    + `<g fill="${INK}">${[[30, 24], [42, 28], [24, 36], [36, 40], [48, 44], [30, 52], [42, 56]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6"/>`).join('')}</g>` + shine(24, 22, 5),
  scarf: () => `<path d="M12 30 Q50 46 88 30 L86 50 Q50 64 14 50 Z" ${st('#e8473f')}/><path d="M58 50 L64 94 L82 90 L74 46 Z" ${st('#e8473f')}/>`
    + `<path d="M28 38 L26 54 M44 42 L44 58 M62 42 L64 56" ${line(4, '#fff')}/><path d="M62 70 L78 68" ${line(4, '#fff')}/><path d="M64 94 v6 M70 93 v6 M76 92 v6 M82 90 v6" ${line(3)}/>`,
  // the golden ticket (notched sides, a stub, punched holes)
  ticket: () => `<g transform="rotate(-14 50 50)"><path d="M10 28 H90 V42 A8 8 0 0 0 90 58 V72 H10 V58 A8 8 0 0 0 10 42 Z" ${st('#ffd23f')}/>`
    + `<path d="M68 30 V70" ${line(2.6)} stroke-dasharray="2 5"/><rect x="18" y="36" width="42" height="28" rx="4" fill="none" stroke="#b07420" stroke-width="2.4"/>`
    + `<circle cx="28" cy="50" r="3.6" fill="${INK}"/><circle cx="39" cy="44" r="3.6" fill="${INK}"/><circle cx="50" cy="54" r="3.6" fill="${INK}"/>`
    + starAt(79, 51, 20, 'plain', '#b07420') + `</g>` + shine(28, 30, 5),
  door: () => `<path d="M18 94 V40 Q18 8 50 8 Q82 8 82 40 V94 Z" ${st('#c8423c')}/><path d="M28 94 V44 Q28 18 50 18 Q72 18 72 44 V94" ${line(2.6)} opacity=".5"/>`
    + `<circle cx="50" cy="38" r="14" fill="none" stroke="#2f9e5b" stroke-width="7"/><circle cx="50" cy="38" r="14" fill="none" stroke="${INK}" stroke-width="2" opacity=".6"/>`
    + `<circle cx="44" cy="28" r="2.6" fill="#ff5d73"/><circle cx="58" cy="44" r="2.6" fill="#ff5d73"/><circle cx="66" cy="64" r="4" ${st('#ffd23f', 'stroke-width="2"')}/><rect x="10" y="90" width="80" height="8" rx="4" ${st('#fff')}/>`,
  // the little faces (reactions, toy workshop moods)
  faceHappyEmote: () => emote('happy'),
  faceGrin: () => emote('grin'),
  faceLaugh: () => emote('laugh'),
  faceLove: () => emote('love'),
  faceParty: () => emote('party'),
  faceDizzy: () => emote('dizzy'),
  faceSilly: () => emote('silly'),
  faceThink: () => emote('think'),
  faceKiss: () => emote('kiss'),
  faceSleep: () => emote('sleep'),
};
// the family photo album: a camera, a little stack of photos to play, a collage, save
D.camera = () => `<path d="M33 30 L40 17 H60 L67 30 Z" ${st('#3d6fc0')}/>`
  + `<rect x="8" y="28" width="84" height="58" rx="13" ${st('#5aa6ff')}/>`
  + `<path d="M16 38 Q18 33 24 33 H34" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".6"/>`
  + `<circle cx="50" cy="57" r="20" ${st('#eef3fb')}/><circle cx="50" cy="57" r="11.5" ${st(INK)}/><circle cx="45.5" cy="52.5" r="3.6" fill="#fff"/>`
  + `<rect x="72" y="35" width="12" height="7" rx="3" ${st('#ffd23f')}/>`;
D.slides = () => `<g transform="rotate(-11 36 52)"><rect x="10" y="16" width="50" height="62" rx="5" ${st('#f5ead6')}/><rect x="16" y="22" width="38" height="38" fill="#ff8fb1"/></g>`
  + `<g transform="rotate(7 62 48)"><rect x="34" y="12" width="52" height="64" rx="5" ${st('#fffaf0')}/><rect x="40" y="18" width="40" height="40" fill="#9fc5ff" stroke="${INK}" stroke-width="2"/><circle cx="53" cy="33" r="6" fill="#fff6c8"/><path d="M40 58 L54 44 L64 52 L72 46 L80 54 V58 Z" fill="#3cb371"/></g>`
  + `<circle cx="68" cy="76" r="17" ${st('#3dae72')}/><path d="M63 67 L79 76 L63 85 Z" fill="#fff"/>`;
D.collage = () => [[10, 12, '#ff8fb1', -6], [52, 10, '#9fc5ff', 5], [12, 52, '#ffd23f', 4], [52, 52, '#8fe0b0', -5]]
  .map(([x, y, c, r]) => `<g transform="rotate(${r} ${x + 19} ${y + 19})"><rect x="${x}" y="${y}" width="38" height="38" rx="4" ${st('#fffaf0')}/><rect x="${x + 5}" y="${y + 5}" width="28" height="22" fill="${c}"/></g>`).join('');
D.saveDown = () => `<path d="M14 58 V82 Q14 90 22 90 H78 Q86 90 86 82 V58" ${line(9 + SW * 2)}/><path d="M14 58 V82 Q14 90 22 90 H78 Q86 90 86 82 V58" ${line(9, '#3dae72')}/>`
  + chunky('M50 12 V58', '#3dae72', 11) + `<path d="M30 46 L50 70 L70 46 Z" ${st('#3dae72')}/>`;
for (const k of Object.keys(D)) if (!D[k]) delete D[k];
export const UI_DRAWINGS = D;

export const UI_EMOJI = {
  '✅': 'check', '✔️': 'check', '✖️': 'cross', '❌': 'cross', '➕': 'plus', '▶️': 'play', '▶': 'play', '↩️': 'back', '↩': 'back',
  '🔁': 'again', '🔄': 'again', '👍': 'thumbsUp', '✏️': 'pencil', '🔗': 'link', '📤': 'share', '📷': 'camera', '📸': 'camera', '🎞️': 'slides', '🎞': 'slides', '🖼️': 'collage', '🖼': 'collage', '📥': 'saveDown', '⌫': 'backspace',
  '🔒': 'lock', '🔓': 'unlock', '🔐': 'key2', '👁️': 'eye', '👁': 'eye', '🙈': 'eyeShut', '📋': 'clipboard',
  '✉️': 'envelope', '💌': 'loveLetter', '💬': 'chat', '📮': 'mailbox', '⏰': 'clock', '⏱️': 'clock', '⏳': 'hourglass',
  '🥇': 'medalGold', '🥈': 'medalSilver', '🥉': 'medalBronze', '🏅': 'medal',
  '👨‍👩‍👧‍👦': 'family', '👨‍👩‍👧': 'family', '👋': 'wave', '🙋': 'wave', '👏': 'clap', '🙌': 'clap', '🤗': 'hug',
  '👆': 'pointUp', '👇': 'pointDown', '🎉': 'party', '💤': 'sleep', '🟢': 'online', '📡': 'antenna', '💨': 'puff',
  '💛': 'heartGold', '💞': 'hearts', '☆': 'starEmpty', '🌿': 'holly', '🐾': 'paw', '💇': 'comb', '🧣': 'scarf', '🚪': 'door', '🎫': 'ticket', '🎟️': 'ticket',
  '😊': 'faceHappyEmote', '🙂': 'faceHappyEmote', '😄': 'faceGrin', '😀': 'faceGrin', '😆': 'faceLaugh', '🥰': 'faceLove', '😍': 'faceLove',
  '🥳': 'faceParty', '😵': 'faceDizzy', '🙃': 'faceSilly', '🤔': 'faceThink', '😘': 'faceKiss', '😴': 'faceSleep',
  '🎮': 'star', '🔇': 'speakerOff', '🔈': 'speakerLow', '🔉': 'speakerLow', '🔊': 'speakerHigh',
};
D.speakerOff = () => speaker(0);
D.speakerLow = () => speaker(1);
D.speakerHigh = () => speaker(2);
registerArt(UI_DRAWINGS, UI_EMOJI);

// emoji shown as a character from the avatar maker (every kind, plus a baby and a granny)
const AVATAR_EMOJI = { '👶': { face: '🧑1132001', hat: 'none', color: '#ff8fb1' }, '👵': { face: '🧑0542011', hat: 'none', color: '#b07bff' } };
const avatarURLs = new Map();
function avatarURL(e) {
  let u = avatarURLs.get(e);
  if (!u) {
    const ch = AVATAR_EMOJI[e] || { face: e, hat: 'none', color: '#5aa6ff' };
    // as an image the markup must be strict XML: one of each attribute per tag
    const svg = avatarSvg(ch, { blink: false }).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')
      .replace(/<(\w+)([^<>]*?)(\/?)>/g, (m, tag, attrs, end) => {
        const seen = new Map();
        for (const [, k, v] of attrs.matchAll(/([\w:-]+)="([^"]*)"/g)) { seen.delete(k); seen.set(k, v); }
        return `<${tag}${[...seen].map(([k, v]) => ` ${k}="${v}"`).join('')}${end}>`;
      });
    u = 'data:image/svg+xml,' + encodeURIComponent(svg);
    avatarURLs.set(e, u);
  }
  return u;
}

// one emoji (with its skin tones, joiners and variation selectors), or one of
// the few symbol stars and keys that fonts draw as emoji on some phones
export const EMOJI_RE = /(?:\p{Extended_Pictographic}|\p{Regional_Indicator})(?:️|︎|\p{Emoji_Modifier})*(?:‍\p{Extended_Pictographic}(?:️|︎|\p{Emoji_Modifier})*)*|[★☆⌫]️?/gu;
const HAS = /\p{Extended_Pictographic}|[★☆⌫]/u;
// symbols that are plain text, never swapped
const KEEP = new Set(['©', '®', '™', '↔', '↕']);

/** the image URL for an emoji, or null when we have nothing for it */
export function iconURL(e) {
  const bare = e.replace(/[︎️]/g, '');
  if (AVATAR_EMOJI[bare]) return avatarURL(bare);
  const name = artFor(e.replace(/\uFE0E/g, ''));
  if (name) return artURL(name);
  const kind = KINDS.find(k => k === e || k.replace(/\uFE0F/g, '') === bare);
  return kind ? avatarURL(kind) : null;
}

/** an <img> standing in for one emoji, or null */
export function iconImg(e) {
  const src = iconURL(e);
  if (!src) return null;
  const img = document.createElement('img');
  img.className = 'ico';
  img.src = src;
  img.alt = '';
  img.draggable = false;
  img.decoding = 'async';
  return img;
}

const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'NOSCRIPT']);
const TEXT_ONLY = new Set(['OPTION', 'TITLE']);
const missing = new Set();

function swapText(node) {
  const s = node.data;
  if (!HAS.test(s)) return;
  const parent = node.parentNode;
  if (!parent || SKIP.has(parent.nodeName)) return;
  const textOnly = TEXT_ONLY.has(parent.nodeName) || parent.namespaceURI === 'http://www.w3.org/2000/svg';
  const frag = document.createDocumentFragment();
  let last = 0, changed = false;
  for (const m of s.matchAll(EMOJI_RE)) {
    const e = m[0];
    if (KEEP.has(e)) continue;
    if (m.index > last) frag.append(s.slice(last, m.index));
    const img = textOnly ? null : iconImg(e);
    if (img) frag.append(img);
    else if (!textOnly && !missing.has(e)) { missing.add(e); console.warn('[icons] no drawing for', e); }
    last = m.index + e.length;
    changed = true;
  }
  if (!changed) return;
  if (last < s.length) frag.append(s.slice(last));
  // a lone space left between two pictures reads as a gap, keep it; trim the edges only
  parent.replaceChild(frag, node);
}

/** swap every emoji under `root` (an element or a text node) for its drawing */
export function iconize(root) {
  if (!root) return;
  if (root.nodeType === 3) { swapText(root); return; }
  if (root.nodeType !== 1 && root.nodeType !== 11) return;
  if (SKIP.has(root.nodeName)) return;
  if (!HAS.test(root.textContent)) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const found = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) if (HAS.test(n.data)) found.push(n);
  for (const n of found) swapText(n);
}

let observer = null;
/** keep the page free of emoji from now on (and swap what is already there) */
export function startIconizer(root = document.body) {
  if (observer || typeof MutationObserver === 'undefined') return;
  iconize(root);
  // pictures CSS can use: a door where someone is playing right now
  document.documentElement.style.setProperty('--ico-live', `url("${artURL('eyes')}")`);
  observer = new MutationObserver(list => {
    for (const r of list) {
      if (r.type === 'characterData') swapText(r.target);
      else for (const n of r.addedNodes) iconize(n);
    }
  });
  observer.observe(root, { childList: true, subtree: true, characterData: true });
}
