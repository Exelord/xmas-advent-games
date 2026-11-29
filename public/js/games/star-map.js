// Day 11: Star Map. Connect the dots in order. A snowy hilltop on a clear
// Christmas night. One star in the sky pulses; tap it and a golden thread
// joins it to the last one. Join them all and a picture appears in the sky (a
// star, a tree, a bell...), then it floats up to join the other
// constellations. Missed taps send stardust to the waiting star, so even the
// smallest stargazer always finishes a picture.
// Rising challenge (after the present): the pulsing hint goes away (first a
// faint glow and order numbers, then numbers only, no dotted outline), the
// pictures get bigger (more stars to join), the waiting stars twinkle out if
// you dawdle (the combo starts again), and shooting stars become bonuses that
// join the next stars for you. Tapping a wrong star ends the combo.
import { h, rand, pick } from '../fx.js';
import * as sc from '../scenes.js';
import { artHTML } from '../art.js';
import { challenge } from '../challenge.js';

// Pictures, as points in a 0..1 box, joined in order. `closed` joins the last
// point back to the first; `extra` lines appear when the picture is finished.
const SHAPES = [
  { emoji: '⭐', closed: true, pts: [[0.5, 0.04], [0.79, 0.93], [0.03, 0.38], [0.97, 0.38], [0.21, 0.93]] },
  { emoji: '🎄', closed: true, pts: [[0.5, 0.02], [0.72, 0.36], [0.6, 0.36], [0.84, 0.74], [0.16, 0.74], [0.4, 0.36], [0.28, 0.36]], extra: [[[0.45, 0.74], [0.45, 0.94]], [[0.55, 0.74], [0.55, 0.94]], [[0.45, 0.94], [0.55, 0.94]]] },
  { emoji: '🔔', closed: true, pts: [[0.5, 0.06], [0.7, 0.2], [0.74, 0.56], [0.9, 0.8], [0.1, 0.8], [0.26, 0.56], [0.3, 0.2]], extra: [[[0.5, 0.8], [0.5, 0.94]]] },
  { emoji: '🏠', closed: true, pts: [[0.5, 0.06], [0.92, 0.44], [0.8, 0.44], [0.8, 0.94], [0.2, 0.94], [0.2, 0.44], [0.08, 0.44]], extra: [[[0.42, 0.94], [0.42, 0.68]], [[0.42, 0.68], [0.58, 0.68]], [[0.58, 0.68], [0.58, 0.94]]] },
  { emoji: '❤️', closed: true, pts: [[0.5, 0.3], [0.3, 0.08], [0.08, 0.24], [0.14, 0.52], [0.5, 0.92], [0.86, 0.52], [0.92, 0.24], [0.7, 0.08]] },
  { emoji: '🌙', closed: true, pts: [[0.62, 0.04], [0.3, 0.14], [0.12, 0.5], [0.3, 0.86], [0.62, 0.96], [0.44, 0.74], [0.38, 0.5], [0.44, 0.26]] },
  { emoji: '🎁', closed: true, pts: [[0.12, 0.38], [0.5, 0.38], [0.88, 0.38], [0.88, 0.96], [0.5, 0.96], [0.12, 0.96]], extra: [[[0.5, 0.38], [0.5, 0.96]], [[0.5, 0.38], [0.3, 0.12]], [[0.3, 0.12], [0.42, 0.38]], [[0.5, 0.38], [0.7, 0.12]], [[0.7, 0.12], [0.58, 0.38]]] },
];

const SVGNS = 'http://www.w3.org/2000/svg';
function svgEl(tag, attrs) {
  const el = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

const STAR_HTML = `<div style="position:relative;width:100%;height:100%">
  <div style="position:absolute;inset:-10%;border-radius:50%;border:3px solid rgba(255,220,130,.9);opacity:0"></div>
  <div style="position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle, rgba(255,250,220,1) 0 10%, rgba(255,214,120,.55) 30%, transparent 68%)"></div>
  <div style="position:absolute;inset:16%;background:#fffbe6;clip-path:polygon(50% 0,58% 42%,100% 50%,58% 58%,50% 100%,42% 58%,0 50%,42% 42%)"></div>
  <div class="sm-num" style="position:absolute;left:62%;top:58%;font:700 22px/1 system-ui,sans-serif;color:#cfe0ff;text-shadow:0 1px 3px #000;display:none"></div>
</div>`;

// bigger pictures at higher levels: an extra star in the middle of each long edge
function densify(pts, closed, minLen) {
  const out = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    out.push(pts[i]);
    if (i === n - 1 && !closed) break;
    const a = pts[i], b = pts[(i + 1) % n];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) >= minLen) out.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
  }
  return out;
}

