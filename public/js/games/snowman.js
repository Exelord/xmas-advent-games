// Day 4: Build a Snowman: HOLD TO ROLL. On a moonlit village green, press and
// hold to roll a snowball: it grows while you hold, and letting go stacks it.
// A dashed outline shows the ideal size of each of the 3 balls (it turns gold
// while the ball is just right); letting go close to it is a "perfect" (star
// and bonus). Then three taps add the face, the hat and the scarf, and the
// finished snowman (a goal step) waddles back into the crowd.
// The ball grows ONLY while the finger is held down; letting go stacks it at
// the size it has right then (M, Dec 4: it must never grow by itself). A quick
// tap stacks a small ball, so a toddler tapping still builds a snowman. Watch
// mode replays only taps, which stack a middling ball straight away.
// Family: a relative's turn or cheer rolls in a little snowball with their
// face; it only helps when the player taps it (it pops into place as the
// next ball, just right). Relatives never build the snowman by themselves.
// Rising challenge (after the present is open): balls grow faster, the ideal
// sizes vary from snowman to snowman, the perfect window narrows, and finished
// snowmen get fancier (twig arms, mittens, a robin on the hat, fairy lights).
import { h, pick, rand } from '../fx.js';
import * as sc from '../scenes.js';
import { artFor, artURL } from '../art.js';
import { challenge } from '../challenge.js';

const drawnImg = (name, size) => h('img', { src: artURL(name), alt: '', draggable: 'false', style: { width: size + 'px', height: size + 'px', display: 'block' } });

const HATS = ['🎩', '👒', '🧢', '👑', '🎓'];
const SCARVES = ['#e63946', '#2a9d8f', '#457bf5', '#ff8c42', '#c056e0'];
const STEPS = 6;          // 3 balls, face, hat, scarf
const BASE = [1.5, 1.12, 0.82];
const MAX = 1.35;         // a ball can't grow past 1.35 × its ideal size

