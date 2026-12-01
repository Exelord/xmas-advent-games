// Storybook drawings for the games: round, friendly things with little faces,
// drawn once as SVG and used as cached images (cheap to move around, no
// filters). A 2 year old should want to tap every one of them.
//
//   artFor('🦌')        -> drawing name for an emoji, or null
//   artHTML(name, size) -> '<img ...>' markup for a sprite
//   artURL(name)        -> data: URL (for CSS backgrounds)
//
// Every drawing is 100x100 with a soft ink outline and warm colours.

const INK = '#3b2a4d';
const SW = 3.2;

// ---------------------------------------------------------------- pieces

const st = (fill, extra = '') => `fill="${fill}" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round" stroke-linecap="round" ${extra}`;
const line = (w = SW) => `fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;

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
const shine = (x, y, r = 6) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .6}" transform="rotate(-35 ${x} ${y})" fill="#fff" opacity=".7"/>`;

const starPath = (cx, cy, R, r, n = 5) => {
  let d = '';
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + i * Math.PI / n, rr = i % 2 ? r : R;
    d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rr).toFixed(1) + ' ' + (cy + Math.sin(a) * rr).toFixed(1);
  }
  return d + 'Z';
};
// a softer star: rounded points via a thick round-joined stroke of the same colour
const softStar = (cx, cy, R, fill, k = 1) => `<path d="${starPath(cx, cy, R * .9, R * .5)}" fill="${fill}" stroke="${fill}" stroke-width="${8 * k}" stroke-linejoin="round"/>`
  + `<path d="${starPath(cx, cy, R * .9, R * .5)}" fill="none" stroke="${INK}" stroke-width="${8 * k + SW * 2}" stroke-linejoin="round" opacity="0"/>`;
function roundStar(cx, cy, R, fill) {
  // outline first (wider), then the fill on top: a cartoon star with soft points
  const d = starPath(cx, cy, R * .86, R * .46);
  return `<path d="${d}" fill="${INK}" stroke="${INK}" stroke-width="${9 + SW * 2}" stroke-linejoin="round"/>`
    + `<path d="${d}" fill="${fill}" stroke="${fill}" stroke-width="9" stroke-linejoin="round"/>`;
}
void softStar;

function elf(skin = '#f6c9a0', hair = '#7a4a2a') {
  // the hat sits on top of the head (drawn after it), so the head never pokes through the hat
  return `<path d="M14 52 Q8 40 18 38 Q26 44 26 54 Z" ${st(skin)}/><path d="M86 52 Q92 40 82 38 Q74 44 74 54 Z" ${st(skin)}/>`
    + `<circle cx="50" cy="58" r="30" ${st(skin)}/>`
    + `<path d="M24 46 Q30 36 40 42 Q50 34 60 42 Q70 36 76 46" ${st(hair)}/>`
    + `<path d="M50 9 L78 40 H22 Z" ${st('#3aa35b')}/>`
    + `<circle cx="50" cy="9" r="6" ${st('#fff')}/>`
    + `<rect x="18" y="36" width="64" height="11" rx="5.5" ${st('#e8473f')}/>`
    + `<circle cx="34" cy="41.5" r="2.4" fill="#ffd84d"/><circle cx="50" cy="41.5" r="2.4" fill="#ffd84d"/><circle cx="66" cy="41.5" r="2.4" fill="#ffd84d"/>`
    + face(50, 60, 1.1, { mouth: 'open' });
}

// ---------------------------------------------------------------- drawings

