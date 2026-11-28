// Day 5: Feed the Reindeer. Carrots pop up in the snow; tap one and the
// reindeer trots over to munch it. Golden apples are worth 5.
import { rand } from '../fx.js';
import * as sc from '../scenes.js';
import { artHTML } from '../art.js';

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

    const deer = api.sprite({ html: `<span style="display:inline-block;transition:transform .2s;line-height:0">${artHTML('reindeer', 104)}</span>`, size: 96, x: api.W / 2, y: api.H * 0.62, z: 5, tap: tapDeer });
    const face = deer.el.firstChild;
    const target = { x: deer.x, y: deer.y };
    let munching = 0;
    let fed = 0;

    function tapDeer() {
      api.sfx.burp();
      api.float(deer.x, deer.y - 50, '💨');
      deer.scale = 1.2;
    }

    const food = [];
    let made = 0;
    function spawn(first = false, member = null) {
      if (food.length >= (member ? 6 : 4)) return;
      const gold = !!member || (!first && Math.random() < 0.09);
      let x, y, tries = 0;
      do {
        x = rand(60, api.W - 60);
        y = rand(api.H * 0.45, api.H - 60);
        tries++;
      } while (tries < 20 && (Math.hypot(x - deer.x, y - deer.y) < 130 || food.some(f => Math.hypot(f.x - x, f.y - y) < 110)));
      const f = api.sprite({ emoji: gold ? '🍎' : '🥕', size: gold ? 66 : 70, x, y, z: 3, tap: eat });
      f.scale = 0;
      f.data = { gold, age: 0, life: first ? 99 : member ? 8 : rand(4, 5.5) };
      if (gold) f.el.style.filter = 'drop-shadow(0 0 12px #ffd84d) sepia(.4) saturate(2)';
      // relatives hand out treats: their face peeks next to every third carrot, and their golden apple
      if (member || (!first && ++made % 3 === 0)) api.family?.wear(f, member || undefined, { size: 40, dx: 30, dy: 26 });
      food.push(f);
      return f;
    }

    function eat(f) {
      food.splice(food.indexOf(f), 1);
      f.tap = null;
      target.x = f.x; target.y = f.y;
      if (f.data.gold) { api.sfx.bonus(); api.addPoints(5, f.x, f.y, '#ffd84d'); }
      else { api.sfx.chime(); api.addPoints(1, f.x, f.y); }
      api.goalStep();
      f.data.eaten = true;
      f.data.fly = 0;
      eaten.push(f);
    }

    const eaten = [];

    const first = spawn(true);
    first.scale = 1;
    api.hint(first);

    api.every(() => 1150 - api.progress * 500, () => spawn(), 400);

    // a relative's turn (or cheer): they toss a golden apple into the snow, with their face on it
    api.family?.onTurn(m => { const f = spawn(false, m); if (f) api.sfx.whoosh(); });
    api.family?.onCheer(m => spawn(false, m));
    // a relative playing along: a carrot pops up for a moment where they tapped
    api.family?.onTap((m, x, y) => api.float(x, y, '🥕', m.color));

    api.loop(dt => {
      // deer walks toward the last carrot
      const dx = target.x - deer.x, dy = target.y - deer.y;
      const d = Math.hypot(dx, dy);
      if (d > 4) {
        const sp = Math.min(d, 420 * dt);
        deer.x += (dx / d) * sp; deer.y += (dy / d) * sp;
        deer.rot = Math.sin(api.time * 18) * 0.08;
        face.style.transform = dx > 0 ? 'scaleX(-1)' : 'scaleX(1)';
      } else deer.rot = 0;
      deer.scale += (1 - deer.scale) * Math.min(1, dt * 8);

      for (let i = eaten.length - 1; i >= 0; i--) {
        const f = eaten[i];
        f.data.fly += dt * 2.2;
        f.x += (deer.x - f.x) * Math.min(1, dt * 6);
        f.y += (deer.y - 10 - f.y) * Math.min(1, dt * 6);
        f.scale = Math.max(0, 1 - f.data.fly);
        if (f.data.fly >= 1) {
          eaten.splice(i, 1);
          f.remove();
          api.sfx.munch();
          deer.scale = 1.15;
          fed++;
          if (fed % 7 === 0) api.after(400, () => { api.sfx.burp(); api.float(deer.x, deer.y - 50, '💨'); });
        }
      }
      for (let i = food.length - 1; i >= 0; i--) {
        const f = food[i];
        f.data.age += dt;
        f.scale = Math.min(1, f.scale + dt * 4);
        f.rot = Math.sin(f.data.age * 4) * 0.1;
        const left = f.data.life - f.data.age;
        if (left < 0.6) f.scale = Math.max(0, left / 0.6);
        if (left <= 0) { food.splice(i, 1); f.remove(); }
      }
      if (munching > 0) munching -= dt;
    });
  },
};
