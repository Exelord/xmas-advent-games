// The golden ticket: every family member gets one. Each present won lets the
// conductor punch a few holes into it; the holes are scattered over a secret
// word (in a random order of its own for each player) that is only readable
// once the last door's present punches the final fifth.
//
//   showTicket(player, doneDays, opts)  the ticket in a pop-up (3D, tilts with
//                                       finger or phone, glare follows the light)
//   maybeShowTicket()                   on the calendar: the first time it flies
//                                       onto the screen; later it punches new holes
//
// The art is an original vintage train ticket: gold foil, art-deco frame,
// sunburst, a stub with the passenger's face. Battery: one rAF loop only while
// the ticket is on screen, and it rests after a while without input.

import { h, sparkle, celebrate } from './fx.js';
import { t } from './i18n.js';
import * as store from './store.js';
import { sfx } from './audio.js';
import { avatar, displayName } from './character.js';

const W = 640, H = 320, STUB = 500;
const DAYS = 24;
const LAST_SHARE = 0.2; // the last door uncovers a fifth of the word

// ---------------------------------------------------------------- the word, in dots

// 5 x 7 dot letters (Ę has its little tail below)
const GLYPHS = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11100', '10010', '10001', '10001', '10001', '10010', '11100'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  Ę: ['11111', '10000', '10000', '11110', '10000', '10000', '11111', '00010', '00011'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
};

// a small seeded random, so one player's holes are always the same
function seeded(str) {
  let s = 2166136261;
  for (const c of String(str)) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return () => {
    s = Math.imul(s ^ (s >>> 15), 2246822507);
    s = Math.imul(s ^ (s >>> 13), 3266489909);
    s ^= s >>> 16;
    return (s >>> 0) / 4294967296;
  };
}

// the word zone on the ticket face
const ZONE = { x: 58, y: 106, w: 394, h: 114 };

/** Every dot of the word, laid out in the zone, each with the door that punches it. */
export function wordHoles(word, seed) {
  const letters = [...word].map(ch => GLYPHS[ch] || GLYPHS.O);
  const cols = letters.length * 6 - 1;
  const baseRows = 7;
  const rows = Math.max(...letters.map(g => g.length));
  const pitch = Math.min(ZONE.w / cols, ZONE.h / (baseRows + 1.2), 17);
  const x0 = ZONE.x + (ZONE.w - (cols - 1) * pitch) / 2;
  const y0 = ZONE.y + (ZONE.h - (baseRows - 1) * pitch) / 2 - (rows > baseRows ? pitch * 0.45 : 0);
  const holes = [];
  letters.forEach((g, li) => g.forEach((row, ri) => [...row].forEach((bit, ci) => {
    if (bit === '1') holes.push({ x: x0 + (li * 6 + ci) * pitch, y: y0 + ri * pitch });
  })));
  // scatter the punching order over the whole word (never letter by letter)
  const rnd = seeded(seed + ':' + word);
  for (let i = holes.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [holes[i], holes[j]] = [holes[j], holes[i]];
  }
  // the last door gets the final fifth; doors 1-23 share the rest unevenly
  const last = Math.max(1, Math.round(holes.length * LAST_SHARE));
  const early = holes.length - last;
  const weights = Array.from({ length: DAYS - 1 }, () => 0.4 + rnd() * 1.6);
  const sum = weights.reduce((a, b) => a + b, 0);
  let given = 0, acc = 0;
  const counts = weights.map(w => {
    acc += w;
    const upto = Math.round((acc / sum) * early);
    const n = upto - given;
    given = upto;
    return n;
  });
  counts.push(last);
  let k = 0;
  counts.forEach((n, d) => { for (let i = 0; i < n; i++) holes[k++].day = d + 1; });
  return { holes, r: pitch * 0.34, pitch };
}

// ---------------------------------------------------------------- drawing