const D = {
  star: () => roundStar(50, 54, 46, '#ffd23f') + `<path d="M34 34 l6 -8" ${line(3)} stroke="#fff" opacity=".7"/>` + face(50, 56, 1.05),
  shootingStar: () => `<path d="M8 86 Q30 70 46 58" fill="none" stroke="#ffe9a8" stroke-width="10" stroke-linecap="round" opacity=".7"/><path d="M14 92 Q34 80 48 66" fill="none" stroke="#ffd0e0" stroke-width="5" stroke-linecap="round" opacity=".7"/>`
    + roundStar(60, 42, 34, '#ffd23f') + face(60, 44, .8),
  sparkle: () => `<path d="M50 6 Q56 44 94 50 Q56 56 50 94 Q44 56 6 50 Q44 44 50 6 Z" ${st('#ffe680')}/><path d="M78 14 Q80 22 88 24 Q80 26 78 34 Q76 26 68 24 Q76 22 78 14 Z" fill="#fff" stroke="${INK}" stroke-width="2"/>` + face(50, 50, .75, { blush: false }),
  heart: () => `<path d="M50 88 C20 66 6 50 10 32 C14 14 38 10 50 28 C62 10 86 14 90 32 C94 50 80 66 50 88 Z" ${st('#ff5d73')}/>` + shine(30, 32, 7) + face(50, 50, 1),
  moon: () => `<path d="M64 8 A42 42 0 1 0 92 70 A34 34 0 1 1 64 8 Z" ${st('#ffe08a')}/>` + `<circle cx="30" cy="40" r="3" fill="#efc96a"/><circle cx="40" cy="78" r="4" fill="#efc96a"/>` + face(36, 58, .9, { sleepy: true }),
  snowflake: () => {
    let s = '';
    for (let i = 0; i < 6; i++) s += `<g transform="rotate(${i * 60} 50 50)"><path d="M50 50 V8 M50 22 L40 12 M50 22 L60 12 M50 34 L42 27 M50 34 L58 27" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/></g>`;
    for (let i = 0; i < 6; i++) s += `<g transform="rotate(${i * 60} 50 50)"><path d="M50 50 V8 M50 22 L40 12 M50 22 L60 12 M50 34 L42 27 M50 34 L58 27" fill="none" stroke="#bfe3ff" stroke-width="5" stroke-linecap="round"/></g>`;
    return s + `<circle cx="50" cy="50" r="17" ${st('#e8f6ff')}/>` + face(50, 49, .75);
  },
  tree: () => `<rect x="43" y="80" width="14" height="14" rx="2" ${st('#9a5b34')}/>`
    + `<path d="M50 8 L84 52 Q74 54 70 52 L90 82 Q50 90 10 82 L30 52 Q26 54 16 52 Z" ${st('#2f9e5b')}/>`
    + `<path d="M24 80 Q50 86 76 80" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".5"/>`
    + `<circle cx="28" cy="74" r="4.5" ${st('#ff5d73', 'stroke-width="2"')}/><circle cx="74" cy="72" r="4.5" ${st('#ffd23f', 'stroke-width="2"')}/><circle cx="66" cy="44" r="4" ${st('#5aa6ff', 'stroke-width="2"')}/><circle cx="34" cy="46" r="4" ${st('#ffd23f', 'stroke-width="2"')}/>`
    + roundStar(50, 10, 11, '#ffd23f') + face(50, 62, .95),
  gift: (c = '#ff5d73', r = '#ffd23f') => `<rect x="12" y="36" width="76" height="56" rx="8" ${st(c)}/><rect x="8" y="26" width="84" height="18" rx="6" ${st(c)}/>`
    + `<rect x="44" y="26" width="12" height="66" ${st(r)}/>`
    + `<path d="M50 26 C36 4 18 14 30 24 Q38 28 50 26 Z" ${st(r)}/><path d="M50 26 C64 4 82 14 70 24 Q62 28 50 26 Z" ${st(r)}/>`
    + face(30, 64, .85) + `<path d="M64 60 l4 4 l4 -4 M64 70 l4 4 l4 -4" fill="none" stroke="#fff" stroke-width="2.5" opacity=".6" stroke-linecap="round"/>`,
  // a present that was won: shiny paper, a big bow, a gift tag and sparkles
  prize: (c = '#ff5d73', r = '#ffd23f', dark = '#c8323f') => `<rect x="14" y="40" width="72" height="52" rx="9" ${st(c)}/>`
    + `<path d="M14 72 H86 V83 Q86 92 77 92 H23 Q14 92 14 83 Z" fill="${dark}" opacity=".35"/>`
    + `<rect x="9" y="29" width="82" height="18" rx="7" ${st(c)}/>`
    + `<path d="M18 33 Q30 31 40 33" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".75"/><path d="M20 48 V64" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".5"/>`
    + `<rect x="43" y="29" width="14" height="63" ${st(r)}/><rect x="9" y="56" width="82" height="9" fill="${r}" stroke="${INK}" stroke-width="2.4" opacity=".95"/>`
    + `<path d="M50 30 C30 2 10 14 24 25 Q34 32 50 30 Z" ${st(r)}/><path d="M50 30 C70 2 90 14 76 25 Q66 32 50 30 Z" ${st(r)}/>`
    + `<path d="M50 30 C36 14 26 18 30 23 Q38 28 50 30 Z M50 30 C64 14 74 18 70 23 Q62 28 50 30 Z" fill="#fff" opacity=".35"/>`
    + `<circle cx="50" cy="29" r="7" ${st(r)}/>`
    + `<path d="M8 12 Q9 18 15 19 Q9 20 8 26 Q7 20 1 19 Q7 18 8 12 Z" fill="#fff6c8" stroke="${INK}" stroke-width="1.6"/>`
    + `<path d="M90 2 Q91.5 9 98 10 Q91.5 11 90 18 Q88.5 11 82 10 Q88.5 9 90 2 Z" fill="#fff6c8" stroke="${INK}" stroke-width="1.6"/>`
    + face(30, 80, .75),
  prize0: () => D.prize('#ff5d73', '#ffd23f', '#c8323f'),
  prize1: () => D.prize('#5aa6ff', '#ff8fb1', '#2f6fd0'),
  prize2: () => D.prize('#3cb371', '#ff5d73', '#1f7a4a'),
  prize3: () => D.prize('#b07bff', '#ffd23f', '#6f45c8'),
  prize4: () => D.prize('#ffc93c', '#e8473f', '#c88a10'),
  prize5: () => D.prize('#ff8fb1', '#5aa6ff', '#d0507a'),
  // the gold present: everyone who played a round together won it
  prizeGold: () => `<circle cx="50" cy="56" r="46" fill="#ffe27a" opacity=".28"/>` + D.prize('#ffcf3a', '#fff3c4', '#b8860b')
    + `<path d="M78 40 Q79 45 84 46 Q79 47 78 52 Q77 47 72 46 Q77 45 78 40 Z M24 54 Q25 58 29 59 Q25 60 24 64 Q23 60 19 59 Q23 58 24 54 Z" fill="#fff" stroke="${INK}" stroke-width="1.4"/>`,
  elfHat: () => `<path d="M14 80 Q40 6 82 10 Q70 30 74 80 Z" ${st('#3aa35b')}/><circle cx="84" cy="10" r="8" ${st('#fff')}/><rect x="6" y="74" width="80" height="16" rx="8" ${st('#e8473f')}/><circle cx="28" cy="82" r="2.6" fill="#ffd84d"/><circle cx="46" cy="82" r="2.6" fill="#ffd84d"/><circle cx="64" cy="82" r="2.6" fill="#ffd84d"/>`,
  giftPurple: () => D.gift('#b07bff', '#ffd23f'),
  sunHat: () => `<ellipse cx="50" cy="68" rx="46" ry="14" ${st('#ffd98a')}/><path d="M26 66 Q26 30 50 30 Q74 30 74 66 Z" ${st('#ffd98a')}/><path d="M26 58 Q50 66 74 58 V66 Q50 72 26 66 Z" ${st('#ff8fb1')}/><circle cx="70" cy="58" r="7" ${st('#ff5d73')}/>`,
  cap: () => `<path d="M20 66 Q18 26 52 24 Q82 26 80 62 Z" ${st('#5aa6ff')}/><path d="M66 62 Q92 60 98 70 Q86 76 64 72 Z" ${st('#3b7fd8')}/><circle cx="50" cy="24" r="5" ${st('#ffd23f')}/><path d="M50 26 V64" ${line(2.4)}/>`,
  gradCap: () => `<path d="M30 52 V70 Q50 80 70 70 V52" ${st('#3b3a5a')}/><path d="M6 44 L50 26 L94 44 L50 62 Z" ${st('#3b3a5a')}/><path d="M50 44 L82 52 V74" ${line(2.6)} stroke="#ffd23f"/><circle cx="82" cy="78" r="5" ${st('#ffd23f')}/>`,
  nose: () => `<path d="M8 50 Q10 40 22 40 L94 48 Q96 52 92 54 L22 62 Q10 62 8 50 Z" ${st('#ff8a3d')}/><path d="M34 44 v4 M54 46 v4 M70 48 v3" ${line(2.2)}/>`,
  faceHappy: () => face(50, 46, 2.6, { mouth: 'open' }),
  faceSleepy: () => face(50, 46, 2.6, { sleepy: true, mouth: 'none', blush: false }) + `<path d="M44 66 q6 3 12 0" ${line(4)}/>`,
  giftBlue: () => D.gift('#5aa6ff', '#ff8fb1'),
  giftGreen: () => D.gift('#3cb371', '#ff5d73'),
  bell: () => `<path d="M50 10 C28 10 24 34 24 50 C24 62 16 70 12 76 H88 C84 70 76 62 76 50 C76 34 72 10 50 10 Z" ${st('#ffc93c')}/>`
    + `<path d="M12 76 Q50 84 88 76" ${line()}/><circle cx="50" cy="86" r="8" ${st('#ff8a3d')}/><circle cx="50" cy="8" r="5" ${st('#ff5d73')}/>`
    + shine(34, 30, 6) + face(50, 50, 1),
  note: () => `<path d="M40 74 V18 L78 10 V64" ${line(7)}/><path d="M40 74 V18 L78 10 V64" fill="none" stroke="#9b7bff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<ellipse cx="30" cy="76" rx="14" ry="11" ${st('#9b7bff')}/><ellipse cx="68" cy="66" rx="14" ry="11" ${st('#9b7bff')}/>` + face(30, 75, .55, { blush: false }) + face(68, 65, .55, { blush: false }),
  house: () => `<rect x="20" y="44" width="60" height="48" rx="4" ${st('#e9a46a')}/><path d="M10 48 L50 12 L90 48" ${st('#c8423c')}/>`
    + `<path d="M10 48 Q14 40 24 40 L50 18 L76 40 Q86 40 90 48 Q80 54 70 48 Q60 56 50 48 Q40 56 30 48 Q20 54 10 48 Z" ${st('#fff')}/>`
    + `<rect x="42" y="66" width="16" height="26" rx="8" ${st('#8a4a2f')}/><rect x="26" y="56" width="12" height="12" rx="2" ${st('#ffd27a')}/><rect x="62" y="56" width="12" height="12" rx="2" ${st('#ffd27a')}/>`,
  santa: () => `<path d="M22 44 Q30 10 62 12 Q86 16 88 40" ${st('#e8473f')}/><circle cx="88" cy="42" r="8" ${st('#fff')}/>`
    + `<circle cx="50" cy="54" r="26" ${st('#f8cfae')}/>`
    + `<path d="M22 58 Q24 94 50 94 Q76 94 78 58 Q70 70 60 66 Q50 74 40 66 Q30 70 22 58 Z" ${st('#fff')}/>`
    + `<rect x="16" y="36" width="64" height="14" rx="7" ${st('#fff')}/>`
    + face(50, 56, .9) + `<ellipse cx="50" cy="63" rx="5" ry="4" ${st('#ff9b8a', 'stroke-width="2"')}/>`,
  teddy: () => `<circle cx="24" cy="24" r="13" ${st('#c98a55')}/><circle cx="76" cy="24" r="13" ${st('#c98a55')}/><circle cx="24" cy="24" r="6" fill="#f2c9a0"/><circle cx="76" cy="24" r="6" fill="#f2c9a0"/>`
    + `<circle cx="50" cy="54" r="38" ${st('#c98a55')}/><ellipse cx="50" cy="68" rx="16" ry="12" ${st('#f2c9a0')}/><ellipse cx="50" cy="62" rx="5" ry="3.6" fill="${INK}"/>`
    + face(50, 48, 1.1, { mouth: 'none' }) + `<path d="M45 70 q5 4 10 0" ${line(2.4)}/>`,
  cookie: () => `<path d="M50 6 C62 6 64 18 60 26 L82 34 C92 38 90 50 80 50 L66 48 L72 78 C74 90 62 94 56 84 L50 72 L44 84 C38 94 26 90 28 78 L34 48 L20 50 C10 50 8 38 18 34 L40 26 C36 18 38 6 50 6 Z" ${st('#d98a4a')}/>`
    + `<path d="M22 40 h6 M72 40 h6 M38 76 l4 4 M62 76 l-4 4" ${line(3)} stroke="#fff"/>`
    + `<circle cx="50" cy="44" r="3.4" ${st('#ff5d73', 'stroke-width="1.6"')}/><circle cx="50" cy="56" r="3.4" ${st('#3cb371', 'stroke-width="1.6"')}/>` + face(50, 18, .7),
  roundCookie: () => `<circle cx="50" cy="50" r="42" ${st('#e0a060')}/><circle cx="32" cy="36" r="5" fill="#6a3f2a"/><circle cx="68" cy="66" r="5" fill="#6a3f2a"/><circle cx="70" cy="34" r="4" fill="#6a3f2a"/><circle cx="30" cy="66" r="4" fill="#6a3f2a"/>` + face(50, 50, 1),
  candy: () => `<path d="M30 50 L8 34 L12 66 Z" ${st('#ff8fb1')}/><path d="M70 50 L92 34 L88 66 Z" ${st('#ff8fb1')}/>`
    + `<circle cx="50" cy="50" r="24" ${st('#ff5d73')}/><path d="M34 34 Q50 50 34 66 M50 26 Q66 50 50 74" fill="none" stroke="#fff" stroke-width="4" opacity=".7"/>` + face(50, 50, .8),
  lollipop: () => `<rect x="46" y="54" width="8" height="42" rx="4" ${st('#fff')}/><circle cx="50" cy="38" r="32" ${st('#ff5d73')}/>`
    + `<path d="M50 38 m-24 0 a24 24 0 0 1 24 -24 a18 18 0 0 1 18 18 a12 12 0 0 1 -12 12 a6 6 0 0 1 -6 -6" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`,
  candyCane: () => `<path d="M60 92 V34 A16 16 0 0 0 28 34" fill="none" stroke="${INK}" stroke-width="${16 + SW * 2}" stroke-linecap="round"/><path d="M60 92 V34 A16 16 0 0 0 28 34" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round"/>`
    + `<path d="M60 92 V34 A16 16 0 0 0 28 34" fill="none" stroke="#e8473f" stroke-width="16" stroke-dasharray="8 9"/>`,
  cherry: () => `<path d="M34 64 Q40 30 60 12 Q62 36 70 60" ${line(3.5)} stroke="#3a7a3a"/><path d="M58 14 Q74 6 82 20 Q68 24 58 14 Z" ${st('#3cb371')}/>`
    + `<circle cx="32" cy="72" r="20" ${st('#e8323f')}/><circle cx="70" cy="68" r="20" ${st('#e8323f')}/>` + shine(26, 64, 5) + shine(64, 60, 5) + face(32, 74, .6) + face(70, 70, .6),
  strawberry: () => `<path d="M50 94 C22 80 12 50 20 36 C30 22 70 22 80 36 C88 50 78 80 50 94 Z" ${st('#ff4d5e')}/>`
    + `<path d="M30 30 L40 18 L50 28 L60 18 L70 30 Q50 38 30 30 Z" ${st('#3cb371')}/>`
    + `<g fill="#ffe08a"><circle cx="34" cy="48" r="2"/><circle cx="66" cy="48" r="2"/><circle cx="40" cy="74" r="2"/><circle cx="60" cy="74" r="2"/><circle cx="50" cy="84" r="2"/></g>` + face(50, 54, .9),
  apple: () => `<path d="M50 30 C30 14 8 30 14 58 C20 84 40 96 50 88 C60 96 80 84 86 58 C92 30 70 14 50 30 Z" ${st('#e8323f')}/>`
    + `<path d="M50 30 Q50 18 56 8" ${line(4)}/><path d="M54 18 Q70 6 80 16 Q66 26 54 18 Z" ${st('#3cb371')}/>` + shine(28, 42, 6) + face(50, 58, 1),
  carrot: () => `<path d="M50 96 C40 80 26 46 30 34 Q50 24 70 34 C74 46 60 80 50 96 Z" ${st('#ff8a3d')}/>`
    + `<path d="M40 30 Q30 8 42 4 Q48 16 48 28 M52 28 Q54 10 66 6 Q70 20 60 30" ${st('#3cb371')}/>`
    + `<path d="M36 64 h7 M58 74 h-6 M40 82 h5" ${line(2.4)}/>` + face(50, 46, .85),
  sock: () => `<path d="M30 8 H70 V56 L84 70 C94 80 86 96 72 92 L36 82 C24 78 28 64 30 56 Z" ${st('#e8473f')}/><rect x="26" y="6" width="48" height="18" rx="6" ${st('#fff')}/>`
    + `<path d="M30 40 H70 M30 52 H70" stroke="#fff" stroke-width="5" opacity=".9"/><path d="M70 92 Q80 80 88 78" fill="none" stroke="#fff" stroke-width="5"/>` + face(50, 66, .75),
  candle: () => `<path d="M50 4 C62 18 60 30 50 32 C40 30 38 18 50 4 Z" ${st('#ffb43c')}/><path d="M50 14 C55 22 54 28 50 28 C46 28 45 22 50 14 Z" fill="#fff3b0"/>`
    + `<rect x="34" y="36" width="32" height="54" rx="6" ${st('#ff5d73')}/><path d="M34 46 Q40 54 46 46 Q52 54 58 46 Q62 52 66 46" ${st('#fff')}/>` + face(50, 66, .8),
  bow: () => `<path d="M50 50 C30 20 6 28 14 48 C20 62 40 58 50 50 Z" ${st('#ff5d73')}/><path d="M50 50 C70 20 94 28 86 48 C80 62 60 58 50 50 Z" ${st('#ff5d73')}/>`
    + `<path d="M46 54 L30 88 L40 84 L44 94 L50 58 M54 54 L70 88 L60 84 L56 94 L50 58" ${st('#ff5d73')}/><circle cx="50" cy="50" r="10" ${st('#ff8fb1')}/>`,
  balloon: () => `<path d="M50 74 Q46 86 54 98" ${line(2.4)}/><ellipse cx="50" cy="40" rx="32" ry="36" ${st('#ff5d73')}/><path d="M44 76 L56 76 L50 70 Z" ${st('#ff5d73')}/>` + shine(36, 24, 7) + face(50, 42, 1),
  skate: () => `<path d="M24 14 H54 L58 50 Q86 52 88 66 Q88 74 80 74 H22 Q16 74 16 66 Z" ${st('#ff8fb1')}/><path d="M30 26 H50 M30 36 H52" ${line(2.6)}/>`
    + `<path d="M14 86 H86 Q94 86 92 78" ${line(5)} stroke="#9fb3d6"/><path d="M14 86 H86 Q94 86 92 78" fill="none" stroke="#e8f2ff" stroke-width="2"/><path d="M32 74 V86 M72 74 V86" ${line(4)}/>`,
  drum: () => `<path d="M12 36 V70 Q50 90 88 70 V36" ${st('#e8473f')}/><ellipse cx="50" cy="36" rx="38" ry="14" ${st('#fff4dc')}/>`
    + `<path d="M14 44 L30 74 L48 50 L66 76 L86 44" fill="none" stroke="#ffd23f" stroke-width="4" stroke-linejoin="round"/>`
    + `<path d="M62 30 L90 4 M38 30 L14 6" ${line(5)}/><circle cx="90" cy="4" r="5" ${st('#fff')}/><circle cx="14" cy="6" r="5" ${st('#fff')}/>`,
  sleigh: () => `<path d="M8 82 Q20 94 40 88 H86 Q96 88 94 78" ${line(5)}/><path d="M28 82 V74 M72 82 V74" ${line(4)}/>`
    + `<path d="M14 30 Q10 70 30 74 H80 Q92 72 88 46 L74 46 Q70 58 58 58 H30 Q28 40 34 30 Z" ${st('#e8473f')}/>`
    + `<path d="M30 66 Q50 70 80 66" fill="none" stroke="#ffd23f" stroke-width="4" stroke-linecap="round"/>`
    + `<rect x="36" y="34" width="22" height="22" rx="4" ${st('#5aa6ff')}/><rect x="45" y="34" width="5" height="22" fill="#ffd23f"/>`,
  mitten: (c = '#e8473f') => `<path d="M30 70 V30 C30 12 64 8 66 30 V42 C72 32 86 34 84 48 L74 70 Z" ${st(c)}/><rect x="26" y="68" width="52" height="22" rx="8" ${st('#fff')}/>`
    + `<path d="M36 30 l4 -4 l4 4 l4 -4 l4 4" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round" opacity=".8"/>` + face(46, 48, .8),
  train: () => `<rect x="44" y="30" width="44" height="44" rx="6" ${st('#e8473f')}/><rect x="10" y="44" width="40" height="30" rx="6" ${st('#3cb371')}/><rect x="16" y="24" width="12" height="22" rx="3" ${st('#555a80')}/>`
    + `<rect x="54" y="38" width="24" height="16" rx="4" ${st('#ffd27a')}/><circle cx="26" cy="80" r="10" ${st('#ffd23f')}/><circle cx="70" cy="80" r="10" ${st('#ffd23f')}/>` + face(30, 58, .7),
  duck: () => `<path d="M14 58 Q14 90 50 90 Q86 90 88 62 Q76 66 66 58 Q76 50 76 38 Q76 14 52 14 Q30 14 30 38 Q30 50 36 56 Q24 52 14 58 Z" ${st('#ffd23f')}/>`
    + `<path d="M74 36 Q92 34 94 42 Q88 50 72 46 Z" ${st('#ff8a3d')}/><path d="M36 70 Q50 82 64 68" ${line(2.6)}/>` + face(54, 34, .7, { mouth: 'none' }),
  yoyo: () => `<path d="M50 4 V30" ${line(2.4)}/><circle cx="50" cy="60" r="34" ${st('#5aa6ff')}/><circle cx="50" cy="60" r="20" ${st('#ffd23f')}/>` + face(50, 60, .8),
  crown: () => `<path d="M10 80 L14 26 L32 50 L50 18 L68 50 L86 26 L90 80 Z" ${st('#ffd23f')}/><rect x="10" y="72" width="80" height="16" rx="4" ${st('#ffb43c')}/>`
    + `<circle cx="30" cy="80" r="4" fill="#ff5d73"/><circle cx="50" cy="80" r="4" fill="#5aa6ff"/><circle cx="70" cy="80" r="4" fill="#3cb371"/>`,
  topHat: () => `<rect x="26" y="14" width="48" height="58" rx="6" ${st('#3b3a5a')}/><rect x="8" y="68" width="84" height="14" rx="7" ${st('#3b3a5a')}/><rect x="26" y="52" width="48" height="10" fill="#e8473f" stroke="${INK}" stroke-width="2.4"/>`,
  bird: () => `<path d="M16 54 Q16 20 50 20 Q80 20 82 50 Q84 82 48 84 Q22 84 16 54 Z" ${st('#e8473f')}/><path d="M40 62 Q50 50 70 56 Q64 74 44 72 Z" ${st('#c8323f')}/>`
    + `<path d="M80 40 L96 46 L80 52 Z" ${st('#ffb43c')}/><path d="M30 22 Q30 6 40 10 Q38 16 40 22" ${st('#e8473f')}/><path d="M24 62 Q36 74 50 70" fill="#fff4dc" opacity=".8"/>` + face(58, 40, .75, { mouth: 'none' }),
  cat: () => `<path d="M18 40 L20 10 L40 26 H60 L80 10 L82 40" ${st('#ffb066')}/><ellipse cx="50" cy="56" rx="36" ry="32" ${st('#ffb066')}/>`
    + `<path d="M14 58 H30 M14 66 H30 M70 58 H86 M70 66 H86" ${line(2)}/>` + face(50, 54, .95, { sleepy: true }),
  mug: () => `<path d="M76 40 Q96 40 94 58 Q92 74 74 72" fill="none" stroke="${INK}" stroke-width="${9 + SW}" stroke-linecap="round"/><path d="M76 40 Q96 40 94 58 Q92 74 74 72" fill="none" stroke="#e8473f" stroke-width="9" stroke-linecap="round"/>`
    + `<path d="M14 30 H80 L76 84 Q74 94 64 94 H30 Q20 94 18 84 Z" ${st('#e8473f')}/><ellipse cx="47" cy="30" rx="33" ry="8" ${st('#7a4a2f')}/>`
    + `<circle cx="40" cy="26" r="6" ${st('#fff')}/><circle cx="54" cy="27" r="5" ${st('#ffd0e0')}/>` + face(47, 60, 1),
  cloud: () => `<path d="M22 74 Q4 74 6 56 Q8 40 26 42 Q28 20 50 20 Q70 20 74 40 Q94 38 94 58 Q94 74 76 74 Z" ${st('#fff')}/>` + face(50, 54, 1),
  fish: (c = '#5aa6ff') => `<path d="M70 50 L94 30 V70 Z" ${st(c)}/><ellipse cx="44" cy="50" rx="36" ry="26" ${st(c)}/><path d="M40 26 Q50 14 62 28" ${st(c)}/>`
    + `<path d="M48 40 Q56 50 48 60" fill="none" stroke="#fff" stroke-width="3" opacity=".6"/>` + face(28, 48, .7),
  fishOrange: () => D.fish('#ff9b3d'),
  penguin: () => `<ellipse cx="50" cy="56" rx="34" ry="38" ${st('#3b3a5a')}/><ellipse cx="50" cy="62" rx="24" ry="30" ${st('#fff')}/>`
    + `<path d="M16 50 Q6 66 16 76 M84 50 Q94 66 84 76" ${st('#3b3a5a')}/><path d="M34 94 h12 M54 94 h12" ${line(7)} stroke="#ff9b3d"/>`
    + face(50, 40, .9, { mouth: 'none' }) + `<path d="M44 46 L56 46 L50 54 Z" ${st('#ff9b3d', 'stroke-width="2"')}/>`,
  reindeer: () => `<path d="M30 30 Q16 14 22 4 M24 18 Q14 16 10 8 M70 30 Q84 14 78 4 M76 18 Q86 16 90 8" ${line(8)}/><path d="M30 30 Q16 14 22 4 M24 18 Q14 16 10 8 M70 30 Q84 14 78 4 M76 18 Q86 16 90 8" fill="none" stroke="#a8743f" stroke-width="5" stroke-linecap="round"/>`
    + `<ellipse cx="18" cy="42" rx="12" ry="7" transform="rotate(-25 18 42)" ${st('#b5743f')}/><ellipse cx="82" cy="42" rx="12" ry="7" transform="rotate(25 82 42)" ${st('#b5743f')}/>`
    + `<path d="M50 24 C74 24 80 42 78 58 C76 80 64 94 50 94 C36 94 24 80 22 58 C20 42 26 24 50 24 Z" ${st('#b5743f')}/>`
    + `<ellipse cx="50" cy="74" rx="18" ry="14" ${st('#f2d2a8')}/><circle cx="50" cy="66" r="7" ${st('#e8323f')}/>` + shine(48, 64, 2)
    + face(50, 48, .9, { mouth: 'none' }) + `<path d="M45 80 q5 4 10 0" ${line(2.4)}/>`,
  snowman: () => `<circle cx="50" cy="70" r="28" ${st('#fff')}/><circle cx="50" cy="32" r="24" ${st('#fff')}/>`
    + `<path d="M26 48 Q50 60 74 48 L76 58 Q50 70 24 58 Z" ${st('#e8473f')}/><path d="M66 56 L74 80 L62 78 Z" ${st('#e8473f')}/>`
    + `<circle cx="50" cy="74" r="3.4" fill="${INK}"/><circle cx="50" cy="86" r="3.4" fill="${INK}"/>`
    + face(50, 28, 1, { mouth: 'none' }) + `<path d="M50 34 L66 38 L50 41 Z" ${st('#ff8a3d', 'stroke-width="2"')}/><path d="M42 44 q8 4 16 0" ${line(2.4)}/>`,
  ornament: (c = '#ff5d73') => `<rect x="42" y="6" width="16" height="12" rx="3" ${st('#ffd23f')}/><circle cx="50" cy="56" r="38" ${st(c)}/>`
    + `<path d="M14 50 Q50 62 86 50" fill="none" stroke="#fff" stroke-width="5" opacity=".6"/>` + shine(34, 36, 8) + face(50, 62, 1),
  bulb: () => `<rect x="38" y="70" width="24" height="20" rx="4" ${st('#c9d2e8')}/><path d="M50 8 C76 8 84 34 72 52 C66 60 64 66 62 70 H38 C36 66 34 60 28 52 C16 34 24 8 50 8 Z" ${st('#ffd23f')}/>` + shine(38, 26, 6) + face(50, 40, 1),
  basket: () => `<path d="M24 40 Q50 0 76 40" ${line(6)}/><path d="M24 40 Q50 0 76 40" fill="none" stroke="#c98a55" stroke-width="3"/><path d="M10 40 H90 L80 88 Q78 94 72 94 H28 Q22 94 20 88 Z" ${st('#d99a5a')}/>`
    + `<path d="M16 56 H84 M18 72 H82" ${line(2.4)}/>` + face(50, 64, .9),
  lantern: () => `<path d="M40 6 H60" ${line(4)}/><path d="M50 6 V14" ${line(3)}/><path d="M30 20 Q50 12 70 20 L76 76 Q50 84 24 76 Z" ${st('#e8473f')}/><path d="M38 22 V78 M62 22 V78" ${line(2.4)}/><rect x="36" y="82" width="28" height="10" rx="3" ${st('#ffd23f')}/>` + face(50, 50, .85),
  globe: () => `<rect x="18" y="80" width="64" height="16" rx="6" ${st('#a0603a')}/><circle cx="50" cy="46" r="40" ${st('#cfe9ff', 'fill-opacity=".9"')}/>`
    + `<path d="M14 60 Q50 72 86 60 Q84 74 50 86 Q16 74 14 60 Z" fill="#fff"/><path d="M42 60 L50 44 L58 60 Z" ${st('#3cb371')}/>` + shine(32, 26, 8)
    + `<g fill="#fff"><circle cx="30" cy="40" r="2"/><circle cx="64" cy="30" r="2"/><circle cx="70" cy="50" r="2"/><circle cx="44" cy="22" r="2"/></g>`,
  telescope: () => `<path d="M20 92 L46 56 L72 92" ${line(5)}/><path d="M14 54 L74 20 L84 36 L24 70 Z" ${st('#5aa6ff')}/><rect x="72" y="14" width="16" height="26" rx="4" transform="rotate(-30 80 27)" ${st('#ffd23f')}/>`,
  rocket: () => `<path d="M50 4 C70 20 72 50 64 72 H36 C28 50 30 20 50 4 Z" ${st('#fff')}/><path d="M36 54 L18 76 L36 72 M64 54 L82 76 L64 72" ${st('#e8473f')}/>`
    + `<circle cx="50" cy="36" r="10" ${st('#5aa6ff')}/><path d="M40 74 Q50 100 60 74 Z" ${st('#ffb43c')}/>`,
  car: () => `<path d="M8 70 V54 Q8 46 18 44 L30 26 H66 L80 44 Q92 46 92 56 V70 Z" ${st('#5aa6ff')}/><path d="M34 32 H50 V44 H26 Z M56 32 H64 L74 44 H56 Z" ${st('#e8f6ff')}/>`
    + `<circle cx="28" cy="72" r="10" ${st('#3b3a5a')}/><circle cx="72" cy="72" r="10" ${st('#3b3a5a')}/>` + face(50, 58, .6),
  robot: () => `<path d="M50 4 V16" ${line(3)}/><circle cx="50" cy="6" r="5" ${st('#ff5d73')}/><rect x="20" y="16" width="60" height="44" rx="12" ${st('#9fb3d6')}/><rect x="28" y="24" width="44" height="28" rx="8" ${st('#e8f6ff')}/>`
    + `<rect x="28" y="64" width="44" height="30" rx="8" ${st('#9fb3d6')}/><circle cx="50" cy="78" r="6" ${st('#ffd23f')}/>` + face(50, 36, .8),
  horse: () => `<path d="M30 92 V64 Q16 56 22 34 Q28 14 52 12 L58 4 L62 14 Q80 20 84 40 Q86 52 72 52 L64 46 V92 Z" ${st('#c98a55')}/>`
    + `<path d="M52 12 Q36 20 36 40 Q30 30 32 18 Q40 10 52 12 Z" ${st('#7a4a2a')}/><circle cx="62" cy="30" r="3.4" fill="${INK}"/><circle cx="63" cy="29" r="1.2" fill="#fff"/>`
    + `<rect x="20" y="88" width="56" height="8" rx="4" ${st('#e8473f')}/>`,
  kite: () => `<path d="M50 4 L84 40 L50 76 L16 40 Z" ${st('#ff8fb1')}/><path d="M50 4 V76 M16 40 H84" ${line(2.4)}/><path d="M50 76 Q40 86 52 90 Q62 94 54 98" ${line(2.4)}/>` + face(50, 34, .75),
  doll: () => `<path d="M50 6 C72 6 76 24 74 34 C88 50 86 92 50 94 C14 92 12 50 26 34 C24 24 28 6 50 6 Z" ${st('#e8473f')}/><circle cx="50" cy="30" r="18" ${st('#f8d8b8')}/>`
    + `<path d="M32 26 Q50 8 68 26 Q60 18 50 18 Q40 18 32 26 Z" fill="#7a4a2a"/><circle cx="50" cy="66" r="12" ${st('#ffd23f')}/>` + face(50, 32, .65),
  puzzle: () => `<path d="M14 26 H38 Q34 12 46 12 Q58 12 54 26 H78 V48 Q92 44 92 56 Q92 68 78 64 V86 H14 Z" ${st('#3cb371')}/>` + face(44, 56, .9),
  dice: () => `<rect x="12" y="12" width="76" height="76" rx="16" ${st('#fff')}/><circle cx="32" cy="32" r="6" fill="#e8473f"/><circle cx="68" cy="68" r="6" fill="#e8473f"/><circle cx="68" cy="32" r="6" fill="#e8473f"/><circle cx="32" cy="68" r="6" fill="#e8473f"/><circle cx="50" cy="50" r="6" fill="#e8473f"/>`,
  trumpet: () => `<path d="M10 44 H56 L86 22 V78 L56 56 H10 Z" ${st('#ffd23f')}/><path d="M24 44 V36 M34 44 V36 M44 44 V36" ${line(4)}/>`,
  key: () => `<circle cx="30" cy="50" r="20" ${st('#ffd23f')}/><circle cx="30" cy="50" r="7" fill="#fff4dc" stroke="${INK}" stroke-width="2.4"/><path d="M50 46 H92 V56 H84 V66 H76 V56 H50 Z" ${st('#ffd23f')}/>`,
  gear: () => {
    let t = '';
    for (let i = 0; i < 8; i++) t += `<rect x="43" y="4" width="14" height="20" rx="3" transform="rotate(${i * 45} 50 50)" ${st('#9fb3d6')}/>`;
    return t + `<circle cx="50" cy="50" r="32" ${st('#9fb3d6')}/><circle cx="50" cy="50" r="10" ${st('#e8f6ff')}/>`;
  },
  hammer: () => `<rect x="44" y="34" width="12" height="60" rx="5" transform="rotate(30 50 64)" ${st('#c98a55')}/><rect x="14" y="14" width="56" height="24" rx="6" transform="rotate(30 42 26)" ${st('#9fb3d6')}/>`,
  thread: () => `<rect x="24" y="10" width="52" height="12" rx="4" ${st('#c98a55')}/><rect x="24" y="78" width="52" height="12" rx="4" ${st('#c98a55')}/><rect x="30" y="22" width="40" height="56" ${st('#ff5d73')}/><path d="M30 34 L70 42 M30 50 L70 58 M30 66 L70 74" fill="none" stroke="#fff" stroke-width="2.4" opacity=".6"/>`,
  pinata: () => `<path d="M20 40 Q20 20 40 20 H68 L84 8 L82 28 Q90 36 86 52 L84 72 H74 V90 H64 V72 H40 V90 H30 V72 Q18 70 20 40 Z" ${st('#ffb43c')}/><path d="M22 44 H84 M22 58 H84" stroke="#ff5d73" stroke-width="6"/>` + face(72, 34, .6),
  sparkles: () => `<path d="M40 10 Q44 40 74 44 Q44 48 40 78 Q36 48 6 44 Q36 40 40 10 Z" ${st('#ffe680')}/><path d="M76 54 Q78 66 90 68 Q78 70 76 82 Q74 70 62 68 Q74 66 76 54 Z" ${st('#fff')}/><path d="M78 8 Q79 16 86 18 Q79 20 78 28 Q77 20 70 18 Q77 16 78 8 Z" ${st('#ffd0e0')}/>`,
  aurora: () => `<path d="M4 70 Q20 20 50 34 Q74 46 96 14 V40 Q78 70 52 58 Q24 46 10 86 Z" ${st('#6ee7b7')}/><path d="M14 64 Q28 34 50 44 Q70 54 90 30" fill="none" stroke="#c4b5fd" stroke-width="6" stroke-linecap="round" opacity=".8"/>`,
  eyes: () => `<ellipse cx="32" cy="50" rx="20" ry="26" ${st('#fff')}/><ellipse cx="68" cy="50" rx="20" ry="26" ${st('#fff')}/><circle cx="36" cy="54" r="10" fill="${INK}"/><circle cx="72" cy="54" r="10" fill="${INK}"/><circle cx="39" cy="50" r="3.4" fill="#fff"/><circle cx="75" cy="50" r="3.4" fill="#fff"/>`,
  village: () => D.house(),
  elf: () => elf(),
  elf1: () => elf('#fde0c5', '#e0b04a'), elf2: () => elf('#f6c9a0', '#7a4a2a'), elf3: () => elf('#d9a274', '#3a2a2a'),
  elf4: () => elf('#a8693f', '#2a1a1a'), elf5: () => elf('#6e432a', '#1a1010'),
  redBall: () => D.ornament('#ff5d73'),
};

