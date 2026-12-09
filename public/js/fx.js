// Small DOM and visual-effect helpers shared by the app and the games.

import { startIconizer } from './icons.js';
import { isCalm, isShowOn } from './calm.js';

// no emoji on screen: every emoji that reaches the page is swapped for its drawing
if (typeof document !== 'undefined' && document.body) startIconizer();

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') for (const [sk, sv] of Object.entries(v)) { if (sk.startsWith('--')) el.style.setProperty(sk, sv); else el.style[sk] = sv; }
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return el;
}

export const rand = (a, b) => a + Math.random() * (b - a);
export const randInt = (a, b) => Math.floor(rand(a, b + 1));
export const pick = arr => arr[Math.floor(Math.random() * arr.length)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const SPARK_COLORS = ['#ffc93c', '#ffffff', '#ff6b81', '#7bed9f', '#70a1ff'];

/** Burst of sparkles at x,y inside `parent`. */
export function sparkle(parent, x, y, n = 10, colors = SPARK_COLORS) {
  n = Math.min(n, 12); // more bits than this only costs battery
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n + Math.random() * 0.5;
    const d = 40 + Math.random() * 50;
    const s = h('i', { class: 'spark' });
    s.style.left = x - 5 + 'px';
    s.style.top = y - 5 + 'px';
    s.style.background = colors[i % colors.length];
    s.style.setProperty('--dx', Math.cos(a) * d + 'px');
    s.style.setProperty('--dy', Math.sin(a) * d + 'px');
    parent.append(s);
    setTimeout(() => s.remove(), 650);
  }
}

export function ripple(parent, x, y) {
  const r = h('i', { class: 'ripple' });
  r.style.left = x + 'px';
  r.style.top = y + 'px';
  parent.append(r);
  setTimeout(() => r.remove(), 500);
}

export function floatText(parent, x, y, text, color) {
  const f = h('div', { class: 'floater' }, text);
  f.style.left = x + 'px';
  f.style.top = y + 'px';
  if (color) f.style.color = color;
  parent.append(f);
  setTimeout(() => f.remove(), 950);
}

/** Full-screen confetti or fireworks. Returns a stop function. */
export function celebrate(kind = 'confetti', ms = 3500) {
  const c = h('canvas', { class: 'fx-canvas' });
  document.body.append(c);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = (c.width = innerWidth * dpr);
  const H = (c.height = innerHeight * dpr);
  const g = c.getContext('2d');
  const parts = [];
  const colors = ['#ffc93c', '#ff4d6d', '#2ecc71', '#4dabf7', '#ffffff', '#c084fc'];
  const end = performance.now() + ms;

  function burst(x, y) {
    const col = pick(colors);
    for (let i = 0; i < 60; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = rand(2, 7) * dpr;
      parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(50, 90), col, size: rand(2, 4) * dpr, fw: true });
    }
  }
  if (kind === 'confetti') {
    for (let i = 0; i < 160; i++) {
      parts.push({ x: rand(0, W), y: rand(-H, 0), vx: rand(-1, 1) * dpr, vy: rand(2, 5) * dpr, rot: rand(0, 6), vr: rand(-0.2, 0.2), col: pick(colors), size: rand(6, 12) * dpr, life: 999 });
    }
  }
  let nextBurst = 0;
  let raf;
  function frame(t) {
    g.clearRect(0, 0, W, H);
    if (kind === 'fireworks' && t < end && t > nextBurst) {
      burst(rand(W * 0.15, W * 0.85), rand(H * 0.1, H * 0.5));
      nextBurst = t + rand(250, 600);
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.x += p.vx; p.y += p.vy;
      if (p.fw) { p.vy += 0.06 * dpr; p.vx *= 0.98; p.life--; g.globalAlpha = Math.max(0, p.life / 90); g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, p.size, 0, 7); g.fill(); }
      else { p.rot += p.vr; g.globalAlpha = 1; g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = p.col; g.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); g.restore(); if (p.y > H + 20) p.life = 0; }
      if (p.life <= 0) parts.splice(i, 1);
    }
    if (t < end || parts.length) raf = requestAnimationFrame(frame);
    else c.remove();
  }
  raf = requestAnimationFrame(frame);
  return () => { cancelAnimationFrame(raf); c.remove(); };
}

/** Gentle falling snow behind everything: one dotted layer (see #snow in
 *  style.css) that drifts down and zigzags a little.
 *
 *  Battery: the layer used to slide with an endless CSS animation, which made
 *  the phone redraw the whole screen 60-120 times a second (half of what the
 *  main page cost just sitting there). Snow falls slowly, so here it steps
 *  only ~20 times a second (~9 when the page is calm, see calm.js). Each step
 *  just moves the ready-made layer (no repainting), and nothing runs while the
 *  tab is hidden or the page asks it to rest (pauseSnow). `count` is kept for
 *  older callers. */
let snowCtl = null;
export function startBackgroundSnow(el, count = 0) { // eslint-disable-line no-unused-vars
  if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  snowCtl?.stop();
  const layer = h('div', { class: 'snow-fall' });
  el.replaceChildren(layer);
  // 12.5 px a second down; the tiles repeat every 300 px, so the fall loops
  // seamlessly every 600 px; a 14 px zigzag sideways like the old keyframes
  const T0 = performance.now();
  let raf = 0, wait = 0, rest = false;
  const step = t => {
    raf = 0;
    const y = ((t - T0) / 1000 * 12.5) % 600;
    const x = 14 * Math.sin(y / 300 * 2 * Math.PI);
    layer.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
    schedule();
  };
  const schedule = () => {
    if (raf || wait || rest || document.hidden) return;
    // under a full-screen show (photo party, our journey) nobody sees it: check back now and then
    if (isShowOn()) { wait = setTimeout(() => { wait = 0; schedule(); }, 500); return; }
    wait = setTimeout(() => { wait = 0; if (!rest && !document.hidden) raf = requestAnimationFrame(step); }, isCalm() ? 110 : 50);
  };
  const onVis = () => { if (!document.hidden) schedule(); };
  document.addEventListener('visibilitychange', onVis);
  raf = requestAnimationFrame(step);
  snowCtl = {
    // resting (a game covers the screen) also takes the layer away: even
    // standing still, the big dotted sheet was blended under every game frame
    rest(on) { rest = on; layer.style.display = on ? 'none' : ''; if (!on) schedule(); },
    stop() { clearTimeout(wait); cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', onVis); layer.remove(); },
  };
}
/** Let the background snow hold still (true) while a game covers most of it. */
export function pauseSnow(on) { snowCtl?.rest(on); }