let uid = 0;
const ns = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}) => {
  const el = document.createElementNS(ns, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
};

// the ticket outline: rounded-in corners and two notches where the stub tears off
const OUTLINE = `M18 0 H${STUB - 14} A14 14 0 0 0 ${STUB + 14} 0 H${W - 18} A18 18 0 0 0 ${W} 18 V${H - 18} A18 18 0 0 0 ${W - 18} ${H}`
  + ` H${STUB + 14} A14 14 0 0 0 ${STUB - 14} ${H} H18 A18 18 0 0 0 0 ${H - 18} V18 A18 18 0 0 0 18 0 Z`;

const BROWN = '#5a3608';
const DEEP = '#3f2405';

function diamond(x, y, s, fill = DEEP) {
  return `<path d="M${x} ${y - s} L${x + s} ${y} L${x} ${y + s} L${x - s} ${y} Z" fill="${fill}"/>`;
}

// an art-deco fan in a corner of the frame
function fan(x, y, sx, sy) {
  let s = '';
  for (const r of [10, 17, 24]) s += `<path d="M${x + sx * r} ${y} A${r} ${r} 0 0 ${sx * sy > 0 ? 1 : 0} ${x} ${y + sy * r}" fill="none" stroke="${BROWN}" stroke-width="1.6" opacity=".75"/>`;
  for (let i = 1; i < 4; i++) {
    const a = (Math.PI / 2) * (i / 4);
    s += `<path d="M${x} ${y} L${x + sx * Math.cos(a) * 24} ${y + sy * Math.sin(a) * 24}" stroke="${BROWN}" stroke-width="1.2" opacity=".6"/>`;
  }
  return s + `<circle cx="${x}" cy="${y}" r="3" fill="${DEEP}"/>`;
}

function guilloche(id) {
  // fine engraved waves, like the back of an old banknote
  let d = '';
  for (let k = 0; k < 18; k++) {
    const y = 8 + k * 18;
    d += `M0 ${y}`;
    for (let x = 0; x <= W; x += 20) d += ` Q${x + 5} ${y - 6} ${x + 10} ${y} T${x + 20} ${y}`;
  }
  return `<path id="${id}" d="${d}" fill="none" stroke="${BROWN}" stroke-width=".7" opacity=".16"/>`;
}

function sunburst(cx, cy) {
  let s = '';
  const n = 40;
  for (let i = 0; i < n; i++) {
    if (i % 2) continue;
    const a1 = (i / n) * Math.PI * 2, a2 = ((i + 1) / n) * Math.PI * 2, R = 420;
    s += `M${cx} ${cy} L${(cx + Math.cos(a1) * R).toFixed(1)} ${(cy + Math.sin(a1) * R).toFixed(1)} L${(cx + Math.cos(a2) * R).toFixed(1)} ${(cy + Math.sin(a2) * R).toFixed(1)} Z`;
  }
  return `<path d="${s}" fill="#fff6c8" opacity=".14"/>`;
}

function serial(id) {
  const r = seeded('no:' + id);
  return String(Math.floor(r() * 900000) + 100000);
}

/** Shrink an SVG text until it fits maxW. */
function fit(text, maxW) {
  try {
    const w = text.getComputedTextLength();
    if (w > maxW) text.setAttribute('textLength', maxW), text.setAttribute('lengthAdjust', 'spacingAndGlyphs');
  } catch { /* not laid out yet */ }
}

/**
 * The ticket element for `player`, with the presents of `doneDays` punched.
 * Returns { el, punch(days, {stagger}), setTilt(rx, ry) }.
 */
export function ticketEl(player, doneDays = new Set()) {
  const id = 'tk' + (++uid);
  const word = t('ticketWord');
  const { holes, r } = wordHoles(word, player?.id || 'me');
  const punched = new Set(holes.filter(o => doneDays.has(o.day)).map(o => holes.indexOf(o)));

  const svg = svgEl('svg', { viewBox: `-14 -10 ${W + 28} ${H + 30}`, class: 'ticket-svg', 'aria-hidden': 'true' });
  // the art, as one static string; holes and glare are live elements added after
  let grid = '';
  // faint guide dots over the whole zone (they don't give the word away)
  const g0 = wordHoles(word, 'grid');
  const xs = [...new Set(g0.holes.map(o => o.x.toFixed(2)))].map(Number);
  const ys = [...new Set(g0.holes.map(o => o.y.toFixed(2)))].map(Number);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  for (let x = minX; x <= maxX + 0.1; x += g0.pitch) for (let y = minY; y <= maxY + 0.1; y += g0.pitch)
    grid += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r * 0.32).toFixed(2)}"/>`;

  svg.innerHTML = `
  <defs>
    <linearGradient id="${id}-gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#8a560f"/><stop offset=".16" stop-color="#d9a43a"/>
      <stop offset=".3" stop-color="#fff0b0"/><stop offset=".42" stop-color="#e4b24a"/>
      <stop offset=".58" stop-color="#b07420"/><stop offset=".76" stop-color="#f7d97c"/>
      <stop offset="1" stop-color="#93601a"/>
    </linearGradient>
    <linearGradient id="${id}-stub" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f3cf6c"/><stop offset=".5" stop-color="#c98d2c"/><stop offset="1" stop-color="#f0c75e"/>
    </linearGradient>
    <radialGradient id="${id}-glare" cx=".5" cy=".5" r=".55">
      <stop offset="0" stop-color="#fffbe6" stop-opacity=".75"/>
      <stop offset=".35" stop-color="#fff4c0" stop-opacity=".25"/>
      <stop offset="1" stop-color="#fff4c0" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${id}-sheen" x1="0" y1="0" x2="1" y2=".5">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/>
      <stop offset=".44" stop-color="#fff" stop-opacity="0"/>
      <stop offset=".5" stop-color="#fffef4" stop-opacity=".5"/>
      <stop offset=".56" stop-color="#fff" stop-opacity="0"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <filter id="${id}-blur" x="-10%" y="-10%" width="120%" height="130%"><feGaussianBlur stdDeviation="7"/></filter>
    <clipPath id="${id}-clip"><path d="${OUTLINE}"/></clipPath>
    <mask id="${id}-holes" maskUnits="userSpaceOnUse" x="-20" y="-20" width="${W + 40}" height="${H + 40}">
      <rect x="-20" y="-20" width="${W + 40}" height="${H + 40}" fill="#fff"/>
      <g class="tk-mask" fill="#000"></g>
    </mask>
  </defs>
  <path d="${OUTLINE}" transform="translate(4 12)" fill="#02040f" opacity=".55" filter="url(#${id}-blur)"/>
  <g mask="url(#${id}-holes)">
    <g clip-path="url(#${id}-clip)">
      <rect width="${W}" height="${H}" fill="url(#${id}-gold)"/>
      ${sunburst(250, 160)}
      ${guilloche(id + '-g')}
      <rect x="${STUB}" width="${W - STUB}" height="${H}" fill="url(#${id}-stub)" opacity=".55"/>
      <!-- frame: double line with stepped deco corners -->
      <path d="M30 16 H${STUB - 22} V${H - 16} H30 Q16 ${H - 16} 16 ${H - 30} V30 Q16 16 30 16 Z" fill="none" stroke="${DEEP}" stroke-width="2.4"/>
      <path d="M36 24 H${STUB - 30} V${H - 24} H36 Q24 ${H - 24} 24 ${H - 36} V36 Q24 24 36 24 Z" fill="none" stroke="${DEEP}" stroke-width="1" opacity=".7"/>
      ${fan(24, 24, 1, 1)}${fan(STUB - 30, 24, -1, 1)}${fan(24, H - 24, 1, -1)}${fan(STUB - 30, H - 24, -1, -1)}
      <!-- the word window -->
      <rect x="${ZONE.x - 8}" y="${ZONE.y - 6}" width="${ZONE.w + 16}" height="${ZONE.h + 12}" rx="10" fill="${DEEP}" opacity=".08" stroke="${DEEP}" stroke-width="1.2" stroke-opacity=".5"/>
      <g fill="${DEEP}" opacity=".16">${grid}</g>
      <!-- perforation between ticket and stub -->
      <path d="M${STUB} 22 V${H - 22}" stroke="${DEEP}" stroke-width="3" stroke-dasharray="1 9" stroke-linecap="round" opacity=".55"/>
      <rect x="${STUB + 14}" y="16" width="${W - STUB - 30}" height="${H - 32}" rx="12" fill="none" stroke="${DEEP}" stroke-width="1.6" opacity=".7"/>
      <circle cx="${(STUB + W) / 2}" cy="124" r="50" fill="${DEEP}" opacity=".18"/>
      <circle cx="${(STUB + W) / 2}" cy="124" r="47" fill="#fff6d8" stroke="${DEEP}" stroke-width="3"/>
      <circle cx="${(STUB + W) / 2}" cy="124" r="42" fill="#1e2d62" />
      ${diamond(STUB + 26, 30, 4)}${diamond(W - 26, 30, 4)}${diamond(STUB + 26, H - 30, 4)}${diamond(W - 26, H - 30, 4)}
      <g class="tk-glare-g" style="pointer-events:none">
        <rect width="${W}" height="${H}" fill="url(#${id}-sheen)" class="tk-sheen"/>
        <rect width="${W}" height="${H}" fill="url(#${id}-glare)"/>
      </g>
    </g>
    <path d="${OUTLINE}" fill="none" stroke="#fff3c4" stroke-width="1.4" opacity=".7"/>
    <g class="tk-text" font-family="Fraunces, Georgia, serif" text-anchor="middle"></g>
    <g class="tk-rims"></g>
  </g>
  <g class="tk-chads"></g>`;

  const text = svg.querySelector('.tk-text');
  const T = (x, y, s, size, { weight = 700, ls = 0, fill = DEEP, emboss = true, italic = false, sans = false, maxW = 0, anchor = 'middle' } = {}) => {
    const attrs = { x, y, 'font-size': size, 'font-weight': weight, 'letter-spacing': ls, 'text-anchor': anchor };
    if (italic) attrs['font-style'] = 'italic';
    if (sans) attrs['font-family'] = 'Nunito, system-ui, sans-serif';
    const out = [];
    if (emboss) {
      const e = svgEl('text', { ...attrs, y: y + 1.3, fill: '#fff4c8', opacity: '.65' });
      e.textContent = s; text.append(e); out.push(e);
    }
    const m = svgEl('text', { ...attrs, fill });
    m.textContent = s; text.append(m); out.push(m);
    if (maxW) out.forEach(el => (el._fit = maxW));
    return m;
  };
  const midX = (16 + STUB - 22) / 2;
  T(midX, 70, t('ticketGolden').toUpperCase(), 32, { ls: 4.5, maxW: 290 });
  T(midX, 92, t('ticketLine').toUpperCase(), 11.5, { ls: 3.2, weight: 600, sans: true, maxW: 330 });
  text.insertAdjacentHTML('beforeend', `<path d="M${midX - 196} 58 H${midX - 166} M${midX + 166} 58 H${midX + 196}" stroke="${DEEP}" stroke-width="1.4" opacity=".6"/>`
    + diamond(midX - 200, 58, 3.5) + diamond(midX + 200, 58, 3.5));
  T(58, 258, t('ticketPassenger').toUpperCase(), 9.5, { ls: 2.4, sans: true, emboss: false, anchor: 'start' });
  T(58, 283, displayName(player || {}) || '', 22, { weight: 600, italic: true, maxW: 190, anchor: 'start' });
  T(STUB - 56, 258, t('ticketDest').toUpperCase(), 9.5, { ls: 2.4, sans: true, emboss: false, maxW: 200, anchor: 'end' });
  T(STUB - 56, 281, t('ticketValid'), 13, { weight: 600, italic: true, emboss: false, maxW: 200, anchor: 'end' });
  const sx = (STUB + W) / 2;
  T(sx, 50, t('ticketAdmit').toUpperCase(), 10.5, { ls: 2, sans: true, maxW: 92 });
  const count = T(sx, 222, '', 30, { weight: 800 });
  const countShadow = count.previousSibling;
  T(sx, 240, '/ 24', 10, { ls: 2, sans: true, emboss: false, weight: 700 });
  T(sx, 290, 'No ' + serial(player?.id || 'me'), 10, { ls: 1.6, sans: true, emboss: false, weight: 700 });

  const mask = svg.querySelector('.tk-mask');
  const rims = svg.querySelector('.tk-rims');
  const chads = svg.querySelector('.tk-chads');
  const drawHole = (i, animate = false) => {
    const o = holes[i];
    mask.append(svgEl('circle', { cx: o.x.toFixed(1), cy: o.y.toFixed(1), r: r.toFixed(2) }));
    // a darker pressed ring around each hole
    const rim = svgEl('circle', { cx: o.x.toFixed(1), cy: o.y.toFixed(1), r: (r + 1.4).toFixed(2), fill: 'none', stroke: DEEP, 'stroke-width': '1.6', opacity: '.55' });
    rims.append(rim);
    if (!animate) return;
    rim.animate([{ transform: 'scale(1.9)', opacity: 0 }, { transform: 'scale(1)', opacity: .55 }], { duration: 220, easing: 'ease-out' });
    rim.style.transformOrigin = `${o.x}px ${o.y}px`;
    // the little gold disc that falls out
    const chad = svgEl('circle', { cx: o.x.toFixed(1), cy: o.y.toFixed(1), r: r.toFixed(2), fill: '#f6d67a', stroke: BROWN, 'stroke-width': '.8' });
    chads.append(chad);
    const dx = (Math.random() - 0.5) * 60;
    chad.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * 0.4}px,-14px) scale(1.15)`, opacity: 1, offset: 0.2 },
      { transform: `translate(${dx}px,${H - o.y + 60}px) scale(.8)`, opacity: 0 },
    ], { duration: 900, easing: 'cubic-bezier(.3,.1,.7,1)' }).onfinish = () => chad.remove();
  };
  const setCount = () => {
    const n = doneDays.size;
    count.textContent = String(n);
    if (countShadow) countShadow.textContent = String(n);
  };
  setCount();
  for (const i of punched) drawHole(i);

  // the passenger's face in the stub's cameo
  const face = h('div', { class: 'tk-face' }, avatar(player || {}, 120));
  const inner = h('div', { class: 'ticket' }, svg, face);
  const el = h('div', { class: 'ticket-tilt' }, inner);

  // glare follows the tilt
  const glare = svg.querySelector(`#${id}-glare`);
  const sheen = svg.querySelector(`#${id}-sheen`);
  function setTilt(rx, ry) {
    inner.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    const gx = 0.5 + ry / 40, gy = 0.5 - rx / 30;
    glare.setAttribute('cx', gx.toFixed(3));
    glare.setAttribute('cy', gy.toFixed(3));
    const s = (ry / 25 + rx / 40) * 0.9;
    sheen.setAttribute('x1', (s - 0.2).toFixed(3));
    sheen.setAttribute('x2', (s + 0.8).toFixed(3));
  }
  setTilt(0, 0);

  /** Punch the holes of these days, one by one. Resolves when done. */
  function punch(days, { stagger = 150 } = {}) {
    const todo = [];
    holes.forEach((o, i) => { if (days.has(o.day) && !punched.has(i)) todo.push(i); });
    for (const d of days) doneDays.add(d);
    return new Promise(res => {
      if (!todo.length) { setCount(); res(0); return; }
      let k = 0;
      const step = () => {
        const i = todo[k++];
        punched.add(i);
        drawHole(i, true);
        sfx.stamp();
        if (k === 1 || k === todo.length) setCount();
        if (k < todo.length) setTimeout(step, stagger);
        else setTimeout(() => res(todo.length), 300);
      };
      step();
    });
  }

  // fit long words (other languages) once the fonts have laid out
  requestAnimationFrame(() => text.querySelectorAll('text').forEach(tx => tx._fit && fit(tx, tx._fit)));

  return { el, inner, punch, setTilt, holes, punchedCount: () => punched.size };
}

