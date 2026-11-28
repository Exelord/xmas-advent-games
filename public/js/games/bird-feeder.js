// Day 12: Bird Feeder. A snowy garden in the pink winter dusk, with a little
// wooden feeder hanging from a branch. Tap the feeder (or anywhere in the snow)
// to scatter seeds, and winter birds flutter in to peck. Tap a bird and it
// sings for you. Quick taps make a little choir; the rare robin is worth 5.
import { h, rand, pick, clamp } from '../fx.js';
import * as sc from '../scenes.js';

// Angels We Have Heard on High (traditional French carol "Les Anges dans nos
// campagnes", 18th century); our own chiptune arrangement.
const ANGELS = {
  bpm: 132, beats: 4, style: 'tracker',
  bars: [
    ['G', 'B4:1 B4:1 B4:1 D5:1'], ['D', 'D5:1.5 C5:0.5 B4:2'], ['G', 'B4:1 A4:1 B4:1 D5:1'], ['D', 'B4:1.5 A4:0.5 G4:2'],
    ['G', 'B4:1 B4:1 B4:1 D5:1'], ['D', 'D5:1.5 C5:0.5 B4:2'], ['G', 'B4:1 A4:1 B4:1 D5:1'], ['D', 'B4:1.5 A4:0.5 G4:2'],
    ['G', 'D5:2 E5:0.5 D5:0.5 C5:0.5 B4:0.5'], ['C', 'C5:2 D5:0.5 C5:0.5 B4:0.5 A4:0.5'],
    ['G', 'B4:2 C5:0.5 B4:0.5 A4:0.5 G4:0.5'], ['D', 'A4:1.5 D4:0.5 D4:2'],
    ['G', 'G4:1 A4:1 B4:1 C5:1'], ['D', 'B4:2 A4:2'],
    ['G', 'D5:2 E5:0.5 D5:0.5 C5:0.5 B4:0.5'], ['C', 'C5:2 D5:0.5 C5:0.5 B4:0.5 A4:0.5'],
    ['G', 'B4:2 C5:0.5 B4:0.5 A4:0.5 G4:0.5'], ['D', 'A4:1.5 D4:0.5 D4:2'],
    ['G', 'G4:1 A4:1 B4:1 C5:1'], ['D', 'B4:2 A4:2'], ['G', 'G4:4'],
  ],
};

const SPECIES = {
  robin:     { back: '#8a6440', head: '#8a6440', face: '#e4572e', breast: '#e4572e', wing: '#6f4c2c', beak: '#3a2a1a' },
  bluetit:   { back: '#86b062', head: '#2f7fd8', face: '#ffffff', breast: '#f6d33c', wing: '#3a86d6', beak: '#333333' },
  sparrow:   { back: '#a7764a', head: '#8d8d8d', face: '#dccaa8', breast: '#e6d8bb', wing: '#7a5230', beak: '#4a3a2a' },
  bullfinch: { back: '#7b8494', head: '#1d1d22', face: '#ec735f', breast: '#ec735f', wing: '#2c2c33', beak: '#222222' },
  goldfinch: { back: '#c9a25c', head: '#f2f2f2', face: '#d63a2f', breast: '#f3e7c4', wing: '#f4c430', beak: '#e8d8b0' },
  chickadee: { back: '#9097a1', head: '#1f1f1f', face: '#ffffff', breast: '#f1e4d0', wing: '#6c737e', beak: '#222222' },
};
const COMMON = ['bluetit', 'sparrow', 'bullfinch', 'goldfinch', 'chickadee'];

