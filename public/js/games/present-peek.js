// Day 6: Present Peek, "follow the present". A toy hops into one of the
// presents on the table, then the presents shuffle around (a shell game).
// Tap the present you think the toy is in: the right one gives the big toy,
// two goal steps and a combo; any other present still opens with a small treat
// and one goal step, so a toddler tapping anything gets there. Before the goal
// a tap anywhere opens the nearest present.
// All presents are wrapped exactly alike (M, Dec 7: different colours made it
// trivial), so the only way to win is to follow the moves with your eyes.
// The shuffle mixes for real: swaps of any two presents (not just
// neighbours), the toy's present is in most moves, and later levels add
// carousel rotations (everyone moves one place), two pairs at once, uneven
// speed and swaps where either present may pass in front.
// Rising challenge (after the present is open): 4 then 5 presents, more and
// faster moves. A wrong guess ends the combo.
// No clues (M, Dec 9): nothing ever shows which present holds the toy once
// the shuffle starts. No pointing hand, no relative pointing at it, and in
// every swap it is random which of the two presents hops over the other, so
// the hopping one is not a giveaway.
// Relatives: on their turn a relative leans on the table and holds it steady,
// so the next shuffle runs slower (easier to follow, but no pointing); a cheer
// hides a golden star with their face as the next prize.
import { h, pick } from '../fx.js';
import * as sc from '../scenes.js';
import { artHTML } from '../art.js';
import { challenge } from '../challenge.js';

