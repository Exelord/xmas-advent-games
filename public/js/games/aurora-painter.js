// Day 13: Aurora Painter. A frozen lake under the northern sky. Tap or drag
// anywhere to paint shimmering curtains of aurora light; every star-sparkle
// the light touches is gathered into the sky. One long stroke through many
// sparkles is worth more, so grown-ups can chase big sweeps.
import { h, rand, pick } from '../fx.js';
import * as sc from '../scenes.js';

// "Hark! The Herald Angels Sing", Felix Mendelssohn 1840 (adapted by
// W. H. Cummings 1856). Our own bell arrangement.
const HARK = {
  bpm: 112, beats: 4, style: 'bells',
  bars: [
    ['G', 'D4:1 G4:1 G4:1.5 F#4:0.5'], ['G', 'G4:1 B4:1 B4:1 A4:1'], ['G', 'D5:1 D5:1 D5:1.5 C5:0.5'], ['D', 'B4:1 A4:1 B4:2'],
    ['G', 'D4:1 G4:1 G4:1.5 F#4:0.5'], ['G', 'G4:1 B4:1 B4:1 A4:1'], ['D', 'D5:1 A4:1 A4:1.5 F#4:0.5'], ['D', 'F#4:1 E4:1 D4:2'],
    ['G', 'D5:1 D5:1 D5:1 G4:1'], ['C', 'C5:1 B4:1 B4:1 A4:1'], ['G', 'D5:1 D5:1 D5:1 G4:1'], ['C', 'C5:1 B4:1 B4:1 A4:1'],
    ['C', 'E5:1 E5:1 E5:1 D5:1'], ['G', 'C5:1 B4:1 C5:2'], ['D', 'A4:1 B4:0.5 C5:0.5 D5:1.5 G4:0.5'], ['G', 'G4:1 A4:1 B4:2'],
    ['C', 'E5:1.5 E5:0.5 E5:1 D5:1'], ['G', 'C5:1 B4:1 C5:2'], ['D', 'A4:1 B4:0.5 C5:0.5 D5:1.5 G4:0.5'], ['G', 'G4:1 A4:1 G4:2'],
  ],
};

// Aurora colours: greens and teals with violet and rose at the edges.
const AURORA = ['#5dffb0', '#3dffd0', '#4be8ff', '#6fd3ff', '#9b8cff', '#c77dff', '#ff8ad8', '#7dffa0'];
const SPARK_COLS = ['#ffffff', '#bff8ff', '#d9c8ff', '#c8ffe0', '#fff2b8'];