function birdHTML(c, hat) {
  const d = (style) => `<div style="position:absolute;${style}"></div>`;
  return `<div style="position:absolute;inset:0"><div style="position:absolute;inset:0;transform-origin:50% 85%">
    ${d(`left:2%;top:46%;width:34%;height:15%;background:${c.wing};border-radius:50%;transform:rotate(-22deg)`)}
    ${d('left:44%;top:74%;width:3.5%;height:14%;background:#c78a3a;border-radius:2px')}
    ${d('left:55%;top:74%;width:3.5%;height:14%;background:#c78a3a;border-radius:2px')}
    ${d(`left:15%;top:30%;width:63%;height:50%;background:${c.back};border-radius:50%;box-shadow:inset -4px -6px 0 rgba(0,0,0,.12)`)}
    ${d(`left:40%;top:44%;width:40%;height:36%;background:${c.breast};border-radius:50%`)}
    ${d(`left:48%;top:13%;width:40%;height:40%;background:${c.head};border-radius:50%`)}
    ${d(`left:61%;top:27%;width:24%;height:22%;background:${c.face};border-radius:50%`)}
    ${d('left:71%;top:23%;width:9%;height:9%;background:#111;border-radius:50%;box-shadow:inset 1.5px 1.5px 0 rgba(255,255,255,.7)')}
    ${d(`left:86%;top:29%;width:14%;height:10%;background:${c.beak};clip-path:polygon(0 0,100% 50%,0 100%)`)}
    <div class="bf-wing" style="position:absolute;left:24%;top:36%;width:40%;height:28%;background:${c.wing};border-radius:60% 40% 50% 50%;transform-origin:75% 25%"></div>
    ${hat ? d('left:52%;top:-3%;width:30%;height:24%;background:#d62828;clip-path:polygon(0 100%,100% 100%,30% 0)') + d('left:44%;top:16%;width:42%;height:9%;background:#fff;border-radius:6px') + d('left:52%;top:-8%;width:11%;height:11%;background:#fff;border-radius:50%') : ''}
  </div></div>`;
}

const FEEDER_HTML = `<div style="position:absolute;inset:0;transform-origin:50% 0">
  <div class="bf-string" style="position:absolute;left:49%;bottom:94%;width:2%;background:#efe2bd"></div>
  <div style="position:absolute;left:4%;top:4%;width:92%;height:32%;background:linear-gradient(180deg,#c9443a,#932b22);clip-path:polygon(50% 0,100% 100%,0 100%)"></div>
  <div style="position:absolute;left:12%;top:3%;width:76%;height:18%;background:#fff;clip-path:polygon(50% 0,94% 78%,72% 62%,56% 80%,36% 60%,6% 78%)"></div>
  <div style="position:absolute;left:18%;top:35%;width:64%;height:42%;background:linear-gradient(180deg,#d29a5f,#9a6332);border-radius:4px"></div>
  <div style="position:absolute;left:30%;top:41%;width:40%;height:28%;border:3px solid #7a4f2a;border-radius:5px;box-sizing:border-box;background:radial-gradient(circle at 4px 4px,#e3b14d 2.2px,transparent 2.8px) 0 0/8px 8px,#6b4a2a"></div>
  <div style="position:absolute;left:6%;top:76%;width:88%;height:9%;background:linear-gradient(180deg,#9c6838,#74481f);border-radius:4px"></div>
  <div style="position:absolute;left:8%;top:73%;width:84%;height:5%;background:#fff;border-radius:6px 6px 2px 2px"></div>
  <div style="position:absolute;left:38%;top:-2%;width:24%;height:18%;font-size:0;background:radial-gradient(circle at 30% 60%,#d62828 0 18%,transparent 20%),radial-gradient(circle at 60% 50%,#d62828 0 18%,transparent 20%),radial-gradient(ellipse 50% 30% at 20% 40%,#2e8b57 0 70%,transparent 72%),radial-gradient(ellipse 50% 30% at 80% 40%,#2e8b57 0 70%,transparent 72%)"></div>
</div>`;

