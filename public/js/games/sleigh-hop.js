// Day 15: Sleigh Hop. A moonlit sleigh ride over rolling snowy hills. Tap
// anywhere to hop (tap again in the air for a second, smaller hop) and catch
// the presents floating over the hills. Low presents are caught just by
// riding, so even the smallest players get going; golden stars hang high for
// the grown-ups. Along the way relatives wave from their lit cottages and
// toss a present (with their face on it) up into the air, a live cheer floats
// a present down from the sky, and anyone playing this door right now flies
// their own little sleigh across the stars.
// The skill is the JUMP RUNNER's: timing single and double hops.
// Rising challenge after the goal: the ride speeds up; presents no longer sit
// low enough to catch just by riding; stars hang in higher tiers that need a
// well-timed double hop; present chains float in arcs (catch the whole chain
// for a bonus); and from 2 stars snowdrifts and fallen logs lie on the trail:
// bumping one only wobbles the sleigh and ends the combo (no points lost),
// like letting a present slip past.
import { h, rand, pick } from '../fx.js';
import { challenge } from '../challenge.js';
import * as sc from '../scenes.js';
import { randomCharacter, avatar } from '../character.js';
import { artURL } from '../art.js';

const GIFT_HUES = [0, 90, 180, 250, 320];

export default {
  title: 'Sleigh Hop',
  icon: '🛷',
  goal: { n: 12, icon: '🎁' },
  stars: [15, 40, 75],
  music: 'bethlehem',
  background: 'linear-gradient(180deg, #0a1236 0%, #1d2a66 38%, #6b4d8f 62%, #f1a98a 78%, #ffd9a8 86%)',
  setup(api) {
    const stage = api.stage;
    const chg = challenge(api, { per: 9 });
    // after a slip (a bump, a present let past) the next two catches only find the rhythm again: points, but no climb
    let recover = 0;
    const slip = () => { chg.miss(); if (api.goalDone) recover = 2; };
    const score = (n, x, y, c) => recover > 0 ? (recover--, api.addPoints(n * chg.level, x, y, c)) : chg.hit(n, x, y, c);
    sc.stars(stage, 50, 45);
    sc.moon(stage, '70%', '7%', 64);

    // Canvas for the parallax mountains, forest, hills, snowfall and sleigh trail.
    const cv = h('canvas', { style: { position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 1 } });
    stage.append(cv);
    const g = cv.getContext('2d');
    const dpr = Math.min(1.25, window.devicePixelRatio || 1); // soft scenery: no need for full retina
    let cw = 0, ch = 0;
    function fit() {
      if (cw === api.W && ch === api.H) return;
      cw = api.W; ch = api.H;
      cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    }

    const RIDE = 36; // sleigh centre sits this far above the snow
    const u = () => Math.max(0.6, Math.min(1.3, api.H / 700)); // size unit
    let scroll = 0;                                             // world px travelled
    const ground = wx => api.H * 0.76 - (Math.sin(wx * 0.0042) * 0.55 + Math.sin(wx * 0.011 + 1.3) * 0.3) * api.H * 0.075;
    const slope = wx => (ground(wx + 4) - ground(wx - 4)) / 8;

    // Background flakes
    const flakes = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random(), s: rand(1, 3.2), v: rand(0.03, 0.09), d: rand(0, 6) }));
    // Sparkle trail behind the sleigh
    const trail = [];

    // The sleigh: a reindeer pulling the player (their own character) in a red sleigh.
    const fam = api.family;
    const me = fam?.me || randomCharacter();
    const face = (m, size) => (fam ? fam.avatar(m, size) : avatar(m, size));
    const sleighHtml = `<div style="position:relative;width:150px;height:96px">
      <img src="${artURL('reindeer')}" alt="" draggable="false" style="position:absolute;left:80px;top:0;width:64px;height:64px">
      <div style="position:absolute;left:66px;top:42px;width:30px;height:3px;background:#c9a24a;transform:rotate(-12deg);border-radius:2px"></div>
      <div class="sh-rider" style="position:absolute;left:14px;top:4px"></div>
      <div style="position:absolute;left:0;top:40px;width:84px;height:34px;background:linear-gradient(180deg,#e8344a,#a3122a);border-radius:10px 26px 14px 30px;box-shadow:inset 0 -5px 0 rgba(0,0,0,.2),0 0 18px rgba(255,90,90,.45)"></div>
      <div style="position:absolute;left:6px;top:46px;width:70px;height:4px;background:#ffd36b;border-radius:2px;opacity:.9"></div>
      <div style="position:absolute;left:-4px;top:76px;width:96px;height:6px;border:4px solid #f5d27a;border-top:none;border-radius:0 0 14px 40px"></div>
    </div>`;
    const sleigh = api.sprite({ html: sleighHtml, size: 150, x: api.W * 0.28, y: ground(api.W * 0.28) - RIDE, z: 6 });
    sleigh.el.querySelector('.sh-rider').append(face(me, 46));
    sleigh.data = { vy: 0, grounded: true, hops: 0 };
    const SLEIGH_DX = 0; // sprite centre is the catch centre

    function hop() {
      const d = sleigh.data;
      if (d.grounded) { d.vy = -780 * u(); d.grounded = false; d.hops = 1; api.sfx.sleigh(); }
      else if (d.hops < 2) { d.vy = Math.min(d.vy, -560 * u()); d.hops = 2; api.sfx.whoosh(); }
      else { api.sfx.tick(); }
      for (let i = 0; i < 6; i++) trail.push({ x: sleigh.x - 30 + rand(-20, 20), y: sleigh.y + 34, vx: rand(-80, -20), vy: rand(-30, 60), life: 1, c: pick(['#fff', '#ffe08a', '#ffc4d6']) });
    }
    let tapAt = -99; // the last hop: a sleigh left to ride alone earns no goal steps
    api.onTap(() => { tapAt = api.time; hop(); return true; });

    // ---------------------------------------------------------------- presents
    const gifts = [];
    const presents = gifts;
    function makeGift(wx, y, kind = 'gift', from = null) {
      const big = kind === 'star';
      const size = big ? 62 : kind === 'family' ? 64 : 58;
      const s = api.sprite({ emoji: big ? '🌟' : '🎁', size, x: wx - scroll, y, z: 4 });
      s.data = { wx, baseY: y, t: rand(0, 6), kind, from, caught: false, vy: 0, vx: 0 };
      if (kind === 'gift') s.el.style.filter = `hue-rotate(${pick(GIFT_HUES)}deg) drop-shadow(0 0 10px rgba(255,240,200,.7))`;
      else if (kind === 'family') {
        s.el.style.filter = 'drop-shadow(0 0 14px #ff8fb1) drop-shadow(0 0 4px #fff)';
        if (from) { const f = face(from, 30); Object.assign(f.style, { position: 'absolute', left: '50%', top: '-18px', marginLeft: '-15px' }); s.el.append(f); }
      }
      else s.el.style.filter = 'drop-shadow(0 0 16px #ffd84d)';
      gifts.push(s);
      return s;
    }

    let nextGiftAt = api.W * 0.62; // world x of next spawn
    let lowStreak = 0;
    function spawnGifts() {
      while (nextGiftAt < scroll + api.W + 80) {
        const wx = nextGiftAt;
        const gy = ground(wx);
        const r = Math.random();
        const lv = chg.level, after = api.goalDone;
        let lift, kind = 'gift';
        if (!after && lowStreak < 1 && r < 0.16) { lift = 0; lowStreak++; }   // caught just by riding
        else if (after && r < 0.2) { lift = 0; }   // a present on the snow: stay low to scoop it up
        else if (r < (after ? chg.pick([0.8, 0.72, 0.66, 0.6, 0.55]) : 0.86) || api.time < 4) { lift = rand(120, 175); lowStreak = 0; } // one hop
        else { lift = after ? chg.pick([260, 270, 285, 300, 310]) + rand(-10, 10) : rand(250, 300); kind = 'star'; lowStreak = 0; }   // two hops
        makeGift(wx, gy - RIDE * u() - lift * u(), kind);
        // a little run of presents in an arc now and then, a hop catches them all
        if (kind === 'gift' && lift > 100 && Math.random() < (after ? 0.4 : 0.25)) {
          const n = after ? chg.pick([3, 3, 4, 4, 5]) : 3;
          const chain = { n, got: 0 };
          presents[presents.length - 1].data.chain = chain;
          for (let k = 1; k < n; k++) makeGift(wx + k * 70 * u(), gy - (RIDE + lift + Math.sin(k / (n - 1) * Math.PI) * 50 + k * 8) * u(), 'gift').data.chain = chain;
          nextGiftAt += (n - 1) * 70 * u();
        }
        nextGiftAt += rand(300, 420) * u() * (after ? chg.pick([1, 0.95, 0.9, 0.85, 0.8]) : 1);
        // snowdrifts and fallen logs on the trail after the goal: bumping one only ends the combo
        if (after && lv >= 2 && Math.random() < chg.pick([0, 0.35, 0.45, 0.55, 0.65])) {
          const ox = wx + rand(140, 200) * u();
          if (ox < nextGiftAt - 60 * u()) makeBump(ox);
        }
        // a low pine bough with fairy lights hangs over the trail with a present under it:
        // stay on the snow to slide under (hopping now ends the combo)
        else if (after && Math.random() < chg.pick([0.3, 0.32, 0.36, 0.4, 0.45])) {
          const ox = wx + rand(170, 210) * u();
          if (ox < nextGiftAt - 120 * u()) { makeBump(ox, true); makeGift(ox, ground(ox) - RIDE * u(), 'gift'); }
        }
      }
    }

    // ---------------------------------------------------------------- family cottages
    const folk = fam?.members?.length ? fam.members : [randomCharacter(), randomCharacter(), randomCharacter()];
    let folkIdx = Math.floor(rand(0, folk.length));
    const cottages = [];
    let nextCottageAt = api.W * 1.2;
    function cottageEl(person) {
      const el = h('div', { style: { position: 'absolute', left: 0, top: 0, width: '120px', height: '120px', pointerEvents: 'none', zIndex: 2, willChange: 'transform' } });
      el.innerHTML = `
        <div style="position:absolute;left:10px;bottom:0;width:78px;height:56px;background:linear-gradient(180deg,#4a2c2a,#2e1b1c);border-radius:4px;box-shadow:0 0 26px rgba(255,170,80,.35)"></div>
        <div style="position:absolute;left:0;bottom:50px;width:98px;height:44px;background:#f4f8ff;clip-path:polygon(50% 0,100% 100%,0 100%);filter:drop-shadow(0 -2px 0 #cfe0f5)"></div>
        <div style="position:absolute;left:62px;bottom:78px;width:12px;height:24px;background:#3b2424"></div>
        <div style="position:absolute;left:22px;bottom:18px;width:20px;height:18px;background:#ffc66b;box-shadow:0 0 14px 4px rgba(255,180,80,.75);border-radius:2px;animation:flicker 3s ease-in-out infinite"></div>
        <div style="position:absolute;left:52px;bottom:0;width:18px;height:30px;background:#7a3b22;border-radius:9px 9px 0 0"></div>
        <div style="position:absolute;left:4px;bottom:56px;right:22px;height:6px;background:repeating-linear-gradient(90deg,#ff4d5e 0 6px,#ffc94a 6px 12px,#2fd27a 12px 18px,#5ab0ff 18px 24px);border-radius:3px;filter:drop-shadow(0 0 4px #fff);opacity:.9"></div>
        <div class="ck-who" style="position:absolute;left:86px;bottom:2px;transition:transform .25s"></div>
        <div class="ck-wave emoji" style="position:absolute;left:112px;bottom:30px;font-size:26px;opacity:0;transition:opacity .2s">👋</div>`;
      el.querySelector('.ck-who').append(face(person, 40));
      stage.append(el);
      return el;
    }
    function spawnCottages() {
      while (nextCottageAt < scroll + api.W + 140) {
        const person = folk[folkIdx++ % folk.length];
        const wx = nextCottageAt;
        cottages.push({ wx, el: cottageEl(person), person, tossed: false, waved: 0 });
        nextCottageAt += rand(1.5, 2.1) * api.W + 400;
      }
    }

    // ---------------------------------------------------------------- bumps (after the goal)
    const bumps = [];
    function makeBump(wx, arch = false) {
      const log = Math.random() < 0.5;
      const html = arch
        ? '<div style="position:absolute;left:-30px;right:-30px;top:40%;height:16px;border-radius:8px;background:linear-gradient(180deg,#2f7a4a,#1d5a35);box-shadow:0 3px 0 #f4f8ff inset"></div><div style="position:absolute;left:-24px;right:-24px;top:58%;height:8px;background:repeating-linear-gradient(90deg,#ff4d5e 0 6px,transparent 6px 14px,#ffd84d 14px 20px,transparent 20px 28px,#5ab0ff 28px 34px,transparent 34px 42px);border-radius:4px;filter:drop-shadow(0 0 4px #fff)"></div>'
        : log
        ? '<div style="position:absolute;left:4px;right:4px;bottom:6px;height:22px;border-radius:11px;background:linear-gradient(180deg,#8a5a2e,#5b3518);box-shadow:inset -6px 0 0 #c89a5e"></div><div style="position:absolute;left:6px;right:10px;bottom:22px;height:10px;border-radius:8px;background:#f4f8ff"></div>'
        : '<div style="position:absolute;left:0;right:0;bottom:2px;height:34px;border-radius:50% 50% 10px 10px;background:radial-gradient(circle at 40% 30%,#fff,#dbe6f7 70%,#b9c8ec)"></div>';
      const b = api.sprite({ html, size: 64, x: wx - scroll, y: 0, z: 5 });
      b.data = { wx, hit: false, arch };
      bumps.push(b);
    }

    function catchGift(s) {
      s.data.caught = true;
      const k = s.data.kind;
      if (k === 'star') { api.sfx.bonus(); score(5, s.x, s.y, '#ffd84d'); }
      else if (k === 'family') { api.sfx.bell(); score(3, s.x, s.y, '#ff9cc0'); api.float(s.x, s.y - 50, '❤️'); }
      else { api.sfx.chime(); score(1, s.x, s.y); }
      const c = s.data.chain;
      if (c && ++c.got === c.n) { api.sfx.bell(); api.addPoints(c.n * chg.level, s.x, s.y - 50, '#9be8ff'); api.float(s.x, s.y - 80, '×' + c.n, '#9be8ff'); }
      if (api.time - tapAt < 8) api.goalStep();
      sleigh.scale = 1.12;
    }

    // first present: a gentle one-hop present, with the hand hint on it
    spawnGifts();
    const firstGift = gifts.find(s => s.data.baseY < ground(s.data.wx) - 100) || gifts[0];
    api.hint(firstGift);

    // a live cheer from a relative: their present comes floating down from the sky ahead
    const familyGift = m => {
      const wx = scroll + api.W * 0.95;
      const s = makeGift(wx, -40, 'family', m);
      s.data.drop = ground(wx) - (RIDE + rand(90, 150)) * u();
      api.sfx.bell();
    };
    fam?.onCheer(familyGift);
    // a relative's turn: they drop their present from the sky ahead for you to catch
    fam?.onTurn(familyGift);
    // a relative playing along: a jingle of sparkles where they hopped
    fam?.onTap((m, x, y) => api.sparkle(x, y, 7, [m.color, '#ffe9a8', '#ffffff']));

    // relatives playing this same door right now fly their own little sleighs across the sky
    const fliers = new Map();
    function syncFliers() {
      const now = (fam?.members || []).filter(m => m.playingNow).slice(0, 3);
      for (const [id, f] of fliers) if (!now.some(m => m.id === id)) { f.el.remove(); fliers.delete(id); }
      now.forEach((m, i) => {
        if (fliers.has(m.id)) return;
        const el = h('div', { style: { position: 'absolute', left: 0, top: 0, pointerEvents: 'none', zIndex: 1, willChange: 'transform', filter: 'drop-shadow(0 0 10px rgba(255,230,170,.7))' } },
          h('img', { src: artURL('reindeer'), alt: '', draggable: 'false', style: { position: 'absolute', left: '34px', top: '-8px', width: '32px', height: '32px' } }),
          h('img', { src: artURL('sleigh'), alt: '', draggable: 'false', style: { position: 'absolute', left: '0', top: '10px', width: '36px', height: '36px' } }));
        const f = face(m, 28); Object.assign(f.style, { position: 'absolute', left: '2px', top: '-10px' }); el.append(f);
        stage.append(el);
        fliers.set(m.id, { el, x: (i * 0.37 + rand(0, 0.15)) % 1, y: 0.07 + i * 0.12, t: rand(0, 6) });
      });
    }
    syncFliers();
    fam?.onPresence(syncFliers);

    // ---------------------------------------------------------------- drawing
    function drawMountains(off) {
      const W = api.W, H = api.H;
      const mg = g.createLinearGradient(0, H * 0.4, 0, H * 0.66);
      mg.addColorStop(0, '#5a5196'); mg.addColorStop(1, '#a77fa8');
      g.fillStyle = mg;
      g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W + 20; x += 20) {
        const wx = x + off;
        const y = H * 0.6 - (Math.abs(Math.sin(wx * 0.0021)) * 0.6 + Math.sin(wx * 0.0057 + 2) * 0.25) * H * 0.16;
        g.lineTo(x, y);
      }
      g.lineTo(W, H); g.fill();
      // snow caps glow
      g.fillStyle = 'rgba(230,235,255,.35)';
      g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W + 20; x += 20) {
        const wx = x + off;
        const y = H * 0.6 - (Math.abs(Math.sin(wx * 0.0021)) * 0.6 + Math.sin(wx * 0.0057 + 2) * 0.25) * H * 0.16;
        g.lineTo(x, y + 6);
      }
      g.lineTo(W, H); g.fill();
    }
    function drawForest(off) {
      const W = api.W, H = api.H;
      const base0 = H * 0.66;
      // a distant snowy plain glowing pink in the last light
      const plain = g.createLinearGradient(0, base0 - 10, 0, H);
      plain.addColorStop(0, '#f6d6d8'); plain.addColorStop(0.25, '#d9d3f0'); plain.addColorStop(1, '#aeb8e6');
      g.fillStyle = plain; g.fillRect(0, base0 - 6, W, H);
      const step = 46;
      const start = Math.floor(off / step) * step;
      for (let wx = start; wx < off + W + step; wx += step) {
        const n = Math.sin(wx * 12.9898) * 43758.5453; const r = n - Math.floor(n);
        const x = wx - off, base = base0 + Math.sin(wx * 0.003) * 8;
        if (r > 0.86) { // a far-off cottage with a warm window
          const s = 16 * u();
          g.fillStyle = '#3a2b45'; g.fillRect(x - s, base - s, s * 2, s);
          g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - s * 1.3, base - s); g.lineTo(x, base - s * 1.9); g.lineTo(x + s * 1.3, base - s); g.fill();
          g.fillStyle = '#ffc66b'; 
          g.fillRect(x - s * 0.5, base - s * 0.7, s * 0.45, s * 0.4);
         
          continue;
        }
        if (r < 0.25) continue;
        const hh = (40 + r * 46) * u();
        g.fillStyle = '#2a4660';
        g.beginPath(); g.moveTo(x, base - hh); g.lineTo(x + hh * 0.32, base); g.lineTo(x - hh * 0.32, base); g.fill();
        g.fillStyle = 'rgba(244,248,255,.7)';
        g.beginPath(); g.moveTo(x, base - hh); g.lineTo(x + hh * 0.13, base - hh * 0.6); g.lineTo(x - hh * 0.13, base - hh * 0.6); g.fill();
      }
    }
    function drawHills() {
      const W = api.W, H = api.H;
      const grad = g.createLinearGradient(0, H * 0.62, 0, H);
      grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.35, '#e9f0ff'); grad.addColorStop(1, '#b9c8ec');
      g.fillStyle = grad;
      g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W + 10; x += 10) g.lineTo(x, ground(x + scroll));
      g.lineTo(W, H); g.fill();
      // rosy rim light on the crest
      g.strokeStyle = 'rgba(255,190,170,.55)'; g.lineWidth = 3;
      g.beginPath();
      for (let x = 0; x <= W + 10; x += 10) { const y = ground(x + scroll) + 1; x ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
      // glittering snow
      for (let i = 0; i < 26; i++) {
        const wx = Math.floor(scroll / 37) * 37 + i * 37;
        const n = Math.sin(wx * 78.233) * 43758.5453; const r = n - Math.floor(n);
        const x = wx - scroll, y = ground(wx) + 12 + r * H * 0.18;
        const a = 0.4 + 0.6 * Math.abs(Math.sin(api.time * 3 + r * 10));
        g.fillStyle = `rgba(255,255,255,${a})`;
        g.fillRect(x, y, 2, 2);
      }
    }
    function drawFlakes(dt) {
      const W = api.W, H = api.H;
      g.fillStyle = '#fff';
      for (const f of flakes) {
        f.y += f.v * dt; f.x -= (0.04 + f.s * 0.01) * dt; f.d += dt;
        if (f.y > 1) f.y -= 1; if (f.x < 0) f.x += 1;
        g.globalAlpha = 0.35 + f.s * 0.18;
        g.beginPath(); g.arc(f.x * W + Math.sin(f.d) * 6, f.y * H, f.s, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
    }
    function drawTrail(dt) {
      for (let i = trail.length - 1; i >= 0; i--) {
        const p = trail[i];
        p.life -= dt * 1.4; p.x += (p.vx - speed) * dt; p.y += p.vy * dt;
        if (p.life <= 0) { trail.splice(i, 1); continue; }
        g.globalAlpha = p.life; g.fillStyle = p.c;
        g.beginPath(); g.arc(p.x, p.y, 2 + p.life * 2.5, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
    }

    let speed = 0;
    function draw(dt) {
      fit();
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, api.W, api.H);
      drawMountains(scroll * 0.15);
      drawForest(scroll * 0.4);
      drawHills();
      drawTrail(dt);
      drawFlakes(dt);
    }
    draw(0);

    // ---------------------------------------------------------------- loop
    api.loop(dt => {
      speed = 230 * (api.goalDone ? chg.pick([1.15, 1.3, 1.42, 1.54, 1.66]) : 1) * u();
      scroll += speed * dt;
      spawnGifts();
      spawnCottages();

      // sleigh physics
      const d = sleigh.data;
      sleigh.x = api.W * 0.28;
      const gy = ground(sleigh.x + scroll) - RIDE * u();
      if (!d.grounded) {
        d.vy += (d.vy < 0 ? 1700 : 1150) * u() * dt;
        sleigh.y += d.vy * dt;
        if (sleigh.y >= gy) { sleigh.y = gy; d.grounded = true; d.hops = 0; d.vy = 0; api.sfx.soft(); sleigh.scale = 0.92; }
        sleigh.rot += (Math.max(-0.35, Math.min(0.35, d.vy / 2200)) - sleigh.rot) * Math.min(1, dt * 8);
        if (Math.random() < dt * 30) trail.push({ x: sleigh.x - 50 * u(), y: sleigh.y + 30 * u(), vx: rand(-40, 0), vy: rand(-10, 30), life: 1, c: pick(['#fff', '#ffe08a', '#ffc4d6', '#bfe3ff']) });
      } else {
        sleigh.y = gy + Math.sin(api.time * 20) * 1.2;
        sleigh.rot += (Math.atan(slope(sleigh.x + scroll)) * 0.8 - sleigh.rot) * Math.min(1, dt * 10);
        if (Math.random() < dt * 12) trail.push({ x: sleigh.x - 50 * u(), y: sleigh.y + 34 * u(), vx: rand(-30, 0), vy: rand(-40, -10), life: 0.6, c: '#fff' });
      }
      sleigh.scale += ((u()) - sleigh.scale) * Math.min(1, dt * 8);

      // presents
      const cx = sleigh.x + SLEIGH_DX, cy = sleigh.y;
      const reach = (api.goalDone ? 58 : 70) * u();
      const magnet = api.goalDone ? chg.pick([1.2, 0.7, 0.4, 0.2, 0]) : 2.2;
      for (let i = gifts.length - 1; i >= 0; i--) {
        const s = gifts[i], gd = s.data;
        if (gd.caught) {
          s.x += (sleigh.x - 10 - s.x) * Math.min(1, dt * 14);
          s.y += (sleigh.y - 10 - s.y) * Math.min(1, dt * 14);
          s.scale -= dt * 3;
          if (s.scale <= 0.1) { s.remove(); gifts.splice(i, 1); }
          continue;
        }
        if (gd.kind === 'family' && gd.vy !== 0) {
          // tossed from a cottage: arcs up, then floats in place
          gd.vy += 900 * u() * dt; gd.baseY += gd.vy * dt; gd.wx += gd.vx * dt;
          if (gd.vy > 0) { gd.vy = 0; gd.vx = 0; }
        }
        if (gd.drop != null) { gd.baseY += (gd.drop - gd.baseY) * Math.min(1, dt * 1.6); if (Math.abs(gd.drop - gd.baseY) < 2) gd.drop = null; }
        gd.t += dt;
        s.x = gd.wx - scroll;
        s.y = gd.baseY + Math.sin(gd.t * 2.4) * 6;
        s.rot = Math.sin(gd.t * 1.8) * 0.15;
        if (gd.kind === 'star') s.scale = u() * (1 + Math.sin(gd.t * 6) * 0.08);
        else s.scale = u();
        const dist = Math.hypot(s.x - cx, s.y - cy);
        if (dist < reach + s.size * 0.25 * u()) catchGift(s);
        else if (!d.grounded && dist < reach * 1.6 && s.x > cx - 20) { // gentle magnet
          gd.baseY += (cy - s.y) * dt * magnet;
        }
        if (s.x < cx - 90 * u() && !gd.passed) { gd.passed = true; if (api.goalDone && gd.kind !== 'family') chgMiss(); }
        if (s.x < -80) { s.remove(); gifts.splice(i, 1); }
      }

      // bumps on the trail: hitting one while riding low wobbles the sleigh and ends the combo
      for (let i = bumps.length - 1; i >= 0; i--) {
        const b = bumps[i];
        b.x = b.data.wx - scroll;
        const rideY = ground(b.data.wx) - RIDE * u();
        b.y = b.data.arch ? rideY - 78 * u() : ground(b.data.wx) - 22 * u() + 8;
        b.scale = u();
        const struck = b.data.arch ? sleigh.y < ground(sleigh.x + scroll) - RIDE * u() - 34 * u() : sleigh.y > ground(sleigh.x + scroll) - RIDE * u() - 30 * u();
        if (!b.data.hit && Math.abs(b.x - cx) < (b.data.arch ? 60 : 40) * u() && struck) {
          b.data.hit = true;
          api.sfx.thud();
          slip();
          api.sparkle(b.x, b.y - 10, 8, ['#ffffff', '#dbe6f7']);
          sleigh.rot = -0.35;
          if (d.grounded) { d.vy = -260 * u(); d.grounded = false; d.hops = 2; }
          else if (b.data.arch) d.vy = Math.max(d.vy, 200 * u());
          b.opacity = 0.6;
        }
        if (b.x < -80) { b.remove(); bumps.splice(i, 1); }
      }

      // cottages
      for (let i = cottages.length - 1; i >= 0; i--) {
        const c = cottages[i];
        const x = c.wx - scroll;
        const y = ground(c.wx) - 104 * u() + 8;
        c.el.style.transform = `translate(${x - 50}px, ${y}px) scale(${u()})`;
        const wave = c.el.querySelector('.ck-wave');
        const who = c.el.querySelector('.ck-who');
        if (x < api.W * 0.95 && x > sleigh.x - 40) {
          c.waved += dt;
          wave.style.opacity = Math.sin(c.waved * 8) > -0.3 ? 1 : 0.4;
          wave.style.transform = `rotate(${Math.sin(c.waved * 10) * 25}deg)`;
          who.style.transform = `translateY(${-Math.abs(Math.sin(c.waved * 6)) * 10}px)`;
          if (!c.tossed && x < api.W * 0.82) {
            c.tossed = true;
            api.sfx.giggle();
            const lift = rand(110, 170) * u();
            const s = makeGift(c.wx + 60, y + 30, 'family', c.person);
            s.data.vy = -Math.sqrt(2 * 900 * u() * Math.max(20, y + 30 - (ground(c.wx + 300 * u()) - RIDE * u() - lift)));
            s.data.vx = 0;
          }
        } else wave.style.opacity = 0;
        if (x < -160) { c.el.remove(); cottages.splice(i, 1); }
      }

      for (const f of fliers.values()) {
        f.t += dt; f.x += dt * 0.03;
        if (f.x > 1.15) f.x = -0.15;
        f.el.style.transform = `translate(${f.x * api.W}px, ${f.y * api.H + Math.sin(f.t * 2) * 8}px)`;
      }

      draw(dt);
    });

    let lastMissAt = -9;
    function chgMiss() { if (api.time - lastMissAt > 0.3) { lastMissAt = api.time; slip(); } }

    // the skilled bot (tests): simulate a hop (and a second hop at the top) and tap when it would catch the next present
    const G_UP = 1700, G_DOWN = 1150;
    function sim(vy0, y0, hops, second, targets, until) {
      // how much this flight would catch
      let y = y0, vy = vy0, t = 0, got = 0, hh = hops;
      const left = targets.slice();
      while (t < until) {
        const dt = 1 / 60;
        vy += (vy < 0 ? G_UP : G_DOWN) * u() * dt; y += vy * dt; t += dt;
        if (second && hh < 2 && vy >= -40) { vy = Math.min(vy, -560 * u()); hh = 2; }
        const gy = ground(sleigh.x + scroll + speed * t) - RIDE * u();
        if (y >= gy) break;
        for (let k = left.length - 1; k >= 0; k--) {
          const o = left[k];
          const ox = o.x - speed * t;
          if (Math.hypot(ox - sleigh.x, o.y - y) < (api.goalDone ? 52 : 66) * u() + o.size * 0.25 * u()) { got += o.w; left.splice(k, 1); }
        }
      }
      return got;
    }
    api.bot = () => {
      const d = sleigh.data;
      const ahead = presents.filter(s => !s.data.caught && s.x > sleigh.x - 30 && s.x < sleigh.x + speed * 1.4)
        .map(s => ({ x: s.x, y: s.y, size: s.size, w: s.data.kind === 'star' ? 3 : 1 }));
      const bump = bumps.find(b => !b.data.hit && !b.data.arch && b.x > sleigh.x && b.x - sleigh.x < speed * 0.3);
      const arch = bumps.find(b => !b.data.hit && b.data.arch && b.x > sleigh.x - 60 && b.x - sleigh.x < speed * 1.1);
      const tap = { x: api.W / 2, y: api.H / 2, wait: 30 };
      if (d.grounded) {
        if (bump) return tap;
        if (arch) return null;
        if (!ahead.length) return null;
        const nearest = Math.min(...ahead.map(a => a.x)) - sleigh.x;
        if (nearest > speed * 0.75) return null;
        const one = sim(-780 * u(), sleigh.y, 1, false, ahead, 1.5);
        const two = sim(-780 * u(), sleigh.y, 1, true, ahead, 1.8);
        if (!Math.max(one, two)) return null;
        d.botTwo = two > one;
        return tap;
      }
      if (d.hops < 2 && d.botTwo && d.vy >= -40) { d.botTwo = false; return tap; }
      if (d.hops < 2 && ahead.length) {
        const now = sim(d.vy, sleigh.y, d.hops, false, ahead, 1.2);
        const hop = sim(Math.min(d.vy, -560 * u()), sleigh.y, 2, false, ahead, 1.2);
        if (hop > now) return tap;
      }
      return null;
    };

    api.onEnd(() => { for (const c of cottages) c.el.remove(); for (const f of fliers.values()) f.el.remove(); });
  },
};