export default {
  title: 'Build a Snowman',
  icon: '⛄',
  stars: [30, 150, 450],
  goal: { n: 3, icon: '⛄' },
  music: 'wewish',
  setup(api) {
    sc.sky(api.stage, '#0a1638', '#2c4a8a');
    sc.stars(api.stage, 50);
    sc.moon(api.stage, '74%', '8%', 64);
    sc.village(api.stage, '15%');
    const ground = h('div', { style: {
      position: 'absolute', left: 0, right: 0, bottom: 0, height: '18%',
      background: 'linear-gradient(180deg, #ffffff, #dce9f7)', borderRadius: '50% 50% 0 0 / 30% 30% 0 0', pointerEvents: 'none',
    } });
    api.stage.append(ground);
    const ch = challenge(api, { per: 4 });

    let man = null;
    let step = 0;
    let lockUntil = 0;
    let built = 0;
    let ideals = [], sizes = [], perfects = 0;

    function unit() { return Math.min(api.H * 0.2, api.W * 0.32); }
    const bottomOf = k => sizes.slice(0, k).reduce((a, s) => a + s * 0.8, 0);

    function newMan() {
      const u = unit();
      man = h('div', { style: {
        position: 'absolute', left: '50%', bottom: '12%', width: u * 1.6 + 'px', height: u * 3.4 + 'px',
        transform: 'translateX(-50%)', transition: 'transform .8s ease-in, opacity .8s', pointerEvents: 'none',
      } });
      man.dataset.u = u;
      api.stage.append(man);
      step = 0;
      sizes = [];
      perfects = 0;
      // the ideal sizes: the classic snowman at first, more varied at higher levels
      const vary = api.goalDone ? ch.pick([0, 0.08, 0.13, 0.17, 0.2]) : 0;
      ideals = BASE.map(b => b * u * (1 + rand(-vary, vary)));
      showOutline();
      // every snowman is built together with a relative, who stands beside it and waves
      helper?.remove();
      const m = api.family?.next();
      if (m) {
        helper = h('div', { class: 'snow-helper', style: { position: 'absolute', left: `calc(50% + ${u * 0.95}px)`, bottom: '13%', pointerEvents: 'none', animation: 'bob 1.4s ease-in-out infinite', zIndex: 2 } }, api.family.avatar(m, Math.max(48, u * 0.55)));
        helper.dataset.id = m.id;
        api.stage.append(helper);
      }
    }
    let helper = null;
    function helperHop() {
      if (!helper) return;
      helper.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-26px) scale(1.1)' }, { transform: 'translateY(0)' }], { duration: 450, easing: 'ease-out' });
    }

    // the dashed outline of the next ball's ideal size
    let outline = null;
    function showOutline() {
      outline?.remove();
      outline = null;
      if (step > 2) return;
      const s = ideals[step];
      outline = h('div', { style: {
        position: 'absolute', left: '50%', bottom: bottomOf(step) + 'px', width: s + 'px', height: s + 'px', marginLeft: -s / 2 + 'px',
        borderRadius: '50%', border: '3px dashed rgba(255,255,255,.75)', boxSizing: 'border-box', background: 'rgba(255,255,255,.08)',
      } });
      man.append(outline);
    }

    function ball(size, bottom) {
      return h('div', { style: {
        position: 'absolute', left: '50%', bottom: bottom + 'px', width: size + 'px', height: size + 'px', marginLeft: -size / 2 + 'px',
        borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%, #fff 0 40%, #d6e4f5 100%)',
        boxShadow: 'inset -6px -8px 14px rgba(80,120,170,.25), 0 4px 6px rgba(0,0,0,.15)', animation: 'pop .35s cubic-bezier(.2,1.6,.4,1)',
      } });
    }

    // ---- rolling a ball ----
    // roll = { el, cur, ideal, max, hold (finger still down), t, spin }
    let roll = null;
    let realDownAt = -1e9;
    const growRate = ideal => ideal * 0.6 * ch.pick([1, 1.2, 1.4, 1.6, 1.8]);
    const perfectWin = () => ch.pick([0.12, 0.1, 0.08, 0.065, 0.05]);

    function startRoll(held, helperTarget) {
      const ideal = ideals[step], max = ideal * MAX;
      const el = h('div', { style: {
        position: 'absolute', left: '50%', bottom: bottomOf(step) + 'px', width: max + 'px', height: max + 'px', marginLeft: -max / 2 + 'px',
        borderRadius: '50%', transformOrigin: '50% 100%', zIndex: 1,
        background: 'radial-gradient(circle at 35% 30%, #fff 0 40%, #d6e4f5 100%)', boxShadow: 'inset -6px -8px 14px rgba(80,120,170,.25)',
      } });
      // a few specks of snow, so you can see it roll
      const specks = h('div', { style: { position: 'absolute', inset: 0 } });
      for (const [l, t] of [[22, 30], [64, 24], [40, 66], [72, 60]]) specks.append(h('div', { style: { position: 'absolute', left: l + '%', top: t + '%', width: '7%', height: '7%', borderRadius: '50%', background: 'rgba(120,150,190,.35)' } }));
      el.append(specks);
      man.append(el);
      roll = { el, specks, ideal, max, cur: helperTarget || (held ? ideal * 0.35 : ideal * 0.7), hold: held, replay: !held && !helperTarget, helped: !!helperTarget, t: 0, spin: 0, tick: 0 };
      api.sfx.whoosh();
      drawRoll();
      // a relative's snowball or a replayed tap: it goes straight onto the snowman
      if (!held) stack();
    }
    function drawRoll() {
      roll.el.style.transform = `scale(${(roll.cur / roll.max).toFixed(4)})`;
      roll.specks.style.transform = `rotate(${roll.spin.toFixed(1)}deg)`;
      if (outline) {
        const good = Math.abs(roll.cur / roll.ideal - 1) <= perfectWin();
        if (good !== !!outline.dataset.good) {
          outline.dataset.good = good ? '1' : '';
          outline.style.borderColor = good ? '#ffd84d' : 'rgba(255,255,255,.75)';
        }
      }
    }
    function release() {
      if (!roll || !roll.hold) return;
      roll.hold = false;
      stack(); // let go: the ball stays exactly the size it is now
    }
    function stack() {
      const r = roll;
      roll = null;
      r.el.remove();
      const size = r.cur, k = step;
      sizes.push(size);
      man.append(ball(size, bottomOf(k)));
      api.sfx.thud();
      const sr = man.getBoundingClientRect(), st = api.stage.getBoundingClientRect();
      const x = sr.left - st.left + sr.width / 2, y = sr.bottom - st.top - bottomOf(k) - size / 2;
      const err = Math.abs(size / r.ideal - 1), win = perfectWin();
      if (r.helped) { api.sfx.giggle(); api.addPoints(3, x, y, '#ffd84d'); }
      else if (r.replay) api.addPoints(1, x, y);
      else if (err <= win) {
        perfects++;
        api.sfx.bonus();
        api.float(x, y - 30, '⭐');
        api.sparkle(x, y, 14, ['#ffd84d', '#fff']);
        ch.hit(3, x, y, '#ffd84d');
      } else if (err <= win * 2.5) { api.sfx.chime(); ch.hit(1, x, y); }
      else { api.addPoints(1, x, y); ch.miss(); }
      if (k === 1) { // buttons
        const u = +man.dataset.u, y2 = bottomOf(1);
        for (let i = 0; i < 3; i++) man.append(h('div', { style: { position: 'absolute', left: '50%', bottom: y2 + size * (0.25 + i * 0.2) + 'px', width: size * 0.09 + 'px', height: size * 0.09 + 'px', marginLeft: -size * 0.045 + 'px', borderRadius: '50%', background: '#222' } }));
      }
      step++;
      lockUntil = api.time + 0.25;
      showOutline();
      helperHop();
    }

    function addPiece(x, y) {
      const u = +man.dataset.u;
      const b3 = sizes[2], y3 = bottomOf(2);
      switch (step) {
        case 3: { // face
          const face = h('div', { style: { position: 'absolute', left: '50%', bottom: y3 + 'px', width: b3 + 'px', height: b3 + 'px', marginLeft: -b3 / 2 + 'px', animation: 'pop .35s cubic-bezier(.2,1.6,.4,1)' } });
          const eye = l => h('div', { style: { position: 'absolute', top: '32%', left: l, width: '13%', height: '13%', borderRadius: '50%', background: '#1a1a1a' } });
          face.append(eye('28%'), eye('59%'));
          face.append(h('div', { class: 'emoji', style: { position: 'absolute', top: '42%', left: '44%', fontSize: b3 * 0.32 + 'px', transform: 'rotate(-35deg)', lineHeight: 0 } }, drawnImg('nose', b3 * 0.36)));
          for (let i = 0; i < 5; i++) {
            const a = Math.PI * (0.2 + i * 0.15);
            face.append(h('div', { style: { position: 'absolute', left: 50 - Math.cos(a) * 22 - 3 + '%', top: 62 + Math.sin(a) * 10 + '%', width: '7%', height: '7%', borderRadius: '50%', background: '#333' } }));
          }
          man.append(face);
          api.sfx.giggle();
          break;
        }
        case 4: man.append(h('div', { class: 'emoji', style: { position: 'absolute', left: '50%', bottom: y3 + b3 * 0.72 + 'px', fontSize: b3 * 0.75 + 'px', transform: 'translateX(-50%)', animation: 'pop .35s cubic-bezier(.2,1.6,.4,1)', lineHeight: 0 } }, drawnImg(artFor(pick(HATS)), b3 * 0.8)));
          api.sfx.pop();
          break;
        case 5: {
          const c = pick(SCARVES);
          man.append(h('div', { style: { position: 'absolute', left: '50%', bottom: y3 - u * 0.08 + 'px', width: b3 * 1.05 + 'px', height: u * 0.2 + 'px', marginLeft: -b3 * 0.525 + 'px', borderRadius: '10px', background: `repeating-linear-gradient(90deg, ${c} 0 14px, #fff 14px 20px)`, animation: 'pop .35s' } }));
          man.append(h('div', { style: { position: 'absolute', left: '58%', bottom: y3 - u * 0.5 + 'px', width: u * 0.2 + 'px', height: u * 0.5 + 'px', borderRadius: '8px', background: c, transform: 'rotate(8deg)' } }));
          break;
        }
      }
      api.addPoints(1, x, y);
      step++;
      api.sparkle(x, y, 6);
      if (step >= STEPS) finishMan();
    }

    // higher levels: the finished snowman gets fancier
    function fancy() {
      const lv = ch.level, u = +man.dataset.u;
      const b2 = sizes[1], y2 = bottomOf(1), b3 = sizes[2], y3 = bottomOf(2);
      if (lv >= 2) for (const side of [-1, 1]) {
        man.append(h('div', { style: { position: 'absolute', left: '50%', bottom: y2 + b2 * 0.55 + 'px', width: u * 0.75 + 'px', height: Math.max(4, u * 0.05) + 'px', marginLeft: (side < 0 ? -b2 / 2 - u * 0.62 : b2 / 2 - u * 0.13) + 'px', background: '#6b4423', borderRadius: '4px', transform: `rotate(${side * -22}deg)`, animation: 'pop .35s' } }));
        if (lv >= 3) {
          const m = h('div', { style: { position: 'absolute', left: '50%', bottom: y2 + b2 * 0.55 + u * 0.18 + 'px', marginLeft: (side < 0 ? -b2 / 2 - u * 0.8 : b2 / 2 + u * 0.4) + 'px', animation: 'pop .35s' } }, drawnImg('mitten', u * 0.36));
          man.append(m);
        }
      }
      if (lv >= 4) man.append(h('div', { style: { position: 'absolute', left: '50%', bottom: y3 + b3 * 1.25 + 'px', marginLeft: b3 * 0.05 + 'px', animation: 'pop .5s' } }, drawnImg('bird', u * 0.34)));
      if (lv >= 5) for (let i = 0; i < 7; i++) {
        const a = Math.PI * (0.15 + i * 0.7 / 6), c = ['#ff4d5e', '#ffc94a', '#2fd27a', '#5ab0ff'][i % 4];
        man.append(h('div', { style: { position: 'absolute', left: '50%', bottom: y2 + b2 * (0.5 + Math.sin(a) * 0.12) + 'px', marginLeft: -Math.cos(a) * b2 * 0.48 - 5 + 'px', width: '10px', height: '12px', borderRadius: '50%', background: c, boxShadow: `0 0 8px 2px ${c}` } }));
      }
    }

    function finishMan() {
      built++;
      fancy();
      api.goalStep();
      api.sfx.bonus();
      const r = man.getBoundingClientRect(), s = api.stage.getBoundingClientRect();
      const cx = r.left - s.left + r.width / 2, cy = r.top - s.top + r.height * 0.3;
      api.addPoints(10 * ch.level, cx, cy, '#ffd84d');
      // all three balls perfect: a golden snowman bonus
      if (perfects === 3) { api.addPoints(15 * ch.level, cx, cy - 50, '#ffd84d'); api.sparkle(cx, cy, 20, ['#ffd84d', '#fff']); }
      const done = man;
      lockUntil = api.time + 0.9;
      // shrink into the little crowd at the back
      const slot = ((built - 1) % 8);
      const tx = (slot - 3.5) * (api.W / 9);
      requestAnimationFrame(() => { done.style.transform = `translateX(calc(-50% + ${tx}px)) translateY(-${api.H * 0.18}px) scale(.35)`; });
      api.after(900, () => {
        // keep at most one row of small snowmen
        api.stage.querySelectorAll('[data-slot="' + slot + '"]').forEach(n => n.remove());
        done.dataset.slot = slot;
        done.style.zIndex = 0;
        newMan();
      });
    }

    newMan();
    api.hint({ x: api.W / 2, y: api.H * 0.72 });

    // a real finger going down (not a replayed tap in watch mode): it may be held
    const onDown = () => { realDownAt = performance.now(); };
    const onUp = () => release();
    addEventListener('pointerdown', onDown, true);
    // every way a finger or button can come up ends the roll (some browsers drop one of them)
    const UPS = ['pointerup', 'pointercancel', 'touchend', 'touchcancel', 'mouseup', 'blur'];
    UPS.forEach(t => addEventListener(t, onUp, true));
    api.onEnd(() => {
      removeEventListener('pointerdown', onDown, true);
      UPS.forEach(t => removeEventListener(t, onUp, true));
    });

    api.onTap((x, y) => {
      if (famBall && Math.hypot(x - famBall.x, y - famBall.y) <= famBall.r) { takeFamBall(); return true; }
      if (api.time < lockUntil || !man || step >= STEPS || roll) { api.ripple(x, y); return true; }
      if (step < 3) { startRoll(performance.now() - realDownAt < 120); return true; }
      lockUntil = api.time + 0.18;
      addPiece(x, y);
      if (step === STEPS - 1 || step % 2 === 0) helperHop();
      return true;
    });

    // a relative's turn (or cheer): a little snowball with their face rolls in
    // beside the snowman. It never builds by itself: the player taps it, and
    // then it rolls into place as the next ball, just right (or, once the
    // balls are stacked, it's a bonus). One at a time; it melts after a while.
    let famBall = null;
    function relativeHelps(m) {
      if (!man || famBall) return;
      const s = Math.max(56, unit() * 0.5);
      const x = api.W * 0.2, y = api.H * 0.84;
      const inner = h('div', { style: {
        width: s + 'px', height: s + 'px', borderRadius: '50%', display: 'grid', placeItems: 'center',
        background: 'radial-gradient(circle at 35% 30%, #fff 0 45%, #d6e4f5 100%)', boxShadow: 'inset -4px -6px 10px rgba(80,120,170,.25), 0 3px 6px rgba(0,0,0,.2)',
      } }, api.family.avatar(m, s * 0.72));
      const el = h('div', { style: { position: 'absolute', left: x - s / 2 + 'px', top: y - s / 2 + 'px', zIndex: 3, pointerEvents: 'none' } }, inner);
      api.stage.append(el);
      inner.animate([{ transform: `translateX(${-x - s}px) rotate(-360deg)` }, { transform: 'translateX(0) rotate(0)' }], { duration: 900, easing: 'cubic-bezier(.2,.9,.3,1)' });
      api.after(1000, () => inner.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-8px)' }, { transform: 'translateY(0)' }], { duration: 900, iterations: Infinity, easing: 'ease-in-out' }));
      famBall = { el, m, x, y, r: s * 0.75 };
      api.sfx.whoosh();
      api.after(8000, () => { if (famBall?.el === el) { famBall = null; el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500 }).onfinish = () => el.remove(); } });
    }
    function takeFamBall() {
      const { el, m, x, y } = famBall;
      famBall = null;
      el.remove();
      if (helper && helper.dataset.id !== m.id) {
        helper.replaceChildren(api.family.avatar(m, Math.max(48, unit() * 0.55)));
        helper.dataset.id = m.id;
      }
      helperHop();
      api.sfx.giggle();
      api.sparkle(x, y, 10, ['#ffffff', '#ffd84d', m.color]);
      if (step < 3 && !roll && api.time >= lockUntil) { startRoll(false, ideals[step]); return; }
      api.addPoints(3 * ch.level, x, y, '#ffd84d');
    }
    api.family?.onTurn(relativeHelps);
    api.family?.onCheer(relativeHelps);
    // a relative playing along: a snowball puff where they patted the snow
    api.family?.onTap((m, x, y) => api.sparkle(x, y, 8, ['#ffffff', '#dce9f7', m.color]));

    // for the play-test bot: hold just long enough for the ball to reach its outline, tap the decorations
    api.bot = () => {
      if (!man || roll || api.time < lockUntil || step >= STEPS) return null;
      if (step < 3) {
        const ideal = ideals[step];
        return { x: api.W / 2, y: api.H * 0.72, hold: Math.round(ideal * 0.65 / growRate(ideal) * 1000), wait: 300 };
      }
      return { x: api.W / 2, y: api.H * 0.6, wait: 260 };
    };

    api.loop(dt => {
      if (!roll) return;
      roll.t += dt;
      if (roll.hold) {
        roll.cur += growRate(roll.ideal) * dt;
        if (roll.cur >= roll.max) { roll.cur = roll.max; roll.hold = false; stack(); return; } // too big: it stacks anyway
      }
      roll.spin += dt * 420;
      roll.tick += dt;
      if (roll.tick > 0.28) { roll.tick = 0; api.sfx.tick(); }
      drawRoll();
    });
  },
};
