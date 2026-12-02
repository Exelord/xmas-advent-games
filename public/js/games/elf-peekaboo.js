// Day 9: Elf Peekaboo, HIDE AND SEEK IN THE DARK. A moonlit garden at the
// North Pole, full of hiding places: fir trees, a snowman, presents, a
// snowdrift and a cottage chimney. The elves are hiding and the garden is
// dark. You carry a lantern: tap anywhere and it glides there, or drag it
// around to sweep its warm light over the garden. Shine on the right hiding
// place and the elf is found: it giggles and leaps out. The skill is
// SEEKING: watching and listening for clues (a hiding place that rustles and
// shakes off snow, a giggle), and searching the garden in a smart order.
// Santa hides now and then (5 points), and so do the family: a relative in an
// elf hat is worth 2, and on a relative's turn (or a live cheer) they hide
// with a golden glow showing through the dark, worth 3.
// Before the present opens the lantern is big, a tap near a hiding place
// carries it right there, elves only hide and never run off, and their
// hiding place rustles often, so little ones find one with almost every tap.
// Rising challenge (after the present): the light shrinks, the rustles come
// less often, a found elf must be held in the light a moment longer, an elf
// left too long sneaks off to another hiding place (only footprints in the
// snow show where: the combo ends), sleepy owls hide too (shining on one ends
// the combo, never costs), and at the top levels two or three elves hide at
// once and rustle only once.
import { h, rand, pick } from '../fx.js';
import * as sc from '../scenes.js';
import { artURL } from '../art.js';
import { challenge } from '../challenge.js';

const ELVES = ['🧝', '🧝‍♀️', '🧝‍♂️', '🧝🏽', '🧝🏻‍♀️', '🧝🏾‍♂️', '🧝🏼‍♂️', '🧝🏿‍♀️'];

// Hiding places as fractions of the stage. kind decides how an elf peeks:
// 'up' rises over the top, 'left'/'right' leans out of that side.
const SPOTS = [
  { id: 'treeL', fx: 0.17, fy: 0.36, kind: 'right', w: 1.35, hgt: 1.35 },
  { id: 'chimney', fx: 0.75, fy: 0.21, kind: 'up', w: 0.62, hgt: 0.9 },
  { id: 'snowman', fx: 0.45, fy: 0.52, kind: 'left', w: 1.2, hgt: 1.2 },
  { id: 'treeR', fx: 0.85, fy: 0.6, kind: 'left', w: 1.35, hgt: 1.35 },
  { id: 'giftA', fx: 0.2, fy: 0.74, kind: 'up', w: 1.0, hgt: 0.85 },
  { id: 'drift', fx: 0.52, fy: 0.86, kind: 'up', w: 1.4, hgt: 0.7 },
  { id: 'giftB', fx: 0.85, fy: 0.87, kind: 'up', w: 0.9, hgt: 0.8 },
];

// the present is the same present as everywhere else (art.js), big enough to hide an elf
function giftHtml(name) {
  return `<img src="${artURL(name)}" alt="" draggable="false" style="position:absolute;left:50%;bottom:-12%;width:132%;height:auto;transform:translateX(-50%);display:block">`;
}

function hiderHtml(spot) {
  switch (spot.id) {
    case 'treeL':
    case 'treeR':
      return `<div style="position:absolute;inset:0;display:grid;place-items:center"><img src="${artURL('tree')}" alt="" draggable="false" style="width:112%;height:112%"></div>`;
    case 'snowman':
      return `<div style="position:absolute;inset:0;display:grid;place-items:center"><img src="${artURL('snowman')}" alt="" draggable="false" style="width:112%;height:112%"></div>`;
    case 'chimney':
      return `<div style="position:absolute;left:0;right:0;top:12%;bottom:0;border-radius:4px 4px 0 0;
        background:repeating-linear-gradient(0deg,#7a2e22 0 14px,#d9c8b8 14px 16px),#8e3a2a;
        box-shadow:inset -8px 0 10px rgba(0,0,0,.35)"></div>
        <div style="position:absolute;left:-10%;right:-10%;top:4%;height:16%;border-radius:6px;background:#6a281d;box-shadow:0 4px 4px rgba(0,0,0,.3)"></div>
        <div style="position:absolute;left:-14%;right:-14%;top:-2%;height:14%;border-radius:50% 50% 30% 30%;background:#fbfdff"></div>`;
    case 'drift':
      return `<div style="position:absolute;left:0;right:0;bottom:0;top:20%;border-radius:50% 50% 10% 10% / 80% 80% 10% 10%;
        background:radial-gradient(ellipse at 40% 25%,#ffffff,#dbe8f8 70%,#b9cde8);box-shadow:inset 0 -8px 14px rgba(90,130,190,.3)"></div>
        <div style="position:absolute;left:14%;top:6%;width:42%;height:44%;border-radius:50%;background:radial-gradient(ellipse at 40% 30%,#fff,#e2edfa)"></div>
        <div style="position:absolute;right:10%;top:16%;width:36%;height:38%;border-radius:50%;background:radial-gradient(ellipse at 40% 30%,#fff,#dbe8f8)"></div>`;
    case 'giftA': return giftHtml('gift0');
    default: return giftHtml('gift2');
  }
}

