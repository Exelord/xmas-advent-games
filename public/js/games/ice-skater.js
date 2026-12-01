// Day 21: Ice Skater. Timing on a path. You glide a figure-eight across a
// frozen pond at dusk. Glowing marks wait on the ice; tap when your blades are
// over one to twirl and draw a frost flower. A tap right on the mark is a
// "perfect" twirl (a bell, a star) and builds the combo; an early or late tap
// inside the ring still twirls and counts for the goal, but starts the combo
// again. Your family skates on the pond with you, twirls when you do, and
// spins with joy when they cheer you live.
// Rising challenge (after the present is open): you skate faster, the rings
// and the perfect spot shrink, marks come closer together, double marks (two
// rings) need two quick taps, and the figure changes: a trefoil (3 stars), a
// four-leaf clover (4 stars) and a pretzel loop (5 stars).
import { h, rand, pick, clamp } from '../fx.js';
import { challenge } from '../challenge.js';
import * as sc from '../scenes.js';
import { avatar, randomCharacter } from '../character.js';
import { artURL } from '../art.js';

// The figures the skater carves, as functions of u in [0, 2π] giving x, y in [-1, 1].
const SHAPES = [
  u => [Math.sin(u), Math.sin(2 * u)],                                        // figure-eight
  u => { const r = Math.cos(1.5 * u); return [r * Math.sin(u / 2), -r * Math.cos(u / 2)]; }, // trefoil
  u => { const r = Math.cos(2 * u); return [r * Math.cos(u), r * Math.sin(u)]; },            // four-leaf clover
  u => [Math.sin(3 * u), Math.sin(2 * u)],                                    // pretzel loop
];

/** Who skates with you: relatives playing this door right now first, then the rest of the family. */
function skatingFriends(api, n) {
  const ms = api.family?.members || [];
  return [...ms.filter(m => m.playingNow), ...ms.filter(m => !m.playingNow)].slice(0, n);
}

