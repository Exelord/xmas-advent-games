// Day 7: Cookie Decorator, "copy the card". A relative orders a cookie: the
// card (top left) shows which toppings go where. Pick a topping at the bottom
// and tap the cookie to stamp it. The right topping near the spot the card
// shows is "spot on" (a bonus and a combo); a cookie whose card is fully copied
// is served with a big bonus.
// Toddler: before the goal any stamp counts (a tap anywhere stamps the
// cookie), faint guides show the spots, and a cookie is served after 5 stamps.
// Rising challenge (after the present is open):
//   ★2 no more guides on the cookie, and a timer ring around the card: serve
//      before it runs out for extra points
//   ★3 four toppings per card
//   ★4 the card is turned upside down (copy it the right way up: the cookie
//      faces show which way is up)
//   ★5 five toppings, the card turned any way
// A wrong topping or a stamp far from every spot ends the combo; a cookie is
// served anyway after a few extra stamps.
// Relatives order the cookies (their face is on the card). On their turn their
// face hovers over a spot the card needs; the player's next stamp lands there
// with the right topping. Relatives never stamp by themselves.
import { h, randInt, rand, pick } from '../fx.js';
import * as sc from '../scenes.js';
import { artFor, artHTML, artURL } from '../art.js';
import { challenge } from '../challenge.js';

const TOPPINGS = ['❤️', '⭐', '🍬'];
const CARD = 112; // card cookie size in px

