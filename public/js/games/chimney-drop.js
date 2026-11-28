// Day 23: Chimney Drop. Santa's sleigh glides over a sleepy snowy town on the
// night before Christmas Eve. Tap a house and a present arcs down from the
// sleigh; chimneys gently pull gifts in, and the house wakes up with fairy
// lights. Some houses belong to the family: their faces pop out of the chimney.
// A live cheer from a relative sends a golden bauble with their face across the
// sky (tap it!), and relatives playing this door right now fly alongside.
// Golden houses are worth 5, and serving every house in a row builds a streak.
// Every gift fills the goal; only the first gift into each house scores.
import { h, rand, pick, clamp } from '../fx.js';

// "We Three Kings", John Henry Hopkins Jr., 1857 (public domain). Our own
// chiming arrangement of the verse.
const THREE_KINGS = {
  bpm: 132, beats: 3, style: 'bells',
  bars: [
    ['Em', 'B4:2 A4:1'], ['Em', 'G4:2 E4:1'], ['B', 'F#4:1 G4:1 F#4:1'], ['Em', 'E4:3'],
    ['Em', 'B4:2 A4:1'], ['Em', 'G4:2 E4:1'], ['B', 'F#4:1 G4:1 F#4:1'], ['Em', 'E4:3'],
    ['G', 'G4:2 G4:1'], ['D', 'A4:2 A4:1'], ['Em', 'B4:2 B4:1'], ['G', 'D5:1 C5:1 B4:1'],
    ['D', 'A4:1 B4:1 A4:1'], ['G', 'G4:2 F#4:1'], ['Em', 'E4:3'], ['Em', 'R:3'],
  ],
};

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
  music: THREE_KINGS,
  background: 'linear-gradient(180deg, #08112c 0%, #142a5c 45%, #34508c 100%)',
  setup(api) {
    injectCss();
    const stage = api.stage;
    const S = clamp(Math.min(api.W / 400, api.H / 620), 0.85, 1.5);
    const groundH = () => api.H * 0.07;
    const groundY = () => api.H - groundH() + 3;

    // ---------------------------------------------------------------- sky
    const layer = (style, ...kids) => { const el = h('div', { style: { position: 'absolute', pointerEvents: 'none', zIndex: 0, ...style } }, ...kids); stage.append(el); return el; };
    for (let i = 0; i < 55; i++) {
      const s = rand(1, 3);
      layer({ left: rand(0, 100) + '%', top: rand(0, 48) + '%', width: s + 'px', height: s + 'px', borderRadius: '50%', background: '#fff', boxShadow: '0 0 6px #fff', opacity: rand(0.4, 1), animation: `twinkle ${rand(1.5, 4)}s ease-in-out ${-rand(0, 4)}s infinite` });
    }
    layer({ left: '-10%', right: '-10%', top: '4%', height: '30%', background: 'radial-gradient(ellipse 40% 60% at 25% 50%, rgba(120, 255, 200, .13), transparent 70%), radial-gradient(ellipse 30% 50% at 75% 40%, rgba(170, 140, 255, .14), transparent 70%)', filter: 'blur(10px)', animation: 'aurora 14s ease-in-out infinite alternate' });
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
      html: `<div class="cd23-sl" style="--s:${S * 0.85}"><div class="cd23-sack">🎁</div><div class="cd23-santa">🎅</div><div class="cd23-body"></div><div class="cd23-curl"></div><div class="cd23-run"></div><div class="cd23-rein"></div><div class="cd23-deer" style="left:100px">🦌</div><div class="cd23-deer" style="left:140px;animation-delay:-.2s">🦌</div><div class="cd23-nose"></div></div>`,
      size: 60, z: 6, x: api.W * 0.24, y: api.H * 0.15,
    });
    let kick = 0;
    const sleighHome = () => ({ x: clamp(api.W * 0.24, 118 * S, 280), y: api.H * 0.15 });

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
      else if (houseCount > 3 && Math.random() < 0.12) kind = 'gold';
      const w = rand(112, 150) * S;
      const roofH = w * 0.5;
      const wallH = rand(0.15, 0.23) * api.H;
      const roofColor = pick(ROOFS);
      const el = h('div', { style: { position: 'absolute', left: 0, top: 0, width: w + 'px', height: roofH + wallH + 'px', zIndex: 2, pointerEvents: 'none', willChange: 'transform' } });
      if (kind === 'gold') el.style.filter = 'drop-shadow(0 0 14px rgba(255, 210, 90, .7))';
      // chimney (behind the roof)
      el.append(h('div', { style: { position: 'absolute', left: w * 0.6 + 'px', top: roofH * 0.06 + 'px', width: w * 0.16 + 'px', height: roofH * 0.62 + 'px', background: 'repeating-linear-gradient(0deg, #8a3b2c 0 7px, #6e2c21 7px 8px)', borderRadius: '2px' } },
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
      else if (kind === 'gold') { gable.style.fontSize = gs * 0.9 + 'px'; gable.textContent = '⭐'; gable.style.filter = 'drop-shadow(0 0 8px #ffd84d)'; }
      else gable.append(h('div', { class: 'cd23-win', style: { position: 'relative', width: gs * 0.7 + 'px', height: gs * 0.7 + 'px', borderRadius: '50%' } }));
      el.append(gable);
      stage.append(el);

      const hs = { el, w, roofH, wallH, x, kind, who, wins, gable, served: false, gifts: 0, alive: true };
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
      hs.mouth.y = top + hs.roofH * 0.06;
    }

    function lightUp(hs) {
      hs.wins.forEach((wn, i) => {
        wn.classList.add('on');
        if (i === 0) wn.textContent = pick(['🎄', '🕯️', '🧦', '🎄']);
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
    let streak = 0;
    let served = 0;

    function pickHouse(x, y) {
      let best = null, bd = Infinity;
      for (const hs of houses) {
        if (hs.mouth.x < 0 || hs.mouth.x > api.W) continue;
        const inside = x > hs.x - hs.w / 2 - 20 && x < hs.x + hs.w / 2 + 20 && y > hs.top - 140;
        const d = Math.abs(hs.mouth.x - x) * (inside ? 0.5 : 1) + (hs.served ? 25 : 0);
        if (d < bd) { bd = d; best = hs; }
      }
      return bd < 170 * S ? best : null;
    }

    api.onTap((x, y) => {
      if (catchCheer(x, y)) return true;
      api.sfx.whoosh();
      kick = 1;
      if (flying.length >= 6) { api.ripple(x, y); return true; }
      const hs = pickHouse(x, y);
      const size = 44 * S;
      const g = api.sprite({ emoji: '🎁', size, x: sleigh.x - 30 * S, y: sleigh.y + 10, z: 5 });
      g.el.style.filter = `hue-rotate(${pick(GIFT_HUES)}deg) drop-shadow(0 3px 4px rgba(0, 0, 0, .45))`;
      g.data = { t: 0, sx: g.x, sy: g.y, hs, tx: x, ty: Math.max(y, groundY() - size * 0.3), spin: rand(-6, 6), T: hs ? 0.6 : 0.55 };
      if (!hs) api.ripple(x, y);
      flying.push(g);
      return true;
    });

    function deliver(hs, g) {
      hs.gifts++;
      // the first gift into a house scores; extra gifts still fill the goal
      let pts = 0;
      let color;
      if (!hs.served) {
        pts = 1;
        hs.served = true;
        served++;
        streak++;
        lightUp(hs);
        if (streak >= 2) pts += Math.min(streak - 1, 4);
        if (hs.kind === 'family') { pts += 3; popFriend(hs); }
        if (hs.kind === 'gold') { pts += 5; color = '#ffd84d'; api.sfx.bonus(); api.sparkle(hs.mouth.x, hs.mouth.y, 16, ['#ffd84d', '#fff6c2', '#ffffff']); }
        if (streak > 0 && streak % 5 === 0) api.sfx.sleigh();
      }
      api.sfx.chime();
      api.sfx.bell();
      puff(hs, true);
      api.sparkle(hs.mouth.x, hs.mouth.y, 8);
      if (pts) api.addPoints(pts, hs.mouth.x, hs.mouth.y - 24, color);
      else api.float(hs.mouth.x, hs.mouth.y - 24, '🎁');
      api.goalStep();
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
        if (Math.hypot(c.x - x, c.y - y) > c.size / 2 + 30) continue;
        cheers.splice(i, 1);
        api.sfx.bonus();
        api.addPoints(3, c.x, c.y, '#ffd84d');
        api.goalStep();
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
      const v = Math.max(70, api.W * (0.15 + 0.2 * api.progress));
      dist += v * dt;
      far.style.backgroundPositionX = -dist * 0.15 + 'px';
      pines.style.backgroundPositionX = -dist * 0.3 + 'px';
      near.style.backgroundPositionX = -dist * 0.5 + 'px';
      ground.style.backgroundPositionX = -dist + 'px, 0';

      // sleigh bobs along
      const home = sleighHome();
      kick = Math.max(0, kick - dt * 4);
      sleigh.x = home.x + Math.sin(api.time * 0.9) * 10;
      sleigh.y = home.y + Math.sin(api.time * 2.2) * 7 - kick * 6;
      sleigh.rot = Math.sin(api.time * 2.2 + 1) * 0.04 - kick * 0.08;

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

      // houses roll by
      for (let i = houses.length - 1; i >= 0; i--) {
        const hs = houses[i];
        hs.x -= v * dt;
        place(hs);
        if (hs.x + hs.w / 2 < -30) {
          if (!hs.served) streak = 0;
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

      // gifts in flight: a soft arc that homes in on the chosen chimney
      for (let i = flying.length - 1; i >= 0; i--) {
        const g = flying[i];
        const d = g.data;
        d.t += dt / d.T;
        if (!d.hs) d.tx -= v * dt;
        const ex = d.hs ? d.hs.mouth.x : d.tx;
        const ey = d.hs ? d.hs.mouth.y - 6 : d.ty;
        const t = Math.min(1, d.t);
        const e = t * t * (3 - 2 * t) * 0.35 + t * 0.65;
        const cx = (d.sx + ex) / 2, cy = Math.min(d.sy, ey) - 70 * S;
        g.x = (1 - e) * (1 - e) * d.sx + 2 * (1 - e) * e * cx + e * e * ex;
        g.y = (1 - e) * (1 - e) * d.sy + 2 * (1 - e) * e * cy + e * e * ey;
        g.rot += d.spin * dt;
        if (d.hs) g.scale = 1 - Math.max(0, t - 0.8) * 3;
        if (t >= 1) {
          flying.splice(i, 1);
          if (d.hs) { g.remove(); deliver(d.hs, g); }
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
