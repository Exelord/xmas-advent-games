// Day 20: Snowball Toss. A snowy park at sunset. Wobbly snowmen pop up out of
// the snow, near and far, each wearing the scarf and hat of someone in the
// family. Tap to throw a snowball (taps near a snowman aim right at it). A hit
// plops the snowman over in a puff of snow and the relative who was "inside"
// pops out giggling. Far snowmen are worth more; big crowned snowmen need
// three hits. The skill is AIMING WITH TRAVEL TIME: a snowball takes a moment
// to fly, longer to the far row.
// Before the present opens snowmen stand still and every snowball homes in
// on the snowman nearest the tap. Rising challenge after the goal: the
// snowball flies exactly where you tapped (no homing), so far, small snowmen
// need precise taps; from 2 stars snowmen slide side to side (faster and
// more of them every star), so you must lead them; snowmen melt away sooner.
// Hits in a row build the combo, a snowball that splats in the snow ends it.
import { h, rand, pick, clamp } from '../fx.js';
import { challenge } from '../challenge.js';
import * as sc from '../scenes.js';
import { hatEmoji } from '../character.js';
import { artURL } from '../art.js';

// far, middle and near rows of the snowfield
const LANES = [
  { y: 0.53, k: 0.5, pts: 3, z: 3 },
  { y: 0.7, k: 0.74, pts: 2, z: 5 },
  { y: 0.9, k: 1, pts: 1, z: 7 },
];

const CSS = `
.sb-flake { position: absolute; top: -10px; border-radius: 50%; background: #fff; pointer-events: none; animation: fall linear infinite; z-index: 12; }
.sb-lamp { animation: flicker 3.5s ease-in-out infinite; }
`;

function hatHTML(hat, T) {
  const top = T * 0.02;
  if (hat === 'santa') {
    return `<div style="position:absolute;left:31%;top:${top - T * 0.02}px;width:38%;height:${T * 0.17}px">
      <div style="position:absolute;inset:0;background:#d7263d;clip-path:polygon(8% 100%, 55% 0, 95% 35%, 92% 100%);border-radius:4px"></div>
      <div style="position:absolute;left:-4%;right:-4%;bottom:-4px;height:${T * 0.05}px;background:#fff;border-radius:99px"></div>
      <div style="position:absolute;right:-8%;top:8%;width:${T * 0.06}px;height:${T * 0.06}px;background:#fff;border-radius:50%"></div></div>`;
  }
  if (hat === 'beanie') {
    return `<div style="position:absolute;left:32%;top:${top + T * 0.03}px;width:36%;height:${T * 0.1}px;border-radius:99px 99px 6px 6px;background:repeating-linear-gradient(90deg,#2a9d8f 0 7px,#21867a 7px 11px)">
      <div style="position:absolute;left:50%;top:-${T * 0.04}px;width:${T * 0.06}px;height:${T * 0.06}px;margin-left:-${T * 0.03}px;background:#fff;border-radius:50%"></div></div>`;
  }
  const e = hatEmoji(hat);
  return `<div style="position:absolute;left:0;right:0;top:${top - T * 0.07}px;text-align:center;font-size:${T * 0.2}px;line-height:1">${e}</div>`;
}

