// Day 1: Snow Globe. Tap the globe to shake it; golden stars drift in the
// snow. Tap a star to catch it.
// Rising challenge: once the present is open, stars twinkle smaller, drift
// faster and fade sooner, more crowd the globe, and a star that fades away
// uncaught ends the combo.
import { h, rand } from '../fx.js';
import * as sc from '../scenes.js';
import { challenge } from '../challenge.js';

export default {
  title: 'Snow Globe',
  icon: '🔮',
  stars: [8, 20, 35],
  goal: { n: 8, icon: '⭐' },
  music: 'silent',
  setup(api) {
    sc.sky(api.stage, '#160f2e', '#3a2350');
    sc.bokeh(api.stage, 16);
    sc.hearthGlow(api.stage);
    const ch = challenge(api, { per: 5 });
    const R = () => Math.min(api.W, api.H * 0.86) * 0.44;
    const C = () => ({ x: api.W / 2, y: api.H * 0.46 });

    const globe = h('div', { style: {
      position: 'absolute', borderRadius: '50%',
      background: 'radial-gradient(circle at 35% 30%, rgba(255,255,255,.45), rgba(160,200,255,.18) 40%, rgba(40,80,160,.35) 100%)',
      boxShadow: 'inset 0 0 40px rgba(255,255,255,.35), 0 10px 40px rgba(0,0,0,.4)',
      border: '4px solid rgba(255,255,255,.5)', pointerEvents: 'none',
    } });
    const base = h('div', { style: {
      position: 'absolute', borderRadius: '18px 18px 30px 30px',
      background: 'linear-gradient(180deg, #a0522d, #6b3214)', boxShadow: 'inset 0 -8px 0 rgba(0,0,0,.25)', pointerEvents: 'none',
    } });
    api.stage.append(base, globe);

    const scene = api.sprite({ emoji: '🏡', size: 80, z: 2 });
    const tree = api.sprite({ emoji: '🎄', size: 70, z: 2 });

    function layout() {
      const r = R(), c = C();
      Object.assign(globe.style, { left: c.x - r + 'px', top: c.y - r + 'px', width: r * 2 + 'px', height: r * 2 + 'px' });
      Object.assign(base.style, { left: c.x - r * 0.75 + 'px', top: c.y + r * 0.82 + 'px', width: r * 1.5 + 'px', height: r * 0.38 + 'px' });
      scene.size = tree.size = Math.max(50, r * 0.42);
      scene.el.style.fontSize = tree.el.style.fontSize = scene.size + 'px';
      scene.x = c.x - r * 0.18; scene.y = c.y + r * 0.55;
      tree.x = c.x + r * 0.32; tree.y = c.y + r * 0.55;
    }
    layout();
    addEventListener('resize', layout);
    api.onEnd(() => removeEventListener('resize', layout));

    function inside(x, y, pad = 0) {
      const c = C();
      return Math.hypot(x - c.x, y - c.y) < R() - pad;
    }
    function randomInside(pad) {
      const c = C(), r = R() - pad;
      const a = rand(0, Math.PI * 2), d = Math.sqrt(Math.random()) * r;
      return { x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d * 0.8 - r * 0.1 };
    }

    // snow
    const flakes = [];
    for (let i = 0; i < 46; i++) {
      const p = randomInside(12);
      const f = api.sprite({ emoji: '•', size: rand(10, 22), x: p.x, y: p.y, z: 3 });
      f.el.style.color = '#fff';
      f.data.vx = 0; f.data.vy = rand(10, 30);
      flakes.push(f);
    }

    const stars = [];
    function spawnStar() {
      if (stars.length >= ch.pick([5, 5, 6, 6, 7])) return;
      const p = randomInside(50);
      const size = ch.pick([66, 60, 54, 50, 46]);
      const s = api.sprite({ emoji: '⭐', size, x: p.x, y: p.y, z: 5, tap: catchStar });
      s.scale = 0;
      s.data = { age: 0, life: rand(4.5, 6) / ch.speed, vy: rand(8, 18) * ch.speed, wob: rand(0, 6), drift: 20 * ch.speed * ch.speed };
      stars.push(s);
      return s;
    }
    function catchStar(s) {
      stars.splice(stars.indexOf(s), 1);
      api.sfx.chime();
      ch.hit(1, s.x, s.y);
      api.goalStep();
      s.remove();
    }

    let shake = 0;
    api.onMiss((x, y) => {
      api.ripple(x, y);
      api.sfx.whoosh();
      shake = 0.45;
      for (const f of flakes) { f.data.vx = rand(-160, 160); f.data.vy = rand(-220, -60); }
      spawnStar();
      if (Math.random() < 0.5) spawnStar();
    });

    // a cheer from a relative drops a big star carrying their face into the globe
    api.family?.onCheer(m => {
      const p = randomInside(60);
      const s = api.sprite({ emoji: '🌟', size: 86, x: p.x, y: p.y, z: 6, tap: gift => {
        stars.splice(stars.indexOf(gift), 1);
        api.sfx.bonus();
        ch.hit(3, gift.x, gift.y, '#ffd84d');
        api.goalStep();
        gift.remove();
      } });
      const face = api.family.avatar(m, 40);
      Object.assign(face.style, { position: 'absolute', left: '23px', top: '26px' });
      s.el.append(face);
      s.scale = 0;
      s.data = { age: 0, life: 7, vy: 10, wob: 0, drift: 20 };
      stars.push(s);
    });

    // first star is there from the start, with the hand pointing at it
    const first = spawnStar();
    first.scale = 1;
    first.data.life = 99;
    api.hint(first);

    // more stars wait in the globe at higher levels, even without shaking
    api.every(() => 2600 / ch.speed, () => { if (stars.length < ch.pick([2, 2, 3, 3, 4])) spawnStar(); }, 1500);

    api.loop(dt => {
      const c = C(), r = R();
      if (shake > 0) {
        shake -= dt;
        const k = Math.max(0, shake) * 30;
        globe.style.transform = `translate(${Math.sin(shake * 60) * k}px, 0) rotate(${Math.sin(shake * 50) * k * 0.15}deg)`;
      } else globe.style.transform = '';
      for (const f of flakes) {
        f.data.vy += 120 * dt; // gravity back to falling
        f.data.vy = Math.min(f.data.vy, 30);
        f.data.vx *= 0.96;
        f.x += f.data.vx * dt; f.y += f.data.vy * dt;
        if (!inside(f.x, f.y, 10)) {
          if (f.y > c.y) { const p = randomInside(14); f.x = p.x; f.y = c.y - r * 0.7 + rand(0, 20); }
          else { const a = Math.atan2(f.y - c.y, f.x - c.x); f.x = c.x + Math.cos(a) * (r - 14); f.y = c.y + Math.sin(a) * (r - 14); f.data.vx *= -0.5; f.data.vy = Math.abs(f.data.vy) * 0.3; }
        }
      }
      for (let i = stars.length - 1; i >= 0; i--) {
        const s = stars[i];
        s.data.age += dt;
        s.scale = Math.min(1, s.scale + dt * 3);
        s.y += s.data.vy * dt;
        s.x += Math.sin(s.data.age * 2 + s.data.wob) * (s.data.drift || 20) * dt;
        s.rot = Math.sin(s.data.age * 3) * 0.3;
        const fade = s.data.life - s.data.age;
        s.opacity = fade < 1 ? Math.max(0, fade) : 1;
        if (fade <= 0 || !inside(s.x, s.y, 30)) { stars.splice(i, 1); s.remove(); ch.miss(); }
      }
    });
  },
};
