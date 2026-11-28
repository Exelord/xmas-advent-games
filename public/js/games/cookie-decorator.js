// Day 7: Cookie Decorator. Pick a topping at the bottom and tap the cookie to
// stamp it. Every stamp scores; matching the picture card earns a bonus.
import { h, randInt, shuffle } from '../fx.js';
import * as sc from '../scenes.js';
import { artFor, artHTML, artURL } from '../art.js';

const TOPPINGS = ['❤️', '⭐', '🍬'];

export default {
  title: 'Cookie Decorator',
  icon: '🍪',
  stars: [15, 40, 70],
  goal: { n: 3, icon: '🍪' },
  music: 'godrest',
  background: 'linear-gradient(180deg, #5b3a29, #3d2519)',
  setup(api) {
    api.stage.style.background = 'repeating-conic-gradient(#b8323f 0 25%, #f3e6d3 0 50%) 0 0 / 64px 64px';
    sc.layerShade(api.stage);
    let selected = 0;
    let stamps = [];
    let want = null;
    let busy = false;

    const card = h('div', { style: {
      position: 'absolute', left: '12px', top: '12px', padding: '10px 14px', borderRadius: '20px', background: '#fffaf0',
      boxShadow: '0 6px 0 rgba(0,0,0,.25)', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '34px', pointerEvents: 'none', zIndex: 6,
    } });
    card.classList.add('emoji');
    api.stage.append(card);

    const cookie = api.sprite({
      html: `<div style="position:relative;width:100%;height:100%;border-radius:50%;background:radial-gradient(circle at 40% 35%, #f0c27b, #d4943f 70%, #a8692a);box-shadow:inset 0 -10px 20px rgba(0,0,0,.25), 0 10px 20px rgba(0,0,0,.35)"><img src="${artURL('faceHappy')}" alt="" draggable="false" style="position:absolute;left:30%;top:30%;width:40%;height:40%;opacity:.8"></div>`,
      size: 260, z: 2, tap: stamp,
    });

    const buttons = TOPPINGS.map((t, i) => {
      const b = api.sprite({ html: `<div style="width:100%;height:100%;border-radius:50%;display:grid;place-items:center;background:#fff;box-shadow:inset 0 -6px 0 rgba(0,0,0,.12)">${t}</div>`, size: 84, z: 5, tap: () => choose(i) });
      b.el.firstChild.innerHTML = artHTML(artFor(t), 60);
      b.el.firstChild.firstChild.style.cssText = 'width:66%;height:66%;display:block';
      return b;
    });

    function layout() {
      const size = Math.min(api.W * 0.8, api.H * 0.55);
      cookie.size = size; cookie.r = size / 2;
      cookie.el.style.width = cookie.el.style.height = size + 'px';
      cookie.x = api.W / 2; cookie.y = api.H * 0.45;
      const bs = Math.min(96, api.W / 4.2);
      buttons.forEach((b, i) => {
        b.size = bs; b.r = bs / 2;
        b.el.style.width = b.el.style.height = bs + 'px';
        b.el.style.fontSize = bs * 0.55 + 'px';
        b.x = api.W / 2 + (i - 1) * (bs + 22);
        b.y = api.H - bs / 2 - 14;
      });
    }
    layout();
    addEventListener('resize', layout);
    api.onEnd(() => removeEventListener('resize', layout));

    function paintButtons() {
      buttons.forEach((b, i) => {
        b.el.firstChild.style.outline = i === selected ? '6px solid #ffc93c' : 'none';
        b.scale = i === selected ? 1.12 : 1;
      });
    }

    function choose(i) {
      selected = i;
      api.sfx.note(i * 2);
      paintButtons();
    }

    // each cookie is ordered by a relative: their face is on the card and they cheer when it's served
    let orderBy = null;
    function newCard() {
      orderBy = api.family?.next() || null;
      const types = shuffle([0, 1, 2]).slice(0, randInt(1, 2));
      want = [0, 0, 0];
      const total = randInt(2, 4);
      for (let i = 0; i < total; i++) want[types[i % types.length]]++;
      card.replaceChildren(orderBy ? api.family.avatar(orderBy, 46) : null, h('img', { src: artURL('roundCookie'), alt: '', draggable: 'false', style: { width: '44px', height: '44px' } }), h('span', { style: { fontSize: '24px', opacity: .6 } }, '='),
        ...want.flatMap((n, t) => Array.from({ length: n }, () => h('img', { src: artURL(artFor(TOPPINGS[t])), alt: '', draggable: 'false', style: { width: '30px', height: '30px', verticalAlign: 'middle' } }))));
      card.animate([{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 300 });
      // start with the first wanted topping picked, so a tap on the cookie is always right
      selected = want.findIndex(n => n > 0);
      paintButtons();
    }

    function stamp(c, x, y, by = null) {
      if (busy) return;
      // keep stamps on the cookie
      const dx = x - c.x, dy = y - c.y, d = Math.hypot(dx, dy), max = c.r * 0.72;
      if (d > max) { x = c.x + dx / d * max; y = c.y + dy / d * max; }
      const s = api.sprite({ emoji: TOPPINGS[selected], size: Math.max(40, c.size * 0.17), x, y, z: 3 });
      s.rot = (Math.random() - 0.5) * 0.8;
      s.scale = 1.6;
      stamps.push({ s, t: selected, ox: x - c.x, oy: y - c.y });
      api.sfx.stamp();
      if (by) { api.sfx.giggle(); api.addPoints(2, x, y - 30, '#ffd84d'); } else api.addPoints(1, x, y - 30);
      const have = [0, 0, 0];
      stamps.forEach(st => have[st.t]++);
      if (have.every((n, i) => n === want[i])) serve(true);
      else if (stamps.length >= 8) serve(false);
    }

    function serve(matched) {
      busy = true;
      api.goalStep();
      if (matched) { api.sfx.bonus(); api.addPoints(5, cookie.x, cookie.y - cookie.r * 0.5, '#ffd84d'); }
      else api.sfx.whoosh();
      // the relative who ordered it is delighted
      if (orderBy) { card.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-14px) scale(1.15)' }, { transform: 'translateY(0)' }], { duration: 400 }); api.sfx.giggle(); }
      let t = 0;
      const startX = cookie.x;
      const slide = dt => {
        t += dt;
        const off = t < 0.35 ? -t * 2.86 * (api.W) : (1 - (t - 0.35) / 0.35) * api.W;
        cookie.x = startX + (t < 0.35 ? off : off);
        stamps.forEach(st => { st.s.x = cookie.x + st.ox; st.s.y = cookie.y + st.oy; });
        if (t >= 0.35 && stamps.length) { stamps.forEach(st => st.s.remove()); stamps = []; newCard(); }
        if (t >= 0.7) { cookie.x = api.W / 2; busy = false; return true; }
      };
      sliding.push(slide);
    }
    const sliding = [];

    newCard();
    api.hint(cookie);

    // a relative's turn (or cheer): they take a turn decorating, adding a topping the card still needs
    function relativeStamps(m) {
      if (busy) return;
      const have = [0, 0, 0];
      stamps.forEach(st => have[st.t]++);
      const need = want.findIndex((n, i) => have[i] < n);
      if (need < 0) return;
      const keep = selected;
      selected = need;
      const a = Math.random() * Math.PI * 2, d = Math.random() * cookie.r * 0.6;
      const x = cookie.x + Math.cos(a) * d, y = cookie.y + Math.sin(a) * d;
      const helper = api.sprite({ size: 54, x, y: y - 40, z: 6 });
      api.family.wear(helper, m, { size: 54 });
      api.after(700, () => helper.remove());
      stamp(cookie, x, y, m);
      // keep the player's own pick, unless the card now wants something else
      if (!busy) selected = want[keep] > stamps.filter(st => st.t === keep).length ? keep : Math.max(0, want.findIndex((n, i) => stamps.filter(st => st.t === i).length < n));
      paintButtons();
    }
    api.family?.onTurn(relativeStamps);
    api.family?.onCheer(relativeStamps);
    // a relative playing along: a sprinkle of sugar where they stamped
    api.family?.onTap((m, x, y) => api.sparkle(x, y, 8, [m.color, '#fff4d6', '#ff9fc0']));

    api.loop(dt => {
      for (const st of stamps) st.s.scale += (1 - st.s.scale) * Math.min(1, dt * 12);
      for (const b of buttons) if (buttons.indexOf(b) !== selected) b.scale += (1 - b.scale) * Math.min(1, dt * 10);
      for (let i = sliding.length - 1; i >= 0; i--) if (sliding[i](dt)) sliding.splice(i, 1);
    });
  },
};
