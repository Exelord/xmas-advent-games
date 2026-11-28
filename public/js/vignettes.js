// Little storybook pictures for a few of the best moments of the story:
// Pip, Moss and Spark in a small scene above the chapter's verse. Built from
// the drawings in art.js (cached images) with a few drawn touches on top
// (baubles on antlers, a cocoa moustache, a snowy nose). All static.

import { artURL } from './art.js';

const INK = '#3b2a4d';
const st = fill => `fill="${fill}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"`;
const ball = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" ${st(c)}/><rect x="${x - r * .3}" y="${y - r - 3}" width="${r * .6}" height="4" rx="1" fill="#ffd23f" stroke="${INK}" stroke-width="2"/><ellipse cx="${x - r * .35}" cy="${y - r * .35}" rx="${r * .3}" ry="${r * .18}" fill="#fff" opacity=".75" transform="rotate(-35 ${x - r * .35} ${y - r * .35})"/>`;
const snowball = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="#b9c8e6" stroke-width="3"/>`;
const speed = `<path d="M10 40 H60 M20 56 H80 M6 72 H50" fill="none" stroke="#b9c8e6" stroke-width="7" stroke-linecap="round"/>`;

// [drawing, x (% of width), bottom (px), size (px), { r: degrees, f: flip, z, add: svg drawn on top in its 100x100 box }]
// or ['svg', x, bottom, size, { svg }] for a loose drawn bit
const SCENES = {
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
