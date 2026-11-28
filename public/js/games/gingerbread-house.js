// Day 10: Gingerbread House. A warm kitchen on a snowy evening. Sweets drift
// past above the table; tap one and it hops onto the gingerbread house and
// sticks in the icing. Twelve sweets decorate a house: its windows light up,
// the chimney puffs, relatives' faces wave from the windows, and a fresh
// house is wheeled in. Golden stars are worth 5; a live cheer sends a cookie
// with that relative's face (3 points).
import { h, rand, pick } from '../fx.js';
import * as sc from '../scenes.js';

// O Christmas Tree (O Tannenbaum, traditional German), our own music-box-and-bells arrangement.
const TANNENBAUM = {
  bpm: 104, beats: 3, style: 'bells',
  bars: [
    ['G', 'R:2 D4:1'],
    ['G', 'G4:0.75 G4:0.25 G4:1.5 A4:0.5'], ['G', 'B4:0.75 B4:0.25 B4:1.5 B4:0.5'],
    ['C', 'A4:1 B4:1 C5:1'], ['D', 'F#4:1 A4:1 G4:1'],
    ['G', 'G4:0.75 G4:0.25 G4:1.5 A4:0.5'], ['G', 'B4:0.75 B4:0.25 B4:1.5 B4:0.5'],
    ['C', 'A4:1 B4:1 C5:1'], ['D', 'F#4:1 A4:1 G4:1'],
    ['G', 'D5:0.75 D5:0.25 B4:1 E5:1'], ['C', 'D5:0.75 D5:0.25 C5:1.5 C5:0.5'],
    ['D', 'C5:0.75 C5:0.25 A4:1 D5:1'], ['G', 'C5:0.75 C5:0.25 B4:1.5 D4:0.5'],
    ['G', 'G4:0.75 G4:0.25 G4:1.5 A4:0.5'], ['G', 'B4:0.75 B4:0.25 B4:1.5 B4:0.5'],
    ['C', 'A4:1 B4:1 C5:1'], ['D', 'F#4:1 A4:1 G4:1'], ['G', 'G4:2 R:1'],
  ],
};

const GUMDROP = ['#ff4d6d', '#2fd27a', '#ffd23f', '#b06bff', '#4dc3ff', '#ff8c42'];
const SWEETS = [
  { kind: 'peppermint', w: 3 },
  { kind: 'gumdrop', w: 4 },
  { kind: '🍬', w: 2 },
  { kind: '🍭', w: 2 },
  { kind: '🍒', w: 1 },
  { kind: '🍓', w: 1 },
];
const WEIGHT = SWEETS.reduce((a, s) => a + s.w, 0);
function pickSweet() {
  let r = Math.random() * WEIGHT;
  for (const s of SWEETS) if ((r -= s.w) < 0) return s.kind;
  return SWEETS[0].kind;
}

function sweetHtml(kind) {
  if (kind === 'peppermint') {
    return `<div style="width:78%;height:78%;border-radius:50%;background:conic-gradient(#e8203a 0 30deg,#fff 30deg 60deg,#e8203a 60deg 90deg,#fff 90deg 120deg,#e8203a 120deg 150deg,#fff 150deg 180deg,#e8203a 180deg 210deg,#fff 210deg 240deg,#e8203a 240deg 270deg,#fff 270deg 300deg,#e8203a 300deg 330deg,#fff 330deg);
      box-shadow:inset 0 0 0 3px #fff,inset -4px -5px 8px rgba(0,0,0,.25),0 3px 5px rgba(0,0,0,.3)"></div>`;
  }
  if (kind === 'gumdrop') {
    const c = pick(GUMDROP);
    return `<div style="width:74%;height:66%;margin-top:10%;border-radius:50% 50% 14% 14% / 70% 70% 14% 14%;background:radial-gradient(circle at 35% 30%,color-mix(in srgb,${c} 45%,#fff),${c} 55%,color-mix(in srgb,${c} 70%,#000));
      box-shadow:0 3px 5px rgba(0,0,0,.3);background-image:radial-gradient(circle,rgba(255,255,255,.8) 1px,transparent 1.5px),radial-gradient(circle at 35% 30%,color-mix(in srgb,${c} 45%,#fff),${c} 55%,color-mix(in srgb,${c} 70%,#000));background-size:7px 7px,100% 100%"></div>`;
  }
  if (kind === 'cookie') {
    return `<div style="position:absolute;inset:4%;border-radius:50%;background:radial-gradient(circle at 35% 30%,#e0a060,#b86b2c 70%,#94501c);
      box-shadow:inset 0 0 0 4px #b86b2c,inset 0 0 0 7px #fff,0 0 16px 4px rgba(255,216,77,.75)"></div>`;
  }
  if (kind === 'star') return `<div style="filter:drop-shadow(0 0 10px #ffd84d) drop-shadow(0 0 3px #fff)">⭐</div>`;
  return `<div style="filter:drop-shadow(0 3px 3px rgba(0,0,0,.3))">${kind}</div>`;
}

