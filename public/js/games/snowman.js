// Day 4: Build a Snowman. Every tap adds a piece. A finished snowman is worth
// 10 points and waddles off to make room for the next one.
import { h, pick } from '../fx.js';
import * as sc from '../scenes.js';
import { artFor, artURL } from '../art.js';

const drawnImg = (name, size) => h('img', { src: artURL(name), alt: '', draggable: 'false', style: { width: size + 'px', height: size + 'px', display: 'block' } });

const HATS = ['🎩', '👒', '🧢', '👑', '🎓'];
const SCARVES = ['#e63946', '#2a9d8f', '#457bf5', '#ff8c42', '#c056e0'];
const STEPS = 6;

export default {
  title: 'Build a Snowman',
  icon: '⛄',
  stars: [20, 60, 120],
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

    let man = null;
    let step = 0;
    let lockUntil = 0;
    let built = 0;

    function unit() { return Math.min(api.H * 0.2, api.W * 0.32); }

    function newMan() {
      const u = unit();
      man = h('div', { style: {
        position: 'absolute', left: '50%', bottom: '12%', width: u * 1.6 + 'px', height: u * 3.4 + 'px',
        transform: 'translateX(-50%)', transition: 'transform .8s ease-in, opacity .8s', pointerEvents: 'none',
      } });
      man.dataset.u = u;
      api.stage.append(man);
      step = 0;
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

    function ball(size, bottom) {
      return h('div', { style: {
        position: 'absolute', left: '50%', bottom: bottom + 'px', width: size + 'px', height: size + 'px', marginLeft: -size / 2 + 'px',
        borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%, #fff 0 40%, #d6e4f5 100%)',
        boxShadow: 'inset -6px -8px 14px rgba(80,120,170,.25), 0 4px 6px rgba(0,0,0,.15)', animation: 'pop .35s cubic-bezier(.2,1.6,.4,1)',
      } });
    }

    function addPiece(x, y) {
      const u = +man.dataset.u;
      const b1 = u * 1.5, b2 = u * 1.12, b3 = u * 0.82;
      const y2 = b1 * 0.8, y3 = y2 + b2 * 0.8;
      switch (step) {
        case 0: man.append(ball(b1, 0)); api.sfx.thud(); break;
        case 1: man.append(ball(b2, y2)); api.sfx.thud();
          // buttons
          for (let i = 0; i < 3; i++) man.append(h('div', { style: { position: 'absolute', left: '50%', bottom: y2 + b2 * (0.25 + i * 0.2) + 'px', width: u * 0.1 + 'px', height: u * 0.1 + 'px', marginLeft: -u * 0.05 + 'px', borderRadius: '50%', background: '#222' } }));
          break;
        case 2: man.append(ball(b3, y3)); api.sfx.thud(); break;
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
      step++;
      api.sparkle(x, y, 6);
      if (step >= STEPS) finishMan();
    }

    function finishMan() {
      built++;
      api.goalStep();
      api.sfx.bonus();
      const r = man.getBoundingClientRect(), s = api.stage.getBoundingClientRect();
      api.addPoints(10, r.left - s.left + r.width / 2, r.top - s.top + r.height * 0.3, '#ffd84d');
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
    api.hint({ x: api.W / 2, y: api.H * 0.6 });

    api.onTap((x, y) => {
      if (api.time < lockUntil || !man || step >= STEPS) { api.ripple(x, y); return true; }
      lockUntil = api.time + 0.18;
      addPiece(x, y);
      if (step === STEPS - 1 || step % 2 === 0) helperHop();
      return true;
    });

    // a relative's turn: they add the next piece for you, and the helper beside the snowman becomes them
    function relativeAddsPiece(m) {
      if (!man || step >= STEPS || api.time < lockUntil) return;
      if (helper && helper.dataset.id !== m.id) {
        helper.replaceChildren(api.family.avatar(m, Math.max(48, unit() * 0.55)));
        helper.dataset.id = m.id;
      }
      helperHop();
      const r = man.getBoundingClientRect(), s = api.stage.getBoundingClientRect();
      lockUntil = api.time + 0.3;
      addPiece(r.left - s.left + r.width / 2, r.bottom - s.top - r.height * (0.15 + step * 0.12));
      api.sfx.giggle();
    }
    api.family?.onTurn(relativeAddsPiece);
    api.family?.onCheer(relativeAddsPiece);
    // a relative playing along: a snowball puff where they patted the snow
    api.family?.onTap((m, x, y) => api.sparkle(x, y, 8, ['#ffffff', '#dce9f7', m.color]));
  },
};