// emoji -> drawing. Anything not listed keeps its emoji.
const EMOJI = {
  '⭐': 'star', '🌟': 'star', '★': 'star', '🌠': 'shootingStar', '✨': 'sparkles', '❤️': 'heart', '♥': 'heart', '💖': 'heart',
  '🌙': 'moon', '❄️': 'snowflake', '❄': 'snowflake', '🎄': 'tree', '🌲': 'tree', '🎁': 'gift', '🔔': 'bell', '🎵': 'note', '🎶': 'note',
  '🏠': 'house', '🏡': 'house', '🏘️': 'house', '🎅': 'santa', '🧸': 'teddy', '🍪': 'cookie', '🍬': 'candy', '🍭': 'lollipop', '🍒': 'cherry',
  '🍓': 'strawberry', '🍎': 'apple', '🥕': 'carrot', '🧦': 'sock', '🕯️': 'candle', '🎀': 'bow', '🎈': 'balloon', '⛸️': 'skate',
  '🥁': 'drum', '🛷': 'sleigh', '🧤': 'mitten', '🚂': 'train', '🦆': 'duck', '🪀': 'yoyo', '👑': 'crown', '🎩': 'topHat', '👒': 'sunHat', '🧢': 'cap', '🎓': 'gradCap', '🐦': 'bird',
  '🐈': 'cat', '☕': 'mug', '☁️': 'cloud', '🐟': 'fish', '🐠': 'fishOrange', '🐧': 'penguin', '🦌': 'reindeer', '⛄': 'snowman', '☃️': 'snowman',
  '🔴': 'redBall', '💡': 'bulb', '🧺': 'basket', '🏮': 'lantern', '🔮': 'globe', '🔭': 'telescope', '🚀': 'rocket', '🚗': 'car',
  '🤖': 'robot', '🐴': 'horse', '🪁': 'kite', '🪆': 'doll', '🧩': 'puzzle', '🎲': 'dice', '🎺': 'trumpet', '🔑': 'key', '⚙️': 'gear',
  '🔨': 'hammer', '🧵': 'thread', '🪅': 'pinata', '🌌': 'aurora', '👀': 'eyes', '🧝': 'elf',
  '🧝🏻': 'elf1', '🧝🏼': 'elf2', '🧝🏽': 'elf3', '🧝🏾': 'elf4', '🧝🏿': 'elf5',
};