export default {
  title: 'Star Map',
  icon: '🔭',
  goal: { n: 3, icon: '✨' },
  stars: [15, 50, 100],
  music: 'dingdong',
  background: 'linear-gradient(180deg, #03061a 0%, #0b1440 45%, #1d2f6b 80%, #2c4583 100%)',
  setup(api) {
    const { stage } = api;
    const ch = challenge(api, { per: 8 });
    const hard = () => api.goalDone && ch.level >= 2;
    const layer = (style, html = '') => {
      const el = h('div', { html, style: { position: 'absolute', pointerEvents: 'none', zIndex: 0, ...style } });
      stage.append(el);
      return el;
    };

    // ---- the night: milky way, stars, a snowy hill with a cosy cabin ----
    layer({ left: '-30%', right: '-30%', top: '18%', height: '26%', transform: 'rotate(-18deg)',
      background: 'linear-gradient(180deg, transparent, rgba(150,170,255,.13) 30%, rgba(255,220,250,.16) 50%, rgba(150,170,255,.13) 70%, transparent)' });
    sc.stars(stage, 110, 85);
    layer({ left: '-10%', right: '-10%', bottom: 0, height: '24%', background: 'linear-gradient(180deg, #eef4ff, #b9cbe6)',
      borderRadius: '50% 50% 0 0 / 60% 60% 0 0', boxShadow: '0 -8px 40px rgba(170,200,255,.25)' });
    layer({ left: '-20%', width: '70%', bottom: 0, height: '15%', background: 'linear-gradient(180deg, #dfe9fa, #a9bedf)', borderRadius: '50% 50% 0 0' });
    for (const [l, b, s] of [['3%', '12%', 44], ['12%', '9%', 58], ['86%', '13%', 50], ['93%', '9%', 40]]) {
      layer({ left: l, bottom: b, fontSize: s + 'px', lineHeight: 1, filter: 'brightness(.55) saturate(.8)' }, '🌲');
    }
    // cabin with a warm window and chimney smoke
    const cabin = layer({ right: '14%', bottom: '11%', width: '74px', height: '48px', background: 'linear-gradient(180deg, #6b3f22, #4a2a15)', borderRadius: '3px', boxShadow: '0 0 30px rgba(255,170,80,.25)' },
      `<div style="position:absolute;left:-10%;right:-10%;top:-30px;height:32px;background:#f4f8ff;clip-path:polygon(50% 0,100% 100%,0 100%)"></div>
       <div style="position:absolute;left:62%;top:-34px;width:12px;height:22px;background:#5a3420"></div>
       <div style="position:absolute;left:14%;top:26%;width:26%;height:36%;background:#ffcf73;box-shadow:0 0 16px 5px rgba(255,180,80,.75);border-radius:2px;animation:flicker 3s ease-in-out infinite"></div>
       <div style="position:absolute;right:14%;bottom:0;width:20%;height:58%;background:#3a1f0e;border-radius:3px 3px 0 0"></div>`);
    const smoke = [];
    for (let i = 0; i < 4; i++) {
      const p = h('div', { style: { position: 'absolute', left: '66%', top: '-40px', width: '14px', height: '14px', borderRadius: '50%', background: 'rgba(220,230,255,.35)', filter: 'blur(2px)' } });
      cabin.append(p);
      smoke.push(p);
    }
    layer({ left: '24%', bottom: '17%', lineHeight: 0 }, artHTML('telescope', 46));
    layer({ left: '33%', bottom: '15%', lineHeight: 0 }, artHTML('snowman', 48));

    // the family stargazing together on the hill: whoever is playing this
    // door right now (or already opened it) sits in the snow beside you
    const gazers = layer({ left: '4%', right: '30%', bottom: '3%', height: '48px', display: 'flex', gap: '6px', justifyContent: 'center', alignItems: 'flex-end' });
    function showGazers(members = api.family?.members || []) {
      const rank = m => (m.playingNow ? 0 : m.opened ? 1 : m.online ? 2 : 3);
      const who = [...members].sort((a, b) => rank(a) - rank(b)).slice(0, 4);
      gazers.replaceChildren(...who.map(m => {
        const f = api.family.avatar(m, 40);
        f.style.opacity = m.playingNow || m.opened || m.online ? '1' : '.7';
        return f;
      }));
    }
    if (api.family) { showGazers(); api.family.onPresence(showGazers); }

    // ---- the sky map ----
    const box = { x: 0, y: 0, s: 100 };
    const minis = []; // finished constellations along the top
    function miniRect(i) {
      const m = Math.min(api.W / 6.4, api.H * 0.12);
      return { x: (i + 0.5) * api.W / 6 - m / 2, y: api.H * 0.025, s: m };
    }
    function place(el, r) { Object.assign(el.style, { left: r.x + 'px', top: r.y + 'px', width: r.s + 'px', height: r.s + 'px' }); }

    let shape = null; // { def, wrap, svg, guide, stars, k, assisted }
    let shapeNo = 0;
    let busy = true;
    let dust = 0;

    function layout() {
      const s = Math.min(api.W * 0.8, api.H * 0.54);
      box.s = s; box.x = (api.W - s) / 2; box.y = api.H * 0.17;
      if (shape && !shape.flying) {
        place(shape.wrap, box);
        for (const st of shape.stars) { st.x = box.x + st.data.p[0] * s; st.y = box.y + st.data.p[1] * s; }
      }
      minis.forEach((m, i) => place(m, miniRect(i)));
    }
    addEventListener('resize', layout);
    api.onEnd(() => removeEventListener('resize', layout));

    function line(svg, a, b, attrs = {}) {
      const l = svgEl('line', { x1: a[0] * 100, y1: a[1] * 100, x2: b[0] * 100, y2: b[1] * 100, stroke: '#ffe7a3', 'stroke-width': 3, 'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke', ...attrs });
      svg.append(l);
      return l;
    }

    const drawing = []; // lines growing toward their end point
    function drawLine(a, b) {
      const l = line(shape.svg, a, a);
      drawing.push({ l, a, b, t: 0 });
    }

    function newShape() {
      const base = shapeNo < SHAPES.length ? SHAPES[shapeNo] : pick(SHAPES.slice(1));
      shapeNo++;
      // bigger pictures at the higher levels
      const minLen = api.goalDone ? ch.pick([9, 9, 0.5, 0.36, 0.26]) : 9;
      const def = { ...base, pts: densify(base.pts, base.closed, minLen) };
      const numbers = hard();
      const showGuide = !api.goalDone || ch.level < 3;
      layout();
      const wrap = h('div', { style: { position: 'absolute', zIndex: 1, pointerEvents: 'none', transition: 'left 1s ease-in-out, top 1s ease-in-out, width 1s ease-in-out, height 1s ease-in-out, opacity .6s', filter: 'drop-shadow(0 0 5px #ffd76a)' } });
      const svg = svgEl('svg', { viewBox: '0 0 100 100', width: '100%', height: '100%', overflow: 'visible' });
      const guide = svgEl('g', { opacity: showGuide ? (shapeNo <= 2 ? 0.22 : 0.12) : 0 });
      const n = def.pts.length;
      for (let i = 0; i < n - (def.closed ? 0 : 1); i++) {
        line(guide, def.pts[i], def.pts[(i + 1) % n], { stroke: '#cfe0ff', 'stroke-width': 2, 'stroke-dasharray': '2 7' });
      }
      svg.append(guide);
      wrap.append(svg);
      stage.append(wrap);
      place(wrap, box);
      shape = { def, wrap, svg, guide, stars: [], k: 0, assisted: false, flying: false, hard: numbers, waitFrom: 0 };
      api.sfx.resetChime();
      def.pts.forEach((p, i) => {
        const st = api.sprite({ html: STAR_HTML, size: 84, r: 46, x: box.x + p[0] * box.s, y: box.y + p[1] * box.s, z: 4 });
        st.data = { p, i, state: 'pending', born: api.time + i * 0.07, bump: 0, tw: rand(0, 6) };
        if (numbers) { const num = st.el.querySelector('.sm-num'); num.textContent = i + 1; num.style.display = ''; }
        st.scale = 0;
        shape.stars.push(st);
      });
      api.after(n * 70 + 150, () => {
        busy = false;
        setNext();
        if (shapeNo === 1) api.hint(shape.stars[0]);
      });
    }

    function setNext() {
      const st = shape.stars[shape.k];
      st.data.state = 'next';
      st.tap = () => connect(true);
      shape.waitFrom = api.time;
    }
    // how long the waiting stars stay lit before they twinkle out
    const patience = () => ch.pick([99, 5, 4, 3.3, 2.7]);

    function connect(byTap) {
      if (busy || !shape) return;
      const st = shape.stars[shape.k];
      st.tap = null;
      st.data.state = 'done';
      const num = st.el.querySelector('.sm-num');
      if (num) num.style.display = 'none';
      st.data.bump = 1;
      dust = 0;
      api.sfx.chime();
      if (byTap) ch.hit(1, st.x, st.y, '#ffe7a3');
      else { shape.assisted = true; api.sparkle(st.x, st.y, 8); }
      if (shape.k > 0) drawLine(shape.def.pts[shape.k - 1], shape.def.pts[shape.k]);
      shape.k++;
      if (shape.k < shape.stars.length) { setNext(); return; }
      if (shape.def.closed) drawLine(shape.def.pts[shape.k - 1], shape.def.pts[0]);
      complete();
    }

    function complete() {
      busy = true;
      const cur = shape;
      api.after(280, () => {
        api.goalStep();
        api.sfx.bonus();
        const cx = box.x + box.s / 2, cy = box.y + box.s / 2;
        if (cur.assisted) api.addPoints(5, cx, cy - box.s * 0.1, '#ffd84d');
        else ch.hit(Math.max(4, Math.round(cur.stars.length / 1.5)), cx, cy - box.s * 0.1, '#ffd84d');
        cur.guide.remove();
        for (const ex of cur.def.extra || []) line(cur.svg, ex[0], ex[1]);
        for (const p of cur.def.pts) cur.svg.append(svgEl('circle', { cx: p[0] * 100, cy: p[1] * 100, r: 2.4, fill: '#fffbe6' }));
        cur.wrap.style.filter = 'drop-shadow(0 0 10px #ffd76a) drop-shadow(0 0 22px #ff9ad5)';
        for (const st of cur.stars) api.sparkle(st.x, st.y, 6);
        // the picture appears for a moment
        const pic = api.sprite({ emoji: cur.def.emoji, size: Math.min(150, box.s * 0.45), x: cx, y: cy, z: 6 });
        pic.scale = 0; pic.opacity = 0.95;
        pic.data = { t: 0 };
        pictures.push(pic);
      });
      api.after(1700, () => {
        for (const st of cur.stars) st.data.state = 'leaving';
        cur.flying = true;
        cur.wrap.style.filter = 'drop-shadow(0 0 4px #ffd76a)';
        minis.push(cur.wrap);
        if (minis.length > 6) { const old = minis.shift(); old.style.opacity = '0'; setTimeout(() => old.remove(), 700); }
        minis.forEach((m, i) => place(m, miniRect(i)));
        api.sfx.whoosh();
      });
      api.after(2600, () => {
        for (const st of cur.stars) st.remove();
        newShape();
      });
    }

    const pictures = [];

    // ---- stardust: every other tap helps the waiting star ----
    const motes = [];
    api.onMiss((x, y) => {
      api.ripple(x, y);
      if (busy || !shape) { api.sfx.tap(); return; }
      // a tap on a star that isn't next makes it twinkle
      const near = shape.stars.find(s => s.data.state !== 'next' && Math.hypot(s.x - x, s.y - y) < 50);
      if (near) near.data.bump = 1;
      // after the present a tap on the wrong star (or the empty sky) ends the combo
      if (api.goalDone) ch.miss();
      api.sfx.tap();
      const m = api.sprite({ emoji: '✨', size: 30, x, y, z: 5 });
      m.data = { fx: x, fy: y, t: 0 };
      motes.push(m);
    });

    // ---- shooting stars ----
    const shooters = [];
    const SHOOT_HTML = `<div style="position:relative;width:100%;height:100%">
      <div style="position:absolute;right:50%;top:44%;width:150px;height:12%;border-radius:6px;background:linear-gradient(90deg, transparent, rgba(255,240,200,.85))"></div>
      <div style="position:absolute;inset:22%;border-radius:50%;background:radial-gradient(circle,#fff 0 30%,#ffe9a3 55%,transparent 72%);box-shadow:0 0 18px 6px rgba(255,230,160,.8)"></div>
    </div>`;
    function shoot() {
      const ltr = Math.random() < 0.5;
      const y0 = rand(api.H * 0.08, api.H * 0.35);
      const s = api.sprite({ html: SHOOT_HTML, size: 60, r: 40, x: ltr ? -60 : api.W + 60, y: y0, z: 7, tap: catchShooter });
      const vx = (ltr ? 1 : -1) * rand(0.42, 0.55) * (api.W + 120) / (2.4 - api.progress * 0.8);
      s.data = { vx, vy: rand(30, 70) };
      s.rot = Math.atan2(s.data.vy, s.data.vx);
      shooters.push(s);
      api.sfx.sleigh();
    }
    function catchShooter(s) {
      shooters.splice(shooters.indexOf(s), 1);
      api.sfx.bell();
      ch.hit(api.goalDone ? 3 : 5, s.x, s.y, '#ffd84d');
      api.float(s.x, s.y - 40, '🌠');
      api.sparkle(s.x, s.y, 16);
      s.remove();
      // after the present a shooting star joins the next stars for you
      const k = api.goalDone ? ch.pick([1, 1, 2, 2, 3]) : 0;
      for (let i = 0; i < k; i++) api.after(150 + i * 160, () => { if (!busy && shape) connect(true); });
    }
    api.every(() => (api.goalDone ? rand(4200, 6500) : rand(5500, 8500)), shoot, 7000);

    // a cheer from a relative sends a wishing star with their face drifting
    // across the sky; catch it and it joins the waiting star for you
    const wishes = [];
    const wishStar = m => {
      const ltr = Math.random() < 0.5;
      const w = api.sprite({ html: STAR_HTML, size: 96, r: 52, x: ltr ? 40 : api.W - 40, y: rand(api.H * 0.2, api.H * 0.5), z: 7, tap: catchWish });
      const face = api.family.avatar(m, 42);
      Object.assign(face.style, { position: 'absolute', left: '27px', top: '27px' });
      w.el.append(face);
      w.el.style.filter = 'drop-shadow(0 0 14px #ffb3e6)';
      w.scale = 0;
      w.data = { vx: (ltr ? 1 : -1) * api.W / 9, age: 0, life: 8 };
      wishes.push(w);
      api.sfx.sleigh();
    };
    api.family?.onCheer(wishStar);
    // a relative's turn: they send a wishing star with their face across the sky
    api.family?.onTurn(wishStar);
    // a relative playing along: a tiny star twinkles where they pointed
    api.family?.onTap((m, x, y) => { api.sparkle(x, y, 7, [m.color, '#ffffff', '#ffe9a8']); api.float(x, y, '✨'); });
    function catchWish(w) {
      wishes.splice(wishes.indexOf(w), 1);
      api.sfx.bell();
      api.addPoints(3, w.x, w.y, '#ffb3e6');
      api.sparkle(w.x, w.y, 18, ['#ffb3e6', '#fff', '#ffd84d']);
      w.remove();
      if (!busy && shape) connect(true);
    }

    newShape();

    // the skilled bot joins the stars in order and catches shooting stars
    api.bot = () => {
      const sh = shooters.find(s => s.x > 30 && s.x < api.W - 30);
      if (sh) return { x: sh.x, y: sh.y, wait: 150 };
      const w = wishes.find(s => s.x > 30 && s.x < api.W - 30);
      if (w) return { x: w.x, y: w.y, wait: 150 };
      if (busy || !shape) return null;
      const st = shape.stars[shape.k];
      return st && st.scale > 0.3 ? { x: st.x, y: st.y, wait: 260 } : null;
    };

    api.loop(dt => {
      const t = api.time;
      for (let i = drawing.length - 1; i >= 0; i--) {
        const d = drawing[i];
        d.t = Math.min(1, d.t + dt * 5);
        d.l.setAttribute('x2', (d.a[0] + (d.b[0] - d.a[0]) * d.t) * 100);
        d.l.setAttribute('y2', (d.a[1] + (d.b[1] - d.a[1]) * d.t) * 100);
        if (d.t >= 1) drawing.splice(i, 1);
      }
      // waiting too long on a hard picture: the stars twinkle out; when they
      // are gone the combo starts again and they shine back
      let out = 0;
      if (shape && shape.hard && !busy) {
        out = Math.max(0, Math.min(1, (t - shape.waitFrom) / patience() * 1.25 - 0.25));
        if (t - shape.waitFrom > patience()) {
          shape.waitFrom = t;
          ch.miss();
          api.sfx.soft();
          for (const st of shape.stars) if (st.data.state !== 'done') st.data.bump = 1;
        }
      }
      if (shape) {
        for (const st of shape.stars) {
          const d = st.data;
          const ring = st.el.firstChild.firstElementChild;
          d.bump = Math.max(0, d.bump - dt * 3);
          if (t < d.born) continue;
          let target, op;
          if (d.state === 'pending') { target = 0.42 + Math.sin(t * 2 + d.tw) * 0.04; op = 0.6 * (1 - out * 0.8); }
          else if (d.state === 'next') {
            if (!shape.hard) { target = 1 + Math.sin(t * 6) * 0.12 + dust * 0.08; op = 1; }
            else if (ch.level < 3) { target = 0.56; op = 0.95; } // a faint glow only
            else { target = 0.44 + Math.sin(t * 2 + d.tw) * 0.04; op = 0.65 * (1 - out * 0.8); } // just like the others
          }
          else if (d.state === 'done') { target = 0.62 + Math.sin(t * 3 + d.tw) * 0.05; op = 1; }
          else { target = 0; op = 0; }
          st.scale += (target + d.bump * 0.35 - st.scale) * Math.min(1, dt * 10);
          st.opacity += (op - st.opacity) * Math.min(1, dt * 8);
          st.rot = d.state === 'next' ? Math.sin(t * 2) * 0.3 : 0;
          if (d.state === 'next' && !shape.hard) {
            const ph = (t * 1.2) % 1;
            ring.style.opacity = String(1 - ph);
            ring.style.transform = `scale(${0.6 + ph * 1.1})`;
          } else ring.style.opacity = '0';
        }
      }
      for (let i = motes.length - 1; i >= 0; i--) {
        const m = motes[i];
        const next = shape && !busy ? shape.stars[shape.k] : null;
        m.data.t += dt * 2.4;
        if (!next) { m.opacity -= dt * 3; if (m.opacity <= 0) { motes.splice(i, 1); m.remove(); } continue; }
        const k = Math.min(1, m.data.t);
        const e = k * k;
        m.x = m.data.fx + (next.x - m.data.fx) * e;
        m.y = m.data.fy + (next.y - m.data.fy) * e - Math.sin(k * Math.PI) * 40;
        m.rot += dt * 8;
        if (k >= 1) {
          motes.splice(i, 1);
          m.remove();
          dust++;
          next.data.bump = 1;
          api.sparkle(next.x, next.y, 4);
          if (dust >= 3) connect(false);
        }
      }
      for (let i = pictures.length - 1; i >= 0; i--) {
        const p = pictures[i];
        p.data.t += dt;
        const k = p.data.t;
        p.scale = k < 0.35 ? (k / 0.35) * 1.15 : 1.15 - Math.min(0.15, (k - 0.35) * 0.5);
        p.y -= dt * 12;
        if (k > 1.1) p.opacity = Math.max(0, 1 - (k - 1.1) / 0.4);
        if (k > 1.5) { pictures.splice(i, 1); p.remove(); }
      }
      for (let i = shooters.length - 1; i >= 0; i--) {
        const s = shooters[i];
        s.x += s.data.vx * dt;
        s.y += s.data.vy * dt;
        if (s.x < -200 || s.x > api.W + 200) { shooters.splice(i, 1); s.remove(); }
      }
      for (let i = wishes.length - 1; i >= 0; i--) {
        const w = wishes[i];
        w.data.age += dt;
        w.x += w.data.vx * dt;
        w.y += Math.sin(w.data.age * 2) * 14 * dt;
        w.rot = Math.sin(w.data.age * 1.5) * 0.25;
        const left = w.data.life - w.data.age;
        w.scale = Math.min(1, w.data.age * 3, Math.max(0, left));
        if (left <= 0) { wishes.splice(i, 1); w.remove(); }
      }
      smoke.forEach((p, i) => {
        const ph = (t * 0.35 + i / smoke.length) % 1;
        p.style.transform = `translate(${Math.sin(ph * 6 + i) * 8}px, ${-ph * 70}px) scale(${0.6 + ph * 1.6})`;
        p.style.opacity = String(0.8 * (1 - ph));
      });
    });
  },
};
