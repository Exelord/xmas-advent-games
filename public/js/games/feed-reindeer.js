// Day 5: Feed the Reindeer, "pull the carrot". A big carrot is stuck in the
// snow. Tap (anywhere) as fast as you can to tug it: the tug meter fills, and
// slowly sinks back if you stop. The reindeer bites the leaves and leans back
// with a funny strain; when the meter is full the carrot pops out and the
// reindeer munches it. A toddler mashing gets every carrot out quickly.
// Rising challenge (after the present is open):
//   ★2 sturdier carrots (more taps, the meter sinks back faster) and golden
//      turnips that only come out with a fast streak (they sink back quickly
//      and hide again after a few seconds)
//   ★3 two carrots at once: a tap tugs the carrot nearest to it
//   ★4 rhythm pull: the reindeer heaves (the ring pulses); taps on the heave
//      count double
//   ★5 all of it, tougher and faster
// Relatives help pull on their turn: their face grabs the carrot and tugs.
import { rand } from '../fx.js';
import * as sc from '../scenes.js';
import { artHTML } from '../art.js';
import { challenge } from '../challenge.js';

export default {
  title: 'Feed the Reindeer',
  icon: '🦌',
  stars: [12, 35, 65],
  goal: { n: 10, icon: '🥕' },
  music: 'wenceslas',
  background: 'linear-gradient(180deg, #1d3b6e 0%, #31588f 35%, #e8f1fb 36%, #ffffff 100%)',
  setup(api) {
    sc.stars(api.stage, 30, 30);
    sc.aurora(api.stage);
    sc.moon(api.stage, '8%', '6%', 50);
    // a few trees for scenery
    for (let i = 0; i < 4; i++) {
      const t = api.sprite({ emoji: '🌲', size: rand(50, 80), x: (i + 0.5) * api.W / 4 + rand(-30, 30), y: api.H * 0.33, z: 0 });
      t.opacity = 0.9;
    }

    const ch = challenge(api, { per: 5 });
    const CS = 96; // carrot size

    const deer = api.sprite({ html: `<span style="display:inline-block;line-height:0">${artHTML('reindeer', 104)}</span>`, size: 96, x: api.W * 0.75, y: api.H * 0.6, z: 5 });
    const face = deer.el.firstChild;
    let faceFlip = '';
    // the heave ring around the reindeer (rhythm pull, ★4+)
    const ring = api.sprite({ html: '<div style="width:100%;height:100%;border-radius:50%;border:5px solid #ffd84d;box-sizing:border-box"></div>', size: 130, z: 4 });
    ring.opacity = 0;

    const carrots = [];
    let focus = null;      // the carrot the reindeer pulls on
    let lastPop = 0;

    // tuning per carrot kind and level (level 1 stays gentle until the goal)
    function spec(gold) {
      if (!api.goalDone) return { need: 5, decay: 0.5, idle: 0.6 };
      if (gold) return { need: ch.pick([10, 10, 11, 12, 13]), decay: ch.pick([4, 4, 4.4, 4.8, 5.2]), idle: 0.12, life: ch.pick([6, 6, 5.5, 5, 4.6]) };
      return { need: ch.pick([6, 8, 9, 11, 13]), decay: ch.pick([0.9, 1.5, 1.8, 2.2, 2.6]), idle: ch.pick([0.5, 0.35, 0.3, 0.25, 0.2]) };
    }

    function spot(i, n) {
      if (n > 1) return { x: api.W * (i ? 0.6 : 0.22), y: api.H * rand(0.6, 0.72) };
      return { x: rand(api.W * 0.25, api.W * 0.62), y: api.H * rand(0.58, 0.74) };
    }

    function spawn(i = 0, n = 1, member = null) {
      const gold = !member && api.goalDone && ch.level >= 2 && Math.random() < ch.pick([0, 0.3, 0.3, 0.35, 0.4]);
      const p = spot(i, n);
      const c = api.sprite({ emoji: '🥕', size: CS, x: p.x, y: p.y, z: 3 });
      if (gold) c.el.firstChild.style.filter = 'sepia(.6) saturate(3) hue-rotate(-12deg) brightness(1.15)';
      // the snow drift in front hides the carrot until it is pulled
      const drift = api.sprite({ html: '<div style="width:100%;height:60%;margin-top:40%;border-radius:50% 50% 12px 12px / 70% 70% 12px 12px;background:radial-gradient(ellipse at 50% 20%, #ffffff 55%, #e2ecf8 100%);box-shadow:0 -3px 0 #cfdcee inset"></div>', size: CS * 1.6, x: p.x, y: p.y + CS * 0.62, z: 4 });
      const bar = api.sprite({ html: `<div style="width:100%;height:14px;border-radius:7px;background:rgba(20,40,80,.35);overflow:hidden;box-shadow:0 0 0 3px #fff"><div style="height:100%;width:100%;transform-origin:0 50%;transform:scaleX(0);background:${gold ? '#ffd84d' : '#ff8a3d'}"></div></div>`, size: 78, x: p.x, y: p.y - CS * 0.85, z: 6 });
      c.data = { ...spec(gold), gold, pull: 0, idleT: 9, age: 0, by: p.y + CS * 0.28, drift, bar, fill: bar.el.firstChild.firstChild, shown: -1, member, helper: null, popped: false, wob: 0 };
      c.y = c.data.by + 40;
      drift.scale = 0;
      if (member) helpWith(c, member);
      carrots.push(c);
      if (!focus) focus = c;
      return c;
    }

    function want() { return api.goalDone && ch.level >= 3 ? 2 : 1; }

    // a tug: from the player, or a relative's helping hand
    function tug(c, amount, x, y) {
      const d = c.data;
      d.pull = Math.min(d.need, d.pull + amount);
      d.idleT = 0;
      d.wob = 1;
      focus = c;
      api.sfx.note(Math.floor(d.pull / d.need * 7));
      if (Math.random() < 0.5) api.sparkle(c.x + rand(-30, 30), d.by + CS * 0.1, 3, ['#ffffff', '#dfeaf7']);
      deer.scale = 1.06;
      if (d.pull >= d.need) pop(c, x, y);
    }

    function pop(c) {
      const d = c.data;
      d.popped = true;
      carrots.splice(carrots.indexOf(c), 1);
      if (focus === c) focus = carrots[0] || null;
      d.drift.remove(); d.bar.remove();
      if (d.helper) { d.helper.remove(); d.helper = null; }
      api.sfx.pop();
      api.sparkle(c.x, d.by, 14, ['#ffffff', '#dfeaf7', d.gold ? '#ffd84d' : '#ff8a3d']);
      const quick = api.time - Math.max(lastPop, d.born ?? 0) < 1.6;
      lastPop = api.time;
      const base = (d.gold ? 3 : 1) + (d.member ? 1 : 0) + (quick && api.goalDone ? 1 : 0);
      if (d.gold || d.member) api.sfx.bonus(); else api.sfx.chime();
      ch.hit(base, c.x, c.y - 40);
      api.goalStep(d.member && !api.goalDone ? 2 : 1);
      if (d.member) api.sfx.giggle();
      flying.push({ c, t: 0, sx: c.x, sy: c.y });
      api.after(450, refill);
    }

    function refill() {
      while (carrots.length < want()) {
        const used = carrots.map(c => c.x < api.W * 0.41 ? 0 : 1);
        const i = want() > 1 ? (used.includes(0) ? 1 : 0) : 0;
        const c = spawn(i, want());
        c.data.born = api.time;
      }
    }

    // a relative grabs the leaves with you and tugs a few times
    function helpWith(c, m) {
      const d = c.data;
      if (d.helper) return;
      const f = api.sprite({ size: 52, x: c.x - 40, y: c.y - 40, z: 7 });
      api.family.wear(f, m, { size: 52 });
      d.helper = f;
      d.member = m;
      api.sfx.giggle();
      let n = 0;
      const pulls = () => {
        if (d.popped || !c.alive) return;
        tug(c, api.goalDone ? 1.5 : 1, c.x, c.y);
        f.scale = 1.2;
        if (++n < 3) api.after(450, pulls);
      };
      api.after(350, pulls);
    }

    // every tap tugs the nearest carrot
    api.onTap((x, y) => {
      let best = null, bd = Infinity;
      for (const c of carrots) { const dd = Math.hypot(c.x - x, c.y - y); if (dd < bd) { bd = dd; best = c; } }
      if (!best) { api.ripple(x, y); api.sfx.tap(); return true; }
      let k = 1;
      if (rhythm()) {
        if (onHeave()) { k = 2; api.float(best.x + 40, best.y - 40, '×2', '#ffd84d'); ring.scale = 1.25; }
      }
      tug(best, k, x, y);
      return true;
    });

    // rhythm pull (★4+): the reindeer heaves every beat
    const rhythm = () => api.goalDone && ch.level >= 4;
    const beat = () => ch.level >= 5 ? 0.62 : 0.72;
    let phase = 0;
    const onHeave = () => { const b = beat(); const p = phase % b; return p < 0.14 || p > b - 0.1; };

    // first carrot waits under the hand
    const first = spawn();
    first.data.born = 0;
    api.hint(first);

    // a relative's turn (or cheer): they grab the carrot and pull with you
    function relativeHelps(m) {
      const c = carrots.find(k => !k.data.helper);
      if (c) helpWith(c, m);
    }
    api.family?.onTurn(relativeHelps);
    api.family?.onCheer(relativeHelps);
    // a relative playing along: a puff of snow where they tugged theirs
    api.family?.onTap((m, x, y) => api.sparkle(x, y, 8, [m.color, '#ffffff', '#ff8a3d']));

    ch.onLevel(() => refill());

    // the skilled bot mashes like an eager grown-up, and keeps the heave at ★4
    api.bot = () => {
      if (!carrots.length) return null;
      const gold = carrots.find(c => c.data.gold);
      const c = gold || carrots.reduce((a, b) => (b.data.pull / b.data.need > a.data.pull / a.data.need ? b : a));
      if (rhythm() && !onHeave()) return null;
      return { x: c.x, y: c.y, hold: 30, wait: 60 };
    };

    const flying = [];
    let fed = 0;
    api.loop(dt => {
      phase += dt;
      // the reindeer trots to the carrot it's pulling and bites the leaves
      const goal = focus ? { x: focus.x + 74, y: focus.y - 6 } : { x: deer.x, y: deer.y };
      goal.x = Math.min(api.W - 52, goal.x);
      const dx = goal.x - deer.x, dy = goal.y - deer.y;
      const dist = Math.hypot(dx, dy);
      let lean = 0;
      if (dist > 4) {
        const sp = Math.min(dist, 460 * dt);
        deer.x += (dx / dist) * sp; deer.y += (dy / dist) * sp;
        lean = Math.sin(api.time * 18) * 0.08;
        const flip = dx > 30 ? 'scaleX(-1)' : '';
        if (flip !== faceFlip) { faceFlip = flip; face.style.transform = flip; }
      } else {
        if (faceFlip) { faceFlip = ''; face.style.transform = ''; }
        if (focus) {
          const f = focus.data.pull / focus.data.need;
          const straining = focus.data.idleT < 0.4;
          lean = f * 0.32 + (straining ? Math.sin(api.time * 40) * 0.05 * (0.4 + f) : 0);
        }
      }
      deer.rot += (lean - deer.rot) * Math.min(1, dt * 14);
      deer.scale += (1 - deer.scale) * Math.min(1, dt * 8);

      // heave ring
      if (rhythm()) {
        const b = beat(), p = (phase % b) / b;
        ring.x = deer.x; ring.y = deer.y;
        ring.opacity = 0.25 + 0.75 * Math.max(0, 1 - p * 3);
        ring.scale += ((onHeave() ? 1.12 : 0.9) - ring.scale) * Math.min(1, dt * 12);
        if (p < 0.08) deer.scale = Math.max(deer.scale, 1.08);
      } else if (ring.opacity) ring.opacity = 0;

      for (let i = carrots.length - 1; i >= 0; i--) {
        const c = carrots[i], d = c.data;
        d.age += dt;
        d.idleT += dt;
        d.drift.scale = Math.min(1, d.drift.scale + dt * 5);
        if (d.idleT > d.idle && d.pull > 0) d.pull = Math.max(0, d.pull - d.decay * dt);
        const f = d.pull / d.need;
        d.wob = Math.max(0, d.wob - dt * 5);
        const ty = d.by - f * CS * 0.55;
        c.y += (ty - c.y) * Math.min(1, dt * 14);
        c.rot = Math.sin(api.time * 35) * 0.12 * d.wob;
        d.bar.x = c.x; d.bar.y = d.by - CS * 0.9;
        const shown = Math.round(f * 40);
        if (shown !== d.shown) { d.shown = shown; d.fill.style.transform = `scaleX(${shown / 40})`; }
        if (d.helper) { d.helper.x = c.x - 38; d.helper.y = c.y - CS * 0.42; d.helper.scale += (1 - d.helper.scale) * Math.min(1, dt * 8); }
        // a golden turnip hides again if it isn't pulled out in time (its meter blinks first)
        if (d.gold) d.bar.opacity = d.life - d.age < 1.6 && Math.sin(d.age * 20) < 0 ? 0.35 : 1;
        if (d.gold && d.age > d.life) {
          carrots.splice(i, 1);
          if (focus === c) focus = carrots[0] || null;
          ch.miss();
          api.sfx.soft();
          d.drift.remove(); d.bar.remove(); c.remove();
          api.after(300, refill);
        }
      }

      for (let i = flying.length - 1; i >= 0; i--) {
        const fl = flying[i], c = fl.c;
        fl.t += dt * 2.4;
        const p = Math.min(1, fl.t);
        c.x = fl.sx + (deer.x - 24 - fl.sx) * p;
        c.y = fl.sy + (deer.y - 20 - fl.sy) * p - Math.sin(Math.PI * p) * 110;
        c.rot += dt * 10;
        c.scale = 1 - p * 0.6;
        if (p >= 1) {
          flying.splice(i, 1);
          c.remove();
          api.sfx.munch();
          deer.scale = 1.18;
          if (++fed % 7 === 0) api.after(400, () => { api.sfx.burp(); api.float(deer.x, deer.y - 50, '💨'); });
        }
      }
    });
  },
};