// ---------------------------------------------------------------- tilt with finger, mouse or phone

function tiltControl(stage, tk) {
  let cur = { x: 0, y: 0 }, vel = { x: 0, y: 0 }, target = { x: 0, y: 0 };
  let pointer = null, device = null, base = null, lastInput = performance.now(), raf = 0, alive = true;
  let start = performance.now();
  const clampDeg = (v, m) => Math.max(-m, Math.min(m, v));

  const frame = now => {
    raf = 0;
    if (!alive || !stage.isConnected) return stop();
    const idle = now - lastInput;
    if (pointer) target = pointer;
    else if (device && idle < 400) target = device;
    else {
      // a gentle sway when nobody touches it
      const s = (now - start) / 1000;
      target = { x: Math.sin(s * 0.7) * 5, y: Math.sin(s * 0.5) * 11 };
    }
    // a springy follow (overshoots a little, like the card last year)
    vel.x = (vel.x + (target.x - cur.x) * 0.1) * 0.8;
    vel.y = (vel.y + (target.y - cur.y) * 0.1) * 0.8;
    cur.x += vel.x; cur.y += vel.y;
    tk.setTilt(cur.x, cur.y);
    // rest a few seconds after the last touch (battery); any touch wakes it again
    if ((idle < 3000 || now - start < 9000) && !document.hidden) raf = requestAnimationFrame(frame);
  };
  const wake = () => { lastInput = performance.now(); if (!raf && alive) raf = requestAnimationFrame(frame); };

  const move = e => {
    const b = tk.inner.getBoundingClientRect();
    const dx = (e.clientX - (b.left + b.width / 2)) / (b.width / 2);
    const dy = (e.clientY - (b.top + b.height / 2)) / (b.height / 2);
    pointer = { x: clampDeg(-dy * 18, 22), y: clampDeg(dx * 24, 28) };
    wake();
  };
  const down = e => {
    askMotion();
    stage.setPointerCapture?.(e.pointerId);
    move(e);
  };
  const up = () => { pointer = null; wake(); };
  stage.addEventListener('pointerdown', down);
  stage.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) move(e); });
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', up);
  stage.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') up(); });

  const orient = e => {
    if (e.beta == null || e.gamma == null) return;
    if (!base) base = { b: e.beta, g: e.gamma };
    device = { x: clampDeg((e.beta - base.b) * 0.8, 22), y: clampDeg((e.gamma - base.g) * 1.1, 28) };
    wake();
  };
  let asked = false;
  function askMotion() {
    if (asked) return;
    asked = true;
    const D = window.DeviceOrientationEvent;
    if (D && typeof D.requestPermission === 'function') D.requestPermission().then(s => { if (s === 'granted') addEventListener('deviceorientation', orient); }).catch(() => {});
  }
  if (window.DeviceOrientationEvent && typeof window.DeviceOrientationEvent.requestPermission !== 'function') addEventListener('deviceorientation', orient);
  const vis = () => { if (!document.hidden) wake(); };
  document.addEventListener('visibilitychange', vis);
  wake();
  function stop() {
    alive = false;
    if (raf) cancelAnimationFrame(raf);
    removeEventListener('deviceorientation', orient);
    document.removeEventListener('visibilitychange', vis);
  }
  return stop;
}