export default {
  title: 'Bird Feeder',
  icon: '🐦',
  goal: { n: 10, icon: '🐦' },
  stars: [12, 40, 80],
  music: ANGELS,
  background: 'linear-gradient(180deg, #48649f 0%, #8c86bf 38%, #e7aebb 66%, #fbd9c3 100%)',
  setup(api) {
    const { stage } = api;
    const layer = (style, html = '') => {
      const el = h('div', { html, style: { position: 'absolute', pointerEvents: 'none', zIndex: 0, ...style } });
      stage.append(el);
      return el;
    };

    // ---- the garden: low winter sun, far pines, a cosy cottage corner ----
    layer({ right: '8%', bottom: '24%', width: '160px', height: '160px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,240,200,.9) 0 18%, rgba(255,200,160,.35) 40%, transparent 70%)' });
    const pines = layer({ left: 0, right: 0, bottom: '24%', height: '14%', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-around', opacity: 0.55 });
    for (let i = 0; i < 12; i++) {
      const s = rand(40, 80);
      pines.append(h('div', { style: { width: s * 0.6 + 'px', height: s + 'px', background: 'linear-gradient(180deg, #e9eefc 0 18%, #6f6f9e 19%)', clipPath: 'polygon(50% 0, 100% 100%, 0 100%)' } }));
    }
    sc.snowGround(stage, '28%');
    const cottage = layer({ left: 0, bottom: '14%', width: '18%', minWidth: '70px', height: '46%', background: 'repeating-linear-gradient(180deg, #7a4a2a 0 18px, #6a3e22 18px 20px)', borderRadius: '0 6px 0 0', boxShadow: '4px 0 18px rgba(0,0,0,.25)' },
      `<div style="position:absolute;left:18%;right:18%;top:22%;height:34%;background:linear-gradient(180deg,#ffd27d,#ff9f45);border:5px solid #f4ead8;border-radius:6px;box-shadow:0 0 28px 8px rgba(255,180,90,.55);animation:flicker 4s ease-in-out infinite"></div>
       <div style="position:absolute;left:50%;top:44%;width:8px;height:16px;margin-left:-4px;background:#fff8e6;border-radius:2px;box-shadow:0 -8px 10px 2px rgba(255,220,120,.9)"></div>
       <div style="position:absolute;left:12%;right:12%;top:55%;height:6px;background:#fff;border-radius:4px"></div>`);

    // relatives watching the birds with you from the warm window: whoever is
    // playing this door now, or already opened it, shows up there
    const watchers = h('div', { style: { position: 'absolute', left: '20%', right: '20%', top: '30%', display: 'flex', flexWrap: 'wrap', gap: '2px', justifyContent: 'center' } });
    cottage.append(watchers);
    function showWatchers(members = api.family?.members || []) {
      const rank = m => (m.playingNow ? 0 : m.opened ? 1 : 2);
      const who = [...members].filter(m => m.playingNow || m.opened || m.online).sort((a, b) => rank(a) - rank(b)).slice(0, 2);
      watchers.replaceChildren(...who.map(m => api.family.avatar(m, 30)));
    }
    if (api.family) { showWatchers(); api.family.onPresence(showWatchers); }

    // the branch the feeder hangs from, with a few fairy lights
    const branch = layer({ left: '-4%', width: '96%', height: '16px', borderRadius: '10px', background: 'linear-gradient(180deg, #7b5434, #4e321c)', zIndex: 1 },
      '<div style="position:absolute;left:2%;right:3%;top:-7px;height:10px;background:#fff;border-radius:10px 10px 4px 4px"></div>');
    const bulbs = ['#ff4d5e', '#ffc94a', '#2fd27a', '#5ab0ff'];
    for (let i = 0; i < 8; i++) {
      const c = bulbs[i % 4];
      branch.append(h('div', { style: { position: 'absolute', left: 6 + i * 12 + '%', top: '13px', width: '8px', height: '11px', borderRadius: '50%', background: c, boxShadow: `0 0 10px 3px ${c}`, animation: `flicker ${rand(1.5, 3)}s ease-in-out ${-rand(0, 3)}s infinite` } }));
    }

    // gently falling snow in front of everything
    const flakes = [];
    for (let i = 0; i < 34; i++) {
      const s = rand(3, 7);
      const el = layer({ left: 0, top: 0, width: s + 'px', height: s + 'px', borderRadius: '50%', background: '#fff', opacity: rand(0.5, 0.95), zIndex: 9 });
      flakes.push({ el, x: rand(0, 1), y: rand(0, 1), v: rand(0.04, 0.09), w: rand(0, 6) });
    }

    // ---- geometry ----
    const G = {};
    function measure() {
      const m = Math.min(api.W, api.H);
      G.B = clamp(m * 0.2, 66, 104);
      G.branchY = api.H * 0.13;
      G.S = clamp(m * 0.4, 130, 200);
      G.fx = api.W * 0.5;
      G.fy0 = api.H * 0.22;
      G.groundTop = api.H * 0.77;
      branch.style.top = G.branchY - 8 + 'px';
    }
    measure();

    const feeder = api.sprite({ html: FEEDER_HTML, size: G.S, r: G.S * 0.5, z: 3, tap: tapFeeder });
    const swingEl = feeder.el.firstChild;
    const stringEl = feeder.el.querySelector('.bf-string');
    let swing = 0, swingV = 0;

    const perches = [
      { x: () => G.fx - G.S * 0.33, y: () => G.fy0 + G.S * 0.75 - G.B * 0.4, feeder: true },
      { x: () => G.fx + G.S * 0.33, y: () => G.fy0 + G.S * 0.75 - G.B * 0.4, feeder: true },
      { x: () => G.fx, y: () => G.fy0 + G.S * 0.04 - G.B * 0.32, feeder: true },
      ...[0.1, 0.24, 0.76, 0.88].map(f => ({ x: () => api.W * f, y: () => G.branchY - G.B * 0.36 })),
    ];
    perches.forEach(p => { p.bird = null; });

    function layout() {
      measure();
      feeder.size = G.S; feeder.r = G.S * 0.5;
      feeder.el.style.width = feeder.el.style.height = G.S + 'px';
      feeder.x = G.fx; feeder.y = G.fy0 + G.S / 2;
      stringEl.style.height = Math.max(0, G.fy0 - G.branchY + G.S * 0.06) + 'px';
      swingEl.style.transformOrigin = `50% ${-(G.fy0 - G.branchY)}px`;
      for (const b of birds) if (b.data.perch && b.data.state === 'perch') { b.x = b.data.perch.x(); b.y = b.data.perch.y(); }
    }
    const birds = [];
    layout();
    addEventListener('resize', layout);
    api.onEnd(() => removeEventListener('resize', layout));

    // ---- seeds ----
    const seeds = [];
    const piles = [];
    function dropSeeds(x, y, tx, ty, n) {
      const pile = { x: tx, y: ty, seeds: [], bird: null, age: 0 };
      for (let i = 0; i < n; i++) {
        const el = h('div', { style: { position: 'absolute', left: 0, top: 0, width: '8px', height: '6px', borderRadius: '50%', background: pick(['#b07a3c', '#d8a956', '#6e4a26', '#f0d58c']), zIndex: 2, pointerEvents: 'none' } });
        stage.append(el);
        const s = { el, x: x + rand(-8, 8), y, vx: rand(-60, 60), vy: rand(-140, -40), rest: ty + rand(-10, 10), restX: tx + rand(-30, 30), landed: false, pile };
        seeds.push(s);
        pile.seeds.push(s);
      }
      piles.push(pile);
      return pile;
    }
    function eatSeed(pile) {
      const s = pile && pile.seeds.find(q => q.landed && !q.eaten);
      if (!s) return;
      s.eaten = true;
      s.el.style.transition = 'opacity .3s';
      s.el.style.opacity = '0';
    }

    // ---- birds ----
    let sungCount = 0;
    let robinSeen = false;
    function nextSpecies() {
      if (sungCount === 0 && birds.length === 0) return 'bluetit';
      if (!robinSeen && (api.time > 18 || (sungCount > 0 && Math.random() < 0.13))) return 'robin';
      return pick(COMMON);
    }
    function cap() { return 3 + Math.round(api.progress * 4); }
    function active() { return birds.filter(b => b.data.state !== 'leave').length; }

    function makeBird(kind, x, y, member) {
      const robin = kind === 'robin';
      if (robin) robinSeen = true;
      const b = api.sprite({ html: birdHTML(SPECIES[kind], robin || Math.random() < 0.25), size: G.B, r: G.B * 0.62, x, y, z: 5, tap: sing });
      b.data = { kind, robin, state: 'fly', t: 0, life: rand(4.5, 6) - api.progress * 1.8, sung: false, peck: rand(0.4, 1.2), face: 1, puff: 0, bob: 0 };
      b.data.flip = b.el.firstChild;
      b.data.body = b.data.flip.firstElementChild;
      b.data.wing = b.el.querySelector('.bf-wing');
      if (robin) b.el.style.filter = 'drop-shadow(0 0 8px rgba(255,210,120,.9))';
      if (member) {
        // a cheer: the bird brings a little letter with the relative's face
        b.data.member = member;
        const face = api.family.avatar(member, Math.round(G.B * 0.42));
        Object.assign(face.style, { position: 'absolute', left: -G.B * 0.12 + 'px', top: -G.B * 0.05 + 'px' });
        b.el.append(face);
        b.el.style.filter = 'drop-shadow(0 0 10px rgba(255,190,230,.95))';
      }
      birds.push(b);
      return b;
    }

    /** Send a bird to a perch or a pile of seeds. Returns the bird, or null when the garden is full. */
    let birdNo = 0;
    function callBird(spot) {
      if (active() >= cap() && !spot?.force) return null;
      if (!spot) {
        const pile = piles.find(p => !p.bird && p.seeds.some(s => !s.eaten));
        if (pile) spot = { pile };
        else {
          const free = perches.filter(p => !p.bird);
          if (!free.length) return null;
          spot = { perch: pick(free) };
        }
      }
      const left = Math.random() < 0.5;
      const b = makeBird(nextSpecies(), left ? -G.B : api.W + G.B, rand(api.H * 0.05, api.H * 0.4));
      // about every third bird brings a relative's face along (worth 3)
      if (!b.data.robin && ++birdNo % 3 === 0) api.family?.wear(b, undefined, { size: Math.round(G.B * 0.4), dx: -G.B * 0.32, dy: -G.B * 0.3 });
      if (spot.perch) { b.data.perch = spot.perch; spot.perch.bird = b; }
      else { b.data.pile = spot.pile; spot.pile.bird = b; b.data.spot = { x: spot.pile.x + rand(-20, 20), y: spot.pile.y - G.B * 0.3 }; }
      b.data.from = { x: b.x, y: b.y };
      b.data.dur = rand(0.9, 1.2);
      return b;
    }
    function target(b) {
      return b.data.perch ? { x: b.data.perch.x(), y: b.data.perch.y() } : b.data.spot;
    }
    function leave(b) {
      if (b.data.state === 'leave') return;
      b.data.state = 'leave';
      b.tap = null;
      b.data.t = 0;
      b.data.from = { x: b.x, y: b.y };
      const right = b.x > api.W / 2;
      b.data.to = { x: right ? api.W + G.B * 1.5 : -G.B * 1.5, y: rand(-G.B, api.H * 0.25) };
      if (b.data.perch) b.data.perch.bird = null;
      if (b.data.pile) b.data.pile.bird = null;
    }

    let lastSing = -9, combo = 0, choir = 0;
    function sing(b) {
      if (b.data.sung) return;
      b.data.sung = true;
      b.tap = null;
      b.data.puff = 1;
      sungCount++;
      combo = api.time - lastSing < 1.6 ? combo + 1 : 0;
      lastSing = api.time;
      if (combo === 0) choir = 0;
      api.sfx.giggle();
      api.sfx.note(choir++);
      const pts = (b.data.robin ? 5 : b.data.member ? 3 : 1) + Math.min(combo, 2);
      if (b.data.member) api.sfx.bell();
      if (b.data.robin) api.sfx.bonus();
      api.addPoints(pts, b.x, b.y - G.B * 0.4, b.data.robin ? '#ff8a65' : '#fff3c4');
      api.float(b.x + G.B * 0.35, b.y - G.B * 0.7, combo >= 2 ? '🎶' : '🎵');
      api.goalStep();
      b.data.life = Math.min(b.data.life, b.data.state === 'perch' ? 1.4 : 99);
      b.data.after = 1.4;
    }

    function tapFeeder(f, x, y) {
      swingV += (x < G.fx ? 1 : -1) * 2.6;
      api.sfx.sleigh();
      api.sfx.tap();
      feeder.scale = 1.06;
      const ty = G.fy0 + G.S * 0.8;
      dropSeeds(G.fx + rand(-G.S * 0.3, G.S * 0.3), ty, G.fx + rand(-G.S * 0.6, G.S * 0.6), rand(G.groundTop + 10, api.H - 40), 6);
      const free = perches.filter(p => p.feeder && !p.bird);
      if (free.length) callBird({ perch: pick(free) });
      if (Math.random() < 0.5) callBird();
    }

    api.onMiss((x, y) => {
      api.ripple(x, y);
      api.sfx.soft();
      const ty = y > G.groundTop ? Math.min(y, api.H - 30) : rand(G.groundTop + 10, api.H - 40);
      const pile = dropSeeds(x, y, clamp(x, 40, api.W - 40), ty, 4);
      callBird({ pile });
    });

    // a cheer from a relative sends a bird carrying their face, worth 3
    const familyBird = m => {
      const free = perches.filter(p => !p.bird);
      if (!free.length) return;
      const perch = pick(free);
      const left = Math.random() < 0.5;
      const b = makeBird(pick(COMMON), left ? -G.B : api.W + G.B, rand(api.H * 0.05, api.H * 0.3), m);
      b.data.perch = perch; perch.bird = b;
      b.data.from = { x: b.x, y: b.y };
      b.data.dur = 1.3;
      b.data.life = 7;
    };
    api.family?.onCheer(familyBird);
    // a relative's turn: a bird with their face flies in to the feeder
    api.family?.onTurn(familyBird);
    // a relative playing along: a few seeds scatter where they tapped
    api.family?.onTap((m, x, y) => { api.sparkle(x, y, 6, [m.color, '#d9a066', '#f3d39b']); });

    // one friendly blue tit is already waiting on the feeder
    const first = makeBird('bluetit', 0, 0);
    first.data.perch = perches[1];
    perches[1].bird = first;
    first.data.state = 'perch';
    first.data.life = 999;
    first.x = perches[1].x(); first.y = perches[1].y();
    first.data.face = -1;
    api.hint(first);

    api.every(() => 1900 - api.progress * 700, () => { if (active() < 2 || piles.some(p => !p.bird && p.seeds.some(s => s.landed && !s.eaten))) callBird(); }, 2200);

    api.loop(dt => {
      const t = api.time;
      // feeder swing (a damped pendulum)
      swingV += -swing * 30 * dt;
      swingV *= Math.pow(0.12, dt);
      swing += swingV * dt;
      swingEl.style.transform = `rotate(${swing * 0.35}rad)`;
      feeder.scale += (1 - feeder.scale) * Math.min(1, dt * 8);

      for (const s of seeds) {
        if (s.landed) continue;
        s.vy += 700 * dt;
        s.x += (s.restX - s.x) * Math.min(1, dt * 3) + s.vx * dt * 0.3;
        s.y += s.vy * dt;
        if (s.y >= s.rest) { s.y = s.rest; s.landed = true; }
        s.el.style.transform = `translate(${s.x - 4}px, ${s.y - 3}px)`;
      }
      for (let i = piles.length - 1; i >= 0; i--) {
        const p = piles[i];
        p.age += dt;
        const empty = p.seeds.every(s => s.eaten);
        if ((empty || p.age > 7) && !p.bird) {
          piles.splice(i, 1);
          for (const s of p.seeds) { s.el.remove(); seeds.splice(seeds.indexOf(s), 1); }
        }
      }

      for (let i = birds.length - 1; i >= 0; i--) {
        const b = birds[i];
        const d = b.data;
        d.puff = Math.max(0, d.puff - dt * 2.5);
        let flapping = false;
        if (d.state === 'fly') {
          d.t = Math.min(1, d.t + dt / d.dur);
          const to = target(b);
          const k = 1 - (1 - d.t) * (1 - d.t);
          const nx = d.from.x + (to.x - d.from.x) * k;
          const ny = d.from.y + (to.y - d.from.y) * k - Math.sin(d.t * Math.PI) * 60;
          d.face = nx >= b.x ? 1 : -1;
          b.x = nx; b.y = ny;
          flapping = true;
          if (d.t >= 1) {
            d.state = 'perch';
            api.sfx.tick();
            if (d.sung) d.life = d.after;
          }
        } else if (d.state === 'perch') {
          const to = target(b);
          b.x = to.x; b.y = to.y;
          d.life -= dt;
          d.peck -= dt;
          if (d.peck <= 0) {
            d.bob = 1;
            d.peck = rand(0.6, 1.4);
            if (d.pile) eatSeed(d.pile);
            if (Math.random() < 0.3) d.face = -d.face;
          }
          if (d.life <= 0) leave(b);
        } else {
          d.t = Math.min(1, d.t + dt / 0.9);
          const k = d.t * d.t;
          d.face = d.to.x > d.from.x ? 1 : -1;
          b.x = d.from.x + (d.to.x - d.from.x) * k;
          b.y = d.from.y + (d.to.y - d.from.y) * k - Math.sin(d.t * Math.PI) * 30;
          flapping = true;
          if (d.t >= 1) { birds.splice(i, 1); b.remove(); continue; }
        }
        d.bob = Math.max(0, d.bob - dt * 4);
        b.scale = 1 + d.puff * 0.3;
        d.flip.style.transform = d.face < 0 ? 'scaleX(-1)' : '';
        const singing = d.puff > 0;
        d.body.style.transform = `rotate(${singing ? -Math.sin(d.puff * Math.PI) * 18 : d.bob * 28}deg) translateY(${flapping ? Math.sin(t * 20) * 2 : 0}px)`;
        d.wing.style.transform = flapping ? `rotate(${Math.sin(t * 38 + i) * 55}deg)` : (singing ? `rotate(${Math.sin(t * 30) * 20}deg)` : '');
      }

      for (const f of flakes) {
        f.y += f.v * dt;
        if (f.y > 1.02) { f.y = -0.02; f.x = rand(0, 1); }
        f.el.style.transform = `translate(${f.x * api.W + Math.sin(t + f.w) * 14}px, ${f.y * api.H}px)`;
      }
    });
  },
};
