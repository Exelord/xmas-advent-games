// Day 16: Penguin Slide. A frozen lake under the northern lights. Fish leap
// out of holes in the ice and flop about; tap anywhere and the next penguin
// toboggans out of the igloo on its belly, scooping up every fish on its way.
// Tapping right on a fish always works; grown-ups can line up a slide through
// two or three fish for a bonus. Each penguin wears the scarf colour of
// someone in the family, and that person's face pops up when it scores. A
// live cheer makes a shiny fish with the cheering relative's face leap out,
// and relatives playing this door right now skate along the far shore.
// The skill is LAUNCH TIMING: a slide takes time, so you aim where a fish
// will be, not where it is.
// Before the present opens the fish stay put and a tap near a fish slides
// straight to it. Rising challenge after the goal: fish skitter across the ice
// (faster every star) and the aim help shrinks, so you have to lead them;
// from 2 stars whole lines of fish skate past together (one slide through the
// line scoops them all for a big combo); from 4 stars fish slip under the
// thin ice for a moment (only a ripple shows) and keep moving. A slide that
// scoops nothing ends the combo.
import { h, rand, pick, clamp } from '../fx.js';
import { challenge } from '../challenge.js';
import * as sc from '../scenes.js';
import { randomCharacter, avatar } from '../character.js';
import { artURL } from '../art.js';

