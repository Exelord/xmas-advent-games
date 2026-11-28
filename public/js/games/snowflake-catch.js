// Day 14: Snowflake Catch. Big, slow snowflakes drift down over a lamplit
// village lane, and no two are alike. Tap where the knitted mitten should go
// (or drag it); it glides over and catches them. Missed flakes land softly in
// the snow. A golden flake is worth 5, and a run of catches earns a bonus.
import { h, rand, pick } from '../fx.js';
import * as sc from '../scenes.js';

// "Joy to the World", tune "Antioch" arranged by Lowell Mason 1839.
// Our own chiptune arrangement.
const JOY = {
  bpm: 116, beats: 4, style: 'tracker',
  bars: [
    ['D', 'D5:2 C#5:1.5 B4:0.5'], ['G', 'A4:3 G4:1'], ['A', 'F#4:2 E4:2'], ['D', 'D4:3 A4:1'],
    ['G', 'B4:3 B4:1'], ['A', 'C#5:3 C#5:1'], ['D', 'D5:3 D5:1'],
    ['D', 'D5:1 C#5:1 B4:1 A4:1'], ['D', 'A4:1.5 G4:0.5 F#4:1 D5:1'], ['D', 'D5:1 C#5:1 B4:1 A4:1'], ['D', 'A4:1.5 G4:0.5 F#4:1 F#4:1'],
    ['D', 'F#4:1 F#4:1 F#4:1 F#4:0.5 G4:0.5'], ['D', 'A4:3 G4:0.5 F#4:0.5'], ['A', 'E4:1 E4:1 E4:1 E4:0.5 F#4:0.5'], ['A', 'G4:3 F#4:0.5 E4:0.5'],
    ['D', 'D4:1 D5:2 B4:1'], ['D', 'A4:1.5 G4:0.5 F#4:1 G4:1'], ['A', 'F#4:2 E4:2'], ['D', 'D4:4'],
  ],
};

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

// A red knitted mitten with a snowy cuff and a little heart.
const MITTEN = `<svg viewBox="0 0 100 110" width="100%" height="100%" style="overflow:visible;filter:drop-shadow(0 6px 6px rgba(0,0,0,.35))">
  <defs><pattern id="knit14" width="10" height="8" patternUnits="userSpaceOnUse"><path d="M0 0 L5 6 L10 0" stroke="rgba(0,0,0,.18)" stroke-width="2" fill="none"/></pattern></defs>
  <path d="M22 86 L18 44 Q16 8 50 6 Q84 8 82 44 L80 86 Z" fill="#d6283b"/>
  <path d="M20 58 Q2 54 4 38 Q8 26 20 34 Z" fill="#d6283b"/>
  <path d="M22 86 L18 44 Q16 8 50 6 Q84 8 82 44 L80 86 Z" fill="url(#knit14)"/>
  <path d="M50 40 C44 32 34 38 40 46 L50 56 L60 46 C66 38 56 32 50 40 Z" fill="#fff4e0"/>
  <rect x="14" y="82" width="72" height="24" rx="10" fill="#fdf8f0"/>
  <g fill="#e6dccb">${[22, 34, 46, 58, 70].map(x => `<circle cx="${x + 4}" cy="94" r="4"/>`).join('')}</g>
</svg>`;

const FLAKE_COLS = ['#ffffff', '#e8f6ff', '#d6ecff', '#f0e8ff'];