export default {
  title: 'Elf Peekaboo',
  icon: '🧝',
  goal: { n: 10, icon: '🧝' },
  stars: [12, 35, 60],
  music: 'jollyold',
  background: 'linear-gradient(180deg, #120d33 0%, #23306b 45%, #4a5d9c 70%, #8aa0cf 100%)',
  setup(api) {
    const stage = api.stage;
    const ch = challenge(api, { per: 6 });
    sc.stars(stage, 50, 45);
    sc.aurora(stage);
    sc.moon(stage, '6%', '5%', 58);
    sc.village(stage, '30%');
    sc.snowGround(stage, '34%');

    const unit = () => Math.min(api.W / 4.2, api.H / 6.2);

    // the elves' cottage behind the chimney, with warm windows and a wreath
    const cottage = h('div', { style: { position: 'absolute', pointerEvents: 'none', zIndex: 1 } });
    cottage.innerHTML = `
      <div style="position:absolute;left:8%;right:8%;top:42%;bottom:0;background:linear-gradient(180deg,#6b3b22,#4a2614);border-radius:4px;box-shadow:0 10px 20px rgba(0,0,0,.4)"></div>
      <div style="position:absolute;left:0;right:0;top:0;height:48%;background:linear-gradient(180deg,#ffffff,#d8e6f7);clip-path:polygon(50% 0,100% 100%,0 100%)"></div>
      <div style="position:absolute;left:18%;top:58%;width:20%;height:18%;border-radius:4px;background:#ffcf73;box-shadow:0 0 18px 6px rgba(255,190,90,.7);animation:flicker 3.1s ease-in-out infinite"></div>
      <div style="position:absolute;right:18%;top:58%;width:20%;height:18%;border-radius:4px;background:#ffcf73;box-shadow:0 0 18px 6px rgba(255,190,90,.7);animation:flicker 4.3s ease-in-out infinite"></div>
      <div style="position:absolute;left:42%;top:66%;width:16%;bottom:0;border-radius:40% 40% 0 0;background:#2b160b;box-shadow:inset 0 0 0 3px #8a5a35"></div>
      <img src="${artURL('bell')}" alt="" draggable="false" style="position:absolute;left:24%;top:22%;width:22%;transform:translateX(-50%)">
      <div style="position:absolute;left:4%;right:4%;bottom:-6%;height:12%;border-radius:50%;background:#f4f8ff"></div>`;
    stage.append(cottage);

    // snow drifting down over everything
    const flakes = h('div', { style: { position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 12, overflow: 'hidden' } });
    for (let i = 0; i < 16; i++) {
      const s = rand(3, 7);
      const f = h('div', { style: { position: 'absolute', left: rand(0, 100) + '%', top: '-10px', width: s + 'px', height: s + 'px', borderRadius: '50%', background: '#fff', opacity: rand(0.5, 0.95) } });
      flakes.append(f);
      f.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${rand(-40, 40)}px, ${api.H + 30}px)` }],
        { duration: rand(6000, 12000), delay: -rand(0, 12000), iterations: Infinity });
    }
    stage.append(flakes);


    // hiding places (not targets: the lantern finds what hides in them)
    const spots = SPOTS.map(def => {
      const s = api.sprite({ html: hiderHtml(def), size: 100, z: 4 });
      s.el.style.overflow = 'visible';
      return { ...def, s, who: null, wob: 0, lit: 0, seen: false };
    });

    function sizeEl(s, w, hgt) {
      s.size = Math.max(w, hgt);
      s.el.style.width = w + 'px';
      s.el.style.height = hgt + 'px';
      s.el.style.fontSize = Math.min(w, hgt) * 0.95 + 'px';
    }

    let lastW = 0, lastH = 0;
    function layout() {
      if (api.W === lastW && api.H === lastH) return false;
      lastW = api.W; lastH = api.H;
      const u = unit();
      for (const sp of spots) {
        sp.x = sp.fx * api.W; sp.y = sp.fy * api.H;
        sp.pw = sp.w * u; sp.ph = sp.hgt * u;
        sizeEl(sp.s, sp.pw, sp.ph);
        sp.s.x = sp.x; sp.s.y = sp.y;
        // the engine centres a sprite by its size; correct for non-square ones
        sp.s.el.style.marginLeft = (sp.s.size - sp.pw) / 2 + 'px';
        sp.s.el.style.marginTop = (sp.s.size - sp.ph) / 2 + 'px';
        if (sp.who) placeHidden(sp);
        if (sp.glow) placeGlow(sp);
      }
      const chim = spots.find(sp => sp.id === 'chimney');
      const cw = u * 1.9, chh = u * 1.7;
      Object.assign(cottage.style, { width: cw + 'px', height: chh + 'px', left: chim.x - cw * 0.62 + 'px', top: chim.y - u * 0.05 + 'px', fontSize: u * 0.3 + 'px' });
      return true;
    }
    layout();

    const elfSize = () => Math.max(64, unit() * 0.78);

    // where a hider sits when hidden (t=0) and when fully peeking (t=1)
    function pose(sp, size, t) {
      if (sp.kind === 'up') {
        const hidden = sp.y + sp.ph * 0.5 - size * 0.5;
        const out = sp.y - sp.ph * 0.5 - size * (sp.id === 'chimney' ? 0.15 : 0.12);
        return { x: sp.x, y: hidden + (out - hidden) * t, rot: 0 };
      }
      const dir = sp.kind === 'right' ? 1 : -1;
      return { x: sp.x + dir * sp.pw * 0.4 * t, y: sp.y - sp.ph * 0.12, rot: dir * 0.38 * t };
    }
    function placeHidden(sp) {
      const w = sp.who, p = pose(sp, w.s.size, w.t);
      w.s.x = p.x; w.s.y = p.y; w.s.rot = p.rot;
    }

    // ---- the night: a dark veil over the garden with a warm hole where the lantern shines
    const veil = h('div', { 'aria-hidden': 'true', style: { position: 'absolute', inset: 0, zIndex: 8, pointerEvents: 'none' } });
    stage.append(veil);
    const lantern = api.sprite({ emoji: '🏮', size: 46, z: 11 });
    lantern.el.style.filter = 'drop-shadow(0 0 10px rgba(255, 200, 110, .9))';
    const L = { x: api.W * 0.5, y: api.H * 0.66 }, T = { x: L.x, y: L.y };
    let drawn = '';
    const lightR = () => unit() * (api.goalDone ? ch.pick([1.3, 1.15, 1.0, 0.9, 0.8]) : 1.7);
    function drawVeil() {
      const r = Math.round(lightR()), x = Math.round(L.x), y = Math.round(L.y);
      const key = x + ',' + y + ',' + r;
      if (key === drawn) return;
      drawn = key;
      veil.style.background = `radial-gradient(circle ${r}px at ${x}px ${y}px, rgba(255, 210, 140, .14), rgba(255, 200, 120, .05) 55%, rgba(7, 9, 30, .8))`;
      // past the circle the last colour carries on, so the rest of the garden stays dark
    }
    function placeLantern() {
      lantern.x = L.x + unit() * 0.32;
      lantern.y = L.y - unit() * 0.42;
      lantern.rot = Math.sin(api.time * 2.4) * 0.12 + (T.x - L.x) * -0.002;
    }

    // is the lantern shining on this hiding place? (grow > 1 asks "or nearly")
    const shines = (sp, grow = 1) => Math.hypot(sp.x - L.x, sp.y - L.y) < (lightR() * 0.6 + Math.min(sp.pw, sp.ph) * 0.3) * grow;

    // ---- who hides
    function hide(sp, kind, member = null) {
      const size = kind === 'santa' ? elfSize() * 1.08 : elfSize();
      const s = api.sprite({ emoji: kind === 'elf' ? pick(ELVES) : kind === 'santa' ? '🎅' : kind === 'owl' ? '🦉' : '', size, z: 3 });
      s.opacity = 0;
      if (member && api.family) {
        const face = api.family.avatar(member, size * 0.86);
        face.style.position = 'relative';
        s.el.append(face);
        if (kind !== 'glow') face.append(h('img', { src: artURL('elfHat'), alt: '', draggable: 'false', style: { position: 'absolute', left: '50%', top: -size * 0.36 + 'px', width: size * 0.62 + 'px', height: size * 0.62 + 'px', transform: 'translateX(-50%) rotate(-12deg)' } }));
      }
      sp.who = { s, kind, member, t: 0, phase: 'hidden', age: 0, dwell: 0 };
      placeHidden(sp);
      if (kind === 'glow') addGlow(sp);
      rustle(sp);
      return sp.who;
    }

    // a relative's golden glow shows through the dark from their hiding place
    function addGlow(sp) {
      sp.glow = h('div', { 'aria-hidden': 'true', style: { position: 'absolute', zIndex: 9, pointerEvents: 'none', borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(255, 220, 110, .55), rgba(255, 200, 80, .18) 45%, transparent 70%)', animation: 'flicker 1.6s ease-in-out infinite' } });
      stage.append(sp.glow);
      placeGlow(sp);
    }
    function placeGlow(sp) {
      const d = Math.max(sp.pw, sp.ph) * 1.1;
      Object.assign(sp.glow.style, { left: sp.x - d / 2 + 'px', top: sp.y - d / 2 + 'px', width: d + 'px', height: d + 'px' });
    }
    function dropGlow(sp) { sp.glow?.remove(); sp.glow = null; }

    // a clue: the hiding place rustles. Elves shake off snow, owls shake off a feather or two
    function rustle(sp) {
      sp.wob = 1;
      const top = sp.y - sp.ph * 0.42;
      if (sp.who?.kind === 'owl') api.sparkle(sp.x, top, 4, ['#c9a27a', '#e8dcc8']);
      else { api.sparkle(sp.x, top, 7, ['#ffffff', '#e8f2ff']); api.sfx.note(Math.floor(rand(5, 9))); }
    }

    function found(sp) {
      const w = sp.who;
      w.phase = 'peek';
      dropGlow(sp);
      w.s.el.style.zIndex = 9;
      if (w.kind === 'owl') {
        // a sleepy owl: it blinks, hoots softly and the combo starts again (nothing is lost)
        ch.miss();
        api.sfx.soft();
        api.float(sp.x, sp.y - sp.ph * 0.6, '💤');
        return;
      }
      api.sfx.giggle();
      api.sparkle(sp.x, sp.y - sp.ph * 0.4, 12, ['#ffffff', '#fff1b0', '#ffd84d']);
      const at = pose(sp, w.s.size, 1);
      if (w.kind === 'glow') { api.sfx.bonus(); ch.hit(3, at.x, at.y - 30, '#ffd84d'); api.float(at.x, at.y - 70, '💛'); }
      else if (w.kind === 'santa') { api.sfx.bell(); ch.hit(5, at.x, at.y - 30, '#ffd84d'); api.float(at.x, at.y - 70, '🎅'); }
      else if (w.member) { api.sfx.chime(); ch.hit(2, at.x, at.y - 30, '#ff9ecb'); }
      else { api.sfx.chime(); ch.hit(1, at.x, at.y - 30); }
      api.goalStep();
    }

    // an elf that waited too long tiptoes to another hiding place; only footprints show where
    function sneak(sp) {
      const free = spots.filter(o => !o.who && o !== sp && !shines(o, 1.4));
      if (!free.length) { sp.who.age = 0; return; }
      const to = pick(free), w = sp.who;
      sp.who = null;
      to.who = w;
      w.age = 0; w.dwell = 0;
      placeHidden(to);
      if (w.kind !== 'owl') ch.miss();
      footprints(sp, to);
    }
    function footprints(a, b) {
      const n = 7, ax = a.x, ay = a.y + a.ph * 0.4, bx = b.x, by = b.y + b.ph * 0.4;
      const ang = Math.atan2(by - ay, bx - ax);
      for (let i = 1; i < n; i++) {
        const k = i / n, side = i % 2 ? 1 : -1;
        const x = ax + (bx - ax) * k + Math.cos(ang + Math.PI / 2) * side * 5;
        const y = ay + (by - ay) * k + Math.sin(ang + Math.PI / 2) * side * 5;
        const f = h('div', { style: { position: 'absolute', left: x - 4 + 'px', top: y - 6 + 'px', width: '8px', height: '12px', borderRadius: '50%', zIndex: 9, pointerEvents: 'none',
          background: 'rgba(200, 225, 255, .75)', transform: `rotate(${ang + Math.PI / 2}rad)`, opacity: 0 } });
        stage.append(f);
        f.animate([{ opacity: 0 }, { opacity: 0.85, offset: 0.15 }, { opacity: 0.85, offset: 0.6 }, { opacity: 0 }], { duration: 2600, delay: i * 110, fill: 'forwards' }).onfinish = () => f.remove();
      }
      api.sfx.soft();
    }

    // ---- moving the lantern: a tap carries it there, a drag sweeps it
    let dragging = false;
    function aim(x, y, snap) {
      T.x = Math.max(0, Math.min(api.W, x));
      T.y = Math.max(0, Math.min(api.H, y));
      if (!snap) return;
      // little fingers: before the present a tap near a hiding place goes right to it
      let best = null, bd = unit() * 1.7;
      for (const sp of spots) { const d = Math.hypot(sp.x - x, sp.y - y); if (d < bd) { bd = d; best = sp; } }
      if (best) { T.x = best.x; T.y = best.y; }
    }
    api.onTap((x, y) => {
      dragging = true;
      aim(x, y, !api.goalDone);
      api.ripple(x, y);
      api.sfx.tap();
      return true;
    });
    function move(e) {
      if (!dragging || !api.running) return;
      const r = stage.getBoundingClientRect();
      aim(e.clientX - r.left, e.clientY - r.top, false);
    }
    function up() { dragging = false; }
    stage.addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
    api.onEnd(() => {
      stage.removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
    });

    // ---- filling the hiding places
    function wants() {
      return {
        elves: api.goalDone ? ch.pick([2, 2, 2, 3, 3]) : 2,
        owls: api.goalDone ? ch.pick([0, 1, 1, 2, 2]) : 0,
      };
    }
    function fill() {
      const want = wants();
      const hiders = spots.filter(sp => sp.who && sp.who.phase === 'hidden');
      const elves = hiders.filter(sp => sp.who.kind !== 'owl').length;
      const owls = hiders.length - elves;
      // never hide right under the lantern: the fun is in looking
      const free = spots.filter(sp => !sp.who && !shines(sp, 1.4));
      if (!free.length) return;
      if (elves < want.elves) {
        const santa = api.time > 5 && Math.random() < 0.08;
        const member = !santa && Math.random() < 0.35 ? api.family?.next() : null;
        hide(pick(free), santa ? 'santa' : member ? 'member' : 'elf', member);
      } else if (owls < want.owls) hide(pick(free), 'owl');
    }
    // the first elf rustles under the hint hand until it is found
    const first = spots.find(sp => sp.id === 'giftA');
    hide(first, 'elf');
    hide(spots.find(sp => sp.id === 'treeR'), 'elf');
    api.hint({ x: first.x, y: first.y - first.ph * 0.2 });
    api.every(() => (api.goalDone ? 700 : 450), fill, 600);

    // clues: one hiding place rustles every so often (rarer at higher levels)
    api.every(() => (api.goalDone ? ch.pick([2100, 2600, 3200, 4000, 5000]) : 1100), () => {
      const hiders = spots.filter(sp => sp.who && sp.who.phase === 'hidden');
      if (!hiders.length) return;
      // the one waiting longest gets restless first; owls only now and then
      hiders.sort((a, b) => b.who.age - a.who.age);
      const elf = hiders.find(sp => sp.who.kind !== 'owl');
      const sp = elf && Math.random() < 0.75 ? elf : pick(hiders);
      rustle(sp);
    }, 300);

    // ---- the family
    // A relative's turn, or a live cheer: they hide in the garden, glowing gold (3 points)
    const relativeHides = m => {
      const free = spots.filter(sp => !sp.who && !shines(sp, 1.4));
      const sp = free.length ? pick(free) : spots.find(o => o.who && o.who.phase === 'hidden' && o.who.kind !== 'glow');
      if (!sp) return;
      if (sp.who) { sp.who.s.remove(); sp.who = null; }
      hide(sp, 'glow', m);
    };
    api.family?.onCheer(relativeHides);
    api.family?.onTurn(relativeHides);
    // a relative playing along: a soft glow of their lantern, in their colour, where they looked
    let lastFam = 0;
    api.family?.onTap((m, x, y) => {
      if (api.time - lastFam < 0.3) return;
      lastFam = api.time;
      const d = unit() * 1.3;
      const g = h('div', { 'aria-hidden': 'true', style: { position: 'absolute', left: x - d / 2 + 'px', top: y - d / 2 + 'px', width: d + 'px', height: d + 'px', borderRadius: '50%', zIndex: 9, pointerEvents: 'none',
        background: `radial-gradient(circle, color-mix(in srgb, ${m.color} 45%, transparent), transparent 70%)` } });
      stage.append(g);
      g.animate([{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 0 }], { duration: 1000 }).onfinish = () => g.remove();
    });

    // the skilled bot shines on a hiding place with an elf in it (never an owl)
    const need = () => (api.goalDone ? ch.pick([0.25, 0.32, 0.4, 0.45, 0.5]) : 0.05);
    api.bot = () => {
      const sp = spots.find(o => o.who && o.who.phase === 'hidden' && o.who.kind !== 'owl');
      return sp ? { x: sp.x, y: sp.y, wait: 350 + need() * 1000 } : null;
    };

    const leaping = [];
    api.loop(dt => {
      layout();
      const k = Math.min(1, dt * (dragging ? 14 : 8));
      L.x += (T.x - L.x) * k;
      L.y += (T.y - L.y) * k;
      drawVeil();
      placeLantern();
      for (const sp of spots) {
        // wiggle when it rustles
        if (sp.wob > 0) {
          sp.wob = Math.max(0, sp.wob - dt * 2.2);
          sp.s.rot = Math.sin(sp.wob * 22) * 0.08 * sp.wob;
          sp.s.scale = 1 + sp.wob * 0.06;
        }
        const inLight = shines(sp);
        // shining on an empty hiding place: it wobbles once, nobody home
        if (inLight && !sp.lit && !sp.who) { sp.wob = Math.max(sp.wob, 0.5); }
        sp.lit = inLight;
        const w = sp.who;
        if (!w) continue;
        w.age += dt;
        if (w.phase === 'hidden') {
          if (inLight) { w.dwell += dt; if (w.dwell >= need()) found(sp); }
          else {
            w.dwell = 0;
            // after the present: elves (and owls) left too long tiptoe somewhere else
            if (api.goalDone && w.kind !== 'glow' && w.age > ch.pick([9, 7.5, 6.5, 5.5, 5])) sneak(sp);
          }
          continue;
        }
        // peeking out of the light
        w.t = Math.min(1, w.t + dt * 4.5);
        const c = 1.7, e = 1 + (c + 1) * (w.t - 1) ** 3 + c * (w.t - 1) ** 2;
        const p = pose(sp, w.s.size, e);
        w.s.x = p.x; w.s.y = p.y; w.s.rot = p.rot + Math.sin(w.age * 6) * 0.06;
        w.s.opacity = Math.min(1, w.t * 3);
        w.peek = (w.peek || 0) + dt;
        if (w.kind === 'owl') {
          if (w.peek > 1.1) { w.s.remove(); sp.who = null; }
        } else if (w.peek > 0.45) {
          // and off it leaps out of hiding, spinning away
          w.s.data = { leap: 0, sx: w.s.x, sy: w.s.y, vx: (sp.x < api.W / 2 ? 1 : -1) * rand(60, 140) };
          sp.who = null;
          leaping.push(w.s);
        }
      }
      for (let i = leaping.length - 1; i >= 0; i--) {
        const s = leaping[i], d = s.data;
        d.leap += dt;
        const jt = d.leap;
        s.x = d.sx + d.vx * jt;
        s.y = d.sy - 260 * jt + 380 * jt * jt;
        s.rot += dt * 9 * Math.sign(d.vx);
        s.scale = 1 + Math.min(0.4, jt);
        s.opacity = Math.max(0, 1 - Math.max(0, jt - 0.6) * 2.5);
        if (jt > 1.05) { s.remove(); leaping.splice(i, 1); }
      }
    });
  },
};
