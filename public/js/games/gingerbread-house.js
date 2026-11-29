// Day 10: Gingerbread House. Trace the icing. A warm kitchen on a snowy
// evening, a gingerbread house on the table and a dotted icing line on it
// (a roof edge, a window frame, the door arch, a swirl). Drag along the dots
// to pipe the icing; a tap on the piping tip (or anywhere near the line)
// pipes the next stretch, so even toddlers finish by tapping. Every finished
// line is a goal step and candies pop on along it. When all lines are piped
// the house glows, the family waves from its windows and a fresh house rolls in.
// Skill: staying on the line (dragging, or tapping right on the tip) builds
// the combo; a whole line piped cleanly and quickly is a "perfect" bonus.
// Rising challenge (after the present): longer, curvier lines (whole roof,
// scallops, swirls, a zigzag roof, a heart over the door), a tighter line,
// a quicker par time, and at the top levels the dots fade after a peek so you
// pipe from memory. A cheer or a relative's turn sends a cookie with their
// face: tap it and it finishes the line for you.
import { h, rand, pick } from '../fx.js';
import * as sc from '../scenes.js';
import { artFor, artURL } from '../art.js';
import { challenge } from '../challenge.js';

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
  const art = artFor(kind === 'star' ? '⭐' : kind);
  if (art) return `<img src="${artURL(art)}" alt="" draggable="false" style="width:112%;height:112%;display:block">`;
  return `<div>${kind}</div>`;
}