/** the drawing for an emoji (skin tones and gender signs on elves are folded in), or null */
export function artFor(emoji) {
  if (!emoji) return null;
  const e = String(emoji).trim();
  if (EMOJI[e]) return EMOJI[e];
  const bare = e.replace(/‍[♀♂]️?/g, '').replace(/️/g, '');
  if (EMOJI[bare]) return EMOJI[bare];
  for (const k of Object.keys(EMOJI)) if (k.replace(/️/g, '') === bare) return EMOJI[k];
  return null;
}

export const ART_NAMES = Object.keys(D);

/** more drawings (icons.js adds the buttons, signs and little faces) */
export function registerArt(drawings, emoji) {
  for (const [k, f] of Object.entries(drawings)) if (!D[k]) { D[k] = f; ART_NAMES.push(k); }
  Object.assign(EMOJI, emoji);
}

const urls = new Map();
/** data: URL of a drawing, built once */
export function artURL(name) {
  let u = urls.get(name);
  if (!u) {
    // a later attribute on a tag overrides an earlier one (st()/line() plus an override)
    const body = (D[name] ? D[name]() : '').replace(/<(\w+)([^<>]*?)(\/?)>/g, (m, tag, attrs, end) => {
      const seen = new Map();
      for (const [, k, v] of attrs.matchAll(/([\w-]+)="([^"]*)"/g)) { seen.delete(k); seen.set(k, v); }
      return `<${tag}${[...seen].map(([k, v]) => ` ${k}="${v}"`).join('')}${end}>`;
    });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 108 108">${body}</svg>`;
    u = 'data:image/svg+xml,' + encodeURIComponent(svg);
    urls.set(name, u);
  }
  return u;
}

/** <img> markup for a sprite or a picture in the page */
export function artHTML(name, size = 64, cls = 'art-img') {
  return `<img class="${cls}" src="${artURL(name)}" width="${Math.round(size)}" height="${Math.round(size)}" alt="" draggable="false" decoding="async">`;
}

/** an emoji as a drawing when we have one, else the emoji itself (escaped text) */
export function drawnOr(emoji, size = 64) {
  const name = artFor(emoji);
  return name ? artHTML(name, size) : null;
}
