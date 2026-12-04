// Day 23: Chimney Drop. Hold to fly. Santa's sleigh flies over a sleepy snowy
// town on the night before Christmas Eve. Hold anywhere to climb, let go to
// glide down. Skim low over a chimney and a present drops in by itself: the
// house wakes up with fairy lights (family houses: their faces pop out of the
// chimney). Brushing a roof just bumps the sleigh up over it (no present for
// that house, and the combo starts again). Golden stars twinkle high in the
// sky: climb to collect them. A quick tap also drops a present, which the
// nearest chimney pulls in, so little ones deliver every gift by tapping.
// A live cheer from a relative sends a golden bauble with their face across
// the sky (fly into it or tap it), and relatives playing this door right now
// fly alongside.
// Rising challenge (after the present is open): the sleigh flies faster, the
// low-pass window over a chimney gets smaller, chimneys grow taller and
// narrower (2 stars), golden houses need a precise low pass (2 stars), low
// clouds (3 stars) and swinging bells (4 stars) float between the roofs and
// the stars; bumping them only breaks the combo.
import { h, rand, pick, clamp } from '../fx.js';
import { stars } from '../scenes.js';
import { artFor, artURL } from '../art.js';
import { challenge } from '../challenge.js';

// a drawing (art.js) sized like the emoji it replaces, or the emoji itself
const di = e => { const a = artFor(e); return a ? `<img src="${artURL(a)}" alt="" draggable="false" style="width:1.15em;height:1.15em;display:block">` : e; };

const WALLS = ['#3a2c4f', '#2d3f62', '#4b2f35', '#2c4a43', '#463a2a', '#33355e'];
const ROOFS = ['#7a2e3a', '#3d4f7a', '#5a3d6b', '#2f5a4a', '#6b4a2e'];
const BULBS = ['#ff4d5e', '#ffc94a', '#2fd27a', '#5ab0ff', '#ff7ae0'];
const GIFT_HUES = [0, 70, 150, 210, 280];

const CSS = `
.cd23-sl{position:absolute;left:50%;top:50%;width:184px;height:86px;transform:translate(-62%,-55%) scale(var(--s,1));transform-origin:50% 50%}
.cd23-sl>*{position:absolute;line-height:1}
.cd23-sack{left:0;top:16px;font-size:30px}
.cd23-santa{left:28px;top:4px;font-size:40px}
.cd23-body{left:6px;top:42px;width:82px;height:30px;background:linear-gradient(180deg,#ef3b48,#a3121f);border-radius:8px 6px 24px 34px;box-shadow:inset 0 0 0 3px #ffd166,inset 0 6px 0 rgba(255,255,255,.25)}
.cd23-curl{left:80px;top:30px;width:20px;height:24px;border:5px solid #ffd166;border-left:0;border-bottom:0;border-radius:0 18px 0 0}
.cd23-run{left:0;top:76px;width:104px;height:5px;background:#ffd166;border-radius:4px;box-shadow:0 0 8px rgba(255,209,102,.7)}
.cd23-run:after{content:"";position:absolute;right:-10px;top:-12px;width:12px;height:12px;border:5px solid #ffd166;border-left:0;border-top:0;border-radius:0 0 14px 0}
.cd23-rein{left:92px;top:48px;width:84px;height:2px;background:#ffd166;transform:rotate(-4deg);transform-origin:0 0}
.cd23-deer{top:20px;font-size:40px;animation:cd23-gallop .45s ease-in-out infinite alternate}
.cd23-nose{left:178px;top:36px;width:9px;height:9px;border-radius:50%;background:#ff3030;box-shadow:0 0 10px 4px rgba(255,60,60,.8);animation:cd23-gallop .45s ease-in-out infinite alternate}
@keyframes cd23-gallop{from{transform:scaleX(-1) translateY(2px)}to{transform:scaleX(-1) translateY(-4px)}}
.cd23-dust{position:absolute;width:7px;height:7px;margin:-3px;border-radius:50%;background:#fff6c2;box-shadow:0 0 8px 2px #ffd84d;pointer-events:none;z-index:4;animation:cd23-dust 1.1s ease-out forwards}
@keyframes cd23-dust{to{transform:translate(-80px,24px) scale(.2);opacity:0}}
.cd23-puff{position:absolute;width:14px;height:14px;margin:-7px;border-radius:50%;background:rgba(225,232,250,.5);filter:blur(2px);pointer-events:none;animation:cd23-puff 2.4s ease-out forwards}
.cd23-puff.gold{background:rgba(255,220,120,.75);box-shadow:0 0 10px #ffd84d}
@keyframes cd23-puff{to{transform:translate(-34px,-70px) scale(2.8);opacity:0}}
.cd23-flake{position:absolute;top:0;border-radius:50%;background:#fff;pointer-events:none;z-index:4;animation:cd23-snow linear infinite}
@keyframes cd23-snow{from{transform:translate(0,-20px)}to{transform:translate(var(--dx),var(--fall))}}
.cd23-win{position:absolute;border-radius:4px 4px 2px 2px;background:#4a3a2c;box-shadow:inset 0 0 6px rgba(0,0,0,.6);transition:background .3s,box-shadow .3s;display:grid;place-items:center;overflow:hidden}
.cd23-win:before,.cd23-win:after{content:"";position:absolute;background:rgba(40,25,20,.75)}
.cd23-win:before{left:47%;width:6%;top:0;bottom:0}.cd23-win:after{top:47%;height:6%;left:0;right:0}
.cd23-win.on{background:radial-gradient(circle at 50% 60%,#fff2c4,#ffbf5a 70%);box-shadow:0 0 16px 4px rgba(255,190,90,.75)}
.cd23-bulb{position:absolute;width:7px;height:9px;margin:-4px;border-radius:50%;animation:flicker 1.6s ease-in-out infinite}
.cd23-pop{animation:cd23-pop .35s ease-out}
@keyframes cd23-pop{50%{scale:1.1}}
`;