// where sweets stick, as fractions of the house sprite; the roof peak is saved for last
const SLOTS = [
  [0.33, 0.22], [0.67, 0.22], [0.17, 0.38], [0.83, 0.38], [0.5, 0.29],
  [0.27, 0.52], [0.73, 0.52], [0.5, 0.6], [0.17, 0.9], [0.83, 0.9], [0.3, 0.8],
  [0.5, 0.05],
];

const ICING = ['#ffffff', '#ffd6e7', '#d6f0ff', '#fff3c4'];
const ROOF_SNOW = ['#ffffff', '#f2f7ff'];

function houseHtml(n) {
  const ice = ICING[n % ICING.length];
  return `
  <div style="position:absolute;left:70%;top:8%;width:11%;height:24%;background:linear-gradient(90deg,#a85a24,#7e3f14);border-radius:3px;box-shadow:inset 0 5px 0 ${ice}"></div>
  <div class="smoke" style="position:absolute;left:72%;top:-4%;width:8%;height:12%;opacity:0"></div>
  <div style="position:absolute;left:-7%;right:-7%;top:-1%;height:48%;background:${ice};clip-path:polygon(50% 0,100% 100%,0 100%)"></div>
  <div style="position:absolute;left:-4%;right:-4%;top:2%;height:42%;clip-path:polygon(50% 0,100% 100%,0 100%);
    background:repeating-linear-gradient(0deg,transparent 0 16%,rgba(255,255,255,.75) 16% 18%),linear-gradient(180deg,#c47a3a,#9c5320)"></div>
  <div style="position:absolute;left:8%;right:8%;top:43%;bottom:0;border-radius:4px;
    background:radial-gradient(circle at 20% 30%,rgba(90,40,10,.25) 0 2px,transparent 3px) 0 0/22px 22px,linear-gradient(180deg,#c98445,#a65f27);
    box-shadow:inset 0 0 0 4px ${ice},inset 0 -10px 18px rgba(0,0,0,.25),0 12px 22px rgba(0,0,0,.45)"></div>
  <div style="position:absolute;left:8%;right:8%;top:43%;height:5%;background:radial-gradient(circle at 50% 0,${ice} 60%,transparent 62%) 0 0/9% 100% repeat-x"></div>
  <div class="win" style="position:absolute;left:19%;top:56%;width:16%;height:15%;border-radius:4px;background:#3a2214;box-shadow:inset 0 0 0 3px ${ice};transition:background .6s,box-shadow .6s">
    <div style="position:absolute;left:46%;top:0;bottom:0;width:8%;background:${ice}"></div><div style="position:absolute;top:46%;left:0;right:0;height:8%;background:${ice}"></div></div>
  <div class="win" style="position:absolute;right:19%;top:56%;width:16%;height:15%;border-radius:4px;background:#3a2214;box-shadow:inset 0 0 0 3px ${ice};transition:background .6s,box-shadow .6s">
    <div style="position:absolute;left:46%;top:0;bottom:0;width:8%;background:${ice}"></div><div style="position:absolute;top:46%;left:0;right:0;height:8%;background:${ice}"></div></div>
  <div class="door" style="position:absolute;left:39%;width:22%;top:67%;bottom:0;border-radius:50% 50% 0 0 / 30% 30% 0 0;background:#5c2e10;box-shadow:inset 0 0 0 4px ${ice};transition:background .6s,box-shadow .6s">
    <div style="position:absolute;right:16%;top:52%;width:12%;height:12%;border-radius:50%;background:#ffd23f"></div></div>
  <div style="position:absolute;left:-6%;right:-6%;top:3%;height:10%;clip-path:polygon(50% 0,58% 40%,42% 40%);background:${ROOF_SNOW[n % 2]}"></div>`;
}

