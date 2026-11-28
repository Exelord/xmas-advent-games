// Day 3: Light the Tree. Tap dark bulbs to light them. A fully lit tree gives
// a bonus, then bulbs start flickering off again.
import { h, pick, shuffle } from '../fx.js';
import * as sc from '../scenes.js';
import { artURL } from '../art.js';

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
        const b = api.sprite({ html: `<div class="bulb"><img class="bulb-face" src="${artURL('faceSleepy')}" alt="" draggable="false"></div>`, size: 54, z: 4, tap: tapBulb });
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
      const f = d.firstChild, want = b.data.on ? 'faceHappy' : 'faceSleepy';
      if (f && f.dataset.k !== want) { f.dataset.k = want; f.src = artURL(want); f.style.opacity = b.data.on ? 1 : 0.55; }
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
      if (b.data.gift) {
        // a bulb a relative was holding for you: their face glows in it
        b.data.gift = false;
        b.el.classList.remove('pulse');
        api.sfx.bonus();
        api.addPoints(3, b.x, b.y, '#ffd84d');
      } else api.addPoints(1, b.x, b.y);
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

    // the whole family decorates: relatives' faces hang on the tree as little ornaments
    const faceSpots = [[0.38, 0.4], [0.62, 0.55], [0.32, 0.72], [0.7, 0.78], [0.5, 0.3]];
    const ornaments = faceSpots.map(([u, v], i) => {
      const o = api.sprite({ size: 40, z: 3 });
      o.data = { u, v };
      if (!api.family?.wear(o, undefined, { size: 38 })) o.remove();
      o.opacity = 0.9;
      return o;
    }).filter(o => o.alive);
    function placeOrnaments() {
      const g = geom();
      for (const o of ornaments) { o.x = g.left + o.data.u * g.tw; o.y = g.top + o.data.v * g.th; }
    }
    placeOrnaments();
    addEventListener('resize', placeOrnaments);
    api.onEnd(() => removeEventListener('resize', placeOrnaments));

    // a relative's turn: they hold their face up to a dark bulb; tap it for 3 points
    function giftBulb(m) {
      const dark = bulbs.filter(b => !b.data.on && !b.data.gift);
      const b = dark.length ? pick(dark) : pick(bulbs);
      if (b.data.on) { b.data.on = false; paint(b); }
      b.data.gift = true;
      api.family.wear(b, m, { size: b.size * 0.8 });
      b.el.classList.add('pulse');
      b.scale = 1.4;
    }
    api.family?.onTurn(giftBulb);
    api.family?.onCheer(m => { giftBulb(m); star.el.style.filter = 'drop-shadow(0 0 20px #ffd84d)'; api.after(900, () => { if (!full) star.el.style.filter = ''; }); });
    // a relative playing along: the bulb nearest their tap twinkles in their colour
    api.family?.onTap((m, x, y) => {
      let best = null, bd = 1e9;
      for (const b of bulbs) { const d = Math.hypot(b.x - x, b.y - y); if (d < bd) { bd = d; best = b; } }
      if (best) { api.sparkle(best.x, best.y, 6, [m.color, '#fff']); best.scale = 1.2; }
    });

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
        for (let i = 0; i < n; i++) { on[i].data.on = false; paint(on[i]); on[i].el.querySelector('.worn-face')?.remove(); }
        if (n) api.sfx.tick();
        nextOff = Math.max(0.45, 1.6 - rounds * 0.18 - api.progress * 0.5);
      }
    });
  },
};