function injectCss() {
  if (document.getElementById('cd23-css')) return;
  document.head.append(h('style', { id: 'cd23-css' }, CSS));
}

export default {
  title: 'Chimney Drop',
  icon: '🏠',
  goal: { n: 10, icon: '🎁' },
  stars: [20, 70, 150],
  music: 'kings',
  background: 'linear-gradient(180deg, #08112c 0%, #142a5c 45%, #34508c 100%)',
  setup(api) {
    injectCss();
    const stage = api.stage;
    const S = clamp(Math.min(api.W / 400, api.H / 620), 0.85, 1.5);
    const ch = challenge(api, { per: 6 });
    const groundH = () => api.H * 0.07;
    const groundY = () => api.H - groundH() + 3;

    // ---------------------------------------------------------------- sky
    const layer = (style, ...kids) => { const el = h('div', { style: { position: 'absolute', pointerEvents: 'none', zIndex: 0, ...style } }, ...kids); stage.append(el); return el; };
    stars(stage, 55, 48);
    layer({ left: '-10%', right: '-10%', top: '4%', height: '30%', background: 'radial-gradient(ellipse 40% 60% at 25% 50%, rgba(120, 255, 200, .13), transparent 70%), radial-gradient(ellipse 30% 50% at 75% 40%, rgba(170, 140, 255, .14), transparent 70%)', animation: 'aurora 14s ease-in-out infinite alternate' });
    const moonSize = 74 * S;
    layer({ right: '9%', top: '5%', width: moonSize + 'px', height: moonSize + 'px', borderRadius: '50%', background: 'radial-gradient(circle at 40% 40%, #fffbe8, #f3e3b0 60%, #d9c58a)', boxShadow: '0 0 40px 12px rgba(255, 240, 190, .35), 0 0 120px 40px rgba(255, 240, 190, .12)' });
    // rolling hills and pines far behind the town (they scroll slowly)
    const far = layer({ left: 0, right: 0, bottom: '5%', height: '34%', background: 'radial-gradient(ellipse 50% 100% at 50% 100%, #22345e 98%, transparent 100%) 0 100% / 320px 100% repeat-x', opacity: 0.95 });
    const pines = layer({ left: 0, right: 0, bottom: '19%', height: 44 * S + 'px', background: `conic-gradient(from 160deg at 50% 0, #18294a 0 40deg, transparent 0) 0 0 / ${64 * S}px 100% repeat-x` });
    const near = layer({ left: 0, right: 0, bottom: '5%', height: '17%', background: 'radial-gradient(ellipse 50% 100% at 50% 100%, #a8bcdf 98%, transparent 100%) 0 100% / 460px 100% repeat-x' });
    const ground = h('div', { style: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '7%', zIndex: 3, pointerEvents: 'none', background: 'radial-gradient(ellipse 30px 6px at 50% 0, #ffffff 90%, transparent 100%) 0 0 / 90px 12px repeat-x, linear-gradient(180deg, #f6f9ff, #cfdcf0)' } });
    stage.append(ground);
    // falling snow
    for (let i = 0; i < 30; i++) {
      const s = rand(2, 5);
      const f = h('i', { class: 'cd23-flake', style: { left: rand(0, 100) + '%', width: s + 'px', height: s + 'px', opacity: rand(0.5, 0.95), animationDuration: rand(5, 10) + 's', animationDelay: -rand(0, 10) + 's' } });
      f.style.setProperty('--fall', api.H + 30 + 'px');
      f.style.setProperty('--dx', rand(-60, 20) + 'px');
      stage.append(f);
    }

    // ---------------------------------------------------------------- sleigh
    const sleigh = api.sprite({
      html: `<div class="cd23-sl" style="--s:${S * 0.85}"><div class="cd23-sack">${di('🎁')}</div><div class="cd23-santa">${di('🎅')}</div><div class="cd23-body"></div><div class="cd23-curl"></div><div class="cd23-run"></div><div class="cd23-rein"></div><div class="cd23-deer" style="left:100px">${di('🦌')}</div><div class="cd23-deer" style="left:140px;animation-delay:-.2s">${di('🦌')}</div><div class="cd23-nose"></div></div>`,
      size: 60, z: 6, x: api.W * 0.24, y: api.H * 0.15,
    });
    let kick = 0;
    const sleighX = () => clamp(api.W * 0.3, 128 * S, 320);
    sleigh.y = api.H * 0.3;

    // ---------------------------------------------------------------- houses
    const friends = (api.family?.members || []).slice(0, 8);
    const avatar = (m, size) => api.family.avatar(m, size);
    let friendIdx = 0;
    let houseCount = 0;
    const houses = [];

    function buildHouse(x) {
      houseCount++;
      let kind = 'plain', who = null;
      if (friends.length && houseCount % 4 === 2) { kind = 'family'; who = friends[friendIdx++ % friends.length]; }
      else if (api.goalDone && ch.level >= 2 && Math.random() < 0.16) kind = 'gold';
      const w = rand(112, 150) * S;
      const roofH = w * 0.5;
      const wallH = rand(0.15, 0.23) * api.H;
      const roofColor = pick(ROOFS);
      const el = h('div', { style: { position: 'absolute', left: 0, top: 0, width: w + 'px', height: roofH + wallH + 'px', zIndex: 2, pointerEvents: 'none', willChange: 'transform' } });
      if (kind === 'gold') el.style.filter = 'drop-shadow(0 0 14px rgba(255, 210, 90, .7))';
      // chimney (behind the roof): taller and narrower at higher levels
      const extra = ch.pick([0, 0, 16, 26, 36]) * S;
      const cw = w * ch.pick([0.16, 0.16, 0.13, 0.115, 0.1]);
      const cl = w * 0.68 - cw / 2;
      el.append(h('div', { style: { position: 'absolute', left: cl + 'px', top: roofH * 0.06 - extra + 'px', width: cw + 'px', height: roofH * 0.62 + extra + 'px', background: 'repeating-linear-gradient(0deg, #8a3b2c 0 7px, #6e2c21 7px 8px)', borderRadius: '2px' } },
        h('div', { style: { position: 'absolute', left: '-14%', right: '-14%', top: '-7px', height: '10px', background: '#f4f8ff', borderRadius: '6px', boxShadow: '0 2px 0 rgba(0,0,0,.15)' } })));
      // roof with a thick snow cap
      el.append(h('div', { style: { position: 'absolute', left: -w * 0.07 + 'px', width: w * 1.14 + 'px', top: 0, height: roofH + 'px', clipPath: 'polygon(50% 0, 100% 100%, 0 100%)', background: `linear-gradient(180deg, #f6f9ff 0 52%, #d8e4f6 52% 60%, ${roofColor} 60%)` } }));
      // wall
      const wall = h('div', { style: { position: 'absolute', left: 0, top: roofH - 1 + 'px', width: w + 'px', height: wallH + 'px', background: pick(WALLS), boxShadow: 'inset 0 10px 14px rgba(0,0,0,.35), inset -10px 0 14px rgba(0,0,0,.2)' } });
      el.append(wall);
      const winW = w * 0.24, winH = Math.min(wallH * 0.36, winW * 1.2);
      const wins = [0.1, 0.66].map(l => {
        const wn = h('div', { class: 'cd23-win', style: { left: l * 100 + '%', top: wallH * 0.2 + 'px', width: winW + 'px', height: winH + 'px', fontSize: winH * 0.6 + 'px' } });
        wall.append(wn);
        return wn;
      });
      // door with a wreath
      wall.append(h('div', { style: { position: 'absolute', left: '38%', width: '24%', bottom: 0, height: Math.min(wallH * 0.55, w * 0.38) + 'px', background: 'linear-gradient(180deg, #7a2a24, #561b17)', borderRadius: '30px 30px 0 0' } },
        h('div', { style: { position: 'absolute', left: '50%', top: '18%', width: w * 0.11 + 'px', height: w * 0.11 + 'px', transform: 'translateX(-50%)', borderRadius: '50%', border: `${Math.max(3, w * 0.025)}px solid #2f8a4a`, boxShadow: '0 0 0 1px #1d5c3a' } })));
      // gable: a friend's face, a golden star, or a little round window
      const gs = roofH * 0.4;
      const gable = h('div', { style: { position: 'absolute', left: w / 2 - gs / 2 + 'px', top: roofH * 0.5 + 'px', width: gs + 'px', height: gs + 'px', display: 'grid', placeItems: 'center' } });
      if (kind === 'family') gable.append(avatar(who, gs));
      else if (kind === 'gold') { gable.style.fontSize = gs * 0.9 + 'px'; gable.innerHTML = di('⭐'); }
      else gable.append(h('div', { class: 'cd23-win', style: { position: 'relative', width: gs * 0.7 + 'px', height: gs * 0.7 + 'px', borderRadius: '50%' } }));
      el.append(gable);
      stage.append(el);

      const hs = { el, w, roofH, wallH, x, kind, who, wins, gable, served: false, claimed: false, bumped: false, gifts: 0, alive: true, cl, cw, extra };
      hs.mouth = { alive: true, x: 0, y: 0 };
      place(hs);
      houses.push(hs);
      return hs;
    }

    function place(hs) {
      const top = groundY() - hs.wallH - hs.roofH;
      const left = hs.x - hs.w / 2;
      hs.el.style.transform = `translate(${left}px, ${top}px)`;
      hs.top = top;
      hs.mouth.x = left + hs.w * 0.68;
      hs.mouth.y = top + hs.roofH * 0.06 - hs.extra;
      hs.left = left;
    }

    /** the top of whatever is under x: a roof slope, a chimney or the snow */
    function surfaceAt(x) {
      let y = groundY() - 4, who = null;
      for (const hs of houses) {
        const half = hs.w * 0.57;
        const dx = Math.abs(x - hs.x);
        if (dx > half) continue;
        let sy = hs.top + hs.roofH * (dx / half);
        if (x > hs.left + hs.cl - 3 && x < hs.left + hs.cl + hs.cw + 3) sy = Math.min(sy, hs.mouth.y - 7);
        if (sy < y) { y = sy; who = hs; }
      }
      return { y, who };
    }

    function lightUp(hs) {
      hs.wins.forEach((wn, i) => {
        wn.classList.add('on');
        if (i === 0) wn.innerHTML = di(pick(['🎄', '🕯️', '🧦', '🎄']));
      });
      if (hs.kind === 'plain') hs.gable.firstChild?.classList.add('on');
      // fairy lights along the roof edges
      const { w, roofH } = hs;
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        const x = t < 0.5 ? -w * 0.07 + (t / 0.5) * w * 0.57 : w * 0.5 + ((t - 0.5) / 0.5) * w * 0.57;
        const y = t < 0.5 ? roofH * (1 - t / 0.5) : roofH * ((t - 0.5) / 0.5);
        const c = BULBS[i % BULBS.length];
        hs.el.append(h('i', { class: 'cd23-bulb', style: { left: x + 'px', top: y + 2 + 'px', background: c, boxShadow: `0 0 8px 2px ${c}`, animationDelay: -rand(0, 1.6) + 's' } }));
      }
      hs.el.classList.remove('cd23-pop'); void hs.el.offsetWidth; hs.el.classList.add('cd23-pop');
    }

    function puff(hs, gold = false) {
      const p = h('i', { class: 'cd23-puff' + (gold ? ' gold' : ''), style: { left: hs.w * 0.68 + 'px', top: hs.roofH * 0.02 + 'px' } });
      hs.el.append(p);
      setTimeout(() => p.remove(), 2500);
    }

    // fill the street before the round starts
    let nextX = api.W * 0.08;
    while (nextX < api.W + 200) {
      const hs = buildHouse(0);
      hs.x = nextX + hs.w / 2;
      place(hs);
      nextX = hs.x + hs.w / 2 + rand(18, 46) * S;
    }
    const firstHouse = houses.find(hs => hs.mouth.x > api.W * 0.5) || houses[houses.length - 1];
    api.hint(firstHouse.mouth);

    // ---------------------------------------------------------------- gifts
    const flying = [];
    const friendsPopping = [];
    const landed = [];
    let served = 0;

    // ---------------------------------------------------------------- flying
    // the sleigh's shape around its centre (s = its drawing's scale)
    const sk = S * 0.85;
    const BOTTOM = -4 + 38 * sk;          // runners
    const DROP_X = -22 - 45 * sk;         // the sack, where presents fall from
    const FEET = [[-22 - 92 * sk, BOTTOM], [-22 + 4 * sk, BOTTOM], [-22 + 70 * sk, -4 + 17 * sk]];
    let vy = 0, holding = false, press = null, bumpT = 0;
    const climb = () => 1150 * Math.sqrt(ch.speed);
    const grav = () => 560 * Math.sqrt(ch.speed);
    const maxUp = () => 240 * Math.sqrt(ch.speed);
    const maxDown = () => 190 * Math.sqrt(ch.speed);
    // how far above a chimney still counts as a low pass
    const lowWin = hs => {
      const w = api.goalDone ? ch.pick([105, 88, 72, 60, 50]) : 125;
      return (hs.kind === 'gold' ? Math.min(w, 38) : w) * S;
    };

    // a quick tap drops a present that the nearest chimney pulls in
    function tapDrop() {
      api.sfx.whoosh();
      if (flying.length >= 6) return;
      const dx = sleigh.x + DROP_X;
      let best = null, bd = Infinity;
      for (const hs of houses) {
        if (hs.served || hs.claimed || hs.mouth.x < 10 || hs.mouth.x > api.W - 10) continue;
        const d = Math.abs(hs.mouth.x - dx) + (hs.mouth.x < dx - 40 ? 120 : 0);
        if (d < bd) { bd = d; best = hs; }
      }
      const size = 44 * S;
      const g = api.sprite({ emoji: '🎁', size, x: dx, y: sleigh.y + BOTTOM - 10, z: 5 });
      g.el.style.filter = `hue-rotate(${pick(GIFT_HUES)}deg) drop-shadow(0 3px 4px rgba(0, 0, 0, .45))`;
      if (best) best.claimed = true;
      g.data = { t: 0, sx: g.x, sy: g.y, hs: best, skilled: false, tx: dx + 40, ty: groundY() - size * 0.3, spin: rand(-6, 6), T: best ? 0.6 : 0.7 };
      flying.push(g);
    }
    // a low pass over a chimney: the present drops straight in
    function autoDrop(hs) {
      hs.claimed = true;
      const size = 40 * S;
      const g = api.sprite({ emoji: '🎁', size, x: sleigh.x + DROP_X, y: sleigh.y + BOTTOM - 8, z: 5 });
      g.el.style.filter = `hue-rotate(${pick(GIFT_HUES)}deg) drop-shadow(0 3px 4px rgba(0, 0, 0, .45))`;
      g.data = { t: 0, sx: g.x, sy: g.y, hs, skilled: true, spin: rand(-3, 3), T: 0.28 };
      flying.push(g);
      api.sfx.sleigh();
    }

    function bump(hs) {
      if (hs && !hs.bumped) {
        hs.bumped = true;
        api.sfx.thud();
        api.sparkle(sleigh.x + DROP_X, sleigh.y + BOTTOM, 8, ['#ffffff', '#dfe9ff']);
        ch.miss();
      }
      bumpT = 0.25;
    }

    let tapAt = -99; // the last tap: a sleigh left to glide alone earns no goal steps
    api.onTap((x, y) => {
      tapAt = api.time;
      if (catchCheer(x, y)) return true;
      // hold to climb; a quick tap (released fast, or a replayed tap) drops a present
      holding = true;
      press = { t: api.time, real: false };
      kick = 1;
      api.ripple(x, y);
      return true;
    });
    const down = () => { if (press && press.t === api.time) press.real = true; };
    const up = () => {
      if (!holding) return;
      holding = false;
      if (press && api.time - press.t < 0.16) tapDrop();
      press = null;
    };
    api.stage.addEventListener('pointerdown', down);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
    api.onEnd(() => {
      api.stage.removeEventListener('pointerdown', down);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
    });

    // golden stars high in the sky
    const skyStars = [];
    function spawnStar() {
      const size = 40 * S;
      const st = api.sprite({ html: di('⭐'), size, x: api.W + size, y: rand(api.H * 0.12, api.H * 0.36), z: 4 });
      st.el.style.fontSize = size * 0.85 + 'px';
      st.data = { ph: rand(0, 6) };
      skyStars.push(st);
    }
    // low clouds and swinging bells between the roofs and the stars
    const obstacles = [];
    function spawnObstacle() {
      const bell = ch.level >= 4 && Math.random() < 0.5;
      const size = (bell ? 52 : 92) * S;
      const o = api.sprite({ html: di(bell ? '🔔' : '☁️'), size, x: api.W + size, y: rand(api.H * 0.36, api.H * 0.54), z: 5 });
      o.el.style.fontSize = size * 0.85 + 'px';
      if (!bell) o.opacity = 0.9;
      o.data = { bell, r: size * (bell ? 0.4 : 0.36), hit: false, y0: o.y, ph: rand(0, 6) };
      obstacles.push(o);
    }
    api.every(() => rand(1400, 2200) / ch.speed, () => { if (skyStars.length < 4) spawnStar(); }, 1200);
    api.every(() => rand(1800, 2800) / ch.speed, () => { if (ch.level >= 3) spawnObstacle(); }, 2000);

    // play-test bot: fly low over the next chimney, climb for stars in between
    api.bot = () => {
      const dx = sleigh.x + DROP_X;
      const bottom = sleigh.y + BOTTOM;
      let target = api.H * 0.3;
      const next = houses.find(hs => !hs.served && !hs.claimed && hs.left + hs.cl + hs.cw > dx - 4 && hs.left + hs.cl < api.W);
      const dist = next ? next.left + next.cl - dx : Infinity;
      if (next && dist < 260 * S) target = next.mouth.y - 7 - lowWin(next) * 0.45;
      else {
        const star = skyStars.find(st => st.x > sleigh.x - 60);
        target = star ? star.y - BOTTOM + 20 : api.H * 0.4;
      }
      // never cut through a roof on the way
      for (let k = 0; k < 140; k += 20) target = Math.min(target, surfaceAt(sleigh.x + FEET[2][0] + k).y - 14);
      const ahead = bottom + vy * 0.18;
      return ahead > target ? { x: api.W * 0.6, y: api.H * 0.5, hold: 190, wait: 0 } : null;
    };

    // a present down the chimney: one per house, a low pass scores the most
    function deliver(hs, skilled) {
      if (hs.served) return;
      hs.gifts++;
      hs.served = true;
      served++;
      lightUp(hs);
      const gold = hs.kind === 'gold';
      if (hs.kind === 'family') popFriend(hs);
      if (gold) { api.sfx.bonus(); api.sparkle(hs.mouth.x, hs.mouth.y, 16, ['#ffd84d', '#fff6c2', '#ffffff']); }
      if (skilled) ch.hit(gold ? 5 : hs.kind === 'family' ? 3 : 2, hs.mouth.x, hs.mouth.y - 24, gold ? '#ffd84d' : undefined);
      else api.addPoints(hs.kind === 'family' ? 2 : 1, hs.mouth.x, hs.mouth.y - 24);
      api.sfx.chime();
      api.sfx.bell();
      puff(hs, true);
      api.sparkle(hs.mouth.x, hs.mouth.y, 8);
      if (holding || api.time - tapAt < 8) api.goalStep();
    }

    function popFriend(hs) {
      const size = 54 * S;
      const s = api.sprite({ html: '', size, x: hs.mouth.x, y: hs.mouth.y, z: 4 });
      s.el.append(avatar(hs.who, size));
      s.scale = 0.3;
      s.data = { hs, t: 0 };
      friendsPopping.push(s);
      api.sfx.giggle();
      api.after(300, () => api.float(hs.mouth.x + 26, hs.mouth.y - 70, '❤️'));
    }

    // ---------------------------------------------------------------- family magic
    // a cheer floats a golden bauble with the relative's face across the sky
    const cheers = [];
    const goldenBauble = m => {
      const size = 78 * S;
      const c = api.sprite({ html: `<div style="width:100%;height:100%;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff6c2,#ffd84d 45%,#c98a12);box-shadow:0 0 22px 6px rgba(255,216,77,.6);display:grid;place-items:center"></div>`, size, x: api.W + size, y: rand(api.H * 0.28, api.H * 0.42), z: 7 });
      c.el.firstChild.append(avatar(m, size * 0.7));
      c.data = { age: 0, y0: c.y };
      cheers.push(c);
      api.sfx.bell();
    };
    api.family?.onCheer(goldenBauble);
    // a relative's turn: they float a golden bauble with their face across the sky for you
    api.family?.onTurn(goldenBauble);
    // a relative playing along: a twinkle over the rooftops where they dropped their gift
    api.family?.onTap((m, x, y) => api.sparkle(x, y, 7, [m.color, '#ffffff', '#ffd84d']));
    function catchCheer(x, y) {
      for (let i = 0; i < cheers.length; i++) {
        const c = cheers[i];
        if (Math.hypot(c.x - x, c.y - y) > c.size / 2 + (x === sleigh.x ? 0 : 30)) continue;
        cheers.splice(i, 1);
        api.sfx.bonus();
        api.addPoints(3, c.x, c.y, '#ffd84d');
        if (x !== sleigh.x || holding || api.time - tapAt < 8) api.goalStep();
        api.sparkle(c.x, c.y, 18, ['#ffd84d', '#ffffff', '#ff6b81']);
        api.float(c.x, c.y - 40, '❤️');
        c.remove();
        return true;
      }
      return false;
    }

    // relatives playing this same door right now ride behind the sleigh
    let riders = [];
    function syncRiders() {
      const now = (api.family?.members || []).filter(m => m.playingNow).slice(0, 3);
      if (now.map(m => m.id).join() === riders.map(r => r.data.id).join()) return;
      riders.forEach(r => r.remove());
      riders = now.map((m, i) => {
        const r = api.sprite({ html: '', size: 40 * S, x: sleigh.x, y: sleigh.y, z: 6 });
        r.el.append(avatar(m, 40 * S));
        r.data = { id: m.id, i };
        return r;
      });
    }
    syncRiders();
    api.family?.onPresence(syncRiders);

    // ---------------------------------------------------------------- the night ride
    let dist = 0;
    api.every(650, () => { for (const hs of houses) if (Math.random() < 0.6) puff(hs); }, 200);
    api.every(80, () => {
      const d = h('i', { class: 'cd23-dust', style: { left: sleigh.x - 60 * S + rand(-6, 6) + 'px', top: sleigh.y + 24 * S + rand(-6, 6) + 'px' } });
      stage.append(d);
      setTimeout(() => d.remove(), 1150);
    });

    api.loop(dt => {
      // gentle and steady until the present is open, then faster with every level
      const v = Math.max(80, api.W * 0.18) * (api.goalDone ? ch.speed * (1 + 0.1 * api.progress) : 1);
      dist += v * dt;
      far.style.backgroundPositionX = -dist * 0.15 + 'px';
      pines.style.backgroundPositionX = -dist * 0.3 + 'px';
      near.style.backgroundPositionX = -dist * 0.5 + 'px';
      ground.style.backgroundPositionX = -dist + 'px, 0';

      // a replayed tap (watch mode) has no finger behind it: it is a quick tap
      if (press && !press.real && api.time - press.t > 0.05) { holding = false; press = null; tapDrop(); }
      // hold to climb, let go to glide down
      vy = holding ? Math.max(-maxUp(), vy - climb() * dt) : Math.min(maxDown(), vy + grav() * dt);
      sleigh.x = sleighX();
      sleigh.y += vy * dt;
      const top = api.H * 0.08 + 40 * S;
      if (sleigh.y < top) { sleigh.y = top; vy = Math.max(vy, 0); }
      // roofs, chimneys and the snow: the sleigh bumps up over them
      let push = 0, hit = null;
      for (const [fx, fy] of FEET) {
        const sf = surfaceAt(sleigh.x + fx);
        const pen = sleigh.y + fy - sf.y;
        if (pen > push) { push = pen; hit = sf.who; }
      }
      if (push > 0) {
        sleigh.y -= push;
        vy = Math.min(vy, hit ? -90 : 0);
        if (hit) bump(hit);
      }
      // a low pass over a chimney drops a present in
      const dx = sleigh.x + DROP_X, bottom = sleigh.y + BOTTOM;
      for (const hs of houses) {
        if (hs.served || hs.claimed || hs.bumped) continue;
        if (dx < hs.left + hs.cl - 6 * S || dx > hs.left + hs.cl + hs.cw + 6 * S) continue;
        if (bottom > hs.mouth.y - 7 - lowWin(hs) && bottom <= hs.mouth.y) autoDrop(hs);
      }
      bumpT = Math.max(0, bumpT - dt);
      kick = Math.max(0, kick - dt * 4);
      sleigh.rot = clamp(vy / 700, -0.22, 0.22) + Math.sin(api.time * 2.2 + 1) * 0.03 + (bumpT ? Math.sin(bumpT * 60) * 0.06 : 0);

      // stars in the sky, clouds and bells to weave between
      const cx = sleigh.x - 30 * sk, cy = sleigh.y + 6;
      for (let i = skyStars.length - 1; i >= 0; i--) {
        const st = skyStars[i];
        st.x -= v * dt;
        st.data.ph += dt * 3;
        st.scale = 1 + Math.sin(st.data.ph) * 0.1;
        if (Math.hypot(st.x - cx, st.y - cy) < 62 * S) {
          skyStars.splice(i, 1);
          api.sfx.chime();
          ch.hit(1, st.x, st.y, '#ffd84d');
          api.sparkle(st.x, st.y, 12, ['#ffd84d', '#fff6c2', '#ffffff']);
          st.remove();
        } else if (st.x < -40) { skyStars.splice(i, 1); st.remove(); }
      }
      for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i];
        o.x -= v * (o.data.bell ? 1 : 0.85) * dt;
        o.data.ph += dt;
        if (o.data.bell) { o.rot = Math.sin(o.data.ph * 3) * 0.4; o.y = o.data.y0 + Math.sin(o.data.ph * 1.6) * 26 * S; }
        if (!o.data.hit && Math.hypot(o.x - cx, (o.y - cy) * 1.3) < o.data.r + 44 * S) {
          o.data.hit = true;
          ch.miss();
          bumpT = 0.25;
          if (o.data.bell) { api.sfx.bell(); o.scale = 1.3; } else { api.sfx.soft(); o.opacity = 0.45; }
          api.sparkle(o.x, o.y, 8, ['#ffffff', '#dfe9ff']);
        }
        o.scale += (1 - o.scale) * Math.min(1, dt * 5);
        if (o.x < -o.size) { obstacles.splice(i, 1); o.remove(); }
      }

      riders.forEach((r, i) => {
        r.x = sleigh.x - (95 + i * 46) * S;
        r.y = sleigh.y + 14 * S + Math.sin(api.time * 3 + i) * 8;
      });
      for (let i = cheers.length - 1; i >= 0; i--) {
        const c = cheers[i];
        c.data.age += dt;
        c.x -= v * 0.55 * dt;
        c.y = c.data.y0 + Math.sin(c.data.age * 2.5) * 14;
        c.rot = Math.sin(c.data.age * 2) * 0.15;
        if (c.x < -c.size) { c.remove(); cheers.splice(i, 1); }
      }
      // flying into a cheer's golden bauble catches it too
      if (cheers.length) catchCheer(sleigh.x, sleigh.y);

      // houses roll by
      for (let i = houses.length - 1; i >= 0; i--) {
        const hs = houses[i];
        hs.x -= v * dt;
        place(hs);
        if (hs.x + hs.w / 2 < -30) {
          hs.alive = hs.mouth.alive = false;
          hs.el.remove();
          houses.splice(i, 1);
        }
      }
      const last = houses[houses.length - 1];
      const edge = last ? last.x + last.w / 2 : 0;
      if (edge < api.W + 40) {
        const hs = buildHouse(0);
        hs.x = Math.max(edge, api.W) + rand(18, 50) * S + hs.w / 2;
        place(hs);
      }

      // presents in flight: a quick drop from a low pass, or a soft arc from a tap
      for (let i = flying.length - 1; i >= 0; i--) {
        const g = flying[i];
        const d = g.data;
        d.t += dt / d.T;
        if (!d.hs) d.tx -= v * dt;
        const ex = d.hs ? d.hs.mouth.x : d.tx;
        const ey = d.hs ? d.hs.mouth.y - 6 : d.ty;
        const t = Math.min(1, d.t);
        const e = t * t * (3 - 2 * t) * 0.35 + t * 0.65;
        const ax = (d.sx + ex) / 2, ay = Math.min(d.sy, ey) - (d.skilled ? 0 : 70 * S);
        g.x = (1 - e) * (1 - e) * d.sx + 2 * (1 - e) * e * ax + e * e * ex;
        g.y = (1 - e) * (1 - e) * d.sy + 2 * (1 - e) * e * ay + e * e * ey;
        g.rot += d.spin * dt;
        if (d.hs) g.scale = 1 - Math.max(0, t - 0.8) * 3;
        if (t >= 1) {
          flying.splice(i, 1);
          if (d.hs) { g.remove(); deliver(d.hs, d.skilled); }
          else {
            // landed softly in the snow; it rolls away with the street
            api.sfx.soft();
            api.sparkle(g.x, g.y, 5, ['#ffffff', '#dfe9ff']);
            g.data = { landed: true, life: 1.4 };
            g.rot = 0.3;
            landed.push(g);
          }
        }
      }
      for (let i = landed.length - 1; i >= 0; i--) {
        const g = landed[i];
        g.x -= v * dt;
        g.data.life -= dt;
        g.opacity = clamp(g.data.life / 0.6, 0, 1);
        if (g.data.life <= 0) { g.remove(); landed.splice(i, 1); }
      }
      for (let i = friendsPopping.length - 1; i >= 0; i--) {
        const s = friendsPopping[i];
        s.data.t += dt;
        const t = s.data.t;
        s.x = s.data.hs.mouth.x;
        s.y = s.data.hs.mouth.y - Math.min(1, t * 3) * 46 * S;
        s.scale = Math.min(1, 0.3 + t * 3);
        s.rot = Math.sin(t * 10) * 0.12;
        s.opacity = clamp((1.8 - t) / 0.4, 0, 1);
        if (t > 1.8) { s.remove(); friendsPopping.splice(i, 1); }
      }
    });
  },
};
