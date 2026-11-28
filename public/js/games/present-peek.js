// Day 6: Present Peek, "follow the present". A toy hops into one of the
// presents on the table, then the presents shuffle around (a shell game).
// Tap the present you think the toy is in: the right one gives the big toy,
// two goal steps and a combo; any other present still opens with a small treat
// and one goal step, so a toddler tapping anything gets there. Before the goal
// a tap anywhere opens the nearest present.
// Rising challenge (after the present is open): 4 then 5 presents, more and
// faster swaps, lookalike wrapping paper (★4) and two pairs swapping at once
// (★5). A wrong guess ends the combo.
// Relatives: their faces ride on the presents (until the wraps look alike); on
// their turn a relative peeks over the table and points at the right present;
// a cheer hides a golden star with their face as the next prize.
import { h, pick, shuffle } from '../fx.js';
import * as sc from '../scenes.js';
import { artHTML } from '../art.js';
import { challenge } from '../challenge.js';

const TOYS = ['🧸', '🚂', '🦆', '🪀', '🪁', '🤖', '🪆', '🐴'];
const TREATS = ['🍬', '🍪', '🎀', '🍭'];
const WRAPS = ['gift', 'giftGreen', 'giftBlue', 'giftPurple', 'prize4'];

export default {
  title: 'Present Peek',
  icon: '🎁',
  stars: [12, 35, 60],
  goal: { n: 10, icon: '🧸' },
  music: 'adeste',
  setup(api) {
    sc.wood(api.stage, '#4a2c1c');
    sc.garland(api.stage);
    sc.hearthGlow(api.stage);
    const ch = challenge(api, { per: 3 });

    // the table the presents sit on
    const tableY = () => api.H * 0.64;
    const table = h('div', { style: {
      position: 'absolute', left: 0, right: 0, bottom: 0, pointerEvents: 'none',
      background: 'linear-gradient(180deg, #a8323c 0, #8a2530 14px, #6e1c26 100%)', boxShadow: 'inset 0 6px 0 #c84a50',
    } });
    api.stage.append(table);

    function tune() {
      if (!api.goalDone) return { n: 3, swaps: 2, dur: 0.42, same: false, faces: true, pairs: 1 };
      return {
        n: ch.pick([3, 4, 5, 5, 5]),
        swaps: ch.pick([3, 4, 5, 6, 6]),
        dur: ch.pick([0.45, 0.4, 0.35, 0.31, 0.29]),
        same: ch.level >= 4,
        faces: ch.level <= 2,
        pairs: ch.level >= 5 ? 2 : 1,
      };
    }

    let presents = [];
    let state = 'idle';
    let T = tune();
    let target = null;     // the present with the toy
    let toyEmoji = '🧸';
    let cheerBy = null;    // a cheer hides a golden star with their face next round
    let prizeBy = null;
    let pendingPeek = null;
    let peeker = null;
    let firstPick = true;

    const slotX = (i, n) => api.W * (i + 0.5) / n;
    const pSize = n => Math.min(104, api.W / n * 0.86);

    function build() {
      presents.forEach(p => p.remove());
      const n = T.n, size = pSize(n);
      const wraps = T.same ? Array(n).fill('gift') : n <= 4 ? shuffle(WRAPS.slice(0, 4)).slice(0, n) : shuffle([...WRAPS.slice(0, 4), pick(WRAPS.slice(0, 4))]);
      presents = wraps.map((w, i) => {
        const p = api.sprite({ html: artHTML(w, size * 1.15), size, x: slotX(i, n), y: tableY() - size * 0.42, z: 3, tap: choose });
        p.data = { slot: i, n, anim: null, wrap: w };
        if (T.faces) api.family?.wear(p, undefined, { size: size * 0.38, dy: size * 0.14 });
        return p;
      });
    }

    // 1. a toy hops into one present
    let toy = null;
    function round() {
      const t = tune();
      if (t.n !== T.n || t.same !== T.same || t.faces !== T.faces || !presents.length) { T = t; build(); } else T = t;
      state = 'show';
      prizeBy = cheerBy; cheerBy = null;
      toyEmoji = prizeBy ? '🌟' : pick(TOYS);
      target = pick(presents);
      toy = api.sprite({ emoji: toyEmoji, size: 76, x: api.W / 2, y: api.H * 0.24, z: 6 });
      if (prizeBy) api.family.wear(toy, prizeBy, { size: 34 });
      toy.scale = 0;
      const sx = toy.x, sy = toy.y;
      let t0 = 0;
      api.sfx.giggle();
      anims.push(dt => {
        t0 += dt;
        if (t0 < 0.28) { toy.scale = Math.min(1, t0 / 0.18); toy.rot = Math.sin(t0 * 20) * 0.2; return; }
        const p = Math.min(1, (t0 - 0.28) / 0.42);
        toy.x = sx + (target.x - sx) * p;
        toy.y = sy + (target.y - 10 - sy) * p - Math.sin(Math.PI * p) * 90;
        toy.scale = 1 - p * 0.55;
        if (p >= 1) {
          toy.remove();
          api.sfx.thud();
          target.boing();
          api.after(200, startShuffle);
          return true;
        }
      });
    }

    // 2. the presents shuffle
    function startShuffle() {
      state = 'shuffle';
      const steps = [];
      for (let s = 0; s < T.swaps; s++) {
        const slots = shuffle([...Array(T.n).keys()]);
        const pairs = [];
        for (let k = 0; k < T.pairs && slots.length >= 2; k++) pairs.push([slots.pop(), slots.pop()]);
        steps.push(pairs);
      }
      let i = 0;
      const next = () => {
        if (i >= steps.length) { startPick(); return; }
        const pairs = steps[i++];
        for (const [a, b] of pairs) {
          const pa = presents.find(p => p.data.slot === a), pb = presents.find(p => p.data.slot === b);
          move(pa, b, 1); move(pb, a, -1);
        }
        api.sfx.whoosh();
        api.after(T.dur * 1000 + 40, next);
      };
      next();
    }
    function move(p, to, dir) {
      p.data.anim = { from: p.data.slot, to, t: 0, dir };
      p.data.slot = to;
      p.el.style.zIndex = dir > 0 ? 4 : 3;
    }

    // 3. pick a present
    function startPick() {
      state = 'pick';
      if (firstPick) { firstPick = false; api.hint(target); }
      if (pendingPeek) { peek(pendingPeek); pendingPeek = null; }
    }

    function choose(p) {
      if (state !== 'pick') { api.sfx.soft(); return; }
      state = 'reveal';
      api.hideHint?.();
      const right = p === target;
      api.sfx.pop();
      api.sparkle(p.x, p.y - 20, right ? 18 : 8, right ? ['#ffd84d', '#ffffff', '#ff8fb1'] : ['#ffffff', '#ffb3c7']);
      pop(p, right ? toyEmoji : pick(TREATS), right ? 92 : 56);
      if (right) {
        api.sfx.bonus();
        ch.hit(prizeBy ? 4 : 2, p.x, p.y - 70);
        api.goalStep(2);
        if (prizeBy || p.data.member) api.sfx.giggle();
      } else {
        api.sfx.chime();
        api.addPoints(1, p.x, p.y - 60);
        ch.miss();
        api.goalStep(1);
        // show where the toy was hiding
        api.after(380, () => { if (target.alive) pop(target, toyEmoji, 60, 0.55); });
      }
      if (peeker) { const pk = peeker; peeker = null; api.after(300, () => pk.forEach(s => s.remove())); }
      api.after(right ? 800 : 1050, round);
    }

    // an item rises out of an opened present and floats away
    function pop(p, emoji, size, alpha = 1) {
      p.scale = 1.22;
      const it = api.sprite({ emoji, size, x: p.x, y: p.y - 10, z: 7 });
      if (emoji === '🌟' && prizeBy) api.family.wear(it, prizeBy, { size: size * 0.45 });
      it.opacity = alpha;
      let t = 0;
      anims.push(dt => {
        t += dt;
        it.y -= (90 - t * 60) * dt;
        it.rot = Math.sin(t * 8) * 0.2;
        it.scale = Math.min(1.1, 0.3 + t * 3);
        if (t > 0.7) it.opacity = Math.max(0, alpha * (1 - (t - 0.7) / 0.3));
        if (t > 1) { it.remove(); return true; }
      });
    }

    // a relative peeks over the table and points at the right present
    function peek(m) {
      if (!target) return;
      const face = api.sprite({ size: 54, x: target.x, y: target.y - target.size * 0.95, z: 8 });
      api.family.wear(face, m, { size: 54 });
      const hand = api.sprite({ emoji: '👇', size: 34, x: target.x, y: target.y - target.size * 0.55, z: 8 });
      peeker = [face, hand];
      api.sfx.giggle();
      let t = 0;
      anims.push(dt => {
        if (!face.alive) return true;
        t += dt;
        face.x = hand.x = target.x;
        face.y = target.y - target.size * 0.95 - Math.abs(Math.sin(t * 5)) * 8;
        hand.y = target.y - target.size * 0.55 + Math.sin(t * 9) * 4;
      });
    }
    api.family?.onTurn(m => { if (state === 'pick') peek(m); else pendingPeek = m; });
    api.family?.onCheer(m => { cheerBy = m; api.sfx.sleigh(); });
    // a relative playing along: confetti where they opened theirs
    api.family?.onTap((m, x, y) => api.sparkle(x, y, 10, [m.color, '#ffd23f', '#ffffff']));

    // before the goal a tap anywhere opens the nearest present (toddlers)
    api.onMiss((x, y) => {
      api.ripple(x, y);
      if (state !== 'pick' || api.goalDone) { api.sfx.tap(); return; }
      let best = null, bd = Infinity;
      for (const p of presents) { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = p; } }
      if (best) { best.boing(); choose(best); }
    });

    // the skilled bot follows the toy like a sharp-eyed grown-up (and slips now and then)
    api.bot = () => {
      if (state !== 'pick') return null;
      const p = Math.random() < 0.9 ? target : pick(presents);
      return { x: p.x, y: p.y, wait: 250 };
    };

    const anims = [];
    api.loop(dt => {
      const ty = tableY();
      table.style.top = ty + 'px';
      for (const p of presents) {
        const n = p.data.n, base = ty - p.size * 0.42;
        const a = p.data.anim;
        if (a) {
          a.t += dt / T.dur;
          const k = Math.min(1, a.t), e = k * k * (3 - 2 * k);
          p.x = slotX(a.from, n) + (slotX(a.to, n) - slotX(a.from, n)) * e;
          p.y = base - Math.sin(Math.PI * e) * (a.dir > 0 ? 46 : -14);
          if (k >= 1) p.data.anim = null;
        } else { p.x = slotX(p.data.slot, n); p.y = base; }
        p.scale += (1 - p.scale) * Math.min(1, dt * 8);
      }
      for (let i = anims.length - 1; i >= 0; i--) if (anims[i](dt)) anims.splice(i, 1);
    });

    // start: presents on the table, the first toy hops in right away
    build();
    api.after(300, round);
  },
};