export default {
  title: 'Penguin Slide',
  icon: '🐧',
  goal: { n: 10, icon: '🐟' },
  stars: [14, 38, 70],
  music: 'greensleeves',
  background: 'linear-gradient(180deg, #06102e 0%, #0f2350 30%, #23467a 42%, #a9d4f0 43%, #dff1fc 70%, #c7e4f7 100%)',
  setup(api) {
    const stage = api.stage;
    const chg = challenge(api, { per: 8 });
    // after an empty slide the next catch only finds the rhythm again: points, but no climb
    let recover = 0;
    const slip = () => { chg.miss(); if (api.goalDone) recover = 1; };
    const score = (n, x, y, c) => recover > 0 ? (recover--, api.addPoints(n * chg.level, x, y, c)) : chg.hit(n, x, y, c);
    sc.stars(stage, 45, 34);
    sc.aurora(stage);
    // a second, greener aurora ribbon for this lake
    stage.append(h('div', { style: { position: 'absolute', left: '-20%', right: '-20%', top: '6%', height: '26%', pointerEvents: 'none', zIndex: 0, background: 'linear-gradient(100deg, transparent 10%, rgba(90, 255, 180, .28) 30%, rgba(120, 220, 255, .22) 50%, rgba(190, 130, 255, .2) 70%, transparent 90%)', borderRadius: '50%', animation: 'aurora 9s ease-in-out -3s infinite alternate-reverse' } }));

    const horizon = () => api.H * 0.43;
    const depth = y => clamp((y - horizon()) / (api.H - horizon()), 0, 1);
    const persp = y => 0.68 + 0.4 * depth(y);
    const u = () => Math.max(0.65, Math.min(1.25, Math.min(api.W / 420, api.H / 700)));

    // Canvas: far shore, ice glints, slide trails, falling snow.
    const cv = h('canvas', { style: { position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 1 } });
    stage.append(cv);
    const g = cv.getContext('2d');
    const dpr = Math.min(1.5, window.devicePixelRatio || 1); // soft scenery: no need for full retina
    let cw = 0, chh = 0;
    const glints = Array.from({ length: 40 }, () => ({ x: Math.random(), y: Math.random(), p: rand(0, 6), s: rand(0.6, 1.6) }));
    const cracks = Array.from({ length: 7 }, () => {
      const x = Math.random(), y = rand(0.15, 0.95), pts = [[x, y]];
      for (let k = 0; k < 4; k++) pts.push([pts[k][0] + rand(-0.06, 0.06), pts[k][1] + rand(-0.03, 0.03)]);
      return pts;
    });
    const flakes = Array.from({ length: 45 }, () => ({ x: Math.random(), y: Math.random(), s: rand(1, 2.8), v: rand(0.03, 0.08), d: rand(0, 6) }));
    let sceneryDt = 0;
    const trails = []; // fading sparkly belly-slide lines

    function draw(dt) {
      if (cw !== api.W || chh !== api.H) { cw = api.W; chh = api.H; cv.width = Math.round(cw * dpr); cv.height = Math.round(chh * dpr); }
      const W = api.W, H = api.H, hz = horizon();
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      // far shore: snowy hills with pines and one warm cabin
      g.fillStyle = '#e8f2fb';
      g.beginPath(); g.moveTo(0, hz + 2);
      for (let x = 0; x <= W; x += 12) g.lineTo(x, hz - 14 - Math.sin(x * 0.012) * 10 - Math.sin(x * 0.031 + 1) * 5);
      g.lineTo(W, hz + 2); g.fill();
      for (let i = 0; i < 18; i++) {
        const x = (i + 0.5) / 18 * W + Math.sin(i * 7.3) * 10, hh = 20 + Math.abs(Math.sin(i * 3.1)) * 22;
        const b = hz - 8 - Math.sin(x * 0.012) * 8;
        g.fillStyle = '#1d3a52';
        g.beginPath(); g.moveTo(x, b - hh); g.lineTo(x + hh * 0.3, b); g.lineTo(x - hh * 0.3, b); g.fill();
        g.fillStyle = 'rgba(255,255,255,.75)';
        g.beginPath(); g.moveTo(x, b - hh); g.lineTo(x + hh * 0.1, b - hh * 0.65); g.lineTo(x - hh * 0.1, b - hh * 0.65); g.fill();
      }
      const cx = W * 0.8, cb = hz - 10;
      g.fillStyle = '#4a2c2a'; g.fillRect(cx - 14, cb - 14, 28, 14);
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(cx - 19, cb - 14); g.lineTo(cx, cb - 27); g.lineTo(cx + 19, cb - 14); g.fill();
      g.fillStyle = '#ffc66b'; g.fillRect(cx - 5, cb - 10, 7, 6);
      // the aurora reflected on the ice
      const refl = g.createLinearGradient(0, hz, 0, hz + (H - hz) * 0.5);
      refl.addColorStop(0, 'rgba(120,255,200,.28)'); refl.addColorStop(1, 'rgba(120,255,200,0)');
      g.fillStyle = refl; g.fillRect(0, hz, W, (H - hz) * 0.5);
      // frosty cracks
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.2;
      for (const c of cracks) {
        g.beginPath();
        c.forEach(([x, y], k) => { const py = hz + y * (H - hz); k ? g.lineTo(x * W, py) : g.moveTo(x * W, py); });
        g.stroke();
      }
      // glints
      for (const gl of glints) {
        const a = Math.max(0, Math.sin(api.time * 2 + gl.p)) ** 4;
        if (a < 0.05) continue;
        const x = gl.x * W, y = hz + gl.y * (H - hz), s = (3 + gl.s * 3) * a;
        g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(x - s, y); g.lineTo(x + s, y); g.moveTo(x, y - s); g.lineTo(x, y + s); g.stroke();
      }
      // belly-slide trails
      for (let i = trails.length - 1; i >= 0; i--) {
        const t = trails[i];
        t.life -= dt * 0.5;
        if (t.life <= 0) { trails.splice(i, 1); continue; }
        g.strokeStyle = `rgba(255,255,255,${t.life * 0.75})`;
        g.lineWidth = 10 * t.w; g.lineCap = 'round';
        g.beginPath(); g.moveTo(t.x0, t.y0); g.lineTo(t.x1, t.y1); g.stroke();
        g.strokeStyle = `rgba(160,230,255,${t.life * 0.6})`; g.lineWidth = 3 * t.w;
        g.stroke();
      }
      // snowfall
      g.fillStyle = '#fff';
      for (const f of flakes) {
        f.y += f.v * dt; f.d += dt;
        if (f.y > 1) f.y -= 1;
        g.globalAlpha = 0.3 + f.s * 0.2;
        g.beginPath(); g.arc(f.x * W + Math.sin(f.d) * 8, f.y * H, f.s, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
    }

    // ---------------------------------------------------------------- igloo and the penguin queue
    const igloo = api.sprite({
      html: `<div style="position:relative;width:130px;height:80px">
        <div style="position:absolute;inset:0;border-radius:65px 65px 6px 6px;background:radial-gradient(circle at 40% 30%,#fff,#d6e9f8 70%,#a9c9e6);box-shadow:0 6px 0 rgba(80,120,170,.25),0 0 30px rgba(180,220,255,.6)"></div>
        <div style="position:absolute;inset:0;border-radius:65px 65px 6px 6px;background:repeating-linear-gradient(0deg,transparent 0 18px,rgba(120,160,200,.35) 18px 20px)"></div>
        <div style="position:absolute;left:44px;bottom:0;width:42px;height:38px;border-radius:21px 21px 0 0;background:radial-gradient(circle at 50% 80%,#ffcf7a,#d9822b 60%,#5a2e14);box-shadow:0 0 22px 6px rgba(255,170,70,.55)"></div>
      </div>`,
      size: 130, x: api.W / 2, y: api.H - 56, z: 3,
    });
    const launch = () => ({ x: api.W / 2, y: api.H - 52 * u() });

    const fam = api.family;
    const face = (m, size) => (fam ? fam.avatar(m, size) : avatar(m, size));
    const folk = [fam?.me || randomCharacter(), ...(fam?.members || [randomCharacter(), randomCharacter()])];
    let folkIdx = 0;
    function penguinHtml(color) {
      return `<div style="position:relative;width:80px;height:80px;display:grid;place-items:center">
        <img src="${artURL('penguin')}" alt="" draggable="false" style="width:74px;height:74px;display:block">
        <div style="position:absolute;left:22px;top:42px;width:36px;height:9px;border-radius:5px;background:repeating-linear-gradient(90deg,${color} 0 7px,#fff 7px 10px);box-shadow:0 1px 0 rgba(0,0,0,.25)"></div>
        <div style="position:absolute;left:46px;top:46px;width:8px;height:18px;border-radius:3px;background:${color};transform:rotate(-12deg)"></div>
      </div>`;
    }

    // a few penguins waiting by the igloo, bobbing happily
    const waiting = [];
    function refillQueue() {
      while (waiting.length < 3) {
        const who = folk[folkIdx++ % folk.length];
        const p = api.sprite({ html: penguinHtml(who.color || '#e63946'), size: 80, x: 0, y: 0, z: 4 });
        p.data = { who, slot: waiting.length, t: rand(0, 6) };
        waiting.push(p);
      }
    }
    function placeQueue(dt) {
      const L = launch();
      waiting.forEach((p, i) => {
        const side = i === 0 ? 0 : i % 2 ? -1 : 1;
        const tx = i === 0 ? L.x : L.x + side * (88 + (i > 2 ? 40 : 0)) * u();
        const ty = i === 0 ? L.y - 2 : L.y + 4;
        p.data.t += dt;
        p.x += (tx - p.x) * Math.min(1, dt * 8);
        p.y += (ty - p.y) * Math.min(1, dt * 8);
        p.scale = u() * (i === 0 ? 1 : 0.9);
        p.rot = Math.sin(p.data.t * 5) * 0.08;
        p.el.style.zIndex = i === 0 ? 5 : 4;
      });
    }
    refillQueue();
    waiting.forEach((p, i) => { p.x = launch().x + (i === 0 ? 0 : (i % 2 ? -1 : 1) * 88); p.y = launch().y; });

    // ---------------------------------------------------------------- fish
    const fish = [];
    function spawnFish(first = false, from = null, at = null) {
      if (!from && !at && fish.filter(f => !f.data.gone).length >= (api.goalDone ? chg.pick([4, 5, 5, 6, 6]) : 3)) return null;
      const gold = from || (!first && Math.random() < 0.1);
      const L = launch();
      let x, y, tries = 0;
      if (at) ({ x, y } = at);
      else do {
        x = rand(50, api.W - 50);
        y = first ? horizon() + (api.H - horizon()) * 0.42 : rand(horizon() + 40, api.H - 150 * u());
        tries++;
      } while (tries < 30 && (Math.hypot(x - L.x, y - L.y) < 140 || fish.some(f => Math.hypot(f.x - x, f.y - y) < 90)));
      const hole = api.sprite({ html: '<div style="width:70px;height:26px;border-radius:50%;background:radial-gradient(ellipse,#0b2c4f 40%,#2d6a9a 70%,rgba(255,255,255,.9) 72%,transparent 80%)"></div>', size: 70, x, y: y + 18, z: 2 });
      hole.scale = 0;
      const f = api.sprite({ emoji: gold ? '🐠' : '🐟', size: 64, x, y: y + 18, z: 3, r: 40, tap: null });
      if (gold) f.el.style.filter = 'drop-shadow(0 0 12px #ffd84d)';
      if (from) {
        f.el.style.filter = 'drop-shadow(0 0 14px #ff9cc0) drop-shadow(0 0 4px #fff)';
        const fc = face(from, 32); Object.assign(fc.style, { position: 'absolute', left: '50%', top: '-22px', marginLeft: '-16px' }); f.el.append(fc);
      }
      const dir = at ? at.dir : Math.random() < 0.5 ? -1 : 1;
      // after the goal the fish skitter across the ice; from 4 stars they dip under it now and then
      const vx = at ? at.vx : api.goalDone && !first ? dir * chg.pick([45, 60, 80, 100, 120]) * rand(0.8, 1.2) * u() : 0;
      f.data = { hole, gold, homeY: y, t: 0, from, life: first ? 99 : from ? 7 : (api.goalDone ? rand(5.5, 7) : rand(4.5, 6)), gone: false, dir, vx, hide: chg.level >= 4 && !from ? rand(1.4, 2.6) : 0 };
      fish.push(f);
      api.sfx.pop();
      return f;
    }
    // from 2 stars: a line of fish skating past together, lined up on a ray from the igloo
    function spawnLine() {
      const L = launch();
      const n = chg.pick([1, 3, 3, 4, 4]);
      const dir = Math.random() < 0.5 ? -1 : 1;
      const vx = dir * chg.pick([45, 50, 65, 80, 95]) * u();
      const ang = -Math.PI / 2 + rand(-0.7, 0.7);
      const d0 = 150 * u(), step = Math.min(85 * u(), ((L.y - horizon() - 40) - d0) / Math.max(1, n - 1));
      for (let k = 0; k < n; k++) {
        const d = d0 + k * step;
        const x = clamp(L.x + Math.cos(ang) * d, 50, api.W - 50), y = Math.max(horizon() + 40, L.y + Math.sin(ang) * d);
        spawnFish(false, null, { x, y, dir, vx });
      }
    }

    function removeFish(f) {
      const i = fish.indexOf(f);
      if (i >= 0) fish.splice(i, 1);
    }

    // ---------------------------------------------------------------- sliding penguins
    const sliders = [];
    const caughtFish = [];
    function slideTo(tx, ty) {
      // forgiving aim: a tap near a fish goes straight for it (only very near, after the goal)
      let best = null, bd = chg.pick([95, 50, 40, 30, 26]) * u();
      for (const f of fish) {
        if (f.data.gone || f.data.caught) continue;
        const d = Math.hypot(f.x - tx, f.y - ty);
        if (d < bd) { bd = d; best = f; }
      }
      if (best) { tx = best.x; ty = best.y; }
      ty = Math.max(ty, horizon() + 30);
      const p = waiting.shift();
      refillQueue();
      const L = launch();
      const dx = tx - L.x, dy = ty - L.y, dist = Math.hypot(dx, dy) || 1;
      // overshoot a little past the target so it feels like a real slide
      const over = 40 * u();
      p.data = { ...p.data, sx: L.x, sy: L.y, ex: tx + (dx / dist) * over, ey: ty + (dy / dist) * over, t: 0, dur: 0.35 + (dist + over) / (900 * u()), angle: Math.atan2(dy, dx), caught: 0, phase: 'slide', last: { x: L.x, y: L.y } };
      p.x = L.x; p.y = L.y;
      p.el.style.zIndex = 6;
      p.data.caught = 0;
      sliders.push(p);
      api.sfx.whoosh();
    }

    // after the goal the next penguin needs a moment to waddle up to the start: make each slide count
    let readyAt = 0;
    api.onTap((x, y) => {
      if (api.goalDone && api.time < readyAt) { api.sfx.tick(); waiting[0].scale *= 1.1; return true; }
      readyAt = api.time + chg.pick([0.75, 0.8, 0.85, 0.9, 0.9]);
      slideTo(x, y);
      return true;
    });

    function scoop(p, f) {
      f.data.caught = true;
      f.data.by = p;
      f.opacity = 1;
      removeFish(f);
      caughtFish.push(f);
      p.data.caught++;
      if (f.data.from) { api.sfx.bonus(); score(3, f.x, f.y, '#ff9cc0'); api.float(f.x, f.y - 50, '❤️'); }
      else if (f.data.gold) { api.sfx.bonus(); score(5, f.x, f.y, '#ffd84d'); }
      else { api.sfx.chime(); score(f.data.vx ? 2 : 1, f.x, f.y); }
      if (p.data.caught >= 2) {
        api.sfx.bell();
        api.addPoints((p.data.caught - 1) * chg.level, f.x, f.y - 40, '#9be8ff');
        api.float(f.x, f.y - 70, '×' + p.data.caught, '#9be8ff');
      }
      api.goalStep();
      if (!p.data.popped) { p.data.popped = true; cheerFrom(p.data.who, p.x, p.y); }
    }

    function cheerFrom(who, x, y) {
      const a = api.sprite({ html: '', size: 44, x, y: y - 50, z: 9 });
      a.el.append(face(who, 44));
      a.data = { t: 0 };
      a.el.append(h('div', { class: 'emoji', style: { position: 'absolute', right: '-14px', top: '-10px', fontSize: '22px' } }, '❤️'));
      popups.push(a);
    }
    const popups = [];

    // a live cheer from a relative: a big shiny fish wearing their face leaps out of the ice (worth 3)
    fam?.onCheer(m => spawnFish(false, m));
    // a relative's turn: their shiny fish leaps out of the ice for your next penguin
    fam?.onTurn(m => spawnFish(false, m));
    // a relative playing along: a splash in their colour where they sent their penguin
    fam?.onTap((m, x, y) => api.sparkle(x, y, 8, [m.color, '#bfe9ff', '#ffffff']));

    // relatives playing this door right now skate along the far shore, waving
    const skaters = new Map();
    function syncSkaters() {
      const now = (fam?.members || []).filter(m => m.playingNow).slice(0, 3);
      for (const [id, k] of skaters) if (!now.some(m => m.id === id)) { k.s.remove(); skaters.delete(id); }
      now.forEach(m => {
        if (skaters.has(m.id)) return;
        const s = api.sprite({ html: '', size: 40, x: rand(40, api.W - 40), y: 0, z: 2 });
        s.el.append(face(m, 40));
        s.el.append(h('div', { class: 'emoji', style: { position: 'absolute', left: '8px', top: '34px', fontSize: '20px' } }, '⛸️'));
        skaters.set(m.id, { s, dir: Math.random() < 0.5 ? -1 : 1, t: rand(0, 6) });
      });
    }
    syncSkaters();
    fam?.onPresence(syncSkaters);

    // first fish, with the hand hint
    const first = spawnFish(true);
    api.hint(first);
    let spawnNo = 0;
    api.every(() => api.goalDone ? chg.pick([1300, 1300, 1200, 1100, 1000]) : 1500, () => {
      if (api.goalDone && chg.level >= 2 && ++spawnNo % 3 === 0 && fish.length < chg.pick([4, 5, 5, 6, 6])) spawnLine();
      else spawnFish();
    }, 900);

    // the skilled bot (tests): lead a moving fish so the penguin arrives with it
    function slideTime(dist) {
      const over = 40 * u(), dur = 0.35 + (dist + over) / (900 * u());
      const e = dist / (dist + over);
      return (1 - Math.cbrt(1 - e)) * dur;
    }
    api.bot = () => {
      if (api.goalDone && api.time < readyAt) return null;
      const L = launch();
      let best = null, bs = -Infinity;
      for (const f of fish) {
        const d = f.data;
        if (d.caught || d.gone || d.t < 0.45 || d.t > d.life - 0.6) continue;
        let px = f.x, py = d.homeY;
        for (let k = 0; k < 4; k++) { const tt = slideTime(Math.hypot(px - L.x, py - L.y)); px = f.x + d.vx * tt; }
        if (px < 30 || px > api.W - 30) continue;
        // prefer fish whose lead line passes other fish too
        let score = d.gold || d.from ? 3 : 1;
        for (const o of fish) if (o !== f && !o.data.caught && Math.abs(o.data.vx - d.vx) < 1 && Math.hypot(o.x - f.x, o.y - f.y) < 260) score += 1;
        score -= Math.hypot(px - L.x, py - L.y) / 600;
        if (score > bs) { bs = score; best = { x: px, y: py } }
      }
      if (!best) return null;
      // aim a little past the far end of a line
      return { ...best, wait: 380 };
    };

    // ---------------------------------------------------------------- loop
    api.loop(dt => {
      igloo.x = api.W / 2; igloo.y = api.H - 56 * u(); igloo.scale = u();
      placeQueue(dt);

      for (let i = fish.length - 1; i >= 0; i--) {
        const f = fish[i], d = f.data;
        d.t += dt;
        const s = persp(d.homeY) * u();
        if (!d.caught && d.vx && d.t > 0.45 && d.t < d.life) {
          // skitter across the ice, bouncing off the shores
          f.x += d.vx * dt;
          if (f.x < 40 || f.x > api.W - 40) { d.vx = -d.vx; d.dir = -d.dir; f.x = clamp(f.x, 40, api.W - 40); }
          // dip under the thin ice for a moment (from 4 stars)
          const hidden = d.hide && (d.t % (d.hide + 0.9)) > d.hide;
          f.opacity += ((hidden ? 0.08 : 1) - f.opacity) * Math.min(1, dt * 12);
          if (hidden && Math.random() < dt * 2.5) api.ripple(f.x, f.y + 10);
        } else if (!d.vx) d.hole.x = f.x;
        // a moving fish leaves its hole behind and dives through a fresh one wherever it ends up
        if (d.vx && !d.moved && !d.caught && d.t >= d.life) { d.moved = true; d.hole.x = f.x; d.hole.scale = 0; f.opacity = 1; }
        if (!d.moved && d.vx && d.t > 0.45) d.hole.scale = Math.max(0, d.hole.scale - dt * 2);
        else d.hole.scale = Math.min(s, d.hole.scale + dt * 4);
        if (d.caught) continue;
        if (d.t < 0.45) { // leap out of the hole
          const k = d.t / 0.45;
          f.y = d.homeY + 18 - Math.sin(k * Math.PI) * 60 * s - k * 18;
          f.rot = d.dir * (k * 6.3);
          f.scale = s * Math.min(1, k * 2);
        } else if (d.t < d.life) { // flop about on the ice
          f.y = d.homeY - Math.abs(Math.sin(d.t * 5)) * 10 * s;
          f.rot = Math.sin(d.t * 9) * 0.5;
          f.scale = s;
        } else { // dive back home
          const k = Math.min(1, (d.t - d.life) / 0.4);
          f.y = d.homeY - Math.sin(k * Math.PI) * 40 * s + k * 18;
          f.rot = d.dir * k * 3;
          f.scale = s * (1 - k);
          if (k >= 1) { d.gone = true; fish.splice(i, 1); f.remove(); api.sfx.soft(); fadeHole(d.hole); }
        }
      }

      for (let i = sliders.length - 1; i >= 0; i--) {
        const p = sliders[i], d = p.data;
        if (d.phase === 'slide') {
          d.t += dt;
          const k = Math.min(1, d.t / d.dur);
          const e = 1 - (1 - k) ** 3; // fast start, gentle glide to a stop
          p.x = d.sx + (d.ex - d.sx) * e;
          p.y = d.sy + (d.ey - d.sy) * e;
          p.rot = d.angle + Math.PI / 2 + Math.sin(d.t * 30) * 0.05 * (1 - k);
          p.scale = persp(p.y) * u();
          trails.push({ x0: d.last.x, y0: d.last.y, x1: p.x, y1: p.y, life: 1, w: persp(p.y) * u() });
          d.last = { x: p.x, y: p.y };
          if (Math.random() < dt * 25 * (1 - k)) api.sparkle(p.x, p.y, 2, ['#ffffff', '#bfefff']);
          for (const f of [...fish]) {
            if (f.data.caught || f.data.gone) continue;
            if (Math.hypot(f.x - p.x, f.y - p.y) < (api.goalDone ? chg.pick([52, 48, 44, 42, 40]) : 62) * persp(f.y) * u()) scoop(p, f);
          }
          if (k >= 1) { d.phase = 'happy'; d.t = 0; api.sfx.giggle(); if (!d.caught) slip(); }
        } else if (d.phase === 'happy') {
          d.t += dt;
          p.rot += (0 - p.rot) * Math.min(1, dt * 10);
          p.y = d.ey - Math.abs(Math.sin(d.t * 10)) * 16 * persp(d.ey);
          if (d.t > 0.6) { d.phase = 'waddle'; d.t = 0; d.wdir = p.x < api.W / 2 ? -1 : 1; }
        } else {
          d.t += dt;
          p.x += d.wdir * 110 * u() * dt;
          p.rot = Math.sin(d.t * 14) * 0.18;
          p.opacity = Math.max(0, 1 - d.t / 2.2);
          if (d.t > 2.2 || p.x < -60 || p.x > api.W + 60) { p.remove(); sliders.splice(i, 1); }
        }
      }

      // caught fish fly into the penguin's beak
      for (let i = caughtFish.length - 1; i >= 0; i--) {
        const f = caughtFish[i], d = f.data;
        const p = d.by;
        f.x += (p.x - f.x) * Math.min(1, dt * 14);
        f.y += (p.y - f.y) * Math.min(1, dt * 14);
        f.scale *= 1 - dt * 5;
        if (f.scale < 0.12) {
          d.gone = true; caughtFish.splice(i, 1); f.remove(); api.sfx.munch(); fadeHole(d.hole);
        }
      }

      for (let i = popups.length - 1; i >= 0; i--) {
        const a = popups[i];
        a.data.t += dt;
        a.y -= 50 * dt;
        a.scale = Math.min(1, a.data.t * 5) * u();
        a.opacity = Math.max(0, 1 - Math.max(0, a.data.t - 0.8) / 0.5);
        if (a.data.t > 1.3) { a.remove(); popups.splice(i, 1); }
      }

      for (const k of skaters.values()) {
        k.t += dt;
        k.s.x += k.dir * 45 * dt;
        if (k.s.x < 30 || k.s.x > api.W - 30) k.dir *= -1;
        k.s.y = horizon() + 26 + Math.sin(k.t * 2) * 3;
        k.s.rot = Math.sin(k.t * 4) * 0.15;
        k.s.scale = 0.8;
      }

      // the ice scenery is calm: repaint it at ~30 fps to halve the work (pieces still move at 60)
      sceneryDt += dt;
      if (sceneryDt >= 1 / 32) { draw(sceneryDt); sceneryDt = 0; }
    });

    function fadeHole(hole) {
      if (hole.data.fading) return;
      hole.data.fading = true;
      const step = () => {
        if (!hole.alive) return;
        hole.scale -= 0.08;
        if (hole.scale <= 0.05) hole.remove(); else api.after(30, step);
      };
      api.after(200, step);
    }

    draw(0);
  },
};