// ---------------------------------------------------------------- the pop-up

function myDoneDays() {
  const s = new Set();
  for (let d = 1; d <= DAYS; d++) if (store.dayRecord(d).done) s.add(d);
  return s;
}

/**
 * Show a ticket. opts:
 *   fly      the first time: it flies onto the screen
 *   punch    a Set of days whose holes are punched now, one by one
 *   title    caption above it
 *   onClose
 */
export function showTicket(player, doneDays, { fly = false, punch = null, title = null, hint = true, onClose } = {}) {
  const already = new Set([...doneDays].filter(d => !punch || !punch.has(d)));
  const tk = ticketEl(player, already);
  const stage = h('div', { class: 'ticket-stage' }, h('div', { class: 'ticket-burst' }), tk.el);
  const caption = h('h2', { class: 'ticket-title' }, title || t('ticketTitle'));
  const note = h('p', { class: 'ticket-hint' }, hint ? t('ticketHint') : '');
  let stopTilt = () => {};
  const close = () => { stopTilt(); overlay.remove(); onClose?.(); };
  const okBtn = h('button', { class: 'big-btn emoji', 'aria-label': t('close'), onclick: () => { sfx.tap(); close(); } }, '👍');
  const overlay = h('div', { class: 'overlay ticket-overlay', onpointerdown: e => { if (e.target === overlay) close(); } },
    h('div', { class: 'ticket-view' }, caption, stage, note, h('div', { class: 'btn-row' }, okBtn)));
  document.body.append(overlay);
  stopTilt = tiltControl(stage, tk);

  const afterLanding = () => {
    if (!punch || !punch.size) return;
    setTimeout(() => tk.punch(punch).then(n => {
      if (!n) return;
      sfx.bonus();
      if (tk.punchedCount() === tk.holes.length) { sfx.win(); celebrate('confetti', 2500); }
    }), 350);
  };

  if (fly) {
    overlay.classList.add('flying');
    sfx.whoosh();
    const a = tk.el.animate([
      { transform: 'translate3d(0, 75vh, 0) rotateZ(-28deg) rotateY(-900deg) scale(.15)', opacity: 0 },
      { opacity: 1, offset: 0.15 },
      { transform: 'translate3d(0, -4vh, 0) rotateZ(6deg) rotateY(-40deg) scale(1.12)', offset: 0.72 },
      { transform: 'translate3d(0, 0, 0) rotateZ(0) rotateY(0) scale(1)' },
    ], { duration: 1700, easing: 'cubic-bezier(.2,.75,.25,1)' });
    a.onfinish = () => {
      overlay.classList.remove('flying');
      sfx.win();
      const b = stage.getBoundingClientRect();
      sparkle(document.body, b.left + b.width / 2, b.top + b.height / 2, 12, ['#ffd23f', '#fff6c8', '#ffb84d', '#ffffff']);
      afterLanding();
    };
  } else {
    sfx.bell();
    afterLanding();
  }
  return { close };
}