function snowmanHTML(T, color, hat, big) {
  const ball = (w, top) => `<div style="position:absolute;left:${50 - w / 2}%;top:${top}%;width:${w}%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 36% 30%, #fff 0 30%, #e6eefb 60%, #b9c8e6 100%);box-shadow:inset -4px -6px 10px rgba(120,140,190,.35), 0 3px 6px rgba(40,40,90,.25)"></div>`;
  const coal = (l, t, s = 0.035) => `<div style="position:absolute;left:${l}%;top:${t}%;width:${T * s}px;height:${T * s}px;border-radius:50%;background:#2b2b35"></div>`;
  const scarf = `repeating-linear-gradient(90deg, ${color} 0 ${T * 0.05}px, color-mix(in srgb, ${color} 60%, #fff) ${T * 0.05}px ${T * 0.075}px)`;
  return `<div style="position:relative;width:100%;height:100%;transform:translateY(-6%)">
    <div style="position:absolute;left:8%;top:50%;width:30%;height:${T * 0.018}px;background:#6b4423;border-radius:3px;transform:rotate(-28deg);transform-origin:100% 50%"></div>
    <div style="position:absolute;right:8%;top:50%;width:30%;height:${T * 0.018}px;background:#6b4423;border-radius:3px;transform:rotate(22deg);transform-origin:0 50%"></div>
    ${ball(56, 50)}${ball(42, 31)}${ball(32, 13)}
    ${coal(48.5, 41)}${coal(48.5, 50)}${coal(48.5, 59)}
    ${coal(42, 21)}${coal(53, 21)}
    <div style="position:absolute;left:49%;top:24%;width:${T * 0.13}px;height:${T * 0.045}px;background:linear-gradient(90deg,#ff8a2a,#e65c00);clip-path:polygon(0 0, 100% 50%, 0 100%)"></div>
    ${coal(43, 29.5, 0.022)}${coal(47, 31, 0.022)}${coal(51.5, 31, 0.022)}${coal(55.5, 29.5, 0.022)}
    <div style="position:absolute;left:34%;top:34.5%;width:32%;height:${T * 0.055}px;border-radius:99px;background:${scarf};box-shadow:0 2px 0 rgba(0,0,0,.15)"></div>
    <div style="position:absolute;left:57%;top:36%;width:${T * 0.055}px;height:${T * 0.15}px;border-radius:4px;background:${scarf};transform:rotate(-8deg)"></div>
    ${big ? `<img src="${artURL('crown')}" alt="" draggable="false" style="position:absolute;left:50%;top:${-T * 0.08}px;width:${T * 0.26}px;height:${T * 0.26}px;transform:translateX(-50%)">` : hatHTML(hat, T)}
  </div>`;
}