export default {
  title: 'Ice Skater',
  icon: '⛸️',
  stars: [14, 35, 60],
  goal: { n: 12, icon: '⛸️' },
  music: 'holly',
  setup(api) {
    const stage = api.stage;
    const ch = challenge(api, { per: 5, onLevel: lv => changeShape(ch.pick([0, 0, 1, 2, 3])) });
    const dpr = Math.min(1.25, window.devicePixelRatio || 1); // soft scenery: no need for full retina
    const layer = (style, ...kids) => { const el = h('div', { style: { position: 'absolute', pointerEvents: 'none', ...style } }, ...kids); stage.append(el); return el; };

    // ---------------------------------------------------------------- scenery
    sc.stars(stage, 36, 22);
    sc.moon(stage, '80%', '5%', 54);
    const duskGlow = layer({ left: '-10%', right: '-10%', height: '30%', zIndex: 0, background: 'radial-gradient(ellipse 60% 100% at 50% 100%, rgba(255, 170, 190, .45), transparent 70%)' });
    const hills = layer({ left: '-5%', right: '-5%', height: '12%', zIndex: 0, background: 'linear-gradient(180deg, #e9f0ff, #c9d8f0)', borderRadius: '50% 50% 0 0 / 100% 100% 0 0', opacity: 0.9 });
    const forest = layer({ left: 0, right: 0, height: '60px', zIndex: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', fontSize: '42px', filter: 'saturate(.6) brightness(.8)' });
    for (let i = 0; i < 14; i++) { const t = rand(34, 56); forest.append(h('img', { src: artURL('pine'), alt: '', draggable: 'false', style: { width: t + 'px', height: t + 'px', marginBottom: rand(-6, 4) + 'px' } })); }
    const cottages = layer({ left: '6%', height: '40px', zIndex: 0, display: 'flex', gap: '30px', alignItems: 'flex-end' });
    for (let i = 0; i < 2; i++) {
      const c = h('div', { style: { position: 'relative', width: '38px', height: '26px', background: '#3a2a3e', borderRadius: '2px' } });
      c.append(h('div', { style: { position: 'absolute', left: '-6px', right: '-6px', top: '-18px', height: '20px', background: '#f4f8ff', clipPath: 'polygon(50% 0, 100% 100%, 0 100%)' } }));
      c.append(h('div', { style: { position: 'absolute', left: '12px', top: '8px', width: '12px', height: '10px', background: '#ffc66b', boxShadow: '0 0 12px 4px rgba(255,180,80,.7)', animation: `flicker ${rand(2, 4)}s ease-in-out infinite` } }));
      cottages.append(c);
    }

    // the frozen pond
    const pond = layer({ zIndex: 0, borderRadius: '50%', overflow: 'hidden',
      background: 'radial-gradient(ellipse at 45% 35%, #e6f6ff 0%, #a9d4f5 35%, #6d9fd6 75%, #4f7fbf 100%)',
      boxShadow: '0 0 0 10px #f3f7ff, 0 0 0 14px rgba(200, 220, 245, .8), inset 0 8px 30px rgba(255,255,255,.6), inset 0 -20px 40px rgba(20, 50, 110, .35), 0 10px 30px rgba(0,0,0,.2)' });
    pond.append(h('div', { style: { position: 'absolute', left: '15%', top: '20%', width: '45%', height: '10%', borderRadius: '50%', background: 'rgba(255,255,255,.35)', transform: 'rotate(-12deg)', filter: 'blur(3px)' } }));
    pond.append(h('div', { style: { position: 'absolute', left: '50%', top: '55%', width: '30%', height: '6%', borderRadius: '50%', background: 'rgba(255,255,255,.25)', transform: 'rotate(-8deg)', filter: 'blur(2px)' } }));
    // moon reflected in the ice
    pond.append(h('div', { style: { position: 'absolute', left: '72%', top: '18%', width: '36px', height: '36px', borderRadius: '50%', background: 'rgba(255, 250, 225, .5)', filter: 'blur(4px)' } }));

    // the trail and frost flowers scratched into the ice
    const canvas = h('canvas', { style: { position: 'absolute', left: 0, top: 0, pointerEvents: 'none', zIndex: 1 } });
    stage.append(canvas);
    const g = canvas.getContext('2d');

    // lantern posts around the pond
    const lamps = [0, 1, 2, 3].map(() => {
      const el = layer({ zIndex: 2, width: '10px', height: '70px' });
      el.append(h('div', { style: { position: 'absolute', left: '3px', top: '14px', width: '4px', bottom: 0, background: '#2b2238', borderRadius: '2px' } }));
      el.append(h('div', { style: { position: 'absolute', left: '-6px', top: 0, width: '22px', height: '20px', borderRadius: '6px 6px 4px 4px', background: 'radial-gradient(circle, #fff6c8, #ffbf55)', boxShadow: '0 0 18px 8px rgba(255, 190, 90, .55), 0 0 60px 24px rgba(255, 190, 90, .18)', animation: `flicker ${rand(2.5, 4)}s ease-in-out infinite` } }));
      el.append(h('div', { style: { position: 'absolute', left: '-5px', top: '-7px', width: '20px', height: '8px', borderRadius: '10px 10px 2px 2px', background: '#f4f8ff' } }));
      return el;
    });

    // gently falling snow
    const flakes = [];
    for (let i = 0; i < 34; i++) {
      const s = rand(2, 5);
      const el = layer({ zIndex: 7, width: s + 'px', height: s + 'px', borderRadius: '50%', background: '#fff', opacity: rand(0.5, 0.95), left: 0, top: 0 });
      flakes.push({ el, x: rand(0, 1), y: rand(0, 1), v: rand(18, 40), sway: rand(0, 6) });
    }

    // ---------------------------------------------------------------- the path
    // A figure-eight around the pond, sampled so the skater moves at an even pace.
    let path = [], total = 1, cx = 0, cy = 0, rx = 0, ry = 0, portrait = false, shape = 0;
    function pointAt(u) {
      const [X, Y] = SHAPES[shape](u);
      return portrait ? { x: cx + rx * Y, y: cy + ry * X } : { x: cx + rx * X, y: cy + ry * Y };
    }
    function buildPath() {
      path = [];
      let L = 0, prev = pointAt(0);
      const N = 720;
      for (let i = 0; i <= N; i++) {
        const p = pointAt((i / N) * Math.PI * 2);
        L += Math.hypot(p.x - prev.x, p.y - prev.y);
        path.push({ x: p.x, y: p.y, L });
        prev = p;
      }
      total = L;
    }
    function at(L) {
      L = ((L % total) + total) % total;
      let lo = 0, hi = path.length - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (path[m].L < L) lo = m; else hi = m; }
      const a = path[lo], b = path[hi];
      const t = (L - a.L) / Math.max(0.001, b.L - a.L);
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, dx: b.x - a.x };
    }

    let hz = 0; // horizon y in px
    function layout() {
      const W = api.W, H = api.H;
      const oldTotal = total;
      portrait = H > W * 1.1;
      cx = W / 2;
      if (portrait) { rx = W * 0.3; ry = Math.min(H * 0.27, W * 0.62); cy = H * 0.6; }
      else { rx = Math.min(W * 0.34, H * 0.75); ry = Math.min(H * 0.21, rx * 0.5); cy = H * 0.6; }
      buildPath();
      // keep everyone at the same place along the eight after a resize
      const k = oldTotal > 1 ? total / oldTotal : 1;
      pos *= k; lastMarkL *= k;
      for (const m of marks) { m.L *= k; const p = at(m.L); m.s.x = p.x; m.s.y = p.y; }
      const pw = rx * 2 + 120, ph = ry * 2 + 110;
      Object.assign(pond.style, { left: cx - pw / 2 + 'px', top: cy - ph / 2 + 'px', width: pw + 'px', height: ph + 'px' });
      hz = Math.max(H * 0.16, cy - ph / 2 - 34);
      stage.style.background = `linear-gradient(180deg, #0b1236 0px, #27296a ${hz * 0.5}px, #77508c ${hz * 0.85}px, #e7a9a8 ${hz}px, #f3f7ff ${hz + 1}px, #d4e2f5 100%)`;
      Object.assign(duskGlow.style, { top: hz - H * 0.3 + 'px' });
      Object.assign(hills.style, { top: hz - H * 0.03 + 'px' });
      Object.assign(forest.style, { top: hz - 52 + 'px' });
      Object.assign(cottages.style, { top: hz - 34 + 'px' });
      const lampAt = portrait
        ? [[cx - pw / 2 - 4, cy - ph * 0.25], [cx + pw / 2 - 6, cy - ph * 0.25], [cx - pw / 2 - 4, cy + ph * 0.2], [cx + pw / 2 - 6, cy + ph * 0.2]]
        : [[cx - pw * 0.42, cy - ph / 2 - 50], [cx + pw * 0.42, cy - ph / 2 - 50], [cx - pw / 2 - 20, cy + ph * 0.1], [cx + pw / 2 + 10, cy + ph * 0.1]];
      lamps.forEach((el, i) => Object.assign(el.style, { left: lampAt[i][0] + 'px', top: lampAt[i][1] + 'px' }));
      canvas.width = W * dpr; canvas.height = H * dpr;
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // ---------------------------------------------------------------- skaters
    const me = api.family?.me || randomCharacter();
    const faceOf = (m, size) => (api.family ? api.family.avatar(m, size) : avatar(m, size));
    function skaterSprite(ch, size, z) {
      const s = api.sprite({ html: '', size, z });
      const body = h('div', { style: { position: 'relative', width: size + 'px', height: size + 'px', transition: 'transform .15s' } });
      const av = faceOf(ch, size * 0.8);
      Object.assign(av.style, { position: 'absolute', left: size * 0.1 + 'px', top: 0 });
      body.append(av, h('img', { src: artURL('skate'), alt: '', draggable: 'false', style: { position: 'absolute', left: '50%', bottom: -size * 0.14 + 'px', width: size * 0.4 + 'px', height: size * 0.4 + 'px', transform: 'translateX(-50%)' } }));
      s.el.append(body);
      s.data = { body, spin: 0 };
      return s;
    }
    function shadowSprite(size) {
      const s = api.sprite({ html: `<div style="width:${size}px;height:${size * 0.28}px;border-radius:50%;background:radial-gradient(ellipse, rgba(20,40,90,.35), transparent 70%)"></div>`, size, z: 1 });
      return s;
    }

    const SIZE = () => clamp(Math.min(api.W, api.H) * 0.15, 56, 84);
    const skater = skaterSprite(me, SIZE(), 6);
    const skaterShadow = shadowSprite(SIZE());

    const friends = skatingFriends(api, 3).map((ch, i) => {
      const s = skaterSprite(ch, 40, 3);
      s.opacity = 0.95;
      const sh = shadowSprite(40);
      return { s, sh, id: ch.id, a: (i / 3) * Math.PI * 2 + 0.6, w: rand(0.35, 0.5) * (i % 2 ? -1 : 1), k: rand(0.55, 0.8) };
    });

    function twirlSprite(s, big = false) {
      s.data.spin = big ? 1 : 0.7;
      s.data.spinLen = s.data.spin;
      s.scale = big ? 1.35 : 1.2;
    }
    function bubble(s, emoji) {
      api.float(s.x, s.y - s.size * 0.7, emoji);
    }

    // a live cheer from a relative: they twirl for you, and a bonus mark with
    // their face appears just ahead of you on the ice
    const familyMark = (m, emoji) => {
      const f = friends.find(q => q.id === m.id);
      if (f) { twirlSprite(f.s, true); bubble(f.s, emoji || '❤️'); api.sparkle(f.s.x, f.s.y, 10); }
      if (!api.running) return;
      let L = pos + speed() * 1.5;
      while (marks.some(k => Math.abs(k.L - L) < 90)) L += 90;
      const mk = addMark(L, true, m);
      lastMarkL = Math.max(lastMarkL, L);
      mk.s.scale = 0.2;
    };
    api.family?.onCheer(familyMark);
    // a relative's turn: they twirl beside you and leave a glowing mark with their face ahead on the ice
    api.family?.onTurn(m => familyMark(m, '⛸️'));
    // a relative playing along: frost sparkles where they twirled
    api.family?.onTap((m, x, y) => api.sparkle(x, y, 7, [m.color, '#e0f4ff', '#ffffff']));

    // ---------------------------------------------------------------- marks
    let pos = 0;           // skater's distance along the path (px)
    const marks = [];
    let lastMarkL = 0;
    let twirls = 0;
    // level 1 (until the present is open) stays gentle: no speeding up with the clock
    const speed = () => 150 * ch.speed * (api.goalDone ? 1 + 0.12 * api.progress : 1) * clamp(Math.min(api.W, api.H) / 560, 0.75, 1.15);
    // px between the skater's blades and a mark that still counts, and the perfect spot
    const HIT = () => clamp(SIZE() * 0.95, 58, 78) * ch.pick([1, 0.9, 0.8, 0.7, 0.62]);
    const PERFECT = () => ch.pick([24, 20, 17, 14, 12]);

    function addMark(L, gold = false, from = null, need = 1) {
      const size = 74;
      const s = api.sprite({ html: '', size, z: 4 });
      const glow = h('div', { style: { position: 'absolute', inset: '14%', borderRadius: '50%', background: gold ? 'radial-gradient(circle, #fff7c2, #ffd23f 45%, rgba(255, 190, 40, 0) 72%)' : 'radial-gradient(circle, #ffffff, #bfe8ff 40%, rgba(120, 200, 255, 0) 72%)', animation: 'flicker 1.2s ease-in-out infinite' } });
      const ring = h('div', { style: { position: 'absolute', inset: 0, borderRadius: '50%', border: `3px solid ${gold ? '#ffe27a' : '#ffffff'}`, boxShadow: `0 0 12px ${gold ? '#ffd23f' : '#9fd8ff'}` } });
      const icon = h('div', { class: 'emoji', style: { position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: '30px' } }, from ? faceOf(from, 40) : gold ? '❄️' : '✨');
      s.el.append(glow, ring, icon);
      // a double mark: a second ring inside, two quick taps
      let ring2 = null;
      if (need > 1) {
        ring2 = h('div', { style: { position: 'absolute', inset: '16%', borderRadius: '50%', border: '3px solid #ffb3e6', boxShadow: '0 0 10px #ff9ad5' } });
        s.el.append(ring2);
      }
      const p = at(L);
      s.x = p.x; s.y = p.y; s.scale = 0;
      s.data = { ring, gold };
      const m = { s, L, gold, age: 0, need, taps: 0, best: Infinity, ring2 };
      marks.push(m);
      marks.sort((a, b) => a.L - b.L);
      if (!from) lastMarkL = L;
      return m;
    }

    function nextGap() {
      const secs = api.goalDone ? ch.pick([2.2, 1.9, 1.65, 1.45, 1.3]) + rand(-0.2, 0.25) : rand(1.8, 2.3);
      return speed() * secs;
    }
    function fillMarks() {
      while (marks.length < 3) {
        let L = lastMarkL + nextGap();
        // keep marks apart on screen (the eight crosses itself in the middle)
        for (let tries = 0; tries < 6; tries++) {
          const p = at(L);
          if (!marks.some(m => Math.hypot(m.s.x - p.x, m.s.y - p.y) < 110)) break;
          L += 60;
        }
        const dbl = ch.level >= 2 && Math.random() < ch.pick([0, 0.25, 0.3, 0.35, 0.4]);
        addMark(L, !dbl && api.time > 4 && Math.random() < 0.12, null, dbl ? 2 : 1);
      }
    }

    function removeMark(m, hit) {
      marks.splice(marks.indexOf(m), 1);
      if (!hit) { m.s.data.fade = 1; fading.push(m.s); return; }
      m.s.remove();
    }
    const fading = [];

    function frostFlower(x, y, gold) {
      g.save();
      g.translate(x, y);
      g.strokeStyle = gold ? 'rgba(255, 225, 120, .9)' : 'rgba(255, 255, 255, .9)';
      g.shadowColor = gold ? '#ffd23f' : '#bfe8ff';
      g.shadowBlur = 8;
      g.lineWidth = 2;
      const arms = 6, r = 26;
      for (let i = 0; i < arms; i++) {
        g.rotate((Math.PI * 2) / arms);
        g.beginPath();
        g.moveTo(0, 0); g.lineTo(r, 0);
        g.moveTo(r * 0.55, 0); g.lineTo(r * 0.8, -7);
        g.moveTo(r * 0.55, 0); g.lineTo(r * 0.8, 7);
        g.stroke();
      }
      // the curl the blades carve as you spin
      g.beginPath();
      for (let a = 0; a < Math.PI * 4; a += 0.2) { const rr = 6 + a * 3; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.55); }
      g.globalAlpha = 0.5;
      g.stroke();
      g.restore();
    }

    // perfect: points × level × combo, and the combo grows; early or late: a
    // twirl all the same (it counts for the goal) but the combo starts again
    function twirl(m, dist) {
      removeMark(m, true);
      twirls++;
      const perfect = dist < PERFECT();
      const dbl = m.need > 1;
      const base = m.gold ? 5 : dbl ? 4 : 3;
      if (perfect) ch.hit(base, m.s.x, m.s.y - 30, m.gold ? '#ffd23f' : '#bfe8ff');
      else { ch.miss(); api.addPoints(m.gold || dbl ? 2 : 1, m.s.x, m.s.y - 30); }
      const combo = perfect ? ch.combo : 0;
      twirlSprite(skater, dbl || (combo && combo % 5 === 0));
      api.sfx.whoosh();
      if (m.gold) api.sfx.bonus(); else if (perfect) api.sfx.bell(); else api.sfx.chime();
      if (perfect && !m.gold) api.float(m.s.x, m.s.y - 70, '🌟');
      api.sparkle(skater.x, skater.y, 14, m.gold ? ['#ffd23f', '#fff6c8', '#ffffff'] : ['#ffffff', '#bfe8ff', '#9fd8ff', '#ffd6f0']);
      frostFlower(m.s.x, m.s.y, m.gold);
      api.goalStep();
      // a friend nearby twirls along with you
      if (friends.length) {
        const f = pick(friends);
        twirlSprite(f.s);
        if (Math.random() < 0.5) bubble(f.s, pick(['❤️', '😄', '✨', '👏']));
      }
      // five perfect in a row: everyone on the pond spins together
      if (combo && combo % 5 === 0) {
        api.after(250, () => {
          api.sfx.win();
          api.addPoints(5, skater.x, skater.y - 60, '#ff9ad5');
          friends.forEach((f, i) => api.after(i * 90, () => { twirlSprite(f.s, true); api.sparkle(f.s.x, f.s.y, 8); }));
        });
      }
    }

    // every tap: twirl if you are over a mark, otherwise a little swish on the ice
    api.onTap((x, y) => {
      // measure from the skater's blades on the ice (the sprite floats above them)
      const feet = at(pos);
      let best = null, bd = Infinity;
      for (const m of marks) {
        const d = Math.hypot(m.s.x - feet.x, m.s.y - feet.y);
        if (d < bd) { bd = d; best = m; }
      }
      if (best && bd <= HIT()) {
        best.best = Math.min(best.best, bd);
        if (++best.taps < best.need) {
          // first ring of a double mark: a quick hop, tap again!
          api.sfx.chime();
          best.ring2?.remove();
          best.ring2 = null;
          skater.scale = 1.15;
          api.sparkle(best.s.x, best.s.y, 6, ['#ffb3e6', '#ffffff']);
        } else twirl(best, best.best);
      } else {
        ch.miss();
        api.sfx.tap();
        api.sparkle(x, y, 5, ['#ffffff', '#cfeaff']);
        skater.scale = Math.max(skater.scale, 1.08);
      }
      return true;
    });

    // a new figure for the next level: the skater carries on from where they are
    function changeShape(next) {
      if (next === shape) return;
      const here = at(pos);
      shape = next;
      buildPath();
      let bi = 0, bd = Infinity;
      for (let i = 0; i < path.length; i++) {
        const d = Math.hypot(path[i].x - here.x, path[i].y - here.y);
        if (d < bd) { bd = d; bi = i; }
      }
      pos = path[bi].L;
      prev = at(pos);
      while (marks.length) removeMark(marks[0], false);
      lastMarkL = pos + speed() * 0.6;
      g.clearRect(0, 0, api.W, api.H);
      api.sfx.whoosh();
      twirlSprite(skater, true);
      api.sparkle(skater.x, skater.y, 16, ['#ffffff', '#bfe8ff', '#ffd6f0']);
      friends.forEach((f, i) => api.after(i * 120, () => twirlSprite(f.s, true)));
    }

    // play-test bot: tap when the blades are right over the next mark
    api.bot = () => {
      const sp = speed();
      const m = marks.find(k => k.L - pos > -HIT() * 0.5);
      if (!m) return null;
      const ahead = m.L - pos - sp * 0.02;
      const P = PERFECT();
      if (m.need > 1 && m.taps === 0) return ahead < P * 0.9 && ahead > -P * 0.2 ? { x: skater.x, y: skater.y, hold: 20, wait: 0 } : null;
      return Math.abs(ahead) < P * 0.45 ? { x: skater.x, y: skater.y, hold: 30, wait: 120 } : null;
    };

    // ---------------------------------------------------------------- start
    layout();
    addEventListener('resize', layout);
    api.onEnd(() => removeEventListener('resize', layout));
    pos = total * 0.02;
    const first = addMark(pos + speed() * 1.8);
    first.s.scale = 1;
    lastMarkL = first.L;
    fillMarks();
    for (const m of marks) m.s.scale = 1;
    api.hint(first.s);

    function placeSkaters(dt) {
      const p = at(pos);
      skater.x = p.x; skater.y = p.y - SIZE() * 0.35;
      skaterShadow.x = p.x; skaterShadow.y = p.y + SIZE() * 0.18;
      if (Math.abs(p.dx) > 0.05) skater.data.body.style.transform = p.dx > 0 ? 'scaleX(-1)' : 'scaleX(1)';
      for (const f of friends) {
        f.a += f.w * dt;
        const x = cx + Math.cos(f.a) * rx * f.k * (portrait ? 0.9 : 1.15);
        const y = cy + Math.sin(f.a) * ry * f.k * (portrait ? 1.1 : 0.9);
        const dx = -Math.sin(f.a) * f.w;
        f.s.x = x; f.s.y = y - 16;
        f.sh.x = x; f.sh.y = y + 8;
        f.s.data.body.style.transform = dx > 0 ? 'scaleX(-1)' : 'scaleX(1)';
      }
    }
    placeSkaters(0);

    function spinStep(s, dt) {
      if (s.data.spin > 0) {
        s.data.spin = Math.max(0, s.data.spin - dt);
        const t = 1 - s.data.spin / s.data.spinLen;
        s.rot = t * Math.PI * 4 * (s.data.spinLen >= 1 ? 1.5 : 1);
        if (s.data.spin === 0) s.rot = 0;
      }
      s.scale += (1 - s.scale) * Math.min(1, dt * 5);
    }

    let prev = at(pos);
    let fadeT = 0;
    api.loop(dt => {
      const sp = speed();
      pos += sp * dt;
      placeSkaters(dt);
      spinStep(skater, dt);
      for (const f of friends) spinStep(f.s, dt);

      // the ice remembers where you skated (fading slowly, a little every half second)
      fadeT += dt;
      if (fadeT > 0.5) {
        fadeT = 0;
        g.globalCompositeOperation = 'destination-out';
        g.fillStyle = 'rgba(0,0,0,.06)';
        g.fillRect(0, 0, api.W, api.H);
        g.globalCompositeOperation = 'source-over';
      }
      const p = at(pos);
      if (Math.hypot(p.x - prev.x, p.y - prev.y) < 40) {
        g.strokeStyle = 'rgba(255,255,255,.55)';
        g.lineWidth = 2;
        g.beginPath(); g.moveTo(prev.x, prev.y); g.lineTo(p.x, p.y); g.stroke();
      }
      prev = p;

      // marks grow in, their ring tightens as you glide closer, then melt if passed
      for (let i = marks.length - 1; i >= 0; i--) {
        const m = marks[i];
        m.age += dt;
        m.s.scale = Math.min(1, m.s.scale + dt * 3);
        const ahead = m.L - pos;
        const ring = clamp(ahead / (sp * 1.2), 0, 1);
        m.s.data.ring.style.transform = `scale(${1 + ring * 0.9})`;
        m.s.data.ring.style.opacity = 0.4 + (1 - ring) * 0.6;
        if (ahead < -HIT()) {
          // a double mark with one tap still twirls (late), a missed mark just melts
          if (m.taps > 0) twirl(m, Infinity);
          else { ch.miss(); removeMark(m, false); }
        }
      }
      for (let i = fading.length - 1; i >= 0; i--) {
        const s = fading[i];
        s.data.fade -= dt * 2;
        s.opacity = Math.max(0, s.data.fade);
        s.scale = 0.6 + 0.4 * s.data.fade;
        if (s.data.fade <= 0) { fading.splice(i, 1); s.remove(); }
      }
      fillMarks();

      for (const f of flakes) {
        f.y += (f.v * dt) / api.H;
        if (f.y > 1) { f.y = -0.02; f.x = rand(0, 1); }
        const x = f.x * api.W + Math.sin(api.time * 0.8 + f.sway) * 12;
        f.el.style.transform = `translate(${x}px, ${f.y * api.H}px)`;
      }
    });

    // snow already in place before the round starts
    for (const f of flakes) f.el.style.transform = `translate(${f.x * api.W}px, ${f.y * api.H}px)`;
  },
};
