// Day 2: Bauble Pop. Baubles float up; tap to pop. Gold ones are worth 5.
import { rand, pick } from '../fx.js';
import * as sc from '../scenes.js';
import { artURL } from '../art.js';

const COLORS = ['#e63946', '#2a9d8f', '#457bf5', '#c056e0', '#ff8c42', '#3cc46b'];

export function baubleHTML(color, size) {
  return `<div style="position:relative;width:${size}px;height:${size}px">
    <div style="position:absolute;left:50%;top:0;width:${size * 0.24}px;height:${size * 0.16}px;transform:translateX(-50%);background:linear-gradient(90deg,#b8860b,#ffe08a,#b8860b);border-radius:4px"></div>
    <div style="position:absolute;left:0;top:${size * 0.12}px;width:${size}px;height:${size * 0.88}px;border-radius:50%;
      background:radial-gradient(circle at 32% 30%, rgba(255,255,255,.95) 0 8%, ${color} 30%, color-mix(in srgb, ${color} 60%, #000) 100%);
      box-shadow:inset 0 -6px 12px rgba(0,0,0,.25)"></div>
    <div style="position:absolute;left:12%;right:12%;top:52%;height:${size * 0.08}px;border-radius:4px;background:rgba(255,255,255,.35)"></div>
    <img src="${artURL('faceHappy')}" alt="" draggable="false" style="position:absolute;left:22%;top:34%;width:56%;height:56%">
  </div>`;
}

export default {
  title: 'Bauble Pop',
  icon: '🎈',
  stars: [15, 40, 70],
  goal: { n: 15, icon: '🎈' },
  music: 'deck',
  setup(api) {
    sc.sky(api.stage, '#08263a', '#0f3d4f');
    sc.bokeh(api.stage, 22);
    sc.garland(api.stage);
    const live = [];

    let made = 0;
    function spawn(first = false, member = null) {
      const gold = !!member || (!first && Math.random() < 0.08);
      const size = member ? 118 : gold ? 84 : rand(80, 104);
      const color = gold ? '#ffc400' : pick(COLORS);
      const s = api.sprite({ html: baubleHTML(color, size), size, x: rand(size, api.W - size), y: api.H + size, tap: pop, z: member ? 3 : 2 });
      s.data = { gold, vy: rand(55, 80) * (1 + api.progress * 0.9) * (member ? 0.6 : 1), sway: rand(0, 6), amp: rand(15, 40), baseX: s.x, t: 0 };
      if (gold) s.el.style.filter = 'drop-shadow(0 0 14px #ffd84d)';
      // a relative's face shines inside every third bauble (and in their own gift bauble)
      if (member || (!first && ++made % 3 === 0)) api.family?.wear(s, member || undefined, { size: size * 0.5, dy: size * 0.06 });
      live.push(s);
      return s;
    }

    function pop(s) {
      live.splice(live.indexOf(s), 1);
      api.sfx.pop();
      if (s.data.member) api.sfx.giggle();
      if (s.data.gold) { api.sfx.bonus(); api.addPoints(5, s.x, s.y, '#ffd84d'); }
      else { api.sfx.chime(); api.addPoints(1, s.x, s.y); }
      api.goalStep();
      s.remove();
    }

    const first = spawn(true);
    first.y = api.H * 0.6;
    first.data.vy = 0; // waits for the first tap
    first.data.waiting = true;
    api.hint(first);

    api.every(() => 950 - api.progress * 450, () => spawn(), 600);

    // a relative's turn (or cheer): a big golden bauble with their face floats up slowly
    api.family?.onTurn(m => spawn(false, m));
    api.family?.onCheer(m => spawn(false, m));
    // a relative playing along pops their own bauble: a little burst in their colour
    api.family?.onTap((m, x, y) => api.sparkle(x, y, 8, [m.color, '#fff', '#ffd84d']));

    api.loop(dt => {
      for (let i = live.length - 1; i >= 0; i--) {
        const s = live[i];
        s.data.t += dt;
        if (s.data.waiting && api.time > 3) { s.data.waiting = false; s.data.vy = 60; }
        s.y -= s.data.vy * dt;
        s.x = s.data.baseX + Math.sin(s.data.t * 1.5 + s.data.sway) * s.data.amp;
        s.rot = Math.sin(s.data.t * 1.5 + s.data.sway) * 0.15;
        if (s.y < -s.size) { live.splice(i, 1); s.remove(); }
      }
    });
  },
};