// ---- icing lines, in house units (0..100 over the house sprite) ----
function arc(cx, cy, r, a0, a1, n = 14) {
  const out = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return out;
}
function wave(x0, x1, y, amp, bumps, n = 48) {
  const out = [];
  for (let i = 0; i <= n; i++) { const k = i / n; out.push([x0 + (x1 - x0) * k, y - Math.abs(Math.sin(k * Math.PI * bumps)) * amp]); }
  return out;
}
function spiral(cx, cy, r0, r1, turns, n = 60) {
  const out = [];
  for (let i = 0; i <= n; i++) { const k = i / n, a = -Math.PI / 2 + k * turns * Math.PI * 2, r = r0 + (r1 - r0) * k; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return out;
}
function heart(cx, cy, s, n = 50) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = Math.PI + (i / n) * Math.PI * 2;
    out.push([cx + s * 16 * Math.sin(t) ** 3 / 16, cy - s * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16]);
  }
  return out;
}
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0 + 0.01]];
const LINES = {
  roofL: [[4, 40], [50, 9]],
  roofR: [[50, 9], [96, 40]],
  roof: [[4, 40], [50, 9], [96, 40]],
  winL: rect(17, 54, 37, 73),
  winR: rect(63, 54, 83, 73),
  door: [[37, 99], [37, 80], ...arc(50, 80, 13, Math.PI, Math.PI * 2).slice(1), [63, 99]],
  scallop: wave(10, 90, 49, 4, 6),
  swirl: spiral(50, 27, 1.5, 10, 2.1),
  zigzag: [[6, 39], [18, 29], [30, 39], [42, 29], [50, 37], [58, 29], [70, 39], [82, 29], [94, 39]],
  heartDoor: heart(50, 57, 7),
};
// which lines make a house, by level
const PLANS = [
  ['roofL', 'roofR', 'winL', 'winR', 'door'],
  ['roof', 'winL', 'winR', 'door', 'scallop'],
  ['roof', 'swirl', 'winL', 'winR', 'scallop', 'door'],
  ['zigzag', 'swirl', 'winL', 'winR', 'heartDoor', 'scallop'],
  ['roof', 'zigzag', 'swirl', 'winL', 'winR', 'heartDoor', 'scallop'],
];
// resample a line into evenly spaced points with arc lengths
function sample(pts, step = 1.5) {
  const out = [{ x: pts[0][0], y: pts[0][1], s: 0 }];
  let s = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
    const d = Math.hypot(bx - ax, by - ay);
    const n = Math.max(1, Math.ceil(d / step));
    for (let k = 1; k <= n; k++) { s += d / n; out.push({ x: ax + (bx - ax) * k / n, y: ay + (by - ay) * k / n, s }); }
  }
  return out;
}
const SVGNS = 'http://www.w3.org/2000/svg';
function svgEl(tag, attrs) {
  const el = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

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
  goal: { n: 8, icon: '🍬' },
  stars: [14, 40, 70],
  music: 'tannenbaum',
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
    const ch = challenge(api, { per: 8 });

    const houseSize = () => Math.min(api.W * 0.74, api.H * 0.5, 420);
    const homeX = () => api.W / 2;
    const homeY = () => api.H * 0.79 - houseSize() / 2;

    let built = 0;
    let house = null;    // the house sprite on the table
    let plan = [];       // line names still to pipe on this house
    let line = null;     // the line being piped: { pts, len, done, guide, iced, precise, started, shownAt }
    let leaving = null;  // the finished house wheeling away
    let wob = 0;
    let svg = null;

    // the piping bag's tip, which the hint hand points at
    const tip = api.sprite({ html: '<div style="width:100%;height:100%;border-radius:50%;background:radial-gradient(circle,#fff 0 35%,rgba(255,255,255,.5) 55%,transparent 72%)"></div>', size: 34, z: 7 });
    const bag = h('div', { style: { position: 'absolute', left: '50%', bottom: '58%', width: '26px', height: '44px', marginLeft: '-2px', transformOrigin: '0 100%', transform: 'rotate(28deg)', pointerEvents: 'none',
      background: 'linear-gradient(90deg,#f6f1ff,#d9d0f0)', clipPath: 'polygon(0 100%,100% 0,100% 30%,18% 100%)', borderRadius: '4px' } });
    tip.el.style.overflow = 'visible';
    tip.el.append(bag);

    function newHouse(fromLeft) {
      const hs = houseSize();
      house = api.sprite({ html: houseHtml(built), size: hs, z: 3 });
      house.el.style.overflow = 'visible';
      house.x = fromLeft ? -hs : homeX();
      house.y = homeY();
      house.data = { arriving: !!fromLeft };
      svg = svgEl('svg', { viewBox: '0 0 100 100', width: '100%', height: '100%', overflow: 'visible', style: 'position:absolute;inset:0;pointer-events:none' });
      house.el.append(svg);
      plan = [...(api.goalDone ? ch.pick(PLANS) : PLANS[0])];
      line = null;
      nextLine();
    }

    const ICE_COL = () => ICING[built % ICING.length];
    function nextLine() {
      const name = plan.shift();
      if (!name) { line = null; return; }
      const pts = sample(LINES[name]);
      const len = pts[pts.length - 1].s;
      const d = pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
      const guide = svgEl('polyline', { points: d, fill: 'none', stroke: '#fff6fb', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': '0.1 4.2', opacity: 0.9 });
      const iced = svgEl('polyline', { points: d, fill: 'none', stroke: ICE_COL(), 'stroke-width': 3.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': `0 ${len + 10}` });
      iced.style.filter = 'drop-shadow(0 1px 0 rgba(0,0,0,.25))';
      svg.append(guide, iced);
      line = { name, pts, len, done: 0, guide, iced, precise: 0, started: null, shownAt: api.time, faded: false, offline: false, credit: 0 };
      // the start of the line puffs a little icing sugar so the eye finds it
      const p = toStage(pts[0]);
      if (api.running) api.sparkle(p.x, p.y, 5, ['#ffffff', '#ffe9f3']);
    }

    // house units -> stage pixels (the house only wobbles a little; ignore that)
    function toStage(p) {
      const hs = house.size;
      return { x: house.x + (p.x / 100 - 0.5) * hs, y: house.y + (p.y / 100 - 0.5) * hs };
    }
    function pointAt(s) {
      const pts = line.pts;
      let i = 0;
      while (i < pts.length - 1 && pts[i + 1].s < s) i++;
      return pts[Math.min(pts.length - 1, i + 1)];
    }
    const ready = () => house && !house.data.arriving && line && !line.finishing;
    const units = px => (px / house.size) * 100;
    const tol = () => ch.pick([11, 9, 7.5, 6.5, 5.5]);             // how far off the line still counts, house units
    const tipR = () => Math.max(28, house.size * 0.075);           // a tap this close to the tip is a precise dot
    const stepLen = () => (api.goalDone ? ch.pick([15, 13, 12, 11, 10]) : 18);           // a tap pipes this much
    const par = () => (line.len / 100) * ch.pick([3.2, 2.7, 2.3, 2.0, 1.8]); // seconds for a quick line

    function render() {
      line.iced.setAttribute('stroke-dasharray', `${line.done.toFixed(1)} ${(line.len + 10).toFixed(1)}`);
    }

    // pipe from the current tip to arc length s; `clean` means it followed the line
    function pipeTo(s, clean) {
      if (!ready()) return;
      s = Math.min(line.len, s);
      const gained = s - line.done;
      if (gained <= 0) return;
      if (line.started == null) { line.started = api.time; api.hideHint(); }
      line.done = s;
      if (clean) {
        line.precise += gained;
        line.credit += gained;
        // every stretch piped cleanly is a skilled hit
        while (line.credit >= 12) {
          line.credit -= 12;
          const p = toStage(pointAt(line.done));
          ch.hit(1, p.x, p.y - 20, '#ffe9f3');
          api.sfx.chime();
        }
      }
      render();
      if (line.done >= line.len - 0.01) finishLine();
    }

    function finishLine() {
      const l = line;
      l.finishing = true;
      l.guide.remove();
      const time = api.time - (l.started ?? api.time);
      const clean = l.precise >= l.len * 0.85;
      const quick = time <= par();
      api.goalStep(1);
      api.sfx.stamp();
      // candies pop on along the finished line
      const n = Math.max(2, Math.round(l.len / 28));
      for (let i = 0; i < n; i++) {
        const p = pointAt((l.len * (i + 0.5)) / n);
        const c = h('div', { html: sweetHtml(pickSweet()), style: { position: 'absolute', left: p.x + '%', top: p.y + '%', width: '13%', height: '13%', marginLeft: '-6.5%', marginTop: '-6.5%', display: 'grid', placeItems: 'center', fontSize: house.size * 0.09 + 'px', pointerEvents: 'none', zIndex: 2 } });
        house.el.append(c);
        c.animate([{ transform: 'scale(0) rotate(-40deg)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 380, delay: i * 90, easing: 'ease-out', fill: 'backwards' });
        const sp = toStage(p);
        api.after(i * 90, () => api.sparkle(sp.x, sp.y, 5, ['#ffffff', '#ffe9c4', '#ffd23f']));
      }
      const mid = toStage(pointAt(l.len / 2));
      if (clean && quick && !l.helped) {
        api.sfx.bonus();
        ch.hit(3, mid.x, mid.y - 30, '#ffd84d');
        api.float(mid.x, mid.y - 70, '✨');
      } else {
        api.sfx.chime();
        api.addPoints(1 + Math.floor(l.len / 60), mid.x, mid.y - 30);
      }
      wob = Math.max(wob, 0.6);
      api.after(350, () => {
        if (line !== l) return;
        if (plan.length) nextLine();
        else { line = null; finishHouse(); }
      });
    }

    function finishHouse() {
      const done = house;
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
          { duration: 1600, delay: i * 500, iterations: 2 });
      }
      api.sfx.bonus();
      api.after(300, () => api.sfx.bell());
      ch.hit(2, done.x, done.y - done.size * 0.3, '#ffd84d');
      api.sparkle(done.x, done.y, 26, ['#ffd23f', '#ffffff', '#ff4d6d', '#2fd27a']);
      // admire it for a moment, then roll it away and bring a fresh one
      api.after(1500, () => {
        leaving = { s: done, v: 0 };
        api.sfx.sleigh();
        newHouse(true);
      });
    }

    // ---- input: drag along the dots, or tap ----
    let dragging = false;
    function nearestAhead(x, y, ahead) {
      // the closest point on the line between the tip and `ahead` units further on
      let best = null, bd = Infinity;
      const ux = units(x - house.x) + 50, uy = units(y - house.y) + 50;
      for (const p of line.pts) {
        if (p.s < line.done - 2) continue;
        if (p.s > line.done + ahead) break;
        const d = Math.hypot(p.x - ux, p.y - uy);
        if (d < bd) { bd = d; best = p; }
      }
      return best && { p: best, d: bd };
    }
    function distToRest(x, y) {
      const ux = units(x - house.x) + 50, uy = units(y - house.y) + 50;
      let bd = Infinity;
      for (const p of line.pts) if (p.s >= line.done) bd = Math.min(bd, Math.hypot(p.x - ux, p.y - uy));
      return bd;
    }

    api.onMiss((x, y) => {
      if (!ready()) { api.ripple(x, y); api.sfx.tap(); return; }
      dragging = true;
      const tp = toStage(pointAt(line.done));
      const toTip = Math.hypot(tp.x - x, tp.y - y);
      api.sfx.whoosh();
      if (toTip <= tipR()) {
        // a precise dot right on the tip
        pipeTo(line.done + stepLen(), true);
        api.sparkle(tp.x, tp.y, 4, ['#ffffff', '#ffe9f3']);
      } else if (distToRest(x, y) <= tol() * 1.8) {
        // near the line: the next stretch is piped, a little wobbly
        if (api.goalDone) ch.miss();
        pipeTo(line.done + stepLen(), false);
        api.ripple(x, y);
      } else {
        // far away: a little squeeze of icing anyway (the smallest bakers finish too)
        if (api.goalDone) ch.miss();
        pipeTo(line.done + (api.goalDone ? 3 : 8), false);
        api.ripple(x, y);
      }
      wob = Math.max(wob, 0.25);
    });

    function move(e) {
      if (!dragging || !api.running || !ready()) return;
      if (e.pointerType === 'mouse' && !e.buttons) { dragging = false; return; }
      const r = api.stage.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      const hit = nearestAhead(x, y, 16);
      if (hit && hit.d <= tol()) {
        line.offline = false;
        if (hit.p.s > line.done) pipeTo(hit.p.s, hit.d <= tol() * 0.75);
      } else if (!line.offline && api.goalDone) {
        // slipped off the line: the combo starts again (nothing is lost)
        line.offline = true;
        ch.miss();
      }
    }
    function up() { dragging = false; }
    api.stage.addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
    api.onEnd(() => {
      api.stage.removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
    });

    // ---- the family: a cookie with a relative's face drifts past; tap it and it finishes the line ----
    const cookies = [];
    const familyCookie = m => {
      if (cookies.length >= 2) return;
      const size = Math.max(84, Math.min(api.W, api.H) * 0.17);
      const dir = Math.random() < 0.5 ? 1 : -1;
      const s = api.sprite({ html: sweetHtml('cookie'), size, z: 8, tap: eatCookie });
      s.r = size * 0.55;
      s.x = dir > 0 ? -size : api.W + size;
      s.data = { dir, base: api.H * 0.12 + size * 0.5, phase: rand(0, 6), speed: 70 };
      const face = api.family.avatar(m, size * 0.52);
      Object.assign(face.style, { position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)' });
      s.el.append(face);
      cookies.push(s);
    };
    function eatCookie(s) {
      cookies.splice(cookies.indexOf(s), 1);
      s.remove();
      api.sfx.bonus();
      api.sparkle(s.x, s.y, 14, ['#ffd84d', '#ffffff', '#e0a060']);
      if (!ready()) { api.addPoints(3, s.x, s.y, '#ffd84d'); return; }
      ch.hit(3, s.x, s.y, '#ffd84d');
      line.helped = true;
      pipeTo(line.len, false);
    }
    api.family?.onCheer(familyCookie);
    // a relative's turn: they bake a cookie with their face that finishes your line
    api.family?.onTurn(familyCookie);
    // a relative playing along: a puff of icing sugar where they piped
    api.family?.onTap((m, x, y) => api.sparkle(x, y, 8, [m.color, '#ffffff', '#ffd6e8']));

    newHouse(false);
    api.hint(tip);

    // the skilled bot taps dot by dot along the tip (and grabs family cookies)
    api.bot = () => {
      const c = cookies.find(k => k.x > 30 && k.x < api.W - 30);
      if (c) return { x: c.x, y: c.y, wait: 120 };
      if (!ready()) return null;
      const p = toStage(pointAt(line.done));
      return { x: p.x, y: p.y, wait: 130 };
    };

    api.loop(dt => {
      // keep the house parked on the table, even after a resize
      const hs = houseSize();
      if (house.size !== hs) { house.size = hs; house.el.style.width = house.el.style.height = hs + 'px'; }
      if (house.data.arriving) {
        house.x += (homeX() - house.x) * Math.min(1, dt * 4);
        if (Math.abs(homeX() - house.x) < 2) { house.x = homeX(); house.data.arriving = false; }
      } else house.x = homeX();
      house.y = homeY();
      if (wob > 0) wob = Math.max(0, wob - dt * 2.2);
      house.rot = Math.sin(wob * 20) * 0.03 * wob;
      house.scale = 1 + wob * 0.03;

      // the tip follows the end of the icing
      if (line && !line.finishing) {
        const p = toStage(pointAt(line.done));
        tip.x = p.x; tip.y = p.y;
        tip.opacity = Math.min(1, tip.opacity + dt * 4);
        tip.scale = 1 + Math.sin(api.time * 6) * 0.08;
        // top levels: the dots fade after a peek, pipe from memory
        if (api.goalDone && ch.level >= 4 && !line.faded && api.time - line.shownAt > ch.pick([9, 9, 9, 1.6, 1.1])) {
          line.faded = true;
          line.guide.style.transition = 'opacity .6s';
          line.guide.style.opacity = ch.level >= 5 ? '0' : '0.12';
        }
      } else tip.opacity = Math.max(0, tip.opacity - dt * 4);

      if (leaving) {
        leaving.v += dt * 900;
        leaving.s.x += leaving.v * dt;
        if (leaving.s.x - leaving.s.size > api.W) { leaving.s.remove(); leaving = null; }
      }

      for (let i = cookies.length - 1; i >= 0; i--) {
        const s = cookies[i], d = s.data;
        d.phase += dt;
        s.x += d.dir * d.speed * dt;
        s.y = d.base + Math.sin(d.phase * 2.2) * 10;
        s.rot = Math.sin(d.phase * 1.7) * 0.2;
        if ((d.dir > 0 && s.x > api.W + s.size) || (d.dir < 0 && s.x < -s.size)) { cookies.splice(i, 1); s.remove(); }
      }
    });
  },
};
