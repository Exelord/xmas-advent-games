// Day 14: Snowflake Catch. Big, slow snowflakes drift down over a lamplit
// village lane, and no two are alike. The skill is MOVING THE CATCHER: tap
// where the knitted mitten should go (or drag it); it glides over and catches
// whatever falls into it. Missed flakes land softly in the snow. A golden
// flake is worth 5, a relative's flake 3.
// Before the present opens the flakes are big and slow, and a tapped flake
// (and any low flake near the mitten) drifts into it, so toddlers catch lots.
// Rising challenge after the goal: that magnet fades away; flakes fall faster
// and smaller; from 2 stars a wind gusts and blows them sideways (it turns
// every few seconds, with a whoosh); from 3 stars flakes come in pairs far
// apart (pick one, or race for both); from 4 stars golden flakes zigzag. A
// catch builds the combo, a flake landing in the snow ends it.
// The mitten only catches while you play: after 4 s with no tap or drag it
// nods off (sinks and fades, no magnet), so the round never plays itself.
import { h, rand, pick } from '../fx.js';
import * as sc from '../scenes.js';
import { challenge } from '../challenge.js';
import { artURL } from '../art.js';

/** A unique six-armed snowflake as SVG. */
function flakeSVG(size, color) {
  const R = 44;
  let arm = `M0 0 L0 ${-R}`;
  const branches = 2 + Math.floor(Math.random() * 2);
  for (let i = 0; i < branches; i++) {
    const t = rand(0.3, 0.82) * R;
    const len = rand(7, 16) * (1 - t / R * 0.5);
    const ang = rand(0.8, 1.15);
    arm += ` M0 ${-t} L${Math.sin(ang) * len} ${-t - Math.cos(ang) * len} M0 ${-t} L${-Math.sin(ang) * len} ${-t - Math.cos(ang) * len}`;
  }
  if (Math.random() < 0.5) { const tt = R * 0.92; arm += ` M-4 ${-tt} L0 ${-tt - 5} L4 ${-tt} L0 ${-tt + 5} Z`; }
  const arms = [0, 60, 120, 180, 240, 300].map(a => `<path d="${arm}" transform="rotate(${a})"/>`).join('');
  const core = Math.random() < 0.5
    ? `<polygon points="${[0, 60, 120, 180, 240, 300].map(a => { const r = a * Math.PI / 180; return `${Math.sin(r) * 9},${-Math.cos(r) * 9}`; }).join(' ')}" fill="none"/>`
    : `<circle r="5" fill="${color}"/>`;
  return `<svg viewBox="-50 -50 100 100" width="${size}" height="${size}" style="overflow:visible;filter:drop-shadow(0 0 6px ${color}) drop-shadow(0 0 2px #fff)">
    <g stroke="${color}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" fill="none">${arms}${core}</g></svg>`;
}

// the mitten is the same mitten as everywhere else (art.js)
const MITTEN = `<img src="${artURL('mitten')}" alt="" draggable="false" style="width:100%;height:100%;display:block;filter:drop-shadow(0 6px 6px rgba(0,0,0,.35))">`;

const FLAKE_COLS = ['#ffffff', '#e8f6ff', '#d6ecff', '#f0e8ff'];

