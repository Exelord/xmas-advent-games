// Who is playing along. Today this is local: a small crowd of friendly
// cheering characters, the same crowd all day. Later a Cloudflare provider can
// return real players who are online, and the ranking can come from the server.
// Keep this interface when swapping the provider:
//   getCrowd(n)   -> [{ id, name, face, hat, color }]
//   getRanking()  -> [{ id, name, face, hat, color, total, days, me }]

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
    out.push({ id: 'npc' + out.length, face, name: FACE_NAMES[face], hat: HATS[1 + Math.floor(rnd() * (HATS.length - 1))], color: COLORS[Math.floor(rnd() * COLORS.length)] });
  }
  return out;
}

export function getRanking() {
  const p = store.player();
  if (!p) return [];
  return [{ ...p, total: store.total(), days: store.daysCounted(), me: true }];
}

// ---------------------------------------------------------------- crowd strip

const CHEERS = ['👏', '🎉', '❤️', '⭐', '🙌', '😄', '🥳', '✨'];

/** A row of cheering characters. Returns { el, cheer(big), destroy() }. */
export function createCrowd(avatarFn, members, size = 46) {
  const el = h('div', { class: 'crowd', 'aria-hidden': 'true' });
  const people = members.map((m, i) => {
    const p = h('div', { class: 'crowd-member', style: { animationDelay: -(i * 0.37) + 's' } }, avatarFn(m, size));
    el.append(p);
    return p;
  });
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
      people.forEach((p, i) => setTimeout(() => { jump(p); bubble(p, CHEERS[(i + Math.floor(t)) % CHEERS.length]); }, i * 60));
      lastCheer = t;
      return;
    }
    if (t - lastCheer < 350) return;
    lastCheer = t;
    const p = people[Math.floor(Math.random() * people.length)];
    jump(p);
    if (Math.random() < 0.6) bubble(p, CHEERS[Math.floor(Math.random() * CHEERS.length)]);
  }

  // now and then someone waves, so the crowd feels alive
  const idle = setInterval(() => {
    if (performance.now() - lastCheer > 2500) {
      const p = people[Math.floor(Math.random() * people.length)];
      bubble(p, Math.random() < 0.5 ? '👋' : '😊');
    }
  }, 2200);

  return { el, cheer, destroy: () => clearInterval(idle) };
}
