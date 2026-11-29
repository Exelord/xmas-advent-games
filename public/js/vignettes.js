// A little storybook picture for every chapter of the story (and the opening and ending):
// Pip, Moss and Spark in a small scene above the chapter's verse. Built from
// the drawings in art.js (cached images) with a few drawn touches on top
// (baubles on antlers, a cocoa moustache, a snowy nose). All static.

import { artURL, face } from './art.js';

const INK = '#3b2a4d';
const st = fill => `fill="${fill}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"`;
const ball = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" ${st(c)}/><rect x="${x - r * .3}" y="${y - r - 3}" width="${r * .6}" height="4" rx="1" fill="#ffd23f" stroke="${INK}" stroke-width="2"/><ellipse cx="${x - r * .35}" cy="${y - r * .35}" rx="${r * .3}" ry="${r * .18}" fill="#fff" opacity=".75" transform="rotate(-35 ${x - r * .35} ${y - r * .35})"/>`;
const snowball = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="#b9c8e6" stroke-width="3"/>`;
const speed = `<path d="M10 40 H60 M20 56 H80 M6 72 H50" fill="none" stroke="#b9c8e6" stroke-width="7" stroke-linecap="round"/>`;
// a night sky over the snow (drawn first, behind everything), with a few tiny stars
const nightSky = (stars = [[8, 14], [22, 30], [36, 10], [64, 20], [78, 8], [92, 30], [50, 40]]) => ['svg', 50, 0, 'full', { z: 0, svg:
  `<rect x="0" y="0" width="100" height="62" fill="#2f3a6b"/>` + stars.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.1" fill="#fff6c8"/>`).join('') }];
const zz = (x, y, k = 1) => `<g fill="#7d8fc2" font-family="Nunito, sans-serif" font-weight="900"><text x="${x}" y="${y}" font-size="${16 * k}">z</text><text x="${x + 12 * k}" y="${y - 14 * k}" font-size="${22 * k}">z</text><text x="${x + 28 * k}" y="${y - 32 * k}" font-size="${28 * k}">Z</text></g>`;
const word = (x, y, text, size = 22, fill = '#ff5d73', r = 0) => `<text x="${x}" y="${y}" font-size="${size}" font-family="Nunito, sans-serif" font-weight="900" fill="${fill}" stroke="#fff" stroke-width="3" paint-order="stroke" transform="rotate(${r} ${x} ${y})">${text}</text>`;
const bush = `<path d="M2 98 Q0 62 24 60 Q30 36 52 42 Q70 30 82 52 Q100 56 98 98 Z" fill="#3cb371" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="30" cy="74" r="3" fill="#ff5d73"/><circle cx="70" cy="70" r="3" fill="#ff5d73"/>`;

