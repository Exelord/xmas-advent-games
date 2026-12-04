// Day 21: Ice Skater, SLALOM. You skate on a frozen pond at dusk and never
// stop gliding: tap the ice (or hold and drag) and your skater curves toward
// that spot, carving a line in the ice. Candy-cane gates stand on the pond;
// glide between the two canes and a frost flower blooms. The skill is
// STEERING: you set a heading, not a place, and the skater needs room to turn,
// so you plan a smooth line through the gates. Your family skates on the pond
// with you and twirls when you pass a gate.
// Before the present opens the gates are wide and face you, and a tap
// anywhere near a gate sends the skater straight through it, so little ones
// just tap. Rising challenge (after the present is open): you skate faster,
// the gates get narrower and turn every which way (so you must come round
// to them), the next gate after this one shows faintly so you can plan a
// line, and from 3 stars a gate melts if you take too long (the combo ends,
// nothing is lost). Golden gates are worth more.
// A relative's turn or a live cheer leaves a golden star with their face on
// the ice: skate over it to collect it.
import { h, rand, pick, clamp } from '../fx.js';
import { challenge } from '../challenge.js';
import * as sc from '../scenes.js';
import { avatar, randomCharacter } from '../character.js';
import { artURL } from '../art.js';


/** Who skates with you: relatives playing this door right now first, then the rest of the family. */
function skatingFriends(api, n) {
  const ms = api.family?.members || [];
  return [...ms.filter(m => m.playingNow), ...ms.filter(m => !m.playingNow)].slice(0, n);
}