export default {
  title: 'Aurora Painter',
  icon: '🌌',
  goal: { n: 25, icon: '✨' },
  stars: [30, 75, 140],
  music: HARK,
  setup(api) {
    const stage = api.stage;
    sc.sky(stage, '#01040f', '#0c2a3f');
    sc.stars(stage, 70, 75);
    sc.aurora(stage);

    // ---- the painting canvas (behind the forest) and its lake reflection
    const dpr = Math.min(1, window.devicePixelRatio || 1); // soft scenery: no need for full retina
    const canvas = h('canvas', { style: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', zIndex: 0, pointerEvents: 'none' } });
    stage.append(canvas);
    const g = canvas.getContext('2d');

    const HORIZON = 0.8; // lake starts here (fraction of height)
    const lake = h('div', { style: {
      position: 'absolute', left: 0, right: 0, top: HORIZON * 100 + '%', bottom: 0, zIndex: 0, pointerEvents: 'none', overflow: 'hidden',
      background: 'linear-gradient(180deg, #0b2233, #06141f 60%, #0a1c2a)',
    } });
    const refl = h('canvas', { style: { position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.4 } });
    const rg = refl.getContext('2d');
    // ice sheen streaks on the lake
    for (let i = 0; i < 7; i++) {
      lake.append(h('div', { style: {
        position: 'absolute', left: rand(-10, 80) + '%', top: rand(10, 90) + '%', width: rand(20, 45) + '%', height: '2px', borderRadius: '2px',
        background: 'linear-gradient(90deg, transparent, rgba(220,245,255,.35), transparent)',
      } }));
    }
    lake.prepend(refl);
    stage.append(lake);

    // ---- snowy pine forest along the shore, with a warm little cabin
    const forest = h('div', { style: { position: 'absolute', left: 0, right: 0, bottom: (1 - HORIZON) * 100 + '%', height: '16%', zIndex: 0, pointerEvents: 'none' } });
    const n = 22;
    for (let i = 0; i < n; i++) {
      const tall = rand(45, 100);
      const w = rand(5, 9);
      const left = (i / (n - 1)) * 104 - 2 + rand(-1.5, 1.5);
      forest.append(h('div', { style: {
        position: 'absolute', bottom: 0, left: left + '%', width: w + '%', height: tall + '%', marginLeft: -w / 2 + '%',
        background: 'linear-gradient(180deg, #e9f3ff 0 12%, #08131f 13%)',
        clipPath: 'polygon(50% 0, 64% 28%, 58% 28%, 78% 56%, 70% 56%, 100% 100%, 0 100%, 30% 56%, 22% 56%, 42% 28%, 36% 28%)',
      } }));
    }
    const cabin = h('div', { style: { position: 'absolute', left: '14%', bottom: 0, width: '54px', height: '34px', background: '#2a1a14', borderRadius: '2px' } },
      h('div', { style: { position: 'absolute', left: '-12%', right: '-12%', top: '-20px', height: '22px', background: '#eef6ff', clipPath: 'polygon(50% 0, 100% 100%, 0 100%)' } }),
      h('div', { style: { position: 'absolute', left: '20%', top: '30%', width: '24%', height: '36%', background: '#ffc66b', boxShadow: '0 0 14px 5px rgba(255,180,80,.75)', borderRadius: '2px', animation: 'flicker 3s ease-in-out infinite' } }),
      h('div', { style: { position: 'absolute', right: '16%', top: '-30px', width: '8px', height: '16px', background: '#2a1a14' } }),
    );
    forest.append(cabin);
    // a sleeping reindeer silhouette on the shore
    forest.append(h('div', { class: 'emoji', style: { position: 'absolute', right: '12%', bottom: '-6px', fontSize: '34px', filter: 'brightness(.15) saturate(0)', transform: 'scaleX(-1)' } }, '🦌'));
    stage.append(forest);
    // the shore line between forest and lake
    stage.append(h('div', { style: { position: 'absolute', left: 0, right: 0, top: HORIZON * 100 + '%', height: '6px', marginTop: '-3px', zIndex: 0, pointerEvents: 'none', background: 'linear-gradient(180deg, #f2f8ff, #b8cde4)', borderRadius: '3px' } }));

    // ---- pre-rendered curtain strips, one per colour (fast to draw)
    const STRIP_H = 130;
    const strips = AURORA.map(c => {
      const s = document.createElement('canvas');
      s.width = 14; s.height = STRIP_H;
      const sg = s.getContext('2d');
      const gr = sg.createLinearGradient(0, 0, 0, STRIP_H);
      gr.addColorStop(0, 'rgba(0,0,0,0)');
      gr.addColorStop(0.55, c + '55');
      gr.addColorStop(0.86, c + 'dd');
      gr.addColorStop(0.93, '#ffffffee');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      sg.fillStyle = gr;
      sg.fillRect(0, 0, 14, STRIP_H);
      const hg = sg.createLinearGradient(0, 0, 14, 0);
      // soften the sides
      sg.globalCompositeOperation = 'destination-in';
      hg.addColorStop(0, 'rgba(0,0,0,0)'); hg.addColorStop(0.5, '#000'); hg.addColorStop(1, 'rgba(0,0,0,0)');
      sg.fillStyle = hg;
      sg.fillRect(0, 0, 14, STRIP_H);
      return s;
    });

    const LIFE = 5.5;
    const BRUSH = 48;
    const pts = [];   // {x, y, born, c, k}
    let reflTick = false;
    let colorT = rand(0, AURORA.length);

    function sizeCanvas() {
      const w = Math.round(api.W * dpr), hh = Math.round(api.H * dpr);
      if (canvas.width !== w || canvas.height !== hh) { canvas.width = w; canvas.height = hh; }
      const rw = Math.round(api.W * dpr), rh = Math.round(api.H * (1 - HORIZON) * dpr);
      if (refl.width !== rw || refl.height !== rh) { refl.width = rw; refl.height = Math.max(1, rh); }
    }

    // ---- sparkles to gather
    const sparks = [];
    const skyBottom = () => api.H * HORIZON - 70;
    function spawnSpark({ x, y, gold = false, life, member = null } = {}) {
      const size = member ? 84 : gold ? 64 : rand(50, 60);
      const col = gold ? '#ffd76b' : pick(SPARK_COLS);
      const html = member
        ? `<div style="position:relative;width:${size}px;height:${size}px;border-radius:50%;background:radial-gradient(circle,rgba(255,240,180,.55),rgba(255,200,120,.18) 60%,transparent 72%);box-shadow:0 0 26px 8px rgba(255,215,120,.45)"></div>`
        : gold
        ? `<div style="font-size:${size * 0.8}px;filter:drop-shadow(0 0 10px #ffd76b) drop-shadow(0 0 20px #ffb347)">🌟</div>`
        : `<div style="position:relative;width:${size}px;height:${size}px">
             <div style="position:absolute;inset:22%;border-radius:50%;background:radial-gradient(circle,#fff 0 25%,${col} 45%,transparent 72%);box-shadow:0 0 18px 6px ${col}88"></div>
             <div style="position:absolute;left:48%;top:4%;bottom:4%;width:4%;background:linear-gradient(180deg,transparent,#fff,transparent)"></div>
             <div style="position:absolute;top:48%;left:4%;right:4%;height:4%;background:linear-gradient(90deg,transparent,#fff,transparent)"></div>
           </div>`;
      const s = api.sprite({
        html, size, z: 4, r: size * 0.55,
        x: x ?? rand(40, api.W - 40), y: y ?? rand(60, Math.max(90, skyBottom())),
      });
      if (member) {
        const face = api.family.avatar(member, 52);
        Object.assign(face.style, { position: 'absolute', left: '16px', top: '16px' });
        s.el.firstElementChild.append(face);
      }
      s.scale = 0;
      s.data = { age: 0, life: life ?? rand(6, 9), gold, member, bx: s.x, by: s.y, ph: rand(0, 6), spin: member ? 0 : rand(-1, 1) };
      sparks.push(s);
      return s;
    }

    let strokeCount = 0; // sparkles gathered in the current stroke
    function gather(s) {
      sparks.splice(sparks.indexOf(s), 1);
      strokeCount++;
      const special = s.data.gold || s.data.member;
      const bonus = s.data.gold ? 5 : s.data.member ? 3 : 1 + Math.min(3, Math.floor((strokeCount - 1) / 3));
      api.sfx.chime();
      if (special) api.sfx.bonus();
      api.addPoints(bonus, s.x, s.y, special ? '#ffd76b' : '#bff8ff');
      api.goalStep(s.data.member ? 2 : 1);
      api.sparkle(s.x, s.y, 8, AURORA);
      // the sparkle flies up and becomes a new star in the sky
      const star = h('div', { style: {
        position: 'absolute', left: s.x + 'px', top: s.y + 'px', width: '4px', height: '4px', borderRadius: '50%', zIndex: 0, pointerEvents: 'none',
        background: '#fff', boxShadow: `0 0 8px 2px ${s.data.gold ? '#ffd76b' : '#bff8ff'}`,
        transition: 'transform 1.2s cubic-bezier(.2,.8,.2,1)', animation: `twinkle ${rand(2, 4)}s ease-in-out 1.2s infinite`,
      } });
      stage.append(star);
      requestAnimationFrame(() => { star.style.transform = `translate(${rand(-30, 30)}px, ${-rand(30, Math.max(40, s.y * 0.6))}px)`; });
      s.remove();
    }

    function addPoint(x, y, collect = true) {
      if (y > api.H * HORIZON - 4) y = api.H * HORIZON - 4; // light lives in the sky
      colorT += 0.035;
      // a brush that barely moved adds nothing new to see, only drawing work
      const lp = pts[pts.length - 1];
      if (lp && api.time - lp.born < 0.2 && Math.abs(lp.x - x) + Math.abs(lp.y - y) < 6) { if (!collect) return; }
      else pts.push({ x, y, born: api.time, k: Math.floor(colorT) % AURORA.length, w: rand(0.8, 1.25) });
      if (pts.length > 1400) pts.splice(0, pts.length - 1400);
      if (!collect) return;
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        if (s.scale < 0.5) continue;
        // the curtain glows upward from the brush, so it reaches a little higher
        const dx = s.x - x, dy = s.y - (y - 30);
        if (Math.abs(dx) < BRUSH * 0.6 + s.r && Math.abs(dy) < BRUSH + 30 + s.r) gather(s);
      }
    }

    // a tap paints a short arching ribbon; dragging paints wherever you go
    let drawing = false;
    let last = null;
    function paintTo(x, y) {
      const d = Math.hypot(x - last.x, y - last.y);
      const steps = Math.max(1, Math.ceil(d / 5));
      for (let i = 1; i <= steps; i++) addPoint(last.x + (x - last.x) * i / steps, last.y + (y - last.y) * i / steps);
      last = { x, y };
    }
    api.onTap((x, y) => {
      drawing = true;
      strokeCount = 0;
      api.sfx.whoosh();
      api.sparkle(x, y, 6, AURORA);
      const span = 34;
      for (let i = -span; i <= span; i += 5) addPoint(x + i, y + Math.cos((i / span) * 1.4) * -10);
      last = { x, y };
      return true;
    });
    let shimmerAt = 0;
    function move(e) {
      if (!drawing || !api.running) return;
      const r = stage.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      paintTo(x, y);
      // a soft twinkle while painting
      if (api.time > shimmerAt) { shimmerAt = api.time + 0.18; if (Math.random() < 0.4) api.sparkle(x, y - 20, 3, AURORA); }
    }
    function up() { drawing = false; last = null; }
    stage.addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
    api.onEnd(() => {
      stage.removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
    });

    // ---- a shooting star now and then: a golden sparkle rides along
    function shootingStar() {
      const fromLeft = Math.random() < 0.5;
      const y0 = rand(api.H * 0.08, api.H * 0.3);
      const streak = h('div', { style: {
        position: 'absolute', top: y0 + 'px', left: fromLeft ? '-20%' : '120%', width: '120px', height: '2px', zIndex: 0, pointerEvents: 'none',
        background: `linear-gradient(${fromLeft ? 90 : 270}deg, transparent, #fff)`, borderRadius: '2px',
        transform: `rotate(${fromLeft ? 14 : -14}deg)`, transition: 'left 1.1s linear, opacity .4s ease 0.8s',
      } });
      stage.append(streak);
      requestAnimationFrame(() => { streak.style.left = fromLeft ? '60%' : '20%'; streak.style.opacity = '0'; });
      setTimeout(() => streak.remove(), 1400);
      api.after(900, () => spawnSpark({ gold: true, x: fromLeft ? api.W * 0.7 : api.W * 0.3, y: y0 + 40, life: 6 }));
    }
    api.every(() => rand(7000, 10000), shootingStar, 6000);

    // ---- the family paints the sky with you
    // A cheer from a relative sends a big glowing lantern with their face; paint
    // through it for 3 points and two goal steps.
    const lantern = m => {
      spawnSpark({ member: m, x: rand(70, api.W - 70), y: rand(api.H * 0.15, Math.max(api.H * 0.2, skyBottom() - 20)), life: 8 });
    };
    api.family?.onCheer(lantern);
    // a relative's turn: they light a lantern with their face in the sky for you
    api.family?.onTurn(lantern);
    // a relative playing along: their brush leaves a little glow where they painted
    api.family?.onTap((m, x, y) => api.sparkle(x, y, 8, [m.color, '#b4ffe6', '#ffffff']));
    // Relatives playing this door right now (or the stand-in friends) glide
    // across the sky now and then, painting their own ribbon of light.
    function familyPainter() {
      const fam = api.family;
      if (!fam) return;
      const pool = fam.playingNow.length ? fam.playingNow : fam.members.filter(m => m.online);
      if (!pool.length) return;
      const m = pick(pool);
      const fromLeft = Math.random() < 0.5;
      const face = api.sprite({ html: '', size: 46, z: 3, x: fromLeft ? -30 : api.W + 30, y: rand(api.H * 0.12, api.H * 0.4) });
      const av = fam.avatar(m, 46);
      av.style.filter = 'drop-shadow(0 0 10px rgba(180,255,230,.8))';
      face.el.append(av);
      face.data = { dir: fromLeft ? 1 : -1, y0: face.y, ph: rand(0, 6), speed: rand(90, 130) };
      flyers.push(face);
    }
    const flyers = [];
    api.every(() => rand(6000, 9000), familyPainter, 2500);

    // ---- start: one sparkle waiting in the middle, with the hand on it
    const first = spawnSpark({ x: api.W / 2, y: api.H * 0.42, life: 999 });
    first.scale = 1;
    api.hint(first);
    for (let i = 0; i < 4; i++) spawnSpark();

    // keep the sky full; a few more as the round goes on
    api.every(450, () => {
      const want = 6 + Math.round(api.progress * 4);
      if (sparks.length < want) spawnSpark();
    }, 300);

    let goalGlow = false;
    api.loop(dt => {
      sizeCanvas();
      const t = api.time;

      // sparkles: grow in, bob gently, fade out slowly when it's their time
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        const d = s.data;
        d.age += dt;
        s.scale = Math.min(1, s.scale + dt * 2.5) * (1 + Math.sin(d.age * 4 + d.ph) * 0.06);
        s.x = d.bx + Math.sin(d.age * 0.7 + d.ph) * 16;
        s.y = d.by + Math.sin(d.age * 1.1 + d.ph) * 10;
        s.rot += d.spin * dt;
        const left = d.life - d.age;
        s.opacity = left < 1.2 ? Math.max(0, left / 1.2) : 1;
        if (left <= 0) { sparks.splice(i, 1); s.remove(); }
      }

      // relatives gliding across the sky leave a ribbon of light behind them
      for (let i = flyers.length - 1; i >= 0; i--) {
        const f = flyers[i];
        f.x += f.data.dir * f.data.speed * dt;
        f.y = f.data.y0 + Math.sin(f.x * 0.012 + f.data.ph) * 40;
        f.rot = Math.sin(t * 3) * 0.12;
        addPoint(f.x - f.data.dir * 14, f.y + 26, false);
        if (f.x < -60 || f.x > api.W + 60) { flyers.splice(i, 1); f.remove(); }
      }

      // the aurora: vertical curtains that sway and fade
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, api.W, api.H);
      g.globalCompositeOperation = 'lighter';
      let drop = 0;
      for (const p of pts) {
        const age = t - p.born;
        if (age > LIFE) { drop++; continue; }
        const a = age < 0.25 ? age / 0.25 : 1 - (age - 0.25) / (LIFE - 0.25);
        const sway = Math.sin(t * 1.3 + p.y * 0.03 + p.x * 0.01) * 7 * Math.min(1, age);
        const hh = STRIP_H * p.w * (1 + Math.min(0.5, age * 0.25));
        g.globalAlpha = Math.max(0, a) * 0.55;
        g.drawImage(strips[p.k], p.x + sway - 7, p.y - hh * 0.9, 14, hh);
      }
      if (drop) pts.splice(0, drop);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';

      // mirror the sky into the frozen lake
      reflTick = !reflTick; // the blurry lake mirror can update at half rate
      if (reflTick) {
      rg.setTransform(1, 0, 0, 1, 0, 0);
      rg.clearRect(0, 0, refl.width, refl.height);
      rg.setTransform(1, 0, 0, -1, 0, refl.height);
      const srcH = Math.round(api.H * HORIZON * dpr);
      if (srcH > 0 && canvas.width > 0) rg.drawImage(canvas, 0, 0, canvas.width, srcH, 0, 0, refl.width, refl.height * 1.6);
      }

      if (api.goalDone && !goalGlow) {
        goalGlow = true;
        // the whole sky lights up for the present
        sc.aurora(stage);
        for (let k = 0; k < 4; k++) {
          const y = api.H * rand(0.18, 0.5);
          for (let x = -20; x < api.W + 20; x += 6) addPoint(x, y + Math.sin(x * 0.02 + k) * 30, false);
        }
      }
    });
  },
};
