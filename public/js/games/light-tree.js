// Day 3: Light the Tree. Tap dark bulbs to light them. A fully lit tree gives
// a bonus, then bulbs start flickering off again.
import { h, pick, shuffle } from '../fx.js';
import * as sc from '../scenes.js';

const BULB_COLORS = ['#ff4d4d', '#ffd23f', '#4dd2ff', '#7cff6b', '#ff7ae0', '#ffa94d'];
const ROWS = [[0.3, 2], [0.47, 3], [0.64, 4], [0.82, 5]];

export default {
  title: 'Light the Tree',
  icon: '🎄',
  stars: [14, 45, 90],
  goal: { n: 14, icon: '💡' },
  music: 'noel',
  setup(api) {
    sc.sky(api.stage, '#1a1024', '#3b1f24');
    sc.frostWindow(api.stage, '4%', '8%');
    sc.hearthGlow(api.stage);
    const tree = h('div', { style: {
      position: 'absolute', pointerEvents: 'none',
      background: 'linear-gradient(180deg, #2fbf71, #157a46 70%, #0f5c34)',
      clipPath: 'polygon(50% 0, 62% 24%, 55% 24%, 74% 47%, 66% 47%, 87% 72%, 77% 72%, 100% 96%, 0 96%, 23% 72%, 13% 72%, 34% 47%, 26% 47%, 45% 24%, 38% 24%)',
      filter: 'drop-shadow(0 8px 10px rgba(0,0,0,.4))',
    } });
    const trunk = h('div', { style: { position: 'absolute', background: '#7a4a24', borderRadius: '6px', pointerEvents: 'none' } });
    api.stage.append(trunk, tree);
    const star = api.sprite({ emoji: '⭐', size: 70, z: 3 });

    const bulbs = [];
    let ci = 0;
    for (const [v, n] of ROWS) {
      for (let i = 0; i < n; i++) {
        const u = n === 1 ? 0 : (i / (n - 1) - 0.5) * v * 0.78;
        const color = BULB_COLORS[ci++ % BULB_COLORS.length];
        const b = api.sprite({ html: '<div class="bulb"></div>', size: 54, z: 4, tap: tapBulb });
        b.data = { u, v, color, on: false };
        bulbs.push(b);
      }
    }

    function geom() {
      const th = api.H * 0.84;
      const tw = Math.min(api.W * 0.94, th * 0.82);
      return { th, tw, left: (api.W - tw) / 2, top: api.H * 0.1 };
    }
    function layout() {
      const g = geom();
      Object.assign(tree.style, { left: g.left + 'px', top: g.top + 'px', width: g.tw + 'px', height: g.th + 'px' });
      Object.assign(trunk.style, { left: api.W / 2 - g.tw * 0.07 + 'px', top: g.top + g.th * 0.9 + 'px', width: g.tw * 0.14 + 'px', height: g.th * 0.1 + 'px' });
      star.x = api.W / 2; star.y = g.top + 4;
      const size = Math.max(46, Math.min(64, g.tw * 0.12));
      for (const b of bulbs) {
        b.x = api.W / 2 + b.data.u * g.tw;
        b.y = g.top + b.data.v * g.th;
        b.size = size; b.r = size / 2;
        b.el.style.width = b.el.style.height = size + 'px';
      }
    }
    layout();
    addEventListener('resize', layout);
    api.onEnd(() => removeEventListener('resize', layout));

    function paint(b) {
      const d = b.el.firstChild;
      d.style.background = b.data.on ? `radial-gradient(circle at 35% 30%, #fff 0 10%, ${b.data.color} 45%)` : 'radial-gradient(circle at 35% 30%, #888 0 8%, #3b3b4a 60%)';
      d.style.boxShadow = b.data.on ? `0 0 18px 6px ${b.data.color}` : 'inset 0 -4px 6px rgba(0,0,0,.4)';
    }
    bulbs.forEach(paint);

    let full = false;
    let rounds = 0;
    function tapBulb(b, x, y) {
      if (b.data.on) { api.sparkle(b.x, b.y, 5); api.sfx.tap(); return; }
      b.data.on = true;
      paint(b);
      b.scale = 1.3;
      api.sfx.chime();
      api.addPoints(1, b.x, b.y);
      api.goalStep();
      if (bulbs.every(q => q.data.on)) {
        full = true;
        rounds++;
        api.sfx.bonus();
        api.addPoints(10, star.x, star.y + 40, '#ffd84d');
        star.el.style.filter = 'drop-shadow(0 0 20px #ffd84d)';
        for (const q of bulbs) api.sparkle(q.x, q.y, 6);
        api.after(1200, () => { full = false; star.el.style.filter = ''; });
      }
    }

    api.hint(bulbs[0]);

    // bulbs flicker off once the first full tree is done; faster each round
    let nextOff = 0;
    api.loop(dt => {
      for (const b of bulbs) b.scale += (1 - b.scale) * Math.min(1, dt * 10);
      star.rot = Math.sin(api.time * 2) * 0.12;
      if (rounds === 0 && api.time < 12) return; // first tree: no pressure
      if (full) return;
      nextOff -= dt;
      if (nextOff <= 0) {
        const on = shuffle(bulbs.filter(b => b.data.on));
        const n = Math.min(on.length, 1 + Math.floor(rounds / 2));
        for (let i = 0; i < n; i++) { on[i].data.on = false; paint(on[i]); }
        if (n) api.sfx.tick();
        nextOff = Math.max(0.45, 1.6 - rounds * 0.18 - api.progress * 0.5);
      }
    });
  },
};