const TOYS = ['🧸', '🚂', '🦆', '🪀', '🪁', '🤖', '🪆', '🐴'];
const TREATS = ['🍬', '🍪', '🎀', '🍭'];
const WRAP = 'gift'; // one wrapping paper for every present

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
      // before the goal: 3 presents, a few calm swaps (any tap still helps a toddler)
      if (!api.goalDone) return { n: 3, moves: 3, dur: 0.45, kinds: ['swap'], focus: 0.7, jitter: 0, cross: false };
      return {
        n: ch.pick([3, 4, 4, 5, 5]),
        moves: ch.pick([5, 6, 7, 8, 10]),
        dur: ch.pick([0.44, 0.38, 0.33, 0.29, 0.25]),
        kinds: ch.pick([['swap'], ['swap', 'swap', 'turn'], ['swap', 'turn', 'pairs'], ['swap', 'turn', 'pairs'], ['swap', 'turn', 'pairs', 'pairs']]),
        focus: ch.pick([0.7, 0.65, 0.6, 0.6, 0.55]),
        jitter: ch.pick([0, 0, 0.25, 0.35, 0.45]),
        cross: ch.level >= 3,
      };
    }

    let presents = [];
    let state = 'idle';
    let T = tune();
    let target = null;     // the present with the toy
    let toyEmoji = '🧸';
    let cheerBy = null;    // a cheer hides a golden star with their face next round
    let prizeBy = null;
    let steadyBy = null;   // a relative's turn: the next shuffle runs slower
    let steadier = null;   // their face leaning on the table during that shuffle

    const slotX = (i, n) => api.W * (i + 0.5) / n;
    const pSize = n => Math.min(104, api.W / n * 0.86);

    function build() {
      presents.forEach(p => p.remove());
      const n = T.n, size = pSize(n);
      const art = artHTML(WRAP, size * 1.15);
      presents = [...Array(n).keys()].map(i => {
        const p = api.sprite({ html: art, size, x: slotX(i, n), y: tableY() - size * 0.42, z: 3, tap: choose });
        p.data = { slot: i, n, anim: null };
        return p;
      });
    }

    // 1. a toy hops into one present
    let toy = null;
    function round() {
      const t = tune();
      if (t.n !== T.n || !presents.length) { T = t; build(); } else T = t;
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
    // One move = a list of [from slot, to slot, arc]. arc > 0 hops over the
    // others (in front), arc < 0 slides underneath (behind).
    function planMove(last) {
      const n = T.n, slotOf = target.data.slot;
      let kind = pick(T.kinds);
      if (kind === 'pairs' && n < 4) kind = 'swap';
      if (kind === 'turn') {
        // carousel: everyone moves one place, the end one loops round the back
        const d = Math.random() < 0.5 ? 1 : -1;
        return [...Array(n).keys()].map(a => {
          const b = (a + d + n) % n;
          return [a, b, Math.abs(a - b) > 1 ? 70 : (d > 0 ? 18 : -10)];
        });
      }
      const swap = (a, b) => {
        // which of the two hops over is random, so the hop never marks the toy
        if (Math.random() < 0.5) [a, b] = [b, a];
        const up = T.cross && Math.random() < 0.5 ? -1 : 1, far = Math.abs(a - b) > 1 ? 1.35 : 1;
        return [[a, b, 46 * far * up], [b, a, -14 * far * up]];
      };
      // the toy's present takes part in most swaps, so you really must follow it
      let a, b, tries = 0;
      do {
        a = Math.random() < T.focus ? slotOf : pick([...Array(n).keys()]);
        b = pick([...Array(n).keys()].filter(x => x !== a));
        tries++;
      } while (tries < 6 && last && ((a === last[0] && b === last[1]) || (a === last[1] && b === last[0])));
      const out = swap(a, b);
      if (kind === 'pairs') {
        const rest = [...Array(n).keys()].filter(x => x !== a && x !== b);
        const c = pick(rest), d = pick(rest.filter(x => x !== c));
        out.push(...swap(c, d));
      }
      out.pair = [a, b];
      return out;
    }

    function startShuffle() {
      state = 'shuffle';
      let i = 0, last = null;
      const slow = steadyBy ? 1.6 : 1;
      if (steadyBy) { lean(steadyBy); steadyBy = null; }
      const next = () => {
        if (i++ >= T.moves) { startPick(); return; }
        const moves = planMove(last);
        last = moves.pair || null;
        const dur = T.dur * slow * (1 + (Math.random() * 2 - 1) * T.jitter);
        const ps = moves.map(([from]) => presents.find(p => p.data.slot === from));
        moves.forEach(([, to, arc], k) => move(ps[k], to, arc, dur));
        api.sfx.whoosh();
        api.after(dur * 1000 + 40, next);
      };
      next();
    }
    function move(p, to, arc, dur) {
      p.data.anim = { from: p.data.slot, to, t: 0, arc, dur };
      p.data.slot = to;
      p.el.style.zIndex = arc > 0 ? 4 : 3;
    }

    // 3. pick a present
    function startPick() {
      state = 'pick';
      if (steadier) { const s = steadier; steadier = null; api.after(250, () => s.remove()); }
    }

    function choose(p) {
      if (state !== 'pick') { api.sfx.soft(); return; }
      state = 'reveal';
      const right = p === target;
      api.sfx.pop();
      api.sparkle(p.x, p.y - 20, right ? 18 : 8, right ? ['#ffd84d', '#ffffff', '#ff8fb1'] : ['#ffffff', '#ffb3c7']);
      pop(p, right ? toyEmoji : pick(TREATS), right ? 92 : 56);
      if (right) {
        api.sfx.bonus();
        ch.hit(prizeBy ? 4 : 2, p.x, p.y - 70);
        api.goalStep(2);
        if (prizeBy) api.sfx.giggle();
      } else {
        api.sfx.chime();
        api.addPoints(1, p.x, p.y - 60);
        ch.miss();
        api.goalStep(1);
        // show where the toy was hiding
        api.after(380, () => { if (target.alive) pop(target, toyEmoji, 60, 0.55); });
      }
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

    // a relative leans on the middle of the table and holds it steady: the
    // shuffle runs slower while their face watches with you (it never points)
    function lean(m) {
      const face = api.sprite({ size: 58, x: api.W / 2, y: tableY() + 40, z: 8 });
      api.family.wear(face, m, { size: 58 });
      steadier = face;
      api.sfx.giggle();
      let t = 0;
      anims.push(dt => {
        if (!face.alive) return true;
        t += dt;
        face.x = api.W / 2;
        face.y = tableY() + 40 - Math.abs(Math.sin(t * 3)) * 6;
      });
    }
    api.family?.onTurn(m => { if (!steadyBy) { steadyBy = m; api.sfx.sleigh(); } });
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
          a.t += dt / a.dur;
          const k = Math.min(1, a.t), e = k * k * (3 - 2 * k);
          p.x = slotX(a.from, n) + (slotX(a.to, n) - slotX(a.from, n)) * e;
          p.y = base - Math.sin(Math.PI * e) * a.arc;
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
