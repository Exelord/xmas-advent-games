// Day 16: Penguin Slide, SWITCH THE ICE TRACKS. A frozen lake under the
// northern lights. From the igloo an icy chute runs down the lake and splits,
// twice, at little signposts, into four fishing holes. Tap anywhere and the
// next penguin toboggans out of the igloo down the chute; tap a signpost to
// switch which way it sends the penguins. A penguin that lands in a hole with
// fish in it catches one. The skill is ROUTING: setting the switches ahead of
// each penguin, and juggling the switches while several slide at once.
// Each penguin wears the scarf colour of someone in the family, and that
// person's face pops up when it catches a fish. Relatives playing this door
// right now skate along the far shore.
// Before the present opens every hole is full of fish, so any slide catches
// one: little ones just tap and watch. Rising challenge after the goal: only
// one hole has fish (it moves after every catch), penguins also set off by
// themselves, faster and more of them on the chute every star; from 3 stars
// the fish swim to another hole now and then, and from 4 stars a penguin
// sometimes sets off before the last one has landed. A penguin landing in an
// empty hole just splashes about (the combo ends, nothing is lost).
// A relative's turn sends their own golden penguin to the front of the queue:
// it finds fish in any hole (worth 3). A live cheer makes a shiny fish with
// the cheerer's face leap into one hole (worth 3 to the penguin that gets it).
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
  background: 'linear-gradient(180deg, #06102e 0%, #0f2350 30%, #23467a 35%, #a9d4f0 36%, #dff1fc 70%, #c7e4f7 100%)',
  setup(api) {
    const stage = api.stage;
    const chg = challenge(api, { per: 6 });
    sc.stars(stage, 45, 34);
    sc.aurora(stage);
    // a second, greener aurora ribbon for this lake
    stage.append(h('div', { style: { position: 'absolute', left: '-20%', right: '-20%', top: '6%', height: '26%', pointerEvents: 'none', zIndex: 0, background: 'linear-gradient(100deg, transparent 10%, rgba(90, 255, 180, .28) 30%, rgba(120, 220, 255, .22) 50%, rgba(190, 130, 255, .2) 70%, transparent 90%)', borderRadius: '50%', animation: 'aurora 9s ease-in-out -3s infinite alternate-reverse' } }));

    const horizon = () => api.H * (api.H < 480 ? 0.24 : 0.36); // short landscape stages keep more ice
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
      drawChutes();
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

    // ---------------------------------------------------------------- the chute: igloo -> A -> B|C -> four holes
    const HOLE_X = [0.12, 0.37, 0.63, 0.88];
    // the chute runs from the igloo door (start) down to the holes near the front of the lake
    const start = { get x() { return api.W / 2; }, get y() { return horizon() + 74 * u(); } };
    const bottom = () => api.H - 44 * u();
    const node = (fx, fy) => ({ fx, fy, get x() { return this.fx * api.W; }, get y() { return start.y + this.fy * (bottom() - start.y); } });
    const holes = HOLE_X.map((fx, i) => Object.assign(node(fx, 1), { i, fish: true, gift: null }));
    const A = Object.assign(node(0.5, 0.3), { gate: true, dir: 0 });
    const B = Object.assign(node(0.25, 0.64), { gate: true, dir: 0 });
    const C = Object.assign(node(0.75, 0.64), { gate: true, dir: 1 });
    A.kids = [B, C]; B.kids = [holes[0], holes[1]]; C.kids = [holes[2], holes[3]];
    const gates = [A, B, C];
    const edges = [[start, A], [A, B], [A, C], [B, holes[0]], [B, holes[1]], [C, holes[2]], [C, holes[3]]];
    const open = (a, b) => a === start || a.kids[a.dir] === b;

    function drawChutes() {
      const s = u();
      g.lineCap = 'round';
      // the icy grooves
      for (const [a, b] of edges) {
        g.strokeStyle = 'rgba(120, 180, 225, .5)'; g.lineWidth = 30 * s;
        g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
        g.strokeStyle = 'rgba(255, 255, 255, .85)'; g.lineWidth = 18 * s; g.stroke();
      }
      // the way the signposts point now glows softly
      for (const [a, b] of edges) {
        if (!open(a, b)) continue;
        g.strokeStyle = 'rgba(255, 214, 110, .75)'; g.lineWidth = 6 * s;
        g.setLineDash([10 * s, 10 * s]); g.lineDashOffset = -api.time * 30 * s;
        g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
      }
      g.setLineDash([]);
    }

    // signposts: a little wooden sign with an arrow; tap to switch it
    const signHtml = `<div style="position:relative;width:76px;height:76px">
      <div style="position:absolute;left:50%;top:6px;width:66px;height:66px;margin-left:-33px;border-radius:50%;background:radial-gradient(circle at 40% 32%,#c98a52,#8a5128 70%,#5e3517);border:3px solid #fff3dc;box-shadow:0 4px 0 rgba(40,60,100,.35),0 0 18px rgba(255,220,140,.55)"></div>
      <svg class="arrow" viewBox="0 0 64 64" style="position:absolute;left:6px;top:12px;width:64px;height:64px;transition:transform .18s ease-out">
        <path d="M14 32 H46 M34 20 L48 32 L34 44" fill="none" stroke="#fff6dd" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </div>`;
    for (const gt of gates) {
      gt.s = api.sprite({ html: signHtml, size: 76, z: 6, r: 40, tap: () => flip(gt) });
      gt.arrow = gt.s.el.querySelector('.arrow');
      gt.wob = 0;
    }
    function pointSign(gt) {
      const k = gt.kids[gt.dir];
      gt.arrow.style.transform = `rotate(${Math.atan2(k.y - gt.y, k.x - gt.x)}rad)`;
    }
    function flip(gt) {
      gt.dir = 1 - gt.dir;
      gt.wob = 1;
      pointSign(gt);
      api.sfx.tick();
      api.sparkle(gt.x, gt.y, 5, ['#ffe9a8', '#ffffff']);
    }

    // fishing holes, with fish leaping in the ones that have fish
    const holeHtml = '<div style="width:84px;height:32px;border-radius:50%;background:radial-gradient(ellipse,#0b2c4f 40%,#2d6a9a 70%,rgba(255,255,255,.95) 72%,transparent 80%)"></div>';
    for (const ho of holes) {
      ho.s = api.sprite({ html: holeHtml, size: 84, z: 2 });
      ho.f = api.sprite({ emoji: '🐟', size: 46, z: 3 });
      ho.f.data = { t: rand(0, 3) };
      ho.glow = null;
    }

    // ---------------------------------------------------------------- igloo and the penguin queue
    const igloo = api.sprite({
      html: `<div style="position:relative;width:130px;height:80px">
        <div style="position:absolute;inset:0;border-radius:65px 65px 6px 6px;background:radial-gradient(circle at 40% 30%,#fff,#d6e9f8 70%,#a9c9e6);box-shadow:0 6px 0 rgba(80,120,170,.25),0 0 30px rgba(180,220,255,.6)"></div>
        <div style="position:absolute;inset:0;border-radius:65px 65px 6px 6px;background:repeating-linear-gradient(0deg,transparent 0 18px,rgba(120,160,200,.35) 18px 20px)"></div>
        <div style="position:absolute;left:44px;bottom:0;width:42px;height:38px;border-radius:21px 21px 0 0;background:radial-gradient(circle at 50% 80%,#ffcf7a,#d9822b 60%,#5a2e14);box-shadow:0 0 22px 6px rgba(255,170,70,.55)"></div>
      </div>`,
      size: 130, z: 3, r: 50, tap: () => { if (!launch()) api.sfx.tap(); },
    });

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
    const waiting = [];
    function makePenguin(who, gift = false) {
      const p = api.sprite({ html: penguinHtml(who.color || '#e63946'), size: 80, z: 5 });
      p.data = { who, gift, t: rand(0, 6) };
      if (gift) {
        p.el.style.filter = 'drop-shadow(0 0 12px #ffd84d) drop-shadow(0 0 4px #fff)';
        const fc = face(who, 34);
        Object.assign(fc.style, { position: 'absolute', left: '50%', top: '-20px', marginLeft: '-17px' });
        p.el.append(fc);
      }
      p.x = start.x; p.y = start.y - 20;
      return p;
    }
    function refillQueue() {
      while (waiting.length < 3) waiting.push(makePenguin(folk[folkIdx++ % folk.length]));
    }
    function placeQueue(dt) {
      const s = u();
      waiting.forEach((p, i) => {
        const side = i === 0 ? 0 : i % 2 ? -1 : 1;
        const tx = start.x + side * 92 * s, ty = start.y - (i === 0 ? 0 : 26 * s);
        p.data.t += dt;
        p.x += (tx - p.x) * Math.min(1, dt * 8);
        p.y += (ty - p.y) * Math.min(1, dt * 8);
        p.scale = s * (i === 0 ? 0.85 : 0.72);
        p.rot = Math.sin(p.data.t * 5) * 0.08;
        p.el.style.zIndex = i === 0 ? 5 : 4;
      });
    }
    refillQueue();

    // ---------------------------------------------------------------- sliding
    const sliders = [];
    let lastLaunch = -9;
    const maxOnChute = () => (api.goalDone ? chg.pick([2, 2, 3, 3, 3]) : 2);
    const speed = () => (api.goalDone ? chg.pick([250, 285, 320, 355, 390]) : 230) * u();
    function launch() {
      const on = sliders.filter(p => p.data.phase === 'slide').length;
      if (api.time - lastLaunch < 0.45 || on >= maxOnChute()) {
        // not yet: the front penguin hops on the spot, eager to go
        if (waiting[0]) waiting[0].boing();
        return false;
      }
      lastLaunch = api.time;
      const p = waiting.shift();
      refillQueue();
      Object.assign(p.data, { phase: 'slide', from: { x: p.x, y: p.y }, to: A, k: 0 });
      p.scale = u() * 0.9;
      p.el.style.zIndex = 7;
      sliders.push(p);
      api.sfx.whoosh();
      api.hideHint();
      return true;
    }
    api.onMiss((x, y) => { api.ripple(x, y); if (!launch()) api.sfx.tap(); });

    // after the present, penguins also set off by themselves
    api.every(() => (api.goalDone ? chg.pick([3400, 2900, 2500, 2200, 1900]) : 1000), () => {
      if (!api.goalDone) return;
      launch();
      // from 4 stars a second one sometimes follows close behind
      if (chg.level >= 4 && Math.random() < 0.35) api.after(700, launch);
    }, 2000);

    // ---------------------------------------------------------------- fish
    // before the present every hole has fish; after it, one hole (it moves after a catch)
    function fishy(ho) { return ho.fish || !!ho.gift; }
    function moveFish(away) {
      if (!api.goalDone) return;
      const opts = holes.filter(ho => ho !== away);
      holes.forEach(ho => { ho.fish = false; });
      const to = pick(opts);
      to.fish = true;
      to.f.data.t = 0;
      api.sparkle(to.x, to.y, 6, ['#bfefff', '#ffffff']);
    }
    let wasDone = false;
    api.every(() => (chg.level >= 3 ? chg.pick([0, 0, 5200, 4400, 3600]) : 1000), () => {
      if (api.goalDone && chg.level >= 3) moveFish(holes.find(ho => ho.fish));
    }, 4000);

    function popFace(who, x, y) {
      const a = api.sprite({ html: '', size: 44, x, y: y - 50, z: 9 });
      a.el.append(face(who, 44));
      a.data = { t: 0 };
      a.el.append(h('div', { class: 'emoji', style: { position: 'absolute', right: '-14px', top: '-10px', fontSize: '22px' } }, '❤️'));
      popups.push(a);
    }
    const popups = [];

    function land(p, ho) {
      const d = p.data;
      d.phase = 'happy'; d.t = 0; d.hole = ho;
      p.x = ho.x; p.y = ho.y - 14 * u();
      if (d.gift || fishy(ho)) {
        const pts = d.gift || ho.gift ? 3 : 1;
        api.sfx.munch();
        api.sparkle(ho.x, ho.y, 10, ['#ffffff', '#bfefff', '#ffd84d']);
        chg.hit(pts, ho.x, ho.y - 50, pts > 1 ? '#ffd84d' : undefined);
        api.goalStep();
        popFace(d.who, ho.x, ho.y - 30);
        if (ho.gift) { popFace(ho.gift, ho.x + 30, ho.y - 10); ho.gift = null; ho.glow?.remove(); ho.glow = null; }
        if (!d.gift && ho.fish) moveFish(ho);
        api.sfx.giggle();
      } else {
        // an empty hole: a splash and a puzzled penguin
        api.ripple(ho.x, ho.y);
        api.sfx.soft();
        api.float(ho.x, ho.y - 40, '💨');
        chg.miss();
      }
    }

    // ---------------------------------------------------------------- the family
    // a relative's turn: their golden penguin jumps to the front of the queue (any hole has fish for it)
    fam?.onTurn(m => {
      const p = makePenguin(m, true);
      waiting.unshift(p);
      while (waiting.length > 4) waiting.pop().remove();
      api.sfx.bell();
    });
    // a live cheer: a shiny fish with their face leaps into one hole (worth 3)
    fam?.onCheer(m => {
      const ho = pick(holes.filter(o => !o.gift).length ? holes.filter(o => !o.gift) : holes);
      ho.glow?.remove();
      ho.gift = m;
      ho.glow = h('div', { style: { position: 'absolute', zIndex: 4, pointerEvents: 'none', width: '46px', height: '46px', marginLeft: '-23px', marginTop: '-23px', borderRadius: '50%', boxShadow: '0 0 18px 6px rgba(255, 216, 77, .8)', animation: 'flicker 1.4s ease-in-out infinite' } });
      ho.glow.append(face(m, 46));
      stage.append(ho.glow);
      api.sparkle(ho.x, ho.y, 10, ['#ffd84d', '#ffffff']);
    });
    // a relative playing along: the signpost nearest their tap wiggles in their colour
    fam?.onTap((m, x, y) => {
      let best = gates[0];
      for (const gt of gates) if (Math.hypot(gt.x - x, gt.y - y) < Math.hypot(best.x - x, best.y - y)) best = gt;
      best.wob = Math.max(best.wob, 0.6);
      api.sparkle(best.x, best.y, 5, [m.color, '#ffffff']);
    });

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

    // the first penguin waits under the hint hand
    api.hint(waiting[0]);

    // the skilled bot (tests): switch the signposts ahead of each penguin, then send the next one
    const target = () => holes.find(ho => ho.gift) || holes.find(ho => ho.fish) || holes[0];
    const wantDir = (gt, ho) => (gt === A ? (ho.i < 2 ? 0 : 1) : ho.i % 2);
    api.bot = () => {
      const ho = target();
      for (const p of sliders) {
        const d = p.data;
        if (d.phase !== 'slide' || d.gift) continue;
        const ahead = d.to === A ? [A, ho.i < 2 ? B : C] : d.to.gate ? [d.to] : [];
        const wrong = ahead.find(gt => gt.dir !== wantDir(gt, ho));
        if (wrong) return { x: wrong.x, y: wrong.y, wait: 120 };
        break; // only steer the front penguin; the next one gets the switches after it
      }
      if (sliders.some(p => p.data.phase === 'slide')) return null;
      return { x: igloo.x, y: igloo.y, wait: 200 };
    };

    // ---------------------------------------------------------------- loop
    let laidOut = '';
    api.loop(dt => {
      const s = u();
      igloo.x = api.W / 2; igloo.y = start.y - 30 * s; igloo.scale = s;
      const key = api.W + 'x' + api.H;
      if (key !== laidOut) {
        laidOut = key;
        gates.forEach(pointSign);
        const hp = horizon() / api.H * 100;
        stage.style.background = `linear-gradient(180deg, #06102e 0%, #0f2350 ${hp * 0.7}%, #23467a ${hp - 1}%, #a9d4f0 ${hp}%, #dff1fc 70%, #c7e4f7 100%)`;
      }
      if (api.goalDone && !wasDone) {
        // the present is open: from now on only one hole has fish
        wasDone = true;
        holes.forEach(ho => { ho.fish = false; });
        pick(holes).fish = true;
      }
      placeQueue(dt);

      for (const gt of gates) {
        gt.s.x = gt.x; gt.s.y = gt.y;
        gt.wob = Math.max(0, gt.wob - dt * 3);
        gt.s.scale = s * (0.82 + gt.wob * 0.12);
        gt.s.rot = Math.sin(gt.wob * 18) * 0.12 * gt.wob;
      }
      for (const ho of holes) {
        ho.s.x = ho.x; ho.s.y = ho.y; ho.s.scale = s;
        if (ho.glow) { ho.glow.style.left = ho.x + 'px'; ho.glow.style.top = ho.y - 46 * s + 'px'; }
        // fish leap in arcs out of a hole that has fish, and stay away from an empty one
        const f = ho.f, fd = f.data;
        fd.t += dt;
        const on = ho.fish;
        f.opacity += ((on ? 1 : 0) - f.opacity) * Math.min(1, dt * 6);
        const k = (fd.t % 1.6) / 1.6;
        f.x = ho.x + (k - 0.5) * 34 * s;
        f.y = ho.y - 8 * s - Math.sin(k * Math.PI) * 46 * s;
        f.rot = (k - 0.5) * 2.2;
        f.scale = s * 0.9;
      }

      for (let i = sliders.length - 1; i >= 0; i--) {
        const p = sliders[i], d = p.data;
        if (d.phase === 'slide') {
          const tx = d.to.x, ty = d.to.y;
          const dx = tx - p.x, dy = ty - p.y, dist = Math.hypot(dx, dy);
          const step = speed() * dt;
          const lx = p.x, ly = p.y;
          if (dist <= step) {
            p.x = tx; p.y = ty;
            if (d.to.gate) {
              d.to.wob = Math.max(d.to.wob, 0.4);
              d.to = d.to.kids[d.to.dir];
            } else land(p, d.to);
          } else {
            p.x += dx / dist * step; p.y += dy / dist * step;
            p.rot = Math.atan2(dy, dx) * 0.5 - Math.PI / 4 + Math.sin(api.time * 30) * 0.04;
          }
          trails.push({ x0: lx, y0: ly, x1: p.x, y1: p.y, life: 1, w: s * 0.8 });
          if (Math.random() < dt * 12) api.sparkle(p.x, p.y, 2, ['#ffffff', '#bfefff']);
        } else if (d.phase === 'happy') {
          d.t += dt;
          p.rot += (0 - p.rot) * Math.min(1, dt * 10);
          p.y = d.hole.y - 14 * s - Math.abs(Math.sin(d.t * 10)) * 16 * s;
          if (d.t > 0.6) { d.phase = 'waddle'; d.t = 0; d.wdir = p.x < api.W / 2 ? -1 : 1; }
        } else {
          d.t += dt;
          p.x += d.wdir * 110 * s * dt;
          p.rot = Math.sin(d.t * 14) * 0.18;
          p.opacity = Math.max(0, 1 - d.t / 1.6);
          if (d.t > 1.6 || p.x < -60 || p.x > api.W + 60) { p.remove(); sliders.splice(i, 1); }
        }
      }

      for (let i = popups.length - 1; i >= 0; i--) {
        const a = popups[i];
        a.data.t += dt;
        a.y -= 50 * dt;
        a.scale = Math.min(1, a.data.t * 5) * s;
        a.opacity = Math.max(0, 1 - Math.max(0, a.data.t - 0.8) / 0.5);
        if (a.data.t > 1.3) { a.remove(); popups.splice(i, 1); }
      }

      for (const k of skaters.values()) {
        k.t += dt;
        k.s.x += k.dir * 45 * dt;
        if (k.s.x < 30 || k.s.x > api.W - 30) k.dir *= -1;
        k.s.y = horizon() + 22 + Math.sin(k.t * 2) * 3;
        k.s.rot = Math.sin(k.t * 4) * 0.15;
        k.s.scale = 0.8;
      }

      // the ice scenery is calm: repaint it at ~30 fps to halve the work (pieces still move at 60)
      sceneryDt += dt;
      if (sceneryDt >= 1 / 32) { draw(sceneryDt); sceneryDt = 0; }
    });

    draw(0);
  },
};
