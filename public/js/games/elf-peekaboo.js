// Day 9: Elf Peekaboo. Whack-a-mole reaction game in a moonlit garden at the
// North Pole, full of hiding places: fir trees, a snowman, presents, a
// snowdrift and a cottage chimney. Cheeky elves peek out; tap one before it
// ducks back and it giggles and leaps out of hiding. Santa peeks out now and
// then (5 points), and so do the family: a relative in an elf hat is worth 2,
// and a live cheer makes the cheering relative pop out, glowing, worth 3.
// Rising challenge (after the present): peeks get shorter, several elves pop
// out at once, sleepy decoys peek too (a dozy owl or a little snowman in a
// nightcap: tapping one scores nothing and ends the combo, never costs), and
// quick elves do a double-peek: duck, then pop up somewhere else for a blink.
// An elf that slips away uncaught ends the combo.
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

function giftHtml(box, ribbon) {
  return `<div style="position:absolute;inset:18% 4% 0;border-radius:8px;background:linear-gradient(135deg,${box},color-mix(in srgb,${box} 70%,#000));box-shadow:inset 0 -6px 0 rgba(0,0,0,.18),0 6px 8px rgba(0,0,0,.35)"></div>
  <div style="position:absolute;top:18%;bottom:0;left:44%;width:12%;background:${ribbon}"></div>
  <div style="position:absolute;top:4%;left:0;right:0;height:22%;border-radius:8px 8px 4px 4px;background:color-mix(in srgb,${box} 88%,#fff);box-shadow:0 3px 4px rgba(0,0,0,.25)"></div>
  <div style="position:absolute;top:4%;height:22%;left:44%;width:12%;background:${ribbon}"></div>
  <div style="position:absolute;top:-10%;left:30%;width:20%;height:22%;border-radius:50% 50% 50% 0;border:5px solid ${ribbon};transform:rotate(-30deg)"></div>
  <div style="position:absolute;top:-10%;right:30%;width:20%;height:22%;border-radius:50% 50% 0 50%;border:5px solid ${ribbon};transform:rotate(30deg)"></div>
  <div style="position:absolute;top:-6%;left:50%;width:10px;height:10px;margin-left:-5px;border-radius:50%;background:${ribbon}"></div>
  <div style="position:absolute;top:0;left:-4%;right:-4%;height:12%;border-radius:50%;background:#f4f8ff;filter:blur(.5px)"></div>`;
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
    case 'giftA': return giftHtml('#d62839', '#ffd23f');
    default: return giftHtml('#2a7d4f', '#f4f8ff');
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

    // hiding places
    const spots = SPOTS.map(def => {
      const s = api.sprite({ html: hiderHtml(def), size: 100, z: 4, tap: (_, x, y) => tapSpot(spot, x, y) });
      s.el.style.overflow = 'visible';
      const spot = { ...def, s, elf: null, wob: 0 };
      return spot;
    });

    function sizeEl(s, w, hgt) {
      s.size = Math.max(w, hgt);
      s.el.style.width = w + 'px';
      s.el.style.height = hgt + 'px';
      s.el.style.fontSize = Math.min(w, hgt) * 0.95 + 'px';
      s.r = Math.max(w, hgt) * 0.45;
    }

    let lastW = 0, lastH = 0;
    function layout() {
      if (api.W === lastW && api.H === lastH) return;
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
      }
      const ch = spots.find(sp => sp.id === 'chimney');
      const cw = u * 1.9, chh = u * 1.7;
      Object.assign(cottage.style, { width: cw + 'px', height: chh + 'px', left: ch.x - cw * 0.62 + 'px', top: ch.y - u * 0.05 + 'px', fontSize: u * 0.3 + 'px' });
    }
    layout();

    const elfSize = () => Math.max(64, unit() * 0.78);

    // where an elf sits when hidden (t=0) and when fully peeking (t=1)
    function elfPose(sp, elf, t) {
      const e = elf.size;
      if (sp.kind === 'up') {
        const hidden = sp.y + sp.ph * 0.5 - e * 0.5;
        const out = sp.y - sp.ph * 0.5 - e * (sp.id === 'chimney' ? 0.15 : 0.12);
        return { x: sp.x, y: hidden + (out - hidden) * t, rot: 0 };
      }
      const dir = sp.kind === 'right' ? 1 : -1;
      return { x: sp.x + dir * sp.pw * 0.4 * t, y: sp.y - sp.ph * 0.12, rot: dir * 0.38 * t };
    }

    function peek(sp, { santa = false, stay = 3, member = null, cheer = false, decoy = null, double = false } = {}) {
      const size = santa ? elfSize() * 1.08 : elfSize();
      const elf = api.sprite({ emoji: santa || member || decoy ? '' : pick(ELVES), size, z: 3, tap: () => catchElf(sp) });
      if (santa) elf.set('🎅');
      if (decoy === 'owl') elf.set('🦉');
      if (decoy === 'snowman') {
        // a sleepy little snowman in a nightcap
        elf.el.innerHTML = `<img src="${artURL('snowman')}" alt="" draggable="false" style="width:100%;height:100%;display:block;filter:saturate(.7)">`;
      }
      if (decoy) {
        const z = h('div', { style: { position: 'absolute', right: '-18%', top: '-22%', fontSize: size * 0.32 + 'px', color: '#dfe9ff', fontWeight: 700, pointerEvents: 'none' } }, 'z');
        elf.el.append(z);
        elf.el.style.opacity = '.92';
      }
      elf.r = size * 0.6;
      if (member && api.family) {
        // a relative playing hide-and-seek, wearing an elf hat
        const face = api.family.avatar(member, size * 0.86);
        face.style.position = 'relative';
        const hat = h('img', { src: artURL('elfHat'), alt: '', draggable: 'false', style: { position: 'absolute', left: '50%', top: -size * 0.36 + 'px', width: size * 0.62 + 'px', height: size * 0.62 + 'px', transform: 'translateX(-50%) rotate(-12deg)' } });
        elf.el.append(face);
        if (!cheer) face.append(hat);
        if (cheer) elf.el.style.filter = 'drop-shadow(0 0 12px #ffd84d) drop-shadow(0 0 4px #fff)';
      }
      if (santa) elf.el.style.filter = 'drop-shadow(0 0 14px #ffd84d) drop-shadow(0 0 4px #fff)';
      elf.data = { t: 0, stay, age: 0, santa, member, cheer, decoy, double, phase: 'in', blink: rand(0, 6) };
      sp.elf = elf;
      const p = elfPose(sp, elf, 0);
      elf.x = p.x; elf.y = p.y;
      if (decoy) api.sfx.soft(); else api.sfx.note(santa ? 7 : Math.floor(rand(2, 6)));
      return elf;
    }

    function catchElf(sp) {
      const elf = sp.elf;
      if (!elf || elf.data.phase === 'caught') return;
      if (elf.data.decoy) return tapDecoy(sp, elf);
      sp.elf = null;
      elf.tap = null;
      elf.data.phase = 'caught';
      elf.data.jt = 0;
      elf.data.sx = elf.x; elf.data.sy = elf.y;
      elf.data.vx = (sp.x < api.W / 2 ? 1 : -1) * rand(60, 140);
      elf.el.style.zIndex = 9;
      sp.wob = 1;
      api.sfx.giggle();
      api.sparkle(sp.x, sp.y - sp.ph * 0.4, 10, ['#ffffff', '#dff1ff', '#ffe27a']);
      // a quick double-peek caught on its second pop is worth a little more
      const quick = elf.data.second ? 1 : 0;
      if (elf.data.cheer) {
        api.sfx.bonus();
        ch.hit(3, elf.x, elf.y - 30, '#ffd84d');
        api.float(elf.x, elf.y - 70, '💛');
      } else if (elf.data.member) {
        api.sfx.chime();
        ch.hit(2 + quick, elf.x, elf.y - 30, '#ff9ecb');
      } else if (elf.data.santa) {
        api.sfx.bell();
        ch.hit(5, elf.x, elf.y - 30, '#ffd84d');
        api.float(elf.x, elf.y - 70, '🎅');
      } else {
        api.sfx.chime();
        ch.hit(1 + quick, elf.x, elf.y - 30);
      }
      api.goalStep();
    }

    // a sleepy decoy: it yawns and ducks away; no points, and the combo starts again
    function tapDecoy(sp, d) {
      if (d.data.phase === 'away') return;
      d.data.phase = 'away';
      d.tap = null;
      sp.wob = 1;
      ch.miss();
      api.sfx.soft();
      api.float(d.x, d.y - d.size * 0.6, '💤');
    }

    function tapSpot(sp, x, y) {
      const e = sp.elf;
      // before the present a tap anywhere on the hiding place finds the elf;
      // after it, you have to tap the elf itself
      if (e && e.data.phase !== 'caught' && (!api.goalDone || Math.hypot(e.x - x, e.y - y) < e.size * 0.85)) return catchElf(sp);
      if (api.goalDone && e && !e.data.decoy && e.data.phase !== 'caught') ch.miss();
      // nobody home: the hider wiggles and shakes off a little snow
      sp.wob = 1;
      api.sfx.tap();
      api.sparkle(sp.x, sp.y - sp.ph * 0.45, 6, ['#ffffff', '#e8f2ff']);
    }

    // a tap that just misses an elf still finds it (little fingers are not precise)
    api.onMiss((x, y) => {
      api.ripple(x, y); api.sfx.tap();
      if (api.goalDone) return;
      let best = null, bd = elfSize() * 1.4;
      for (const sp of spots) {
        const e = sp.elf;
        if (!e || e.data.decoy || e.data.phase === 'caught' || e.data.phase === 'away') continue;
        const d = Math.hypot(e.x - x, e.y - y);
        if (d < bd) { bd = d; best = sp; }
      }
      if (best) catchElf(best);
    });

    // the first elf waits under the hint hand until it is found
    const startSpot = spots.find(sp => sp.id === 'giftA');
    const firstElf = peek(startSpot, { stay: 8 });
    firstElf.data.t = 1; firstElf.data.phase = 'out';
    { const p = elfPose(startSpot, firstElf, 1); firstElf.x = p.x; firstElf.y = p.y; firstElf.rot = p.rot; }
    api.hint(firstElf);

    function spawn() {
      const out = spots.filter(sp => sp.elf && !sp.elf.data.decoy).length;
      // gentle before the present (two at most, long peeks); then levels take over
      const maxOut = api.goalDone ? ch.pick([2, 3, 3, 4, 4]) : 2;
      if (out >= maxOut) return;
      const free = spots.filter(sp => !sp.elf);
      if (!free.length) return;
      const sp = pick(free);
      const stay = api.goalDone ? ch.pick([2.6, 2.0, 1.6, 1.3, 1.05]) : 3.0;
      // sleepy decoys peek out too once the levels start
      if (api.goalDone && Math.random() < ch.pick([0, 0.22, 0.28, 0.32, 0.36])) {
        peek(sp, { decoy: pick(['owl', 'snowman']), stay: stay * 1.3 });
        return;
      }
      const santa = api.time > 5 && Math.random() < 0.08;
      // often a relative hides among the elves (worth 2)
      const member = !santa && Math.random() < 0.35 ? api.family?.next() : null;
      const double = api.goalDone && !santa && Math.random() < ch.pick([0, 0, 0.25, 0.32, 0.4]);
      peek(sp, { santa, member, stay: double ? 0.45 : stay, double });
    }
    // a double-peek: the elf ducks, then pops up somewhere else for a blink
    function secondPeek(member, fromSp) {
      const free = spots.filter(sp => !sp.elf && sp !== fromSp);
      if (!free.length || !api.running) return;
      const e = peek(pick(free), { member, stay: ch.pick([1.4, 1.2, 1.0, 0.85, 0.75]) });
      e.data.second = true;
      e.data.t = 0.4;
    }
    // a cheer from a relative: they pop out of a hiding place, glowing, for a while (3 points)
    // a relative's turn works the same way: it's their go to hide, and yours to find them
    const relativeHides = m => {
      const free = spots.filter(sp => !sp.elf);
      const busy = spots.filter(sp => sp.elf && sp.elf.data.phase !== 'caught' && !sp.elf.data.cheer);
      const sp = free.length ? pick(free) : busy.length ? pick(busy) : null;
      if (!sp) return;
      if (sp.elf) { sp.elf.remove(); sp.elf = null; }
      peek(sp, { member: m, cheer: true, stay: 5 });
    };
    api.family?.onCheer(relativeHides);
    api.family?.onTurn(relativeHides);
    // a relative playing along: the hiding place they tapped wiggles and puffs snow in their colour
    api.family?.onTap((m, x, y) => {
      let best = spots[0];
      for (const sp of spots) if (Math.hypot(sp.x - x, sp.y - y) < Math.hypot(best.x - x, best.y - y)) best = sp;
      best.wob = 1;
      api.sparkle(best.x, best.y - best.ph * 0.45, 6, [m.color, '#ffffff']);
    });

    api.every(() => (api.goalDone ? ch.pick([1100, 900, 780, 680, 600]) : 1250), spawn, 900);

    // the skilled bot taps the elf that has been out longest (never a decoy)
    api.bot = () => {
      let best = null;
      for (const sp of spots) {
        const e = sp.elf;
        if (!e || e.data.decoy || e.data.phase === 'caught' || e.data.phase === 'away' || e.data.age < 0.25) continue;
        if (!best || e.data.age > best.data.age) best = e;
      }
      return best ? { x: best.x, y: best.y, wait: 160 } : null;
    };

    api.loop(dt => {
      layout();
      for (const sp of spots) {
        // wiggle when tapped
        if (sp.wob > 0) {
          sp.wob = Math.max(0, sp.wob - dt * 2.5);
          sp.s.rot = Math.sin(sp.wob * 22) * 0.08 * sp.wob;
          sp.s.scale = 1 + sp.wob * 0.06;
        }
        const elf = sp.elf;
        if (!elf) continue;
        const d = elf.data;
        d.age += dt;
        if (d.phase === 'in') {
          d.t = Math.min(1, d.t + dt * 4);
          if (d.t >= 1) d.phase = 'out';
        } else if (d.phase === 'out') {
          if (d.age > d.stay) d.phase = 'away';
        } else if (d.phase === 'away') {
          d.t -= dt * 3;
          if (d.t <= 0) {
            elf.remove(); sp.elf = null;
            if (d.double && !d.decoy) api.after(220, () => secondPeek(d.member, sp));
            else if (!d.decoy && api.goalDone) ch.miss();
            continue;
          }
        }
        // ease out-back for a springy peek
        const t = d.t, c = 1.7;
        const k = d.phase === 'away' ? t : 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
        const p = elfPose(sp, elf, k);
        // a cheeky little sway while peeking
        const sway = d.phase === 'out' ? Math.sin(d.age * 6) * 0.08 : 0;
        elf.x = p.x; elf.y = p.y + (d.phase === 'out' ? Math.sin(d.age * 5) * 2 : 0); elf.rot = p.rot + sway;
        elf.opacity = Math.min(1, Math.max(0, k * 3));
      }
      // caught elves leap out of hiding, spin, and skip away
      for (const s of api.sprites()) {
        const d = s.data;
        if (!d || d.phase !== 'caught') continue;
        d.jt += dt;
        const jt = d.jt;
        s.x = d.sx + d.vx * jt;
        s.y = d.sy - 260 * jt + 380 * jt * jt;
        s.rot += dt * 9 * Math.sign(d.vx);
        s.scale = 1 + Math.min(0.4, jt);
        s.opacity = Math.max(0, 1 - Math.max(0, jt - 0.6) * 2.5);
        if (jt > 1.05) s.remove();
      }
    });
  },
};