export default {
  title: 'Snowflake Catch',
  icon: '❄️',
  goal: { n: 15, icon: '❄️' },
  stars: [15, 40, 70],
  music: JOY,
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

    const groundY = () => api.H * 0.86;
    const mittenY = () => api.H * 0.8;

    // ---- the mitten
    const MW = () => Math.max(96, Math.min(130, api.W * 0.26));
    const mitten = api.sprite({ html: MITTEN, size: MW(), x: api.W / 2, y: mittenY(), z: 6 });
    let targetX = api.W / 2;
    let squash = 0;

    function moveMittenTo(x) {
      const m = MW() / 2;
      targetX = Math.max(m * 0.7, Math.min(api.W - m * 0.7, x));
    }

    // ---- snowflakes
    const flakes = [];
    function spawnFlake({ x, gold = false, slow = 1, member = null } = {}) {
      const size = member ? 96 : gold ? 74 : rand(62, 80);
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
        vy: rand(48, 62) * (1 + api.progress * 0.8) * slow, called: false,
      };
      flakes.push(f);
      return f;
    }

    // landed flakes rest in the snow and slowly melt into it
    const landed = [];
    function land(f) {
      flakes.splice(flakes.indexOf(f), 1);
      api.sfx.soft();
      streak = 0;
      f.data.resting = true;
      f.y = groundY() + rand(0, api.H * 0.08);
      landed.push(f);
      if (landed.length > 24) landed.shift().remove();
    }

    let streak = 0;
    function caught(f) {
      flakes.splice(flakes.indexOf(f), 1);
      streak++;
      squash = 1;
      api.sfx.chime();
      const special = f.data.gold || f.data.member;
      const pts = f.data.gold ? 5 : f.data.member ? 3 : 1;
      api.addPoints(pts, f.x, f.y - 10, special ? '#ffd76b' : '#e8f6ff');
      if (special) api.sfx.bonus();
      api.goalStep(f.data.member ? 2 : 1);
      cheerWatchers(!!special);
      api.sparkle(mitten.x, mitten.y - 30, 8, ['#ffffff', '#d6ecff', '#ffd76b']);
      if (streak > 0 && streak % 5 === 0) {
        api.sfx.bell();
        api.addPoints(3, mitten.x, mitten.y - 70, '#ffb3c1');
      }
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
      moveMittenTo(x);
      api.ripple(x, y);
      api.sfx.tap();
      // a tapped flake hears you and drifts toward the mitten
      let best = null, bd = 110;
      for (const f of flakes) { const d = Math.hypot(f.x - x, f.y - y); if (d < bd) { bd = d; best = f; } }
      if (best) { best.data.called = true; moveMittenTo(best.x); api.sparkle(best.x, best.y, 5, ['#ffffff', '#d6ecff']); }
      return true;
    });
    function move(e) {
      if (!dragging || !api.running) return;
      const r = stage.getBoundingClientRect();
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
    api.every(() => 1300 - api.progress * 550, () => {
      // every sixth flake carries a relative's face
      if (flakes.length < 4 + Math.round(api.progress * 3)) spawnFlake(++flakeNo % 6 === 0 ? { member: api.family?.next() } : {});
    }, 900);
    api.every(() => rand(8000, 11000), () => spawnFlake({ gold: true, slow: 0.9 }), 7000);

    api.loop(dt => {
      const t = api.time;
      const my = mittenY();
      mitten.y = my;
      const mw = MW();
      if (Math.abs(mitten.size - mw) > 1) { mitten.size = mw; mitten.el.style.width = mitten.el.style.height = mw + 'px'; }
      // glide toward the target with a little swing
      const dx = targetX - mitten.x;
      mitten.x += dx * Math.min(1, dt * 10);
      mitten.rot = Math.max(-0.35, Math.min(0.35, dx * 0.004)) + Math.sin(t * 2) * 0.04;
      squash = Math.max(0, squash - dt * 4);
      mitten.scale = 1 + Math.sin(squash * Math.PI) * 0.12;

      const catchTop = my - mw * 0.45;
      const reach = mw * 0.55;
      for (let i = flakes.length - 1; i >= 0; i--) {
        const f = flakes[i];
        const d = f.data;
        f.y += d.vy * dt;
        let x = d.bx + Math.sin(t * 1.2 + d.ph) * d.amp;
        // low flakes near the mitten drift in, called flakes drift in strongly
        const pull = d.called ? 2.2 : (f.y > api.H * 0.45 && Math.abs(x - mitten.x) < mw * 1.3 ? 1.2 : 0);
        if (pull) d.bx += (mitten.x - x) * pull * dt;
        x = d.bx + Math.sin(t * 1.2 + d.ph) * d.amp;
        f.x = Math.max(20, Math.min(api.W - 20, x));
        f.rot += d.spin * dt;
        if (f.y > catchTop && f.y < my + 10 && Math.abs(f.x - mitten.x) < reach) { caught(f); continue; }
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
