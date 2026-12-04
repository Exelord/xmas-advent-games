// Day 12: Bird Feeder. Balance the feeder. A snowy garden in the pink winter
// dusk; a little wooden feeder hangs from a branch and tilts like a see-saw
// as birds land on its left or right perches. Tap a side to scatter seeds
// there: the next bird lands on that side, so you can bring the feeder back
// level. Every bird that lands on seeds is fed (the goal); a bird that finds
// no seeds just perches, so the feeder never plays by itself. A level feeder with a few
// birds on it keeps them singing, and that builds the combo; if it tips too
// steep for a moment the birds on the low end slide off with a startled
// flutter (nothing is ever lost but the combo). Little hands: any tap
// scatters seeds on the nearest side, and birds also come by themselves.
// Rising challenge (after the present): birds come faster and stay shorter,
// heavy pigeons and light wrens join the robins and tits, wind gusts rock the
// feeder, and a second feeder is hung on the branch.
import { h, rand, pick, clamp } from '../fx.js';
import * as sc from '../scenes.js';
import { challenge } from '../challenge.js';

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


// how heavy each bird is on the feeder, and how big it is drawn
const WEIGHT = { robin: 1, bluetit: 0.8, sparrow: 1, bullfinch: 1.1, goldfinch: 0.9, chickadee: 0.8, pigeon: 2.2, wren: 0.5 };
const SCALE = { pigeon: 1.35, wren: 0.78 };
const SLOTS = [0.64, 0.44, 0.24]; // perch spots from the middle of the tray, as a fraction of the feeder width