export default {
  title: 'Cookie Decorator',
  icon: '🍪',
  stars: [15, 40, 70],
  goal: { n: 5, icon: '🍪' },
  music: 'godrest',
  background: 'linear-gradient(180deg, #5b3a29, #3d2519)',
  setup(api) {
    api.stage.style.background = 'repeating-conic-gradient(#b8323f 0 25%, #f3e6d3 0 50%) 0 0 / 64px 64px';
    sc.layerShade(api.stage);
    const ch = challenge(api, { per: 8 });
    let selected = 0;
    let stamps = [];
    let spots = [];        // { u, v, t, done, ghost } in cookie units (radius 1)
    let busy = false;
    let turn = 0;          // card rotation (radians)
    let clock = 0, limit = 0;

    // the order card (top right, clear of the family faces top left): who ordered it, and a little cookie showing where the toppings go
    const ring = h('div', { style: { position: 'absolute', inset: '-7px', borderRadius: '50%', pointerEvents: 'none' } });
    const mini = h('div', { style: { position: 'relative', width: CARD + 'px', height: CARD + 'px', borderRadius: '50%' } });
    const miniWrap = h('div', { style: { position: 'relative', width: CARD + 'px', height: CARD + 'px' } }, ring, mini);
    const who = h('div', { style: { width: '46px', height: '46px', alignSelf: 'flex-start' } });
    const card = h('div', { style: {
      position: 'absolute', right: '10px', top: '40px', padding: '8px', borderRadius: '22px', background: '#fffaf0',
      boxShadow: '0 6px 0 rgba(0,0,0,.25)', display: 'flex', alignItems: 'center', gap: '4px', pointerEvents: 'none', zIndex: 6,
    } }, who, miniWrap);
    api.stage.append(card);

    const cookie = api.sprite({
      html: `<div style="position:relative;width:100%;height:100%;border-radius:50%;background:radial-gradient(circle at 40% 35%, #f0c27b, #d4943f 70%, #a8692a);box-shadow:inset 0 -10px 20px rgba(0,0,0,.25), 0 10px 20px rgba(0,0,0,.35)"><img src="${artURL('faceHappy')}" alt="" draggable="false" style="position:absolute;left:30%;top:30%;width:40%;height:40%;opacity:.8"></div>`,
      size: 260, z: 2, tap: (c, x, y) => stamp(x, y),
    });

    const buttons = TOPPINGS.map((t, i) => {
      const b = api.sprite({ html: `<div style="width:100%;height:100%;border-radius:50%;display:grid;place-items:center;background:#fff;box-shadow:inset 0 -6px 0 rgba(0,0,0,.12)">${t}</div>`, size: 84, z: 5, tap: () => choose(i) });
      b.el.firstChild.innerHTML = artHTML(artFor(t), 60);
      b.el.firstChild.firstChild.style.cssText = 'width:66%;height:66%;display:block';
      return b;
    });

    function layout() {
      const size = Math.min(api.W * 0.8, api.H * 0.48);
      cookie.size = size; cookie.r = size / 2;
      cookie.el.style.width = cookie.el.style.height = size + 'px';
      cookie.x = api.W / 2; cookie.y = api.H * 0.53;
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

    const R = () => cookie.r;               // cookie radius on screen
    const spotXY = s => ({ x: cookie.x + s.u * R() * 0.9, y: cookie.y + s.v * R() * 0.9 });
    const guides = () => !api.goalDone || ch.level <= 1;
    const timed = () => api.goalDone && ch.level >= 2;

    // each cookie is ordered by a relative: their face is on the card and they cheer when it's served
    let orderBy = null;
    let guide = null; // a relative's face waiting over a spot (their turn)
    function dropGuide() { guide?.helper.remove(); guide = null; }
    function newCard() {
      orderBy = api.family?.next() || null;
      who.replaceChildren(orderBy ? api.family.avatar(orderBy, 46) : '');
      const n = !api.goalDone ? randInt(2, 3) : ch.pick([3, 3, 4, 4, 5]);
      spots.forEach(s => s.ghost?.remove());
      spots = [];
      dropGuide();
      let tries = 0;
      while (spots.length < n && tries++ < 400) {
        const a = rand(0, Math.PI * 2), d = rand(0.25, 0.72);
        const u = Math.cos(a) * d, v = Math.sin(a) * d;
        // keep clear of each other and of the cookie's face
        if (Math.hypot(u, v + 0.05) < 0.3 || spots.some(s => Math.hypot(s.u - u, s.v - v) < 0.48)) continue;
        spots.push({ u, v, t: randInt(0, 2), done: false });
      }
      if (api.goalDone && ch.level >= 4) turn = ch.level >= 5 ? pick([Math.PI / 2, Math.PI, -Math.PI / 2]) : Math.PI;
      else turn = 0;
      // the card's little cookie (turned at ★4+, face and all)
      mini.replaceChildren(
        h('img', { src: artURL('roundCookie'), alt: '', draggable: 'false', style: { position: 'absolute', inset: 0, width: '100%', height: '100%' } }),
        ...spots.map(s => h('img', { src: artURL(artFor(TOPPINGS[s.t])), alt: '', draggable: 'false', style: {
          position: 'absolute', width: '30px', height: '30px', left: CARD / 2 + s.u * CARD * 0.34 - 15 + 'px', top: CARD / 2 + s.v * CARD * 0.34 - 15 + 'px',
        } })));
      mini.style.transform = turn ? `rotate(${turn}rad)` : '';
      // faint guides on the big cookie (before ★2)
      if (guides()) for (const s of spots) {
        const p = spotXY(s);
        s.ghost = api.sprite({ emoji: TOPPINGS[s.t], size: Math.max(38, cookie.size * 0.15), x: p.x, y: p.y, z: 3 });
        s.ghost.opacity = 0.32;
      }
      clock = 0;
      limit = 3 + spots.length * ch.pick([9, 1.5, 1.5, 1.6, 1.5]);
      ring.style.display = timed() ? '' : 'none';
      card.animate([{ transform: 'scale(1.2)' }, { transform: 'scale(1)' }], { duration: 300 });
      // start with the first wanted topping picked, so a tap on the cookie is always right
      selected = spots[0].t;
      paintButtons();
      firstSpot = spots[0];
    }
    let firstSpot = null;

    function stamp(x, y, by = null, forced = null) {
      if (busy) return;
      // a relative's face waits over a spot: this stamp goes there, with them
      if (!by && guide) {
        if (!guide.sp.done && spots.includes(guide.sp)) { const p = spotXY(guide.sp); x = p.x; y = p.y; forced = guide.sp.t; by = guide.m; }
        dropGuide();
      }
      // keep stamps on the cookie
      const dx = x - cookie.x, dy = y - cookie.y, d = Math.hypot(dx, dy), max = R() * 0.78;
      if (d > max) { x = cookie.x + dx / d * max; y = cookie.y + dy / d * max; }
      const t = forced ?? selected;
      const s = api.sprite({ emoji: TOPPINGS[t], size: Math.max(40, cookie.size * 0.17), x, y, z: 4 });
      s.rot = (Math.random() - 0.5) * 0.8;
      s.scale = 1.6;
      stamps.push({ s, ox: x - cookie.x, oy: y - cookie.y });
      api.sfx.stamp();
      // spot on? the nearest open spot with this topping, close enough
      let best = null, bd = Infinity;
      for (const sp of spots) {
        if (sp.done || sp.t !== t) continue;
        const p = spotXY(sp), dd = Math.hypot(p.x - x, p.y - y);
        if (dd < bd) { bd = dd; best = sp; }
      }
      const tol = R() * (api.goalDone ? 0.3 : 0.42);
      if (best && bd < tol) {
        best.done = true;
        best.ghost?.remove();
        api.sfx.chime();
        api.sparkle(x, y, 8, ['#ffd84d', '#fff4d6', '#ff9fc0']);
        // a relative's stamp scores for you but doesn't climb levels or build the combo
        if (by) { api.sfx.giggle(); api.addPoints(2, x, y - 34, '#ffd84d'); } else ch.hit(1, x, y - 34);
      } else {
        api.addPoints(1, x, y - 30);
        if (api.goalDone) ch.miss();
      }
      // before the goal the next wanted topping is picked for you
      if (!api.goalDone) { const next = spots.find(sp => !sp.done); if (next) { selected = next.t; paintButtons(); } }
      if (spots.every(sp => sp.done)) serve(true);
      else if (stamps.length >= (api.goalDone ? spots.length + 3 : 5)) serve(false);
    }

    function serve(matched) {
      busy = true;
      api.goalStep();
      if (matched) {
        api.sfx.bonus();
        const fast = timed() && clock < limit;
        ch.hit(2 + (fast ? 2 : 0), cookie.x, cookie.y - R() * 0.5, '#ffd84d');
        if (fast) api.float(cookie.x + 60, cookie.y - R() * 0.5 - 40, '⏱️');
      } else api.sfx.whoosh();
      // the relative who ordered it is delighted
      if (orderBy) { card.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-14px) scale(1.15)' }, { transform: 'translateY(0)' }], { duration: 400 }); api.sfx.giggle(); }
      let t = 0;
      const startX = cookie.x;
      const slide = dt => {
        t += dt;
        const off = t < 0.35 ? -t * 2.86 * api.W : (1 - (t - 0.35) / 0.35) * api.W;
        cookie.x = startX + off;
        stamps.forEach(st => { st.s.x = cookie.x + st.ox; st.s.y = cookie.y + st.oy; });
        if (t >= 0.35 && stamps.length) { stamps.forEach(st => st.s.remove()); stamps = []; cookie.x = api.W / 2; newCard(); cookie.x = startX + off; }
        for (const sp of spots) if (sp.ghost) { const p = spotXY(sp); sp.ghost.x = p.x; sp.ghost.y = p.y; }
        if (t >= 0.7) { cookie.x = api.W / 2; busy = false; for (const sp of spots) if (sp.ghost) { const p = spotXY(sp); sp.ghost.x = p.x; } return true; }
      };
      sliding.push(slide);
    }
    const sliding = [];

    newCard();
    api.hint(spotXY(firstSpot));

    // before the goal a tap anywhere stamps the cookie (toddlers)
    api.onMiss((x, y) => {
      if (api.goalDone || busy) { api.ripple(x, y); api.sfx.tap(); return; }
      cookie.boing();
      stamp(x, y);
    });

    // a relative's turn (or cheer): their face hovers over a spot the card still
    // needs, and the player's next stamp on the cookie lands right there with
    // that topping (their hand guides yours). They never stamp by themselves.
    function relativeStamps(m) {
      if (busy || guide) return;
      const need = spots.find(sp => !sp.done);
      if (!need) return;
      const p = spotXY(need);
      const helper = api.sprite({ size: 54, x: p.x, y: p.y - 44, z: 6 });
      api.family.wear(helper, m, { size: 54 });
      api.sfx.giggle();
      const g = guide = { sp: need, m, helper };
      api.after(7000, () => { if (guide === g) dropGuide(); });
    }
    api.family?.onTurn(relativeStamps);
    api.family?.onCheer(relativeStamps);
    // a relative playing along: a sprinkle of sugar where they stamped
    api.family?.onTap((m, x, y) => api.sparkle(x, y, 8, [m.color, '#fff4d6', '#ff9fc0']));

    // the skilled bot copies the card: pick the topping, then stamp its spot
    api.bot = () => {
      if (busy) return null;
      const sp = spots.find(s => !s.done);
      if (!sp) return null;
      if (selected !== sp.t) { const b = buttons[sp.t]; return { x: b.x, y: b.y, wait: 250 }; }
      const p = spotXY(sp);
      return { x: p.x + rand(-8, 8), y: p.y + rand(-8, 8), wait: 380 };
    };

    let shownRing = -1;
    api.loop(dt => {
      if (!busy) clock += dt;
      if (timed()) {
        const left = Math.max(0, 1 - clock / limit), k = Math.round(left * 60);
        if (k !== shownRing) {
          shownRing = k;
          const deg = k * 6;
          ring.style.background = `conic-gradient(${k > 15 ? '#3cb371' : '#ff5d73'} ${deg}deg, rgba(0,0,0,.12) ${deg}deg)`;
        }
      }
      for (const st of stamps) st.s.scale += (1 - st.s.scale) * Math.min(1, dt * 12);
      for (const b of buttons) if (buttons.indexOf(b) !== selected) b.scale += (1 - b.scale) * Math.min(1, dt * 10);
      for (let i = sliding.length - 1; i >= 0; i--) if (sliding[i](dt)) sliding.splice(i, 1);
    });
  },
};