export default {
  title: 'Snowball Toss',
  icon: '☃️',
  goal: { n: 10, icon: '⛄' },
  stars: [14, 40, 75],
  music: 'manger',
  background: 'linear-gradient(180deg, #1d1f4f 0%, #4b3a7a 18%, #a2578c 32%, #f39a6b 41%, #ffd59a 44%)',
  setup(api) {
    const { stage } = api;
    const chg = challenge(api, { per: 6 });
    stage.append(h('style', {}, CSS));
    sc.stars(stage, 24, 16);
    sc.village(stage, '56%');
    // a low winter sun sinking behind the village
    stage.append(h('div', { style: { position: 'absolute', left: '62%', top: '30%', width: '90px', height: '90px', borderRadius: '50%', background: 'radial-gradient(circle, #fff3c9, #ffc47a 55%, transparent 72%)', filter: 'blur(1px)', pointerEvents: 'none', zIndex: 0 } }));
    // pines along the horizon
    for (let i = 0; i < 9; i++) {
      stage.append(h('div', { class: 'emoji', style: { position: 'absolute', left: rand(0, 100) + '%', top: rand(37, 40) + '%', fontSize: rand(26, 40) + 'px', transform: 'translate(-50%, -50%)', filter: 'brightness(.55) saturate(.6) hue-rotate(-10deg)', pointerEvents: 'none', zIndex: 0 } }, '🌲'));
    }
    // the snowfield, catching the pink of the sunset
    stage.append(h('div', { style: { position: 'absolute', left: '-5%', right: '-5%', top: '42%', bottom: 0, background: 'linear-gradient(180deg, #f3d6e4 0%, #f7eef8 22%, #ffffff 60%, #eef3ff 100%)', borderRadius: '45% 45% 0 0 / 6% 6% 0 0', pointerEvents: 'none', zIndex: 0 } }));
    // soft drifts behind each row
    for (const L of LANES) {
      stage.append(h('div', { style: { position: 'absolute', left: '-10%', right: '-10%', top: L.y * 100 - 2.5 * L.k + '%', height: 5 * L.k + '%', borderRadius: '50%', background: 'radial-gradient(ellipse at 50% 30%, rgba(170,180,230,.28), transparent 70%)', pointerEvents: 'none', zIndex: 0 } }));
    }
    // old lamp posts glowing warm
    for (const side of ['6%', '94%']) {
      stage.append(h('div', { style: { position: 'absolute', left: side, top: '36%', width: '8px', height: '28%', marginLeft: '-4px', background: 'linear-gradient(90deg, #1d1b2e, #3b3852, #1d1b2e)', borderRadius: '3px', pointerEvents: 'none', zIndex: 2 } },
        h('div', { class: 'sb-lamp', style: { position: 'absolute', left: '-10px', top: '-24px', width: '28px', height: '28px', borderRadius: '6px 6px 10px 10px', background: 'radial-gradient(circle, #fff6d0, #ffc45c 60%, #c47a1c)', boxShadow: '0 0 24px 10px rgba(255,190,90,.45), 0 0 80px 30px rgba(255,170,80,.18)' } })));
    }
    // falling snow
    for (let i = 0; i < 24; i++) {
      const s = rand(2, 5);
      const f = h('i', { class: 'sb-flake', style: { left: rand(0, 100) + '%', width: s + 'px', height: s + 'px', opacity: rand(0.5, 0.95), animationDuration: rand(7, 13) + 's', animationDelay: -rand(0, 13) + 's' } });
      f.style.setProperty('--drift', rand(-30, 30) + 'px');
      stage.append(f);
    }

    // the thrower's mittens at the bottom
    const mitten = api.sprite({ emoji: '🧤', size: 60, z: 25 });
    const placeMitten = () => { mitten.x = api.W / 2; mitten.y = api.H - 26; };
    placeMitten();
    addEventListener('resize', placeMitten);
    api.onEnd(() => removeEventListener('resize', placeMitten));

    const T = () => clamp(Math.min(api.W * 0.42, api.H * 0.27), 120, 200); // near snowman height
    const family = () => api.family?.members?.length ? api.family.members : [{ face: '🧝', hat: 'santa', color: '#e63946' }];
    let famIdx = Math.floor(Math.random() * 6);

    // ---------------------------------------------------------- snowmen
    const men = [];
    function visual(m) {
      // snowmen scale from their feet, so work out where the body really is
      const t = m.size, k = m.scale;
      return { x: m.x, y: m.y + t / 2 - k * t * 0.45, r: k * t * 0.3, feet: m.y + t / 2, k };
    }

    function spawn({ lane = null, x = null, big = false, still = false, gift = null } = {}) {
      const max = (api.W > 700 ? 5 : 4) + (api.goalDone ? chg.pick([1, 1, 2, 2, 3]) : 0);
      if (!gift && men.filter(m => m.data.state !== 'gone').length >= max) return null;
      const li = lane ?? (big ? 1 : pick([0, 1, 1, 2, 2, 2]));
      const L = LANES[li];
      const t = T();
      if (x == null) {
        let tries = 0;
        do { x = rand(api.W * 0.14, api.W * 0.86); tries++; }
        while (tries < 20 && men.some(m => m.data.lane === li && Math.abs(m.x - x) < t * L.k * 0.75));
      }
      const member = gift || family()[famIdx++ % family().length];
      const m = api.sprite({ html: snowmanHTML(t, big ? '#ffc93c' : member.color, member.hat, big), size: t, x, y: L.y * api.H - t / 2, z: L.z });
      m.el.style.transformOrigin = '50% 100%';
      m.scale = 0;
      const moving = !still && api.goalDone && Math.random() < chg.pick([0, 0.5, 0.65, 0.8, 0.9]);
      m.data = {
        state: 'rise', lane: li, k: L.k, pts: big ? 5 : L.pts, member, big, hp: big ? 3 : 1, t: 0, ph: rand(0, 6),
        vx: moving ? pick([-1, 1]) * chg.pick([0, 70, 95, 120, 145]) * rand(0.8, 1.2) * (0.6 + 0.4 * L.k) : 0,
        life: still || gift || !api.goalDone ? 99 : rand(6, 9) * chg.pick([1, 0.9, 0.8, 0.72, 0.65]),
        gift: !!gift,
      };
      if (gift) {
        m.data.pts = 3;
        m.el.style.filter = 'drop-shadow(0 0 10px #ffd84d) drop-shadow(0 0 24px #ffe9a8)';
      }
      men.push(m);
      return m;
    }

    // ---------------------------------------------------------- throwing
    const balls = [];

    api.onTap((x, y) => {
      // after the goal the snowball flies exactly where you tapped
      if (api.goalDone) {
        // one snowball at a time: make each throw count
        if (balls.length) { api.sfx.tick(); mitten.scale = 1.1; return true; }
        throwAt(x, y, null);
        return true;
      }
      // aim help: a tap near a snowman goes straight for it
      let best = null, bd = Infinity;
      for (const m of men) {
        if (m.data.state !== 'stand' && m.data.state !== 'rise') continue;
        const v = visual(m);
        const d = Math.hypot(v.x - x, v.y - y);
        const reach = Math.max(v.r, 30) * 1.5 + 50;
        if (d < reach && d / reach < bd) { bd = d / reach; best = m; }
      }
      throwAt(x, y, best);
      return true;
    });

    function throwAt(x, y, target) {
      const b = api.sprite({ html: '<div style="width:100%;height:100%;border-radius:50%;background:radial-gradient(circle at 35% 30%, #fff 0 35%, #dfe8f8 70%, #a9b9da);box-shadow:0 3px 6px rgba(40,40,90,.35)"></div>', size: 40, x: api.W / 2, y: api.H - 40, z: 20 });
      b.data = { fx: api.W / 2, fy: api.H - 40, tx: x, ty: y, target, p: 0, dur: target ? 0.32 + (1 - target.data.k) * 0.25 : flight(y) };
      balls.push(b);
      mitten.scale = 1.3; mitten.rot = -0.4;
      api.sfx.whoosh();
      if (hintPoint.alive && target) { hintPoint.alive = false; api.hideHint(); }
    }

    function puff(x, y, n, k = 1) {
      for (let i = 0; i < n; i++) {
        const s = rand(8, 18) * k + 4;
        const p = api.sprite({ html: '<div style="width:100%;height:100%;border-radius:50%;background:radial-gradient(circle at 40% 35%, #fff, #dbe6f7)"></div>', size: s, x, y, z: 15 });
        const a = rand(0, Math.PI * 2), sp = rand(60, 200) * k;
        p.data = { puff: true, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80 * k, t: 0, life: rand(0.5, 0.8) };
      }
    }

    // travel time grows with distance: about 0.36 s to the near row, 0.6 s to the far row
    function flight(y) { return 0.3 + clamp((api.H - y) / api.H, 0, 1) * 0.45; }
    // what an aimed snowball hits where it lands (after the goal); far snowmen are small targets
    function struck(x, y) {
      let best = null, bd = Infinity;
      for (const m of men) {
        if (m.data.state !== 'stand' && m.data.state !== 'rise') continue;
        const v = visual(m);
        const d = Math.hypot(v.x - x, (v.y - y) * 0.8);
        const reach = v.r * chg.pick([1, 0.95, 0.9, 0.85, 0.8]) + chg.pick([18, 12, 9, 7, 5]);
        if (d < reach && d < bd) { bd = d; best = m; }
      }
      return best;
    }
    function land(b) {
      const d = b.data;
      const m = d.target || (api.goalDone ? struck(d.tx, d.ty) : null);
      if (m && m.alive && (m.data.state === 'stand' || m.data.state === 'rise')) hit(m);
      else if (d.ty < api.H * 0.43) {
        // thrown at the sky: it sails off over the village
        api.sfx.soft();
        b.data = { puff: true, vx: (d.tx - d.fx) * 0.4, vy: -60, t: 0, life: 0.5, grav: 1 };
        return;
      } else {
        // a soft splat in the snow
        puff(d.tx, d.ty, 6, 0.6);
        api.sfx.soft();
        chg.miss();
        const mark = api.sprite({ html: '<div style="width:100%;height:60%;margin-top:20%;border-radius:50%;background:radial-gradient(ellipse, #fff 40%, rgba(255,255,255,0) 72%)"></div>', size: 46, x: d.tx, y: d.ty, z: 1 });
        mark.data = { mark: true, t: 0 };
      }
      b.remove();
    }

    function hit(m) {
      const v = visual(m);
      m.data.hp--;
      puff(v.x, v.y - v.r * 0.4, 8, v.k);
      if (m.data.hp > 0) {
        // the big one shakes and loses a little snow
        m.data.shake = 0.4;
        api.sfx.stamp();
        chg.hit(1, v.x, v.y - v.r, '#bfe3ff');
        return;
      }
      api.sfx.thud(); api.sfx.pop();
      api.after(120, () => api.sfx.chime());
      chg.hit(m.data.pts + (m.data.vx ? 1 : 0), v.x, v.y - v.r, m.data.big ? '#ffd84d' : null);
      if (m.data.big) api.sfx.bonus();
      api.goalStep();
      plop(m, v);
    }

    function plop(m, v) {
      m.data.state = 'fall';
      m.data.t = 0;
      m.data.dir = Math.random() < 0.5 ? -1 : 1;
      // the hat (or crown) flies off
      const hat = api.sprite({ emoji: m.data.big ? '👑' : (['santa', 'beanie'].includes(m.data.member.hat) ? '🎩' : hatEmoji(m.data.member.hat)), size: m.size * 0.2 * v.k + 10, x: v.x, y: v.feet - m.size * v.k * 0.95, z: 16 });
      hat.data = { puff: true, vx: m.data.dir * rand(60, 120), vy: -rand(220, 300), vr: m.data.dir * 8, t: 0, life: 1.1, grav: 900 };
      // the relative who was inside pops out, giggling
      api.after(380, () => {
        const as = Math.max(40, m.size * 0.36 * v.k);
        const pop = api.sprite({ size: as, x: v.x, y: v.feet - as * 0.4, z: LANES[m.data.lane].z + 1 });
        pop.el.replaceChildren(api.family.avatar(m.data.member, as));
        pop.scale = 0.2;
        pop.data = { popout: true, t: 0, y0: v.feet - as * 0.4, h: as * 0.9 };
        api.sfx.giggle();
      });
    }

    // A live cheer from a relative: a glowing snowman in their scarf and hat
    // pops up close by, worth 3, with their face waving on top.
    const familySnowman = m => {
      const s = spawn({ lane: 2, gift: m });
      if (!s) return;
      api.sfx.bell();
      const v = visual(s);
      const as = 34;
      const badge = api.sprite({ size: as, x: v.x, y: v.feet - s.size * 1.05, z: 9 });
      badge.el.replaceChildren(api.family.avatar(m, as));
      badge.data = { follow: s, as };
    };
    api.family?.onCheer(familySnowman);
    // a relative's turn: they build a glowing snowman in their scarf and hat for you to plop
    api.family?.onTurn(familySnowman);
    // a relative playing along: their snowball bursts where they threw it
    api.family?.onTap((m, x, y) => { api.sparkle(x, y, 9, ['#ffffff', '#dfe8f8', m.color]); });

    // relatives playing this same door right now throw snowballs too, from
    // the edges of the park (just for fun: they don't take your snowmen)
    const pals = new Map();
    function syncPals(list) {
      const now = (list || api.family?.members || []).filter(m => m.playingNow && !m.npc).slice(0, 2);
      for (const [id, p] of pals) if (!now.some(m => m.id === id)) { p.remove(); pals.delete(id); }
      now.forEach((m, i) => {
        if (pals.has(m.id)) return;
        const p = api.sprite({ size: 48, x: i ? api.W - 34 : 34, y: api.H - 90, z: 24 });
        p.el.replaceChildren(api.family.avatar(m, 48));
        p.data = { pal: true, side: i, t: rand(0, 3) };
        pals.set(m.id, p);
      });
    }
    syncPals();
    api.family?.onPresence(syncPals);
    api.every(2200, () => {
      for (const p of pals.values()) {
        const b = api.sprite({ html: '<div style="width:100%;height:100%;border-radius:50%;background:radial-gradient(circle at 35% 30%, #fff 0 35%, #dfe8f8 70%, #a9b9da)"></div>', size: 26, x: p.x, y: p.y - 20, z: 19 });
        b.data = { puff: true, vx: (api.W / 2 - p.x) * rand(0.5, 1.1), vy: -rand(380, 460), grav: 520, t: 0, life: 1.2 };
        p.scale = 1.25;
      }
    }, 1500);

    // ---------------------------------------------------------- start
    const first = spawn({ lane: 2, x: api.W / 2, still: true });
    first.scale = 1;
    first.data.state = 'stand';
    const fv = visual(first);
    const hintPoint = { x: fv.x, y: fv.y, alive: true };
    api.hint(hintPoint);
    spawn({ lane: 1, still: true });
    let bigNext = 12;

    // the skilled bot (tests): lead the snowman by the snowball's flight time
    api.bot = () => {
      if (api.goalDone && balls.length) return null;
      let best = null, bs = -Infinity;
      for (const m of men) {
        if (m.data.state !== 'stand') continue;
        const v = visual(m);
        const tt = flight(v.y);
        let x = v.x + m.data.vx * tt;
        if (x < api.W * 0.12 || x > api.W * 0.88) continue; // it will turn around: wait for a cleaner shot
        const s = m.data.pts * (m.data.big ? 1.5 : 1) - Math.abs(m.data.vx) / 200 + (m.data.t < m.data.life - tt - 0.3 ? 0 : -9);
        if (s > bs) { bs = s; best = { x, y: v.y }; }
      }
      return best ? { ...best, wait: 60 } : null;
    };

    api.every(() => api.goalDone ? chg.pick([1300, 1200, 1100, 1000, 900]) : 1500, () => {
      if (api.time > bigNext && !men.some(m => m.data.big && m.data.state !== 'gone')) {
        bigNext = api.time + rand(10, 14);
        spawn({ big: true });
      } else spawn();
    }, 700);

    api.loop(dt => {
      mitten.scale += (1 - mitten.scale) * Math.min(1, dt * 8);
      mitten.rot += (0 - mitten.rot) * Math.min(1, dt * 8);

      for (let i = balls.length - 1; i >= 0; i--) {
        const b = balls[i], d = b.data;
        d.p = Math.min(1, d.p + dt / d.dur);
        if (d.target && d.target.alive && d.target.data.state !== 'gone') {
          const v = visual(d.target);
          d.tx = v.x; d.ty = v.y;
        }
        const k = d.target ? d.target.data.k : clamp(1 - (api.H - d.ty) / api.H, 0.45, 1);
        const p = d.p;
        b.x = d.fx + (d.tx - d.fx) * p;
        b.y = d.fy + (d.ty - d.fy) * p - Math.sin(p * Math.PI) * 90;
        b.scale = 1 + (0.35 + 0.55 * k - 1) * p;
        b.rot += dt * 8;
        if (p >= 1) { balls.splice(i, 1); land(b); }
      }

      for (let i = men.length - 1; i >= 0; i--) {
        const m = men[i], d = m.data;
        d.t += dt;
        if (d.state === 'rise') {
          m.scale = Math.min(d.k, m.scale + dt * d.k * 3.5);
          if (m.scale >= d.k) { d.state = 'stand'; d.t = 0; }
          m.rot = 0;
        } else if (d.state === 'stand') {
          m.scale = d.k;
          m.rot = Math.sin(api.time * 3 + d.ph) * 0.09;
          if (d.shake > 0) { d.shake -= dt; m.rot += Math.sin(d.shake * 60) * 0.12; }
          if (d.vx) {
            m.x += d.vx * dt;
            if (m.x < api.W * 0.12 || m.x > api.W * 0.88) d.vx = -d.vx;
          }
          if (d.t > d.life) { d.state = 'sink'; d.t = 0; }
        } else if (d.state === 'fall') {
          const p = Math.min(1, d.t / 0.35);
          m.rot = d.dir * (1.5 * (1 - (1 - p) ** 3)) + (p >= 1 ? Math.sin(d.t * 20) * 0.04 * Math.max(0, 1 - (d.t - 0.35) * 3) : 0);
          if (d.t > 1.2) { d.state = 'melt'; d.t = 0; }
        } else if (d.state === 'melt' || d.state === 'sink') {
          const p = Math.min(1, d.t / 0.5);
          m.scale = d.k * (1 - p);
          m.opacity = 1 - p * 0.6;
          if (p >= 1) { d.state = 'gone'; m.remove(); men.splice(i, 1); }
        }
      }

      for (const s of api.sprites()) {
        const d = s.data;
        if (d.puff) {
          d.t += dt;
          s.x += d.vx * dt; s.y += d.vy * dt;
          d.vy += (d.grav || 300) * dt;
          if (d.vr) s.rot += d.vr * dt;
          s.opacity = Math.max(0, 1 - d.t / d.life);
          if (d.t >= d.life) s.remove();
        } else if (d.mark) {
          d.t += dt;
          s.opacity = Math.max(0, 0.9 - d.t / 2.5);
          if (d.t > 2.3) s.remove();
        } else if (d.follow) {
          const f = d.follow;
          if (!f.alive || f.data.state !== 'stand' && f.data.state !== 'rise') { s.remove(); continue; }
          const v = visual(f);
          s.x = v.x; s.y = v.feet - f.size * v.k * 1.02 - d.as * 0.3;
          s.rot = f.rot;
        } else if (d.pal) {
          d.t += dt;
          s.y = api.H - 90 + Math.sin(d.t * 4) * 4;
          s.scale += (1 - s.scale) * Math.min(1, dt * 6);
        } else if (d.popout) {
          d.t += dt;
          const p = Math.min(1, d.t / 0.35);
          s.scale = 0.2 + 0.8 * (1 - (1 - p) ** 3) + (p >= 1 ? Math.sin(d.t * 14) * 0.04 : 0);
          s.y = d.y0 - d.h * (1 - (1 - p) ** 3);
          s.rot = Math.sin(d.t * 9) * 0.15;
          if (d.t > 1.0) s.opacity = Math.max(0, 1 - (d.t - 1.0) / 0.4);
          if (d.t > 1.4) s.remove();
        }
      }
    });
  },
};
