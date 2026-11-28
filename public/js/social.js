// Who is playing along. Today this is local: a small crowd of friendly
// cheering characters, the same crowd all day. Later a Cloudflare provider can
// return real players who are online, and the ranking can come from the server.
// Keep this interface when swapping the provider:
//   getCrowd(n)   -> [{ id, name, face, hat, color }]

import { FACES, HATS, COLORS, FACE_NAMES } from './character.js';
import { h } from './fx.js';
import * as store from './store.js';

function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function getCrowd(n = 5) {
  const d = store.now();
  const rnd = seeded(d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate());
  const used = new Set([store.player()?.face]);
  const out = [];
  while (out.length < n) {
    const face = FACES[Math.floor(rnd() * FACES.length)];
    if (used.has(face)) continue;
    used.add(face);
    out.push({ npc: true, id: 'npc' + out.length, face, name: FACE_NAMES[face], hat: HATS[1 + Math.floor(rnd() * (HATS.length - 1))], color: COLORS[Math.floor(rnd() * COLORS.length)] });
  }
  return out;
}

// ---------------------------------------------------------------- crowd strip

const CHEERS = ['👏', '🎉', '❤️', '⭐', '🙌', '😄', '🥳', '✨'];

/** A row of cheering characters. Returns { el, cheer(big), destroy() }. */
export function createCrowd(avatarFn, members, size = 46) {
  const el = h('div', { class: 'crowd', 'aria-hidden': 'true' });
  const people = members.map((m, i) => {
    const p = h('div', { class: 'crowd-member' + (m.dim ? ' dim' : ''), style: { animationDelay: -(i * 0.37) + 's' } }, avatarFn(m, size));
    p.dataset.id = m.id;
    p.npc = !!m.npc;
    el.append(p);
    return p;
  });
  const awake = () => people.filter(p => !p.classList.contains('dim'));
  let lastCheer = 0;

  function bubble(p, emoji) {
    const b = h('div', { class: 'crowd-bubble emoji' }, emoji);
    p.append(b);
    setTimeout(() => b.remove(), 900);
  }
  function jump(p) {
    p.classList.remove('jump');
    void p.offsetWidth;
    p.classList.add('jump');
  }

  function cheer(big = false) {
    const t = performance.now();
    if (big) {
      awake().forEach((p, i) => setTimeout(() => { jump(p); if (p.npc) bubble(p, CHEERS[(i + Math.floor(t)) % CHEERS.length]); }, i * 60));
      lastCheer = t;
      return;
    }
    if (t - lastCheer < 350) return;
    lastCheer = t;
    const a = awake();
    if (!a.length) return;
    const p = a[Math.floor(Math.random() * a.length)];
    jump(p);
    if (p.npc && Math.random() < 0.6) bubble(p, CHEERS[Math.floor(Math.random() * CHEERS.length)]);
  }

  /** A real cheer from a family member: they jump with a big emoji. */
  function react(id, emoji) {
    const p = people.find(q => q.dataset.id === id);
    if (!p) return false;
    p.classList.remove('dim');
    jump(p);
    const b = h('div', { class: 'crowd-bubble big emoji' }, emoji);
    p.append(b);
    setTimeout(() => b.remove(), 1600);
    return true;
  }

  function setAwake(ids) {
    for (const p of people) if (!p.npc) p.classList.toggle('dim', !ids.includes(p.dataset.id));
  }

  // now and then someone waves, so the crowd feels alive
  const idle = setInterval(() => {
    const a = awake().filter(p => p.npc);
    if (a.length && performance.now() - lastCheer > 2500) {
      const p = a[Math.floor(Math.random() * a.length)];
      bubble(p, Math.random() < 0.5 ? '👋' : '😊');
    }
  }, 2200);

  return { el, cheer, react, setAwake, destroy: () => clearInterval(idle) };
}