export default {
  title: 'Bird Feeder',
  icon: '🐦',
  goal: { n: 18, icon: '🐦' },
  stars: [12, 40, 80],
  music: 'angels',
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

    const ch = challenge(api, { per: 10, onLevel: lv => { if (lv === 4) addFeeder(); } });

    // ---- geometry ----
    const G = {};
    function measure() {
      const m = Math.min(api.W, api.H);
      G.B = clamp(m * 0.17, 58, 92);
      G.branchY = api.H * 0.13;
      G.groundTop = api.H * 0.77;
      branch.style.top = G.branchY - 8 + 'px';
    }
    measure();

    // ---- feeders: each one tilts like a see-saw on its hook ----
    const feeders = [];
    function addFeeder() {
      const S0 = 10;
      const s = api.sprite({ html: FEEDER_HTML, size: S0, z: 3 });
      const swingEl = s.el.firstChild;
      const stringEl = s.el.querySelector('.bf-string');
      s.el.insertBefore(stringEl, swingEl); // the string stays straight, the feeder tilts under it
      // a long perch dowel through the tray, so birds can sit out on both ends
      swingEl.prepend(h('div', { style: { position: 'absolute', left: '-24%', right: '-24%', top: '80%', height: '4%', borderRadius: '6px', background: 'linear-gradient(180deg,#a8743f,#6e4520)', boxShadow: '0 2px 2px rgba(0,0,0,.25)' } }));
      for (const l of ['-26%', '120%']) swingEl.append(h('div', { style: { position: 'absolute', left: l, top: '78.5%', width: '6%', height: '7%', borderRadius: '50%', background: '#fff' } }));
      // seeds lying on each end of the tray
      const seedEls = [[], []];
      for (const side of [0, 1]) {
        for (let i = 0; i < 6; i++) {
          const el = h('div', { style: { position: 'absolute', top: 72 + (i % 2) * 2 + '%', left: (side ? 58 + i * 5.5 : 14 + i * 5.5) + '%', width: '5%', height: '3.5%', borderRadius: '50%', background: pick(['#b07a3c', '#d8a956', '#6e4a26', '#f0d58c']), display: 'none' } });
          swingEl.append(el);
          seedEls[side].push(el);
        }
      }
      const f = { s, swingEl, stringEl, seedEls, seeds: [1, 1], slots: [[null, null, null], [null, null, null]], tilt: 0, tiltV: 0, tipT: 0, songT: 0, lastLevel: 0, idx: feeders.length };
      feeders.push(f);
      if (feeders.length > 1) { api.sfx.bonus(); s.scale = 0; }
      layout();
      showSeeds(f);
      return f;
    }
    function layout() {
      measure();
      const n = feeders.length;
      feeders.forEach((f, i) => {
        const S = clamp(Math.min(api.W, api.H) * (n > 1 ? 0.26 : 0.4), 96, 200);
        f.S = S;
        f.hx = n > 1 ? api.W * (i ? 0.73 : 0.27) : api.W * 0.5;
        f.hy = api.H * 0.24; // the hook at the top of the feeder
        f.s.size = S; f.s.r = S * 0.5;
        f.s.el.style.width = f.s.el.style.height = S + 'px';
        f.s.x = f.hx; f.s.y = f.hy + S / 2;
        f.stringEl.style.height = Math.max(0, f.hy - G.branchY + S * 0.06) + 'px';
        f.swingEl.style.transformOrigin = '50% 4%';
      });
    }
    addEventListener('resize', layout);
    api.onEnd(() => removeEventListener('resize', layout));
    addFeeder();

    function showSeeds(f) {
      for (const side of [0, 1]) f.seedEls[side].forEach((el, i) => { el.style.display = i < f.seeds[side] ? '' : 'none'; });
    }
    // where a perch spot is in the stage right now (it tilts with the feeder)
    function slotPos(f, side, i) {
      const dx = (side ? 1 : -1) * SLOTS[i] * f.S, dy = f.S * 0.78 - G.B * 0.36;
      const c = Math.cos(f.tilt), s = Math.sin(f.tilt);
      return { x: f.hx + dx * c - dy * s, y: f.hy + f.S * 0.04 + dx * s + dy * c };
    }
    function weight(f, side, incoming = false) {
      let w = 0;
      f.slots[side].forEach((b, i) => { if (b && (b.data.state === 'perch' || incoming)) w += b.data.w * SLOTS[i] / SLOTS[0]; });
      return w;
    }
    const torque = f => weight(f, 1) - weight(f, 0);
    const LEVEL = 0.11; // a level feeder (radians)
    const TIP = 0.36;    // steeper than this for a moment and birds slide off

    // ---- birds ----
    const birds = [];
    let robinSeen = false;
    let birdNo = 0;
    function nextSpecies() {
      if (birdNo === 0) return 'bluetit';
      if (!robinSeen && (api.time > 16 || Math.random() < 0.1)) return 'robin';
      if (api.goalDone && ch.level >= 2) {
        const r = Math.random();
        if (r < ch.pick([0, 0.2, 0.24, 0.26, 0.3])) return 'pigeon';
        if (r > 1 - ch.pick([0, 0.18, 0.2, 0.22, 0.24])) return 'wren';
      }
      return pick(COMMON);
    }
    function makeBird(kind, x, y, member) {
      const robin = kind === 'robin';
      if (robin) robinSeen = true;
      const sz = G.B * (SCALE[kind] || 1);
      const col = kind === 'pigeon' ? { back: '#8e95a6', head: '#7d8496', face: '#7d8496', breast: '#b4a3c4', wing: '#6c7384', beak: '#e7c9a0' }
        : kind === 'wren' ? { back: '#9a6a3c', head: '#8a5c32', face: '#e8d6b4', breast: '#d9b98a', wing: '#7a4e28', beak: '#4a3a2a' } : SPECIES[kind];
      const b = api.sprite({ html: birdHTML(col, robin || Math.random() < 0.25), size: sz, x, y, z: 5 });
      b.data = { kind, robin, w: WEIGHT[kind] || 1, state: 'fly', t: 0, puff: 0, bob: 0, peck: rand(0.4, 1.2), face: 1 };
      b.data.flip = b.el.firstChild;
      b.data.body = b.data.flip.firstElementChild;
      b.data.wing = b.el.querySelector('.bf-wing');
      if (robin) b.el.style.filter = 'drop-shadow(0 0 8px rgba(255,210,120,.9))';
      if (member) {
        b.data.member = member;
        const face = api.family.avatar(member, Math.round(G.B * 0.42));
        Object.assign(face.style, { position: 'absolute', left: -G.B * 0.12 + 'px', top: -G.B * 0.05 + 'px' });
        b.el.append(face);
        b.el.style.filter = 'drop-shadow(0 0 10px rgba(255,190,230,.95))';
      } else if (!robin && ++birdNo % 3 === 0) api.family?.wear(b, undefined, { size: Math.round(G.B * 0.4), dx: -G.B * 0.32, dy: -G.B * 0.3 });
      birds.push(b);
      return b;
    }
    /** Send a bird to a side of a feeder (the other side if that one is full). */
    function callBird(f, side, { kind, member, life } = {}) {
      let sd = side, i = f.slots[sd].indexOf(null);
      if (i < 0) { sd = 1 - side; i = f.slots[sd].indexOf(null); }
      if (i < 0) return null;
      // the outer spots fill first, so the seed side really tips
      const free = f.slots[sd].map((b, k) => (b ? -1 : k)).filter(k => k >= 0);
      i = free[0];
      const fromLeft = sd === 0 ? Math.random() < 0.8 : Math.random() < 0.2;
      const b = makeBird(kind || nextSpecies(), fromLeft ? -G.B : api.W + G.B, rand(api.H * 0.03, api.H * 0.35), member);
      b.data.f = f; b.data.side = sd; b.data.slot = i;
      b.data.from = { x: b.x, y: b.y };
      b.data.dur = rand(0.85, 1.15);
      b.data.life = life || rand(6, 8.5) / (api.goalDone ? ch.speed : 1);
      f.slots[sd][i] = b;
      return b;
    }
    function unslot(b) {
      const d = b.data;
      if (d.f && d.f.slots[d.side][d.slot] === b) d.f.slots[d.side][d.slot] = null;
    }
    function leave(b, tipped) {
      const d = b.data;
      if (d.state === 'leave') return;
      unslot(b);
      d.state = 'leave';
      d.tipped = tipped;
      d.t = 0;
      d.from = { x: b.x, y: b.y };
      const right = d.side === 1;
      d.to = { x: right ? api.W + G.B * 1.5 : -G.B * 1.5, y: rand(-G.B, api.H * 0.25) };
      if (tipped) {
        // tipped off a steep feeder: a startled flutter, nothing lost but the combo
        d.puff = 1;
        api.sfx.whoosh();
        api.float(b.x, b.y - G.B * 0.5, '💨');
        if (api.goalDone) ch.miss();
      }
    }

    // a bird touches down: it's fed (a goal step) and the feeder tips its way
    function landed(b) {
      const d = b.data, f = d.f;
      d.state = 'perch';
      api.sfx.tick();
      // only seeds you scattered feed a bird: one that finds none just perches
      // (it still tips the feeder), so the feeder never plays by itself
      const fed = f.seeds[d.side] > 0;
      if (fed) { f.seeds[d.side]--; showSeeds(f); }
      const before = Math.abs(f.lastTorque ?? 0);
      const after = Math.abs(torque(f));
      d.puff = 0.6;
      if (!fed) { if (d.member) api.sfx.giggle(); return; }
      api.goalStep(d.member ? 2 : 1);
      const base = d.member ? 3 : d.robin ? 3 : 1;
      // a landing that keeps the feeder level (or brings it back) is skilled
      if (after < before - 0.01 || after < 0.12) ch.hit(base, b.x, b.y - G.B * 0.5, d.robin ? '#ff8a65' : '#fff3c4');
      else { if (api.goalDone) ch.miss(); api.addPoints(base, b.x, b.y - G.B * 0.5); }
      d.puff = 0.6;
      api.sfx.note(birdNo % 5);
    }

    // ---- taps: scatter seeds on a side of the feeder ----
    let lastCall = -9;
    function scatter(x, y) {
      let f = feeders[0];
      for (const q of feeders) if (Math.abs(q.hx - x) < Math.abs(f.hx - x)) f = q;
      const side = x < f.hx ? 0 : 1;
      f.seeds[side] = Math.min(6, f.seeds[side] + 2);
      showSeeds(f);
      api.sfx.tap();
      api.sfx.sleigh();
      const p = slotPos(f, side, 1);
      api.sparkle(p.x, p.y + G.B * 0.3, 6, ['#d9a066', '#f3d39b', '#b07a3c']);
      f.tiltV += (side ? 1 : -1) * 0.15; // a little nudge from the seeds
      // a bird comes for the seeds (not too many at once)
      if (api.time - lastCall > 0.6) { lastCall = api.time; callBird(f, side); }
    }
    api.onMiss((x, y) => { api.ripple(x, y); scatter(x, y); });

    // ---- the family ----
    // a cheer or a relative's turn: a bird with their face flies to the lighter side (it balances the feeder)
    const familyBird = m => {
      const f = pick(feeders);
      const side = torque(f) > 0 ? 0 : 1;
      callBird(f, side, { kind: pick(COMMON), member: m, life: 7 });
    };
    api.family?.onCheer(familyBird);
    api.family?.onTurn(familyBird);
    // a relative playing along: a few seeds scatter where they tapped
    api.family?.onTap((m, x, y) => { api.sparkle(x, y, 6, [m.color, '#d9a066', '#f3d39b']); });

    // one friendly blue tit is already waiting on the right, so the feeder leans: tap the left!
    const first = makeBird('bluetit', 0, 0);
    birdNo = 1;
    Object.assign(first.data, { f: feeders[0], side: 1, slot: 0, state: 'perch', life: 9 });
    feeders[0].slots[1][0] = first;
    first.data.face = -1;
    api.hint({ get x() { return feeders[0].hx - feeders[0].S * 0.33; }, get y() { return feeders[0].hy + feeders[0].S * 0.7; } });

    // birds also come by themselves, to the side with more seeds
    api.every(() => (api.goalDone ? ch.pick([2600, 2200, 1900, 1650, 1450]) : 2400), () => {
      const f = pick(feeders);
      const side = f.seeds[0] === f.seeds[1] ? (Math.random() < 0.5 ? 0 : 1) : f.seeds[0] > f.seeds[1] ? 0 : 1;
      callBird(f, side);
    }, 2000);

    // wind gusts from level 3
    let wind = 0, gustAt = 0;
    api.every(() => rand(3800, 6500), () => {
      if (!api.goalDone || ch.level < 3) return;
      const dir = Math.random() < 0.5 ? -1 : 1;
      wind = dir * ch.pick([0, 0, 1, 1.25, 1.5]);
      gustAt = api.time;
      api.sfx.whoosh();
    }, 4000);

    // the skilled bot counts the birds already flying in and sprinkles seeds on
    // the side that will be lighter; when the feeder will be level it waits
    let botTurn = 0;
    api.bot = () => {
      const f = feeders[botTurn++ % feeders.length];
      const t = weight(f, 1, true) - weight(f, 0, true);
      const birdsOn = f.slots[0].concat(f.slots[1]).filter(Boolean).length;
      if (Math.abs(t) < 0.3 && birdsOn >= 2 && api.time - lastCall < 2.5) return null;
      const side = Math.abs(t) < 0.3 ? (Math.random() < 0.5 ? 0 : 1) : t > 0 ? 0 : 1;
      const p = slotPos(f, side, 1);
      return { x: p.x, y: p.y, wait: 650 };
    };

    api.loop(dt => {
      const t = api.time;
      if (t - gustAt > 1.2) wind *= Math.pow(0.2, dt);

      for (const f of feeders) {
        f.s.scale += (1 - f.s.scale) * Math.min(1, dt * 6);
        // the see-saw: lean toward the heavier side, a spring back to level, damping, wind
        const tq = torque(f);
        f.lastTorque = tq;
        const target = clamp(tq * (api.goalDone ? 0.42 : 0.34), -0.6, 0.6);
        f.tiltV += ((target - f.tilt) * 14 - f.tiltV * 4.5 + wind * 2.2) * dt;
        f.tilt += f.tiltV * dt;
        f.tilt = clamp(f.tilt, -0.65, 0.65);
        f.swingEl.style.transform = `rotate(${f.tilt}rad)`;

        // too steep for a moment: the birds on the low end slide off with a flutter
        if (Math.abs(f.tilt) > TIP) {
          f.tipT += dt;
          if (f.tipT > 0.7) {
            f.tipT = 0.2;
            const low = f.tilt < 0 ? 0 : 1;
            const b = f.slots[low].find(q => q && q.data.state === 'perch');
            if (b) leave(b, true);
          }
        } else f.tipT = Math.max(0, f.tipT - dt);

        // a level feeder keeps the birds singing (combo!)
        const perched = [...f.slots[0], ...f.slots[1]].filter(b => b && b.data.state === 'perch');
        if (Math.abs(f.tilt) < LEVEL && perched.length >= 2) {
          f.songT += dt;
          if (f.songT > 1.25) {
            f.songT = 0;
            perched.forEach((b, i) => { b.data.puff = 1; api.after(i * 90, () => api.sfx.note(i + 2)); });
            const top = perched[0];
            ch.hit(Math.min(4, perched.length), f.hx, f.hy - G.B * 0.2, '#fff3c4');
            api.float(top.x + G.B * 0.35, top.y - G.B * 0.7, '🎶');
            api.sparkle(f.hx, f.hy + f.S * 0.6, 6, ['#ffe9a8', '#ffffff']);
          }
        } else f.songT = Math.max(0, f.songT - dt * 0.5);
      }

      for (let i = birds.length - 1; i >= 0; i--) {
        const b = birds[i];
        const d = b.data;
        d.puff = Math.max(0, d.puff - dt * 2.5);
        let flapping = false;
        if (d.state === 'fly') {
          d.t = Math.min(1, d.t + dt / d.dur);
          const to = slotPos(d.f, d.side, d.slot);
          const k = 1 - (1 - d.t) * (1 - d.t);
          const nx = d.from.x + (to.x - d.from.x) * k;
          const ny = d.from.y + (to.y - d.from.y) * k - Math.sin(d.t * Math.PI) * 60;
          d.face = nx >= b.x ? 1 : -1;
          b.x = nx; b.y = ny;
          b.rot = 0;
          flapping = true;
          if (d.t >= 1) landed(b);
        } else if (d.state === 'perch') {
          const to = slotPos(d.f, d.side, d.slot);
          b.x = to.x; b.y = to.y;
          b.rot = d.f.tilt;
          d.face = d.side ? -1 : 1;
          d.life -= dt;
          d.peck -= dt;
          if (d.peck <= 0) { d.bob = 1; d.peck = rand(0.6, 1.4); }
          if (d.life <= 0) leave(b, false);
        } else {
          d.t = Math.min(1, d.t + dt / (d.tipped ? 1.2 : 0.9));
          const k = d.t * d.t;
          d.face = d.to.x > d.from.x ? 1 : -1;
          b.x = d.from.x + (d.to.x - d.from.x) * k;
          b.y = d.from.y + (d.to.y - d.from.y) * k - Math.sin(d.t * Math.PI) * 30 + (d.tipped ? Math.sin(d.t * 30) * 6 : 0);
          b.rot *= 0.9;
          flapping = true;
          if (d.t >= 1) { birds.splice(i, 1); b.remove(); continue; }
        }
        d.bob = Math.max(0, d.bob - dt * 4);
        b.scale = 1 + d.puff * 0.25;
        d.flip.style.transform = d.face < 0 ? 'scaleX(-1)' : '';
        const singing = d.puff > 0;
        d.body.style.transform = `rotate(${singing ? -Math.sin(d.puff * Math.PI) * 18 : d.bob * 28}deg) translateY(${flapping ? Math.sin(t * 20) * 2 : 0}px)`;
        d.wing.style.transform = flapping ? `rotate(${Math.sin(t * 38 + i) * 55}deg)` : (singing ? `rotate(${Math.sin(t * 30) * 20}deg)` : '');
      }

      for (const f of flakes) {
        f.y += f.v * dt;
        f.x += wind * 0.12 * dt;
        if (f.y > 1.02) { f.y = -0.02; f.x = rand(0, 1); }
        if (f.x > 1.05) f.x -= 1.1; else if (f.x < -0.05) f.x += 1.1;
        f.el.style.transform = `translate(${f.x * api.W + Math.sin(t + f.w) * 14}px, ${f.y * api.H}px)`;
      }
    });
  },
};