export default {
  title: 'Ice Skater',
  icon: '⛸️',
  stars: [14, 35, 60],
  goal: { n: 10, icon: '⛸️' },
  music: 'holly',
  setup(api) {
    const stage = api.stage;
    const ch = challenge(api, { per: 5 });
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


    // ---------------------------------------------------------------- the pond
    // The skater stays inside an ellipse a little smaller than the pond.
    let cx = 0, cy = 0, rx = 0, ry = 0, portrait = false;
    const unitS = () => clamp(Math.min(api.W, api.H) / 560, 0.75, 1.15);
    let hz = 0; // horizon y in px
    function layout() {
      const W = api.W, H = api.H;
      const ox = cx, oy = cy, orx = rx, ory = ry;
      portrait = H > W * 1.1;
      cx = W / 2;
      if (portrait) { rx = W * 0.32; ry = Math.min(H * 0.27, W * 0.62); cy = H * 0.6; }
      else { rx = Math.min(W * 0.36, H * 0.8); ry = Math.min(H * 0.24, rx * 0.55); cy = H * 0.6; }
      // keep everyone at the same place on the pond after a resize
      if (orx) {
        const map = p => { p.x = cx + (p.x - ox) / orx * rx; p.y = cy + (p.y - oy) / ory * ry; };
        map(P); map(prev); if (T) map(T);
        for (const gt of gates) { map(gt); placeGate(gt); }
        for (const st of stars) map(st.s);
      }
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
    // how far out on the pond a point is: 0 centre, 1 the skating edge
    const norm = (x, y) => Math.hypot((x - cx) / (rx + 30), (y - cy) / (ry + 26));

    // ---------------------------------------------------------------- skaters
    const me = api.family?.me || randomCharacter();
    const faceOf = (m, size) => (api.family ? api.family.avatar(m, size) : avatar(m, size));
    function skaterSprite(who, size, z) {
      const s = api.sprite({ html: '', size, z });
      const body = h('div', { style: { position: 'relative', width: size + 'px', height: size + 'px', transition: 'transform .15s' } });
      const av = faceOf(who, size * 0.8);
      Object.assign(av.style, { position: 'absolute', left: size * 0.1 + 'px', top: 0 });
      body.append(av, h('img', { src: artURL('skate'), alt: '', draggable: 'false', style: { position: 'absolute', left: '50%', bottom: -size * 0.14 + 'px', width: size * 0.4 + 'px', height: size * 0.4 + 'px', transform: 'translateX(-50%)' } }));
      s.el.append(body);
      s.data = { body, spin: 0, face: 0 };
      return s;
    }
    function shadowSprite(size) {
      return api.sprite({ html: `<div style="width:${size}px;height:${size * 0.28}px;border-radius:50%;background:radial-gradient(ellipse, rgba(20,40,90,.35), transparent 70%)"></div>`, size, z: 1 });
    }
    const SIZE = () => clamp(Math.min(api.W, api.H) * 0.14, 52, 78);
    const skater = skaterSprite(me, SIZE(), 6);
    const skaterShadow = shadowSprite(SIZE());
    const friends = skatingFriends(api, 3).map((who, i) => {
      const s = skaterSprite(who, 40, 3);
      s.opacity = 0.95;
      return { s, sh: shadowSprite(40), id: who.id, a: (i / 3) * Math.PI * 2 + 0.6, w: rand(0.35, 0.5) * (i % 2 ? -1 : 1), k: rand(0.55, 0.8) };
    });
    function twirlSprite(s, big = false) {
      s.data.spin = big ? 1 : 0.7;
      s.data.spinLen = s.data.spin;
      s.scale = big ? 1.35 : 1.2;
    }
    function spinStep(s, dt) {
      if (s.data.spin > 0) {
        s.data.spin = Math.max(0, s.data.spin - dt);
        const t = 1 - s.data.spin / s.data.spinLen;
        s.rot = t * Math.PI * 4 * (s.data.spinLen >= 1 ? 1.5 : 1);
        if (s.data.spin === 0) s.rot = 0;
      }
      s.scale += (1 - s.scale) * Math.min(1, dt * 5);
    }

    // ---------------------------------------------------------------- steering
    const P = { x: 0, y: 0 }, prev = { x: 0, y: 0 };
    let heading = -Math.PI / 2, T = null;
    const speed = () => 140 * unitS() * (api.goalDone ? ch.speed : 1);
    const turnRate = () => (api.goalDone ? ch.pick([2.7, 2.6, 2.5, 2.45, 2.4]) : 3.4);
    function aim(x, y, snap) {
      T = { x, y };
      // little fingers: before the present a tap anywhere near the gate goes right through it
      const gt = gates[0];
      if (snap && gt && Math.hypot(gt.x - x, gt.y - y) < Math.min(api.W, api.H) * 0.45) {
        // aim past the gate's middle on the far side, so the line goes straight through
        const side = Math.sign((P.x - gt.x) * gt.nx + (P.y - gt.y) * gt.ny) || 1;
        T = { x: gt.x - gt.nx * side * 50, y: gt.y - gt.ny * side * 50, gate: gt };
      }
    }
    let dragging = false;
    let tapAt = -99; // the last time the player steered (a skater left alone earns no goal steps)
    api.onTap((x, y) => {
      tapAt = api.time;
      dragging = true;
      aim(x, y, !api.goalDone);
      api.sfx.tap();
      api.sparkle(x, y, 4, ['#ffffff', '#cfeaff']);
      return true;
    });
    function move(e) {
      if (!dragging || !api.running) return;
      const r = stage.getBoundingClientRect();
      aim(e.clientX - r.left, e.clientY - r.top, false);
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

    // ---------------------------------------------------------------- gates
    const gates = []; // gates[0] is the one to skate through, gates[1] (after the present) shows faintly
    const gapPx = () => (api.goalDone ? ch.pick([128, 112, 98, 86, 76]) : 170) * unitS();
    const caneHtml = gold => `<img src="${artURL('candyCane')}" alt="" draggable="false" style="width:100%;height:100%;display:block;${gold ? 'filter:sepia(1) saturate(4) hue-rotate(-12deg) brightness(1.15) drop-shadow(0 0 8px #ffd23f)' : 'filter:drop-shadow(0 0 6px rgba(255,255,255,.8))'}">`;
    function addGate() {
      const from = gates.length ? gates[gates.length - 1] : P;
      let x = 0, y = 0, tries = 0;
      do {
        const a = rand(0, Math.PI * 2), d = Math.sqrt(rand(0.05, 1)) * 0.62;
        x = cx + Math.cos(a) * rx * d; y = cy + Math.sin(a) * ry * d;
        tries++;
      } while (tries < 40 && (Math.hypot(x - from.x, y - from.y) < 150 * unitS() || Math.hypot(x - P.x, y - P.y) < 120 * unitS()));
      // before the present the gate faces the skater; after it, any way at all (from 2 stars)
      const toward = Math.atan2(y - from.y, x - from.x);
      const ang = api.goalDone && ch.level >= 2 ? rand(0, Math.PI) : toward;
      const gold = api.time > 4 && Math.random() < 0.12;
      const size = 54 * unitS();
      const gt = { x, y, nx: Math.cos(ang), ny: Math.sin(ang), gap: gapPx(), gold, age: 0, life: api.goalDone ? ch.pick([0, 0, 8, 6.5, 5.5]) : 0,
        a: api.sprite({ html: caneHtml(gold), size, z: 5 }), b: api.sprite({ html: caneHtml(gold), size, z: 5 }),
        rib: h('div', { 'aria-hidden': 'true', style: { position: 'absolute', left: 0, top: 0, height: '9px', marginTop: '-4px', zIndex: 4, pointerEvents: 'none', transformOrigin: '0 50%', borderRadius: '5px', boxShadow: '0 0 10px rgba(255, 255, 255, .8)',
          background: gold ? 'repeating-linear-gradient(90deg, #ffd23f 0 12px, #fff6c8 12px 24px)' : 'repeating-linear-gradient(90deg, #ff5d73 0 12px, #ffffff 12px 24px)' } }) };
      gt.b.el.style.transform = 'scaleX(-1)';
      stage.append(gt.rib);
      gt.a.scale = gt.b.scale = 0;
      gates.push(gt);
      placeGate(gt);
      return gt;
    }
    function placeGate(gt) {
      // the posts stand across the way through: along the gate line, perpendicular to its normal
      const px = -gt.ny, py = gt.nx, half = gt.gap / 2;
      gt.ax = gt.x + px * half; gt.ay = gt.y + py * half;
      gt.bx = gt.x - px * half; gt.by = gt.y - py * half;
      gt.a.x = gt.ax; gt.a.y = gt.ay - gt.a.size * 0.35;
      gt.b.x = gt.bx; gt.b.y = gt.by - gt.b.size * 0.35;
      Object.assign(gt.rib.style, { left: gt.ax + 'px', top: gt.ay + 'px', width: gt.gap + 'px', transform: `rotate(${Math.atan2(gt.by - gt.ay, gt.bx - gt.ax)}rad)` });
    }
    function dropGate(gt, passed) {
      gates.splice(gates.indexOf(gt), 1);
      gt.rib.remove();
      if (!passed) { gt.a.remove(); gt.b.remove(); return; }
      // the canes hop and fade
      for (const s of [gt.a, gt.b]) { s.data = { fade: 1 }; fading.push(s); }
    }
    const fading = [];
    function fillGates() {
      const want = api.goalDone ? 2 : 1;
      while (gates.length < want) addGate();
    }
    // did the blades cross the line between the canes this frame?
    function crossed(gt, x0, y0, x1, y1) {
      const d = (ax, ay, bx, by, cx2, cy2) => (bx - ax) * (cy2 - ay) - (by - ay) * (cx2 - ax);
      const s1 = d(gt.ax, gt.ay, gt.bx, gt.by, x0, y0), s2 = d(gt.ax, gt.ay, gt.bx, gt.by, x1, y1);
      const s3 = d(x0, y0, x1, y1, gt.ax, gt.ay), s4 = d(x0, y0, x1, y1, gt.bx, gt.by);
      return s1 * s2 < 0 && s3 * s4 < 0;
    }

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
      g.restore();
    }

    function pass(gt) {
      dropGate(gt, true);
      const base = gt.gold ? 5 : 3;
      ch.hit(base, gt.x, gt.y - 30, gt.gold ? '#ffd23f' : '#bfe8ff');
      if (dragging || api.time - tapAt < 8) api.goalStep();
      twirlSprite(skater, ch.combo > 0 && ch.combo % 5 === 0);
      api.sfx.whoosh();
      if (gt.gold) api.sfx.bonus(); else api.sfx.bell();
      api.sparkle(gt.x, gt.y, 14, gt.gold ? ['#ffd23f', '#fff6c8', '#ffffff'] : ['#ffffff', '#bfe8ff', '#ff9aa8', '#ffd6f0']);
      frostFlower(gt.x, gt.y, gt.gold);
      if (T && T.gate === gt) T = null;
      // a friend twirls along with you
      if (friends.length) {
        const f = pick(friends);
        twirlSprite(f.s);
        if (Math.random() < 0.5) api.float(f.s.x, f.s.y - f.s.size * 0.7, pick(['❤️', '✨', '👏']));
      }
      fillGates();
    }

    // ---------------------------------------------------------------- the family
    // a relative's turn or a live cheer: a golden star with their face lies on the ice (3 points)
    const stars = [];
    const familyStar = (m, emoji) => {
      const f = friends.find(q => q.id === m.id);
      if (f) { twirlSprite(f.s, true); api.float(f.s.x, f.s.y - f.s.size * 0.7, emoji || '❤️'); }
      if (!api.running || stars.length >= 2) return;
      // just ahead of the skater, so it's easy to reach
      let x = P.x + Math.cos(heading) * 140 * unitS(), y = P.y + Math.sin(heading) * 140 * unitS();
      if (norm(x, y) > 0.8) { x = cx + (x - cx) * 0.5; y = cy + (y - cy) * 0.5; }
      const s = api.sprite({ html: '', size: 56, z: 4 });
      s.el.style.filter = 'drop-shadow(0 0 10px #ffd23f)';
      const fc = faceOf(m, 44);
      Object.assign(fc.style, { position: 'absolute', left: '6px', top: '6px' });
      s.el.append(h('div', { style: { position: 'absolute', inset: 0, borderRadius: '50%', background: 'radial-gradient(circle, #fff7c2, #ffd23f 50%, rgba(255,190,40,0) 72%)', animation: 'flicker 1.2s ease-in-out infinite' } }), fc);
      s.x = x; s.y = y; s.scale = 0;
      stars.push({ s, m });
    };
    api.family?.onCheer(familyStar);
    api.family?.onTurn(m => familyStar(m, '⛸️'));
    // a relative playing along: frost sparkles where they skated
    api.family?.onTap((m, x, y) => api.sparkle(x, y, 7, [m.color, '#e0f4ff', '#ffffff']));

    // play-test bot: aim beyond the middle of the gate, on the far side from the skater
    api.bot = () => {
      const gt = gates[0];
      if (!gt) return null;
      const side = Math.sign((P.x - gt.x) * gt.nx + (P.y - gt.y) * gt.ny) || 1;
      return { x: gt.x - gt.nx * side * 70, y: gt.y - gt.ny * side * 70, hold: 30, wait: 180 };
    };

    // ---------------------------------------------------------------- start
    layout();
    addEventListener('resize', layout);
    api.onEnd(() => removeEventListener('resize', layout));
    P.x = cx; P.y = cy + ry * 0.7; prev.x = P.x; prev.y = P.y;
    heading = -Math.PI / 2;
    // the first gate stands straight ahead, under the hint hand
    {
      const gt = addGate();
      gt.x = cx; gt.y = cy - ry * 0.05; gt.nx = 0; gt.ny = -1;
      placeGate(gt);
      gt.a.scale = gt.b.scale = 1;
      api.hint({ x: gt.x, y: gt.y });
    }

    function placeSkaters(dt) {
      skater.x = P.x; skater.y = P.y - SIZE() * 0.35;
      skaterShadow.x = P.x; skaterShadow.y = P.y + SIZE() * 0.18;
      const fx = Math.cos(heading) > 0.1 ? -1 : Math.cos(heading) < -0.1 ? 1 : skater.data.face || 1;
      if (fx !== skater.data.face) { skater.data.face = fx; skater.data.body.style.transform = `scaleX(${fx})`; }
      for (const f of friends) {
        f.a += f.w * dt;
        const x = cx + Math.cos(f.a) * rx * f.k * (portrait ? 0.9 : 1.15);
        const y = cy + Math.sin(f.a) * ry * f.k * (portrait ? 1.1 : 0.9);
        const dx = -Math.sin(f.a) * f.w;
        f.s.x = x; f.s.y = y - 16;
        f.sh.x = x; f.sh.y = y + 8;
        const ff = dx > 0 ? -1 : 1;
        if (ff !== f.s.data.face) { f.s.data.face = ff; f.s.data.body.style.transform = `scaleX(${ff})`; }
      }
    }
    placeSkaters(0);

    let fadeT = 0;
    api.loop(dt => {
      // turn toward where you aimed (or, with nowhere to go, curve round along the edge)
      let want = heading;
      if (T) {
        want = Math.atan2(T.y - P.y, T.x - P.x);
        if (Math.hypot(T.x - P.x, T.y - P.y) < 22 && !T.gate) T = null;
      }
      const out = norm(P.x, P.y);
      if (out > 0.82) {
        // near the bank: lean back toward the middle of the pond
        const inward = Math.atan2(cy - P.y, cx - P.x);
        const k = clamp((out - 0.82) / 0.18, 0, 1);
        let d = Math.atan2(Math.sin(inward - want), Math.cos(inward - want));
        if (Math.abs(d) > Math.PI / 2) want += d * k * 0.9;
      }
      let diff = Math.atan2(Math.sin(want - heading), Math.cos(want - heading));
      const maxTurn = turnRate() * (out > 0.95 ? 2 : 1) * dt;
      heading += clamp(diff, -maxTurn, maxTurn);
      const sp = speed();
      prev.x = P.x; prev.y = P.y;
      P.x += Math.cos(heading) * sp * dt;
      P.y += Math.sin(heading) * sp * dt;
      // never off the ice
      const n2 = norm(P.x, P.y);
      if (n2 > 1) { P.x = cx + (P.x - cx) / n2; P.y = cy + (P.y - cy) / n2; }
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
      g.strokeStyle = 'rgba(255,255,255,.6)';
      g.lineWidth = 2;
      g.beginPath(); g.moveTo(prev.x, prev.y); g.lineTo(P.x, P.y); g.stroke();

      // gates: the first one glows, the next one waits faintly
      for (let i = gates.length - 1; i >= 0; i--) {
        const gt = gates[i];
        const live = i === 0;
        gt.age += dt;
        const target = live ? 1 : 0.7;
        gt.a.scale = gt.b.scale = Math.min(target, gt.a.scale + dt * 3);
        gt.a.opacity = gt.b.opacity = live ? 1 : 0.45;
        gt.rib.style.opacity = live ? 0.75 + Math.sin(api.time * 5) * 0.2 : 0.2;
        if (!live) continue;
        // before the present, gliding right by the middle counts too
        const near = !api.goalDone && Math.hypot(P.x - gt.x, P.y - gt.y) < gt.gap * 0.4;
        if (crossed(gt, prev.x, prev.y, P.x, P.y) || near) { pass(gt); continue; }
        if (gt.life && gt.age > gt.life) {
          // too slow: the gate melts away, a new one comes
          api.sfx.soft();
          api.sparkle(gt.x, gt.y, 6, ['#ffffff', '#cfeaff']);
          ch.miss();
          dropGate(gt, false);
          if (T && T.gate === gt) T = null;
          fillGates();
        }
      }
      for (let i = fading.length - 1; i >= 0; i--) {
        const s = fading[i];
        s.data.fade -= dt * 2.5;
        s.opacity = Math.max(0, s.data.fade);
        s.y -= 40 * dt;
        if (s.data.fade <= 0) { fading.splice(i, 1); s.remove(); }
      }
      // relatives' golden stars on the ice
      for (let i = stars.length - 1; i >= 0; i--) {
        const st = stars[i];
        st.s.scale = Math.min(1, st.s.scale + dt * 3);
        st.s.rot = Math.sin(api.time * 3) * 0.15;
        if (Math.hypot(st.s.x - P.x, st.s.y - P.y) < 44 * unitS() + 10) {
          stars.splice(i, 1);
          ch.hit(3, st.s.x, st.s.y - 30, '#ffd23f');
          if (dragging || api.time - tapAt < 8) api.goalStep();
          api.sfx.bonus();
          api.float(st.s.x, st.s.y - 60, '💛');
          api.sparkle(st.s.x, st.s.y, 12, ['#ffd23f', '#ffffff']);
          st.s.remove();
        }
      }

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