// [drawing, x (% of width), bottom (px), size (px), { r: degrees, f: flip, z, add: svg drawn on top in its 100x100 box }]
// or ['svg', x, bottom, size, { svg }] for a loose drawn bit
const SCENES = {
  // the opening: one frosty night a little star falls, bump, into a drift; Pip lifts her out and Moss comes along
  intro: [
    nightSky(),
    ['moon', 12, 52, 38, { r: -10 }],
    ['svg', 34, 40, 58, { svg: `<path d="M4 6 Q40 20 86 84" fill="none" stroke="#ffe9a8" stroke-width="6" stroke-linecap="round" stroke-dasharray="2 12" opacity=".85"/>` }],
    ['svg', 52, 0, 92, { svg: `<path d="M4 98 Q20 70 50 68 Q80 70 96 98 Z" fill="#fff" stroke="#c9d6ef" stroke-width="3"/>`, z: 3 }],
    ['star', 52, 14, 36, { r: 160, z: 2 }],
    ['elf', 30, 6, 50, { r: 6, z: 4 }],
    ['reindeer', 80, 4, 66, { f: true, z: 4 }],
  ],
  // the snow globe with a tiny village and the finest little tree: "That's it!"
  1: [
    ['elf', 14, 6, 48, { r: -4 }],
    ['globe', 46, 4, 84, { add: `<path d="M24 74 H76" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`
      + `<path d="M24 70 V60 L31 53 L38 60 V70 Z" fill="#e9a46a" stroke="${INK}" stroke-width="2"/><path d="M62 70 V62 L68 56 L74 62 V70 Z" fill="#ff8fb1" stroke="${INK}" stroke-width="2"/>`
      + `<path d="M50 26 L60 44 H55 L63 58 H56 L64 70 H36 L44 58 H37 L45 44 H40 Z" fill="#3cb371" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`
      + `<circle cx="46" cy="50" r="2.2" fill="#ff5d73"/><circle cx="55" cy="60" r="2.2" fill="#ffd23f"/><circle cx="44" cy="64" r="2.2" fill="#4a9eff"/>`
      + `<circle cx="30" cy="30" r="1.6" fill="#fff"/><circle cx="68" cy="28" r="1.8" fill="#fff"/><circle cx="58" cy="18" r="1.4" fill="#fff"/><circle cx="36" cy="44" r="1.4" fill="#fff"/>` }],
    ['star', 66, 58, 32, { r: -14, cls: 'top', z: 2 }],
    ['reindeer', 84, 4, 64, { f: true }],
  ],
  // the dark wood: Pip trips on a root, Moss lands in the brook, and click! the lights come on
  3: [
    nightSky([[10, 10], [30, 24], [88, 14], [72, 34]]),
    ['tree', 50, 4, 82, { add: `<path d="M30 40 Q50 50 70 40 M24 62 Q50 74 76 62" fill="none" stroke="${INK}" stroke-width="1.6"/>`
      + [[36, 44, '#ff5d73'], [50, 47, '#ffd23f'], [64, 44, '#6ee7b7'], [30, 66, '#ffd23f'], [44, 70, '#ff5d73'], [58, 70, '#6ee7b7'], [72, 66, '#4a9eff']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="${c}" stroke="${INK}" stroke-width="1.6"/>`).join('') }],
    ['elf', 18, 2, 46, { r: -32 }],
    ['svg', 80, 0, 76, { svg: `<ellipse cx="50" cy="92" rx="48" ry="9" fill="#8fd3ff" stroke="#5aa6ff" stroke-width="3"/><path d="M14 84 q6 -6 12 0 M70 82 q6 -6 12 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`, z: 2 }],
    ['reindeer', 80, 2, 60, { f: true }],
    ['star', 66, 62, 24, { r: 10, z: 2 }],
  ],
  // the snowman keeps watch while the friends sleep... and snores
  4: [
    nightSky(),
    ['snowman', 54, 4, 84, { add: zz(72, 34, .7) }],
    ['elf', 18, 2, 42, { r: -80, add: zz(60, 30, .55) }],
    ['reindeer', 84, 2, 54, { f: true }],
    ['star', 92, 50, 22, { r: 20 }],
  ],
  // Moss is SO hungry: a whole pile of carrots, crunch!
  5: [
    ['elf', 14, 6, 46, { r: 8 }],
    ['carrot', 34, 4, 34, { r: 70 }], ['carrot', 44, 4, 34, { r: -60 }], ['carrot', 39, 16, 34, { r: 100 }], ['carrot', 30, 14, 30, { r: 20 }],
    ['reindeer', 66, 4, 70, { add: `<path d="M50 82 L80 76" stroke="#ff9b3d" stroke-width="7" stroke-linecap="round"/>` + word(70, 40, 'crunch!', 16, '#ff9b3d', -10) }],
    ['star', 90, 46, 28, { r: -10 }],
  ],
  // a parcel on a stump: knock-knock! Someone's inside!
  6: [
    ['elf', 16, 6, 48, {}],
    ['svg', 46, 0, 60, { svg: `<path d="M18 98 V60 H82 V98 Z" fill="#a0603a" stroke="${INK}" stroke-width="3"/><ellipse cx="50" cy="60" rx="32" ry="8" fill="#d9984f" stroke="${INK}" stroke-width="3"/><ellipse cx="50" cy="60" rx="16" ry="4" fill="none" stroke="#a0603a" stroke-width="2"/>`, z: 0 }],
    ['gift', 46, 36, 44, { r: -8, add: word(-30, 20, 'knock!', 16, INK, -12) }],
    ['reindeer', 72, 4, 66, { f: true }],
    ['star', 92, 46, 26, { r: 12 }],
  ],
  // bells everywhere: Pip rings ting-ting, Moss bumps the big one, BONG!
  8: [
    ['svg', 50, 0, 'full', { svg: `<path d="M0 10 Q25 26 50 12 Q75 26 100 10" fill="none" stroke="#3cb371" stroke-width="5" vector-effect="non-scaling-stroke"/>`, z: 0 }],
    ['bell', 14, 62, 22, { r: -12 }], ['bell', 34, 58, 24, { r: 10 }], ['bell', 86, 60, 22, { r: 14 }],
    ['bell', 64, 48, 42, { r: -18, add: word(-46, 30, 'BONG!', 20, '#c8323f', -14) }],
    ['elf', 22, 6, 48, { add: `<path d="M84 46 l8 -6 M86 56 h10" stroke="#ffd23f" stroke-width="3" stroke-linecap="round"/>` }],
    ['star', 40, 22, 26, { r: 24 }],
    ['reindeer', 72, 4, 62, { r: -8 }],
  ],
  // peekaboo! Pip's elf cousins in the bushes
  9: [
    ['elf3', 26, 40, 38, { r: -10, z: 1 }],
    ['svg', 26, 0, 76, { svg: bush, z: 2 }],
    ['elf5', 76, 40, 36, { r: 12, z: 1 }],
    ['svg', 76, 0, 70, { svg: bush, z: 2 }],
    ['eyes', 60, 12, 20, { z: 3 }],
    ['elf', 50, 4, 50, { z: 4 }],
    ['star', 92, 54, 22, { r: -10 }],
  ],
  // the gingerbread house: Moss licks the chimney, "Stop!"
  10: [
    ['elf', 16, 6, 48, { add: word(64, 18, '!', 30, '#ff5d73', 10) }],
    ['house', 52, 4, 84, { add: `<path d="M10 48 Q20 56 30 48 Q40 56 50 48 Q60 56 70 48 Q80 56 90 48" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><rect x="62" y="16" width="10" height="20" fill="#a0603a" stroke="${INK}" stroke-width="2.6"/>`
      + `<rect x="42" y="66" width="16" height="26" rx="3" fill="#ff8fb1" stroke="${INK}" stroke-width="2.4"/><circle cx="30" cy="62" r="4" fill="#6ee7b7" stroke="${INK}" stroke-width="2"/><circle cx="70" cy="62" r="4" fill="#ffd23f" stroke="${INK}" stroke-width="2"/>` }],
    ['cat', 45, 60, 18, { r: -30 }],
    ['reindeer', 80, 18, 58, { f: true, r: -10 }],
    ['star', 94, 6, 24, {}],
  ],
  // a sky full of stars, and Spark's whole family waves back
  11: [
    nightSky([[6, 30], [18, 50], [44, 46], [58, 30], [86, 52], [96, 20]]),
    ['star', 22, 60, 18, { r: -10 }], ['star', 38, 74, 16, { r: 14 }], ['star', 56, 64, 20, {}], ['star', 74, 78, 14, { r: -8 }], ['star', 88, 66, 18, { r: 12 }],
    ['elf', 16, 4, 44, {}],
    ['star', 50, 10, 34, { r: -8, cls: 'top', z: 2 }],
    ['reindeer', 82, 4, 56, { f: true }],
  ],
  // the sparrows' feeder, and one fat bullfinch who ate for ten
  12: [
    ['svg', 50, 0, 'full', { svg: `<path d="M100 22 Q60 26 30 20" fill="none" stroke="#7a4a2a" stroke-width="6" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`, z: 0 }],
    ['bird', 52, 72, 24, {}], ['bird', 68, 74, 22, { f: true }], ['bird', 84, 70, 24, {}],
    ['svg', 38, 36, 40, { svg: `<path d="M50 0 V20" stroke="${INK}" stroke-width="3"/><path d="M14 40 L50 18 L86 40 Z" ${st('#c8423c')}/><rect x="22" y="40" width="56" height="34" fill="#fff4dd" stroke="${INK}" stroke-width="3"/><path d="M14 74 H86" stroke="${INK}" stroke-width="4"/><circle cx="40" cy="68" r="2.5" fill="#a0603a"/><circle cx="50" cy="66" r="2.5" fill="#a0603a"/><circle cx="60" cy="68" r="2.5" fill="#a0603a"/>` }],
    ['elf', 16, 6, 48, {}],
    ['bird', 66, 4, 44, { add: `<circle cx="50" cy="70" r="30" fill="#ff5d73" opacity=".35"/>` }],
    ['star', 92, 30, 24, { r: 12 }],
  ],
  // the northern lights: Spark spins and shines, Moss lands nose-first
  13: [
    nightSky([[6, 10], [94, 12], [50, 6]]),
    ['aurora', 50, 22, 96, { z: 0 }],
    ['elf', 16, 6, 46, {}],
    ['star', 44, 36, 34, { r: 30, cls: 'top', z: 2 }],
    ['reindeer', 76, 16, 58, { r: 150 }],
    ['svg', 76, 0, 50, { svg: `<path d="M10 96 Q50 60 90 96 Z" fill="#fff" stroke="#c9d6ef" stroke-width="3"/>`, z: 2 }],
  ],
  // snowflakes, each one different, just like our family
  14: [
    ['snowflake', 10, 62, 24, { r: 10 }], ['snowflake', 28, 50, 34, { r: -14 }], ['snowflake', 50, 68, 22, {}],
    ['snowflake', 66, 46, 30, { r: 20 }], ['snowflake', 86, 60, 36, { r: -8, add: face(50, 50, 1.2) }],
    ['elf', 22, 4, 44, {}],
    ['star', 50, 6, 28, { r: -6 }],
    ['reindeer', 76, 4, 54, { f: true }],
  ],
  // the penguins slide on their tummies, and so does Moss, woo!
  16: [
    ['svg', 50, 0, 'full', { svg: `<path d="M0 30 Q50 50 100 80 V100 H0 Z" fill="#fff" stroke="#c9d6ef" stroke-width="2" vector-effect="non-scaling-stroke"/>`, z: 0 }],
    ['penguin', 16, 54, 38, { r: 64 }],
    ['penguin', 36, 36, 40, { r: 66 }],
    ['reindeer', 62, 14, 56, { r: 70 }],
    ['penguin', 88, 6, 40, {}],
    ['star', 84, 60, 22, { r: 20 }],
  ],
  // frozen fingers? A penguin's red mittens with spots and pom-poms, so long!
  17: [
    ['penguin', 18, 4, 56, { f: true }],
    ['mitten', 38, 2, 40, { r: -8, add: `<circle cx="44" cy="40" r="4" fill="#fff"/><circle cx="58" cy="60" r="4" fill="#fff"/><circle cx="40" cy="70" r="4" fill="#fff"/>` }],
    ['elf', 56, 6, 52, {}],
    ['mitten', 70, 2, 40, { r: 8, f: true, add: `<circle cx="44" cy="40" r="4" fill="#fff"/><circle cx="58" cy="60" r="4" fill="#fff"/><circle cx="40" cy="70" r="4" fill="#fff"/>` }],
    ['reindeer', 86, 4, 56, { f: true }],
    ['star', 94, 60, 20, {}],
  ],
  // the village tree, baubles on every branch, only the top still empty
  19: [
    ['house', 10, 4, 40, {}], ['house', 92, 4, 38, {}],
    ['tree', 50, 4, 80, { add: [[38, 50, '#ff5d73'], [60, 44, '#4a9eff'], [32, 70, '#ffd23f'], [52, 64, '#6ee7b7'], [70, 72, '#ff5d73'], [46, 84, '#b07bff']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="5" fill="${c}" stroke="${INK}" stroke-width="1.8"/>`).join('')
      + `<circle cx="50" cy="4" r="7" fill="none" stroke="#ffd23f" stroke-width="2" stroke-dasharray="3 3"/>` }],
    ['elf', 28, 6, 44, { r: 6 }],
    ['reindeer', 72, 4, 56, { f: true, add: ball(16, 10, 7, '#ffd23f') }],
    ['star', 68, 66, 24, { r: -14, cls: 'top', z: 2 }],
  ],
  // the champion on four skates: wobble, wobble, BUMP! Bravo!
  21: [
    ['svg', 50, 0, 'full', { svg: `<ellipse cx="50" cy="96" rx="48" ry="22" fill="#cfe9ff" stroke="#8fb8e8" stroke-width="2" vector-effect="non-scaling-stroke"/><path d="M30 92 Q42 86 54 92 M60 98 Q70 94 80 98" fill="none" stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke"/>`, z: 0 }],
    ['elf', 14, 6, 48, { add: word(66, -4, 'bravo!', 18, '#ff5d73', -8) }],
    ['reindeer', 56, 12, 64, { r: -24 }],
    ['skate', 48, 2, 22, { r: -20 }], ['skate', 64, 4, 22, { r: 10 }],
    ['star', 88, 40, 26, { r: 16 }],
  ],
  // Santa counts the chimneys with his very long list
  23: [
    ['house', 10, 4, 36, {}], ['house', 26, 4, 30, {}],
    ['elf', 42, 6, 44, {}],
    ['santa', 70, 4, 66, {}],
    ['svg', 86, 0, 40, { svg: `<path d="M20 10 H60 V96 H24 Q16 96 16 88 Z" fill="#fff4dd" stroke="${INK}" stroke-width="3"/><path d="M26 24 H52 M26 36 H48 M26 48 H52 M26 60 H44 M26 72 H50 M26 84 H46" stroke="#b9a07a" stroke-width="3" stroke-linecap="round"/>`, z: 2 }],
    ['star', 58, 56, 22, { r: -10, cls: 'top', z: 2 }],
  ],

  // Moss catches the baubles: three on his antlers, one on top
  2: [
    ['elf', 20, 6, 50, { r: -6 }],
    ['reindeer', 52, 4, 74, { add: ball(16, 10, 8, '#ff5d73') + ball(84, 10, 8, '#4a9eff') + ball(10, 30, 7, '#ffd23f') + ball(50, 18, 8, '#6ee7b7') }],
    ['star', 82, 44, 32, { r: 12 }],
    ['redBall', 93, 4, 22, { r: 30 }],
  ],
  // Granny Bear's gingerbread: Moss eats a hundred in a row
  7: [
    ['teddy', 20, 6, 64, { add: `<path d="M26 26 Q50 2 74 26 Q62 20 50 22 Q38 20 26 26 Z" fill="#ff9ec4" stroke="${INK}" stroke-width="3"/><circle cx="50" cy="10" r="4" fill="#fff" stroke="${INK}" stroke-width="2"/>` }],
    ['svg', 46, 2, 54, { svg: `<ellipse cx="50" cy="88" rx="46" ry="9" ${st('#fff')}/>` }],
    ['roundCookie', 39, 7, 26, {}], ['roundCookie', 53, 7, 26, { r: 20 }], ['roundCookie', 46, 21, 26, { r: -15 }],
    ['reindeer', 75, 4, 68, { add: `<circle cx="50" cy="88" r="11" ${st('#d9984f')}/><circle cx="46" cy="86" r="2" fill="${INK}"/><circle cx="54" cy="90" r="2" fill="${INK}"/><circle cx="66" cy="96" r="2.5" fill="#d9984f"/><circle cx="34" cy="98" r="2" fill="#d9984f"/>` }],
    ['star', 93, 48, 26, { r: -10 }],
  ],
  // the big hill: one, two, three, WHEE!
  15: [
    ['svg', 50, 0, 'full', { svg: `<path d="M0 8 Q50 30 100 70 V100 H0 Z" fill="#fff" stroke="#c9d6ef" stroke-width="2" vector-effect="non-scaling-stroke"/>`, z: 0 }],
    ['svg', 20, 50, 40, { svg: speed }],
    ['elf', 45, 54, 34, { r: 14, z: 2 }],
    ['reindeer', 66, 36, 40, { r: 14, z: 4 }],
    ['star', 80, 52, 24, { r: 30, z: 4 }],
    ['sleigh', 56, 2, 92, { r: 18, z: 3 }],
  ],
  // hot cocoa and a brown moustache, as bushy as a walrus wears
  18: [
    ['elf', 14, 6, 46, {}],
    ['mug', 36, 4, 48, {}],
    ['reindeer', 64, 4, 72, { add: `<path d="M24 78 Q32 66 44 72 Q50 64 56 72 Q68 66 76 78 Q66 86 56 80 Q50 88 44 80 Q34 86 24 78 Z" ${st('#7a4a2a')}/><path d="M24 78 q-8 -2 -8 -10 M76 78 q8 -2 8 -10" fill="none" stroke="#7a4a2a" stroke-width="5" stroke-linecap="round"/>` }],
    ['star', 90, 46, 28, { r: 10 }],
  ],
  // the snowball fight: splat, right on Moss's nose
  20: [
    ['elf', 16, 6, 52, { r: -8 }],
    ['svg', 38, 34, 48, { svg: snowball(20, 60, 10) + snowball(56, 40, 12) + snowball(84, 70, 9) + `<path d="M8 76 q10 -8 20 -4" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>` }],
    ['reindeer', 66, 4, 72, { add: `<circle cx="50" cy="66" r="10" fill="#fff" stroke="#b9c8e6" stroke-width="3"/><circle cx="38" cy="60" r="3" fill="#fff"/><circle cx="63" cy="58" r="2.5" fill="#fff"/><circle cx="60" cy="76" r="2" fill="#fff"/>` }],
    ['star', 90, 44, 28, { r: -12 }],
  ],
  // Moss wrapped himself up, with a bow
  22: [
    ['elf', 16, 6, 50, {}],
    ['hammer', 32, 6, 30, { r: -20 }],
    ['reindeer', 62, 40, 56, { z: 0 }],
    ['gift', 62, 2, 64, { z: 2 }],
    ['star', 90, 44, 28, { r: 8 }],
  ],
  // Christmas Eve: Santa lifts Spark to the top of the tree
  24: [
    ['tree', 50, 4, 74, {}],
    ['star', 50, 64, 30, { cls: 'top', z: 2 }],
    ['santa', 80, 4, 58, {}],
    ['elf', 18, 4, 44, {}],
    ['reindeer', 32, 4, 50, { add: `<path d="M30 50 q-4 8 0 12 q4 -4 0 -12 Z" fill="#8fd3ff" stroke="${INK}" stroke-width="2"/>` }],
  ],
  // the ending: the ribbon flies off, and in the box, a photo of the whole family
  ending: [
    ['elf', 14, 6, 46, {}],
    ['gift', 44, 2, 50, { add: `<path d="M50 20 Q20 -40 -10 -20" fill="none" stroke="#ffd23f" stroke-width="5" stroke-linecap="round"/>` }],
    ['svg', 44, 40, 56, { svg: `<rect x="14" y="20" width="72" height="56" rx="4" fill="#fff" stroke="${INK}" stroke-width="3" transform="rotate(-6 50 48)"/><rect x="22" y="28" width="56" height="40" fill="#dbe5f7" transform="rotate(-6 50 48)"/>`
      + [[32, 54, '#f6c9a0'], [44, 50, '#d9a274'], [56, 50, '#fde0c5'], [68, 46, '#a8693f'], [38, 40, '#f6c9a0'], [62, 36, '#6e432a']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="6" fill="${c}" stroke="${INK}" stroke-width="1.8"/>`).join(''), z: 2 }],
    ['reindeer', 74, 4, 62, { f: true }],
    ['star', 92, 48, 26, { r: 10, cls: 'top', z: 2 }],
  ],
};

/** a small scene for this chapter, or null for the chapters that keep the plain picture row */
export function vignette(day) {
  const items = SCENES[day];
  if (!items) return null;
  const box = document.createElement('div');
  box.className = 'vignette';
  box.setAttribute('aria-hidden', 'true');
  let html = '';
  for (const [name, x, y, s, o = {}] of items) {
    const tf = `translateX(-50%)${o.r ? ` rotate(${o.r}deg)` : ''}${o.f ? ' scaleX(-1)' : ''}`;
    const size = s === 'full' ? 'width:100%;height:100%' : `width:${s}px;height:${s}px`;
    const style = `left:${x}%;bottom:${y}px;${size};transform:${tf};z-index:${o.z ?? 1}`;
    const body = name === 'svg' ? '' : `<img src="${artURL(name)}" alt="" draggable="false" decoding="async">`;
    const top = name === 'svg' ? o.svg : o.add;
    html += `<span class="v-item${o.cls ? ' ' + o.cls : ''}" style="${style}">${body}${top ? `<svg viewBox="0 0 100 100" preserveAspectRatio="none">${top}</svg>` : ''}</span>`;
  }
  box.innerHTML = html;
  return box;
}