export default {
  title: 'Gingerbread House',
  icon: '🏠',
  goal: { n: 12, icon: '🍬' },
  stars: [14, 40, 70],
  music: TANNENBAUM,
  setup(api) {
    const stage = api.stage;
    sc.wood(stage, '#5b3320');
    sc.bokeh(stage, 14, ['#ffb347', '#ffd86b', '#ff8c6b']);
    sc.frostWindow(stage, '5%', '7%');
    sc.garland(stage);
    sc.hearthGlow(stage);
    // the kitchen table with a lace cloth
    const table = h('div', { style: {
      position: 'absolute', left: 0, right: 0, bottom: 0, height: '22%', pointerEvents: 'none', zIndex: 0,
      background: 'linear-gradient(180deg, #8a4b2a, #5e301a)', boxShadow: '0 -4px 0 #a86238',
    } });
    table.append(h('div', { style: { position: 'absolute', left: '8%', right: '8%', top: '-2px', height: '34%',
      background: 'radial-gradient(circle at 50% 100%, transparent 0 30%, #fff8ee 32%) 0 0/24px 100%, #fff8ee', opacity: 0.92,
      clipPath: 'polygon(0 0,100% 0,100% 70%,96% 100%,92% 70%,88% 100%,84% 70%,80% 100%,76% 70%,72% 100%,68% 70%,64% 100%,60% 70%,56% 100%,52% 70%,48% 100%,44% 70%,40% 100%,36% 70%,32% 100%,28% 70%,24% 100%,20% 70%,16% 100%,12% 70%,8% 100%,4% 70%,0 100%)' } }));
    stage.append(table);

    const houseSize = () => Math.min(api.W * 0.74, api.H * 0.5, 420);
    const homeX = () => api.W / 2;
    const homeY = () => api.H * 0.79 - houseSize() / 2;

    let built = 0;
    let house = null;
    let stuck = [];      // sweet sprites stuck to the current house
    let free = [];       // slot indexes still empty
    let flying = [];     // sweets hopping onto the house
    let leaving = null;  // the finished house wheeling away
    let wob = 0;

    function newHouse(fromLeft) {
      const hs = houseSize();
      house = api.sprite({ html: houseHtml(built), size: hs, z: 3, tap: tapHouse });
      house.el.style.overflow = 'visible';
      house.r = hs * 0.42;
      house.x = fromLeft ? -hs : homeX();
      house.y = homeY();
      house.data = { arriving: !!fromLeft };
      stuck = [];
      free = SLOTS.map((_, i) => i);
      flying = [];
    }

    function slotPos(i, hs = house.size) {
      const [fx, fy] = SLOTS[i];
      return { x: house.x + (fx - 0.5) * hs, y: house.y + (fy - 0.5) * hs };
    }

    function tapHouse(_, x, y) {
      wob = 1;
      api.sfx.tap();
      api.sparkle(x, y, 6, ['#ffffff', '#ffe9c4']);
    }

    // sweets drifting past above the table
    const sweets = [];
    function sweetSize() { return Math.max(70, Math.min(api.W, api.H) * 0.15); }
    function spawn(opts = {}) {
      if (sweets.length >= (opts.kind ? 9 : 7)) return null;
      const star = !opts.kind && !opts.first && api.time > 4 && Math.random() < 0.07;
      const kind = opts.kind || (star ? 'star' : pickSweet());
      const size = sweetSize();
      const dir = opts.dir ?? (Math.random() < 0.5 ? 1 : -1);
      const top = api.H * 0.09 + size * 0.4;
      const bottom = Math.max(top + 10, homeY() - houseSize() * 0.5 - size * 0.25);
      const s = api.sprite({ html: sweetHtml(kind), size, z: 6, tap: grab });
      s.el.style.fontSize = size * 0.72 + 'px';
      s.r = size * 0.5;
      s.data = { kind, star, dir, base: rand(top, bottom), phase: rand(0, 6), speed: rand(55, 75) + api.progress * 60, spin: rand(-1, 1) };
      s.x = opts.x ?? (dir > 0 ? -size : api.W + size);
      s.y = s.data.base;
      // every fourth sweet carries a relative's face, so the house ends up covered in family
      if (!opts.kind && !opts.first && !star && ++sweetNo % 4 === 0) api.family?.wear(s, undefined, { size: size * 0.42 });
      sweets.push(s);
      return s;
    }
    let sweetNo = 0;

    function grab(s) {
      if (!house || house.data.arriving || !free.length) {
        // the house is busy being swapped: the sweet just does a happy hop
        s.data.hop = 1; api.sfx.tap(); return;
      }
      sweets.splice(sweets.indexOf(s), 1);
      s.tap = null;
      // nearest free slot; the roof peak waits until it is the last one
      const options = free.length > 1 ? free.filter(i => i !== SLOTS.length - 1) : free;
      let best = options[0], bd = Infinity;
      for (const i of options) { const p = slotPos(i); const d = Math.hypot(p.x - s.x, p.y - s.y); if (d < bd) { bd = d; best = i; } }
      free.splice(free.indexOf(best), 1);
      s.data.slot = best; s.data.t = 0; s.data.sx = s.x; s.data.sy = s.y;
      s.el.style.zIndex = 8;
      flying.push(s);
      if (s.data.cheer) { api.sfx.bonus(); api.addPoints(3, s.x, s.y, '#ffd84d'); }
      else if (s.data.star) { api.sfx.bell(); api.addPoints(5, s.x, s.y, '#ffd84d'); }
      else { api.sfx.chime(); api.addPoints(1, s.x, s.y); }
      api.sfx.whoosh();
      api.goalStep();
    }

    function land(s) {
      stuck.push(s);
      api.sfx.stamp();
      api.sparkle(s.x, s.y, 8, ['#ffffff', '#ffe9c4', '#ffd23f']);
      wob = Math.max(wob, 0.6);
      if (!free.length && stuck.length === SLOTS.length) finishHouse();
    }

    function finishHouse() {
      const done = house;
      done.tap = null;
      built++;
      done.el.querySelectorAll('.win').forEach(w => { w.style.background = '#ffcf73'; w.style.boxShadow = 'inset 0 0 0 3px #fff, 0 0 22px 8px rgba(255,190,90,.8)'; });
      const door = done.el.querySelector('.door');
      door.style.background = '#ffb84d'; door.style.boxShadow = 'inset 0 0 0 4px #fff, 0 0 26px 10px rgba(255,180,80,.7)';
      // the family peeks out of the lit windows and the door
      const members = api.family?.members || [];
      if (members.length) {
        const holes = [...done.el.querySelectorAll('.win'), door];
        holes.forEach((el, i) => {
          const m = members[(built * 3 + i) % members.length];
          const face = api.family.avatar(m, done.size * 0.11);
          Object.assign(face.style, { position: 'absolute', left: '50%', top: el === door ? '38%' : '50%', transform: 'translate(-50%,-50%)', zIndex: 2 });
          el.append(face);
          face.animate([{ transform: 'translate(-50%,10%) scale(0)' }, { transform: 'translate(-50%,-50%) scale(1)' }], { duration: 400, delay: 200 + i * 180, fill: 'backwards', easing: 'cubic-bezier(.2,1.6,.4,1)' });
        });
      }
      const smoke = done.el.querySelector('.smoke');
      smoke.style.opacity = 1;
      for (let i = 0; i < 3; i++) {
        const puff = h('div', { style: { position: 'absolute', left: 0, bottom: 0, width: '100%', paddingTop: '100%', borderRadius: '50%', background: 'rgba(255,255,255,.75)' } });
        smoke.append(puff);
        puff.animate([{ transform: 'translateY(0) scale(.5)', opacity: 0.9 }, { transform: 'translate(10px,-90px) scale(1.6)', opacity: 0 }],
          { duration: 1600, delay: i * 500, iterations: Infinity });
      }
      api.sfx.bonus();
      api.after(300, () => api.sfx.bell());
      api.addPoints(5, done.x, done.y - done.size * 0.3, '#ffd84d');
      api.sparkle(done.x, done.y, 26, ['#ffd23f', '#ffffff', '#ff4d6d', '#2fd27a']);
      // admire it for a moment, then roll it away and bring a fresh one
      api.after(1600, () => {
        leaving = { s: done, stuck, v: 0 };
        api.sfx.sleigh();
        newHouse(true);
      });
    }

    newHouse(false);

    // a cheer from a relative sends a big gingerbread cookie with their face
    // drifting past (3 points)
    const familyCookie = m => {
      const s = spawn({ kind: 'cookie' });
      if (!s) return;
      s.data.cheer = true;
      s.data.speed *= 0.7;
      s.size *= 1.15; s.el.style.width = s.el.style.height = s.size + 'px'; s.r = s.size * 0.5;
      const face = api.family.avatar(m, s.size * 0.52);
      Object.assign(face.style, { position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)' });
      s.el.append(face);
    };
    api.family?.onCheer(familyCookie);
    // a relative's turn: they bake a big gingerbread cookie with their face for your house
    api.family?.onTurn(familyCookie);
    // a relative playing along: a puff of icing sugar where they reached for a sweet
    api.family?.onTap((m, x, y) => api.sparkle(x, y, 8, [m.color, '#ffffff', '#ffd6e8']));

    // the first sweet waits just above the house under the hint hand
    const first = spawn({ first: true, x: api.W * 0.5, dir: 1 });
    first.data.speed = 0;
    first.data.base = Math.max(api.H * 0.2, homeY() - houseSize() * 0.5 - first.size * 0.35);
    first.y = first.data.base;
    api.hint(first);
    api.every(() => 950 - api.progress * 400, () => spawn(), 500);

    api.loop(dt => {
      // keep the house parked on the table, even after a resize
      const hs = houseSize();
      if (house.size !== hs) {
        house.size = hs; house.el.style.width = house.el.style.height = hs + 'px'; house.r = hs * 0.42;
      }
      if (house.data.arriving) {
        house.x += (homeX() - house.x) * Math.min(1, dt * 4);
        if (Math.abs(homeX() - house.x) < 2) { house.x = homeX(); house.data.arriving = false; }
      } else house.x = homeX();
      house.y = homeY();
      if (wob > 0) wob = Math.max(0, wob - dt * 2.2);
      house.rot = Math.sin(wob * 20) * 0.03 * wob;
      house.scale = 1 + wob * 0.03;

      for (const s of stuck) { const p = slotPos(s.data.slot); s.x = p.x; s.y = p.y; s.rot = house.rot; }

      if (leaving) {
        leaving.v += dt * 900;
        leaving.s.x += leaving.v * dt;
        for (const s of leaving.stuck) s.x += leaving.v * dt;
        if (leaving.s.x - leaving.s.size > api.W) { leaving.s.remove(); leaving.stuck.forEach(s => s.remove()); leaving = null; }
      }

      for (let i = flying.length - 1; i >= 0; i--) {
        const s = flying[i];
        const d = s.data;
        d.t = Math.min(1, d.t + dt * 2.2);
        const p = slotPos(d.slot);
        const e = 1 - (1 - d.t) ** 2;
        s.x = d.sx + (p.x - d.sx) * e;
        s.y = d.sy + (p.y - d.sy) * e - Math.sin(Math.PI * d.t) * 70;
        const target = (house.size * 0.15) / s.size;
        s.scale = 1 + (target - 1) * e + Math.sin(Math.PI * d.t) * 0.25;
        s.rot += dt * 10 * (1 - d.t);
        if (d.t >= 1) { flying.splice(i, 1); s.el.style.zIndex = 4; s.rot = 0; land(s); }
      }

      for (let i = sweets.length - 1; i >= 0; i--) {
        const s = sweets[i];
        const d = s.data;
        d.phase += dt;
        s.x += d.dir * d.speed * dt;
        s.y = d.base + Math.sin(d.phase * 2.2) * 10;
        s.rot = Math.sin(d.phase * 1.7) * 0.25 + d.spin * 0.2;
        if (d.hop) { d.hop = Math.max(0, d.hop - dt * 3); s.y -= Math.sin(d.hop * Math.PI) * 30; }
        if ((d.dir > 0 && s.x > api.W + s.size) || (d.dir < 0 && s.x < -s.size)) { sweets.splice(i, 1); s.remove(); }
      }
    });
  },
};