/** My own ticket, any time (from the top bar or the profile). */
export function showMyTicket() {
  const me = store.player();
  if (!me) return;
  markSeen();
  showTicket(me, myDoneDays());
}

/** A relative's ticket (from their card). `days` = the days they won. */
export function showTheirTicket(m, days) {
  showTicket(m, new Set(days), { title: t('ticketOf', { name: displayName(m) }), hint: false });
}

// what this profile has already seen on its ticket (per family profile slot)
function seen() { return store.getSetting('ticket') || null; }
function markSeen() { store.setSetting('ticket', { given: true, days: [...myDoneDays()] }); }

/**
 * On the calendar: the first time, the ticket flies in; after a new present,
 * it comes back and the conductor punches the new holes. Only when nothing
 * else is on screen.
 */
let waiting = null;
export function maybeShowTicket() {
  const me = store.player();
  if (!me || !(me.name || '').trim()) return false;
  if (document.querySelector('.overlay, .welcome')) {
    // something else is on screen (a name, a PIN, a result): come back once it closes
    if (!waiting) {
      waiting = new MutationObserver(() => {
        if (document.querySelector('.overlay, .welcome')) return;
        waiting.disconnect(); waiting = null;
        setTimeout(() => { if (document.querySelector('.calendar-wrap')) maybeShowTicket(); }, 700);
      });
      waiting.observe(document.body, { childList: true });
    }
    return false;
  }
  const s = seen();
  const done = myDoneDays();
  if (!s || !s.given) {
    markSeen();
    showTicket(me, done, { fly: true, punch: done, title: t('ticketGiven') });
    return true;
  }
  const had = new Set(s.days || []);
  const fresh = new Set([...done].filter(d => !had.has(d)));
  if (!fresh.size) return false;
  markSeen();
  showTicket(me, done, { punch: fresh, title: fresh.has(DAYS) ? t('ticketFull') : t('ticketPunched'), hint: false });
  return true;
}