export default {
  title: 'Snowflake Catch',
  icon: '❄️',
  goal: { n: 15, icon: '❄️' },
  stars: [15, 40, 70],
  music: 'joy',
  setup(api) {
    const stage = api.stage;
    sc.sky(stage, '#0f1640', '#6b5a92');
    sc.stars(stage, 30, 35);
    sc.moon(stage, '12%', '7%', 56);
    sc.village(stage, '15%');
    sc.snowGround(stage, '17%');

    // a warm street lamp with its pool of light on the snow
    const lamp = h('div', { style: { position: 'absolute', right: '10%', bottom: '12%', width: '8px', height: '38%', background: 'linear-gradient(90deg, #1a1a26, #3a3a50)', zIndex: 0, pointerEvents: 'none', borderRadius: '3px' } },
      h('div', { style: { position: 'absolute', left: '-14px', top: '-30px', width: '36px', height: '34px', background: 'radial-gradient(circle at 50% 60%, #fff4c8, #ffc66b 55%, #c8892c)', borderRadius: '8px 8px 4px 4px', boxShadow: '0 0 40px 18px rgba(255, 200, 110, .45), 0 0 120px 50px rgba(255, 190, 100, .18)', animation: 'flicker 4s ease-in-out infinite' } }),
      h('div', { style: { position: 'absolute', left: '-18px', top: '-40px', width: '44px', height: '12px', background: '#eef5ff', borderRadius: '50% 50% 3px 3px' } }),
    );
    stage.append(lamp);
    stage.append(h('div', { style: { position: 'absolute', right: '-6%', bottom: '4%', width: '40%', height: '14%', zIndex: 0, pointerEvents: 'none', background: 'radial-gradient(ellipse at 50% 50%, rgba(255, 210, 130, .45), transparent 70%)' } }));

    // gentle background snow (tiny flakes, not targets)
    for (let i = 0; i < 40; i++) {
      const s = rand(2, 5);
      stage.append(h('div', { style: {
        position: 'absolute', left: rand(0, 100) + '%', top: rand(-10, 90) + '%', width: s + 'px', height: s + 'px', borderRadius: '50%', zIndex: 0, pointerEvents: 'none',
        background: '#fff', opacity: rand(0.4, 0.9), animation: `snowfall ${rand(4, 9)}s linear ${-rand(0, 9)}s infinite`,
      } }));
    }

    const ch = challenge(api, { per: 5 });
    // after a flake lands in the snow the next catch only finds the rhythm again: points, but no climb
    let recover = 0;
    const slip = () => { ch.miss(); if (api.goalDone) recover = 1; };
    const score = (n, x, y, c) => recover > 0 ? (recover--, api.addPoints(n * ch.level, x, y, c)) : ch.hit(n, x, y, c);
    const lv = (pre, list) => api.goalDone ? ch.pick(list) : pre; // gentle before the goal, rising after
    const groundY = () => api.H * 0.86;
    const mittenY = () => api.H * 0.8;

    // ---- the mitten
    const MW = () => Math.max(96, Math.min(130, api.W * 0.26)) * lv(1, [0.9, 0.8, 0.72, 0.64, 0.58]);
    const mitten = api.sprite({ html: MITTEN, size: MW(), x: api.W / 2, y: mittenY(), z: 6 });
    let targetX = api.W / 2;
    let squash = 0;
    // the mitten only catches while someone plays: with no tap or drag for a
    // few seconds it nods off (sinks, fades, catches nothing, no magnet), so
    // the round never plays itself
    let lastInput = -1e9;
    const awake = () => api.time - lastInput < 4;

    function moveMittenTo(x) {
      const m = MW() / 2;
      targetX = Math.max(m * 0.7, Math.min(api.W - m * 0.7, x));
    }

    // ---- snowflakes
    const flakes = [];
    function spawnFlake({ x, gold = false, slow = 1, member = null } = {}) {
      const size = member ? 96 : gold ? ch.pick([74, 70, 66, 62, 58]) : rand(62, 80) * lv(1, [0.92, 0.84, 0.76, 0.68, 0.62]);
      const col = member ? '#ffe7a8' : gold ? '#ffd76b' : pick(FLAKE_COLS);
      const f = api.sprite({ html: flakeSVG(size, col), size, z: 5, x: x ?? rand(40, api.W - 40), y: -size / 2 });
      if (member) {
        // a relative's face rides in the middle of their snowflake
        const face = api.family.avatar(member, 44);
        Object.assign(face.style, { position: 'absolute', left: (size - 44) / 2 + 'px', top: (size - 44) / 2 + 'px' });
        f.el.append(face);
      }
      f.data = {
        gold, member, bx: f.x, ph: rand(0, 6), amp: rand(12, 30), spin: rand(-0.8, 0.8),
        vy: rand(56, 70) * lv(1, [1.5, 1.8, 2.1, 2.4, 2.7]) * slow, called: false,
        zig: gold && ch.level >= 4,
      };
      if (f.data.zig) { f.data.amp = rand(70, 100); f.data.zf = rand(2.6, 3.4); }
      flakes.push(f);
      return f;
    }

    // landed flakes rest in the snow and slowly melt into it
    const landed = [];
    function land(f) {
      flakes.splice(flakes.indexOf(f), 1);
      api.sfx.soft();
      slip();
      f.data.resting = true;
      f.y = groundY() + rand(0, api.H * 0.08);
      landed.push(f);
      if (landed.length > 24) landed.shift().remove();
    }

    function caught(f) {
      flakes.splice(flakes.indexOf(f), 1);
      squash = 1;
      api.sfx.chime();
      const special = f.data.gold || f.data.member;
      const pts = f.data.gold ? 5 : f.data.member ? 3 : 1;
      score(pts, f.x, f.y - 10, special ? '#ffd76b' : '#e8f6ff');
      if (special) api.sfx.bonus();
      api.goalStep(f.data.member ? 2 : 1);
      cheerWatchers(!!special);
      api.sparkle(mitten.x, mitten.y - 30, 8, ['#ffffff', '#d6ecff', '#ffd76b']);
      // the flake tucks itself into the mitten
      f.data.tuck = 0;
      f.data.tx = f.x; f.data.ty = f.y;
      tucking.push(f);
    }
    const tucking = [];

    // ---- input: tap moves the mitten, drag steers it
    let dragging = false;
    api.onTap((x, y) => {
      dragging = true;
      lastInput = api.time;
      moveMittenTo(x);
      api.ripple(x, y);
      api.sfx.tap();
      // a tapped flake hears you and drifts toward the mitten
      let best = null, bd = 110;
      for (const f of flakes) { const d = Math.hypot(f.x - x, f.y - y); if (d < bd) { bd = d; best = f; } }
      if (best) { best.data.called = true; api.sparkle(best.x, best.y, 5, ['#ffffff', '#d6ecff']); if (!api.goalDone) moveMittenTo(best.x); }
      return true;
    });
    function move(e) {
      if (!dragging || !api.running) return;
      const r = stage.getBoundingClientRect();
      lastInput = api.time;
      moveMittenTo(e.clientX - r.left);
    }
    function up() { dragging = false; }
    stage.addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
    api.onEnd(() => {
      stage.removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
    });

    // ---- the family
    // A cheer from a relative sends down a big snowflake carrying their face:
    // 3 points and two goal steps.
    api.family?.onCheer(m => spawnFlake({ member: m, slow: 0.75, x: rand(60, api.W - 60) }));
    // a relative's turn: they shake a big snowflake with their face down from the clouds
    api.family?.onTurn(m => { spawnFlake({ member: m, slow: 0.75, x: rand(60, api.W - 60) }); cheerWatchers(true); });
    // a relative playing along: a puff of snow where they reached with their mitten
    api.family?.onTap((m, x, y) => api.sparkle(x, y, 7, [m.color, '#ffffff', '#dff1ff']));

    // Relatives playing this door right now (or the friendly stand-ins) watch
    // from the snowbank under the lamp and hop when you catch a flake.
    const bank = h('div', { style: { position: 'absolute', left: '3%', bottom: '2%', display: 'flex', gap: '4px', zIndex: 2, pointerEvents: 'none' } });
    stage.append(bank);
    let watchers = [];
    function showWatchers() {
      const fam = api.family;
      if (!fam) return;
      const playing = fam.playingNow;
      const pool = (playing.length ? playing : fam.members.filter(m => m.online)).slice(0, 4);
      const ids = pool.map(m => m.id).join();
      if (bank.dataset.ids === ids) return;
      bank.dataset.ids = ids;
      watchers = pool.map(m => {
        const a = fam.avatar(m, api.W < 500 ? 34 : 42);
        a.style.transition = 'transform .25s cubic-bezier(.3,1.6,.5,1)';
        a.style.filter = 'drop-shadow(0 3px 3px rgba(0,0,0,.3))';
        return a;
      });
      bank.replaceChildren(...watchers);
    }
    function cheerWatchers(all) {
      const list = all ? watchers : watchers.filter(() => Math.random() < 0.5);
      list.forEach((a, i) => {
        setTimeout(() => { a.style.transform = 'translateY(-14px) scale(1.08)'; }, i * 70);
        setTimeout(() => { a.style.transform = ''; }, 260 + i * 70);
      });
    }
    showWatchers();
    api.family?.onPresence(showWatchers);

    // ---- start: one slow flake already falling, with the hand on it
    const first = spawnFlake({ x: api.W * 0.28, slow: 0.6 });
    first.y = api.H * 0.22;
    first.data.bx = first.x;
    api.hint(first);

    let flakeNo = 0;
    api.every(() => lv(1150, [900, 850, 800, 850, 800]), () => {
      if (flakes.length >= lv(5, [5, 6, 6, 7, 7])) return;
      // every sixth flake carries a relative's face
      if (++flakeNo % 6 === 0) { spawnFlake({ member: api.family?.next() }); return; }
      if (ch.level >= 3 && flakeNo % 2 === 0) {
        // a pair far apart: one on each side of the lane
        const left = rand(40, api.W * 0.3), right = rand(api.W * 0.7, api.W - 40);
        spawnFlake({ x: left }); spawnFlake({ x: right });
        return;
      }
      spawnFlake();
    }, 900);
    api.every(() => rand(8000, 11000) / ch.pick([1, 1, 1.2, 1.4, 1.6]), () => spawnFlake({ gold: true, slow: 0.9 }), 7000);

    // the wind: from 2 stars a gust blows the flakes sideways and turns now and then
    let wind = 0, windTarget = 0;
    api.every(() => rand(3500, 5500), () => {
      if (ch.level < 2) { windTarget = 0; return; }
      const s = ch.pick([0, 34, 50, 64, 76]);
      windTarget = (windTarget > 0 ? -1 : windTarget < 0 ? 1 : pick([-1, 1])) * s * rand(0.7, 1);
      api.sfx.whoosh();
    }, 3000);
    const magnet = () => lv(1, [0.4, 0.15, 0, 0, 0]);

    // the skilled bot (tests): head for the flake that lands soonest and can still be reached
    api.bot = () => {
      const my = mittenY(), top = my - MW() * 0.45;
      let best = null, bt = Infinity;
      for (const f of flakes) {
        const d = f.data;
        if (f.y > top) continue;
        const tt = (top - f.y) / d.vy;
        const x = d.bx + wind * tt + Math.sin((api.time + tt) * (d.zf || 1.2) + d.ph) * d.amp;
        const reachT = Math.abs(x - mitten.x) / 500;
        const worth = (d.gold ? 3 : d.member ? 2 : 1);
        const score = tt / worth;
        if (reachT < tt + 0.1 && score < bt) { bt = score; best = { x: Math.max(20, Math.min(api.W - 20, x)), y: my - 140 }; }
      }
      return best ? { ...best, wait: 90 } : null;
    };

    let sleepK = 0;
    api.loop(dt => {
      const t = api.time;
      const my = mittenY();
      const on = awake();
      sleepK += ((on ? 0 : 1) - sleepK) * Math.min(1, dt * 4);
      mitten.y = my + sleepK * api.H * 0.05;
      mitten.opacity = Math.round((1 - sleepK * 0.45) * 50) / 50;
      const mw = MW();
      if (Math.abs(mitten.size - mw) > 1) { mitten.size = mw; mitten.el.style.width = mitten.el.style.height = mw + 'px'; }
      // glide toward the target with a little swing
      const dx = targetX - mitten.x;
      mitten.x += dx * Math.min(1, dt * 10);
      mitten.rot = Math.max(-0.35, Math.min(0.35, dx * 0.004)) + Math.sin(t * 2) * 0.04;
      squash = Math.max(0, squash - dt * 4);
      mitten.scale = 1 + Math.sin(squash * Math.PI) * 0.12;

      wind += (windTarget - wind) * Math.min(1, dt * 0.8);
      const mag = on ? magnet() : 0;
      const catchTop = my - mw * 0.45;
      const reach = mw * 0.55;
      for (let i = flakes.length - 1; i >= 0; i--) {
        const f = flakes[i];
        const d = f.data;
        f.y += d.vy * dt;
        d.bx += wind * dt;
        if (d.bx < 30 || d.bx > api.W - 30) d.bx = Math.max(30, Math.min(api.W - 30, d.bx));
        const wf = d.zf || 1.2;
        let x = d.bx + Math.sin(t * wf + d.ph) * d.amp;
        // low flakes near the mitten drift in, called flakes drift in strongly (fades after the goal)
        const pull = mag * (d.called ? 2.2 : (f.y > api.H * 0.45 && Math.abs(x - mitten.x) < mw * 1.3 ? 1.2 : 0));
        if (pull) d.bx += (mitten.x - x) * pull * dt;
        x = d.bx + Math.sin(t * wf + d.ph) * d.amp;
        f.x = Math.max(20, Math.min(api.W - 20, x));
        f.rot += d.spin * dt;
        if (on && f.y > catchTop && f.y < my + 10 && Math.abs(f.x - mitten.x) < reach) { caught(f); continue; }
        if (f.y > groundY()) land(f);
      }
      for (let i = tucking.length - 1; i >= 0; i--) {
        const f = tucking[i];
        f.data.tuck += dt * 4;
        const k = Math.min(1, f.data.tuck);
        f.x = f.data.tx + (mitten.x - f.data.tx) * k;
        f.y = f.data.ty + (mitten.y - mw * 0.1 - f.data.ty) * k;
        f.scale = 1 - k * 0.8;
        f.opacity = 1 - k;
        if (k >= 1) { tucking.splice(i, 1); f.remove(); }
      }
      for (const f of landed) {
        f.scale += (0.45 - f.scale) * Math.min(1, dt * 5);
        f.opacity = Math.max(0.35, f.opacity - dt * 0.1);
      }
    });
  },
};
