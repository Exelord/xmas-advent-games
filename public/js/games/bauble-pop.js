// Day 2: Bauble Pop, the one classic "tap what floats" day. Baubles float up
// from under the garland; tap to pop them. Gold ones are worth 5.
// Rising challenge (after the present is open): a satin ribbon at the top holds
// the "wished colour". Popping that colour (or gold) builds the combo and
// climbs levels; other colours still pop for a base point but end the combo,
// and a wished bauble that floats away ends it too. The wish changes every few
// pops. Levels: baubles rise faster, get smaller and come more at once; gold
// gets more common, and from level 3 tiny "golden tier" baubles zip up for 10.
import { h, rand, pick } from '../fx.js';
import * as sc from '../scenes.js';
import { artURL } from '../art.js';
import { challenge } from '../challenge.js';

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
  stars: [20, 150, 500],
  goal: { n: 15, icon: '🎈' },
  music: 'deck',
  setup(api) {
    sc.sky(api.stage, '#08263a', '#0f3d4f');
    sc.bokeh(api.stage, 22);
    sc.garland(api.stage);
    const ch = challenge(api, { per: 8 });
    const live = [];

    // the wish ribbon: a red satin ribbon with the wished bauble hanging on it
    let wish = null;
    const wishBall = h('div', { style: { position: 'absolute', left: '50%', top: '0', transform: 'translateX(-50%)' } });
    const ribbon = h('div', { 'aria-hidden': 'true', style: {
      position: 'absolute', left: '50%', top: '40px', width: '150px', height: '58px', marginLeft: '-75px', zIndex: 30, pointerEvents: 'none', display: 'none',
    } },
      h('div', { style: { position: 'absolute', left: 0, right: 0, top: '16px', height: '22px', background: 'linear-gradient(180deg, #ff5a6a, #c81d3a)', borderRadius: '4px', clipPath: 'polygon(0 0, 100% 0, 92% 50%, 100% 100%, 0 100%, 8% 50%)', boxShadow: 'inset 0 -4px 0 rgba(0,0,0,.18)' } }),
      wishBall);
    api.stage.append(ribbon);
    let wishPops = 0, wishAt = 0;
    function newWish() {
      wish = pick(COLORS.filter(c => c !== wish));
      wishPops = 0;
      wishAt = api.time;
      wishBall.innerHTML = baubleHTML(wish, 50);
      ribbon.style.display = '';
      ribbon.animate([{ transform: 'scale(.4) rotate(-12deg)' }, { transform: 'scale(1.15) rotate(4deg)' }, { transform: 'scale(1)' }], { duration: 450, easing: 'ease-out' });
      api.sfx.bell();
    }

    let made = 0;
    function spawn(first = false, member = null) {
      const zip = !member && !first && ch.level >= 3 && Math.random() < 0.06;
      const gold = zip || !!member || (!first && Math.random() < ch.pick([0.08, 0.09, 0.1, 0.11, 0.12]));
      const [lo, hi] = ch.pick([[80, 104], [72, 94], [64, 86], [58, 78], [54, 72]]);
      const size = member ? 118 : zip ? 50 : gold ? Math.max(62, hi - 16) : rand(lo, hi);
      // after the goal the wished colour turns up a little more often, so there is always one to chase
      const color = gold ? '#ffc400' : wish && Math.random() < 0.25 ? wish : pick(COLORS);
      const s = api.sprite({ html: baubleHTML(color, size), size, x: rand(size, api.W - size), y: api.H + size, tap: pop, z: member ? 3 : 2 });
      const speed = api.goalDone ? ch.speed * (1 + api.progress * 0.25) : 1;
      s.data = { gold, zip, color, vy: rand(55, 80) * speed * (member ? 0.6 : zip ? 2.2 : 1), sway: rand(0, 6), amp: rand(15, 40) * (zip ? 0.4 : 1), baseX: s.x, t: 0 };
      if (gold) s.el.style.filter = 'drop-shadow(0 0 14px #ffd84d)';
      // a relative's face shines inside every third bauble (and in their own gift bauble)
      if (member || (!first && !zip && ++made % 3 === 0)) api.family?.wear(s, member || undefined, { size: size * 0.5, dy: size * 0.06 });
      live.push(s);
      return s;
    }
    const wished = s => s.data.gold || !wish || s.data.color === wish;

    function pop(s) {
      live.splice(live.indexOf(s), 1);
      api.sfx.pop();
      if (s.data.member) api.sfx.giggle();
      if (wished(s)) {
        if (s.data.gold) api.sfx.bonus(); else api.sfx.chime();
        ch.hit(s.data.zip ? 10 : s.data.gold ? 5 : 1, s.x, s.y, s.data.gold ? '#ffd84d' : undefined);
        if (wish && !s.data.gold && ++wishPops >= ch.pick([7, 6, 6, 5, 5])) { wishPops = -99; api.after(250, newWish); }
      } else {
        // not the wished colour: still a happy pop and a point, but the combo starts again
        api.sfx.chime();
        api.addPoints(1, s.x, s.y);
        ch.miss();
      }
      api.goalStep();
      s.remove();
    }

    const first = spawn(true);
    first.y = api.H * 0.6;
    first.data.vy = 0; // waits for the first tap
    first.data.waiting = true;
    api.hint(first);

    api.every(() => ch.pick([950, 800, 680, 580, 500]) - (api.goalDone ? api.progress * 120 : 0), () => {
      spawn();
      if (ch.level >= 4 && Math.random() < 0.3) spawn(); // pairs at the top levels
    }, 600);

    // a relative's turn (or cheer): a big golden bauble with their face floats up slowly
    api.family?.onTurn(m => spawn(false, m));
    api.family?.onCheer(m => spawn(false, m));
    // a relative playing along pops their own bauble: a little burst in their colour
    api.family?.onTap((m, x, y) => api.sparkle(x, y, 8, [m.color, '#fff', '#ffd84d']));

    // for the play-test bot: a good player pops the wished colour (or gold) nearest the top
    api.bot = () => {
      const ok = live.filter(s => s.y > 60 && s.y < api.H - 20 && s.x > 0 && s.x < api.W && wished(s));
      if (!ok.length) return null;
      ok.sort((a, b) => a.y - b.y);
      return { x: ok[0].x, y: ok[0].y, wait: 180 };
    };

    api.loop(dt => {
      // the wish starts the moment the present opens, and changes if it has been around a while
      if (api.goalDone && !wish) newWish();
      else if (wish && api.time - wishAt > 12) newWish();
      for (let i = live.length - 1; i >= 0; i--) {
        const s = live[i];
        s.data.t += dt;
        if (s.data.waiting && api.time > 3) { s.data.waiting = false; s.data.vy = 60; }
        s.y -= s.data.vy * dt;
        s.x = s.data.baseX + Math.sin(s.data.t * 1.5 + s.data.sway) * s.data.amp;
        s.rot = Math.sin(s.data.t * 1.5 + s.data.sway) * 0.15;
        if (s.y < -s.size) {
          live.splice(i, 1);
          if (wish && wished(s) && !s.data.member) ch.miss(); // a wished bauble got away
          s.remove();
        }
      }
    });
  },
};
