// Day 24: Christmas Eve Flight, the finale. The village is asleep around a big
// dark tree in the square. Tap the dark windows: each one glows warm and sends
// a light flying onto the tree. Light 24 and the star on top shines, and the
// whole season's family tree appears: one bauble for every present each family
// member opened this December, in their colour, while the family gathers round.
// Santa's sleigh crosses the sky now and then: tap it for a shower of presents.
// A live cheer from a relative sends a shooting star with their face: tap it.
// In the last seconds every window wakes up and the sleigh flies past the moon.
// Rising challenge (after the present is open), a medley of the season:
// windows fall back asleep sooner and sooner, and a street goes dark with a
// little star over its first window: light that street in order, following the
// star, for a combo (a wrong window just wobbles); streets grow longer with the
// level and snake across rows. Santa passes faster and more often and drops
// more presents, which you can catch as they tumble (a nod to the catching
// days). At 5 stars, or in the last seconds, the crescendo: no window sleeps
// any more, and lighting every window in the village wins a big bonus.
import { h, rand, pick, clamp, shuffle } from '../fx.js';
import { stars } from '../scenes.js';
import * as store from '../store.js';
import * as net from '../net.js';
import { artFor, artURL } from '../art.js';
import { challenge } from '../challenge.js';

// a drawing (art.js) sized like the emoji it replaces, or the emoji itself
const di = e => { const a = artFor(e); return a ? `<img src="${artURL(a)}" alt="" draggable="false" style="width:1.15em;height:1.15em;display:block">` : e; };

const GLOW = ['#ffcf6b', '#ff6b7a', '#7cf0a0', '#7ab8ff', '#ffe08a', '#ff9de0'];
const WALLS = ['#2e2846', '#28385a', '#3d2a33', '#26423d', '#3b3326'];
const ROOFS = ['#6b2a35', '#34466e', '#4c3560', '#2a5244'];
const INSIDE = ['🎄', '🧸', '🕯️', '🐈', '🧦', '🎄', '😴', '🍪'];

const CSS = `
.ce24-win{width:100%;height:100%;border-radius:5px 5px 3px 3px;position:relative;display:grid;place-items:center;overflow:hidden;
  background:linear-gradient(160deg,#30406e,#1a2244);box-shadow:inset 0 0 0 3px #1a1426,inset 6px 6px 10px rgba(160,190,255,.18);transition:background .25s,box-shadow .25s}
.ce24-win:before,.ce24-win:after{content:"";position:absolute;background:#1a1426;z-index:2}
.ce24-win:before{left:46%;width:8%;top:0;bottom:0}.ce24-win:after{top:46%;height:8%;left:0;right:0}
.ce24-win.on{background:radial-gradient(circle at 50% 65%,#fff4cf,#ffc061 72%);box-shadow:inset 0 0 0 3px #3a2314,0 0 22px 7px rgba(255,190,90,.7)}
.ce24-win .in{font-size:58%;position:relative;z-index:3;opacity:0;transform:scale(.4);transition:opacity .25s,transform .3s;z-index:1}
.ce24-win.on .in{opacity:1;transform:scale(1)}
.ce24-win .in .avatar{margin:auto}
.ce24-spark{display:block;width:14px;height:14px;border-radius:50%;background:#fff;box-shadow:0 0 10px 5px var(--c),0 0 24px 10px var(--c)}
.ce24-light{position:absolute;width:9px;height:9px;margin:-4.5px;border-radius:50%;animation:ce24-in .4s ease-out,flicker 2s ease-in-out infinite}
.ce24-bauble{position:absolute;width:15px;height:15px;margin:-7.5px;border-radius:50%;box-shadow:0 2px 4px rgba(0,0,0,.4);animation:ce24-in .5s cubic-bezier(.3,1.6,.5,1) both}
@keyframes ce24-in{from{transform:scale(0)}60%{transform:scale(1.6)}}
.ce24-star{transition:filter .6s}
.ce24-rays{position:absolute;left:50%;top:50%;width:260%;height:260%;margin:-130% 0 0 -130%;border-radius:50%;pointer-events:none;opacity:0;transition:opacity 1s;
  background:repeating-conic-gradient(rgba(255,230,140,.45) 0 6deg,transparent 6deg 24deg);-webkit-mask:radial-gradient(circle,#000 20%,transparent 70%);mask:radial-gradient(circle,#000 20%,transparent 70%);animation:ce24-spin 14s linear infinite}
.ce24-star.lit .ce24-rays{opacity:1}
@keyframes ce24-spin{to{transform:rotate(360deg)}}
.ce24-flake{position:absolute;top:0;border-radius:50%;background:#fff;pointer-events:none;z-index:5;animation:ce24-snow linear infinite}
@keyframes ce24-snow{from{transform:translate(0,-20px)}to{transform:translate(var(--dx),var(--fall))}}
.ce24-shoot{position:absolute;width:120px;height:2px;background:linear-gradient(90deg,transparent,#fff);border-radius:2px;pointer-events:none;z-index:0;animation:ce24-shoot 1.1s ease-out forwards}
@keyframes ce24-shoot{from{transform:translate(0,0) rotate(18deg);opacity:1}to{transform:translate(260px,90px) rotate(18deg);opacity:0}}
.ce24-zz{position:absolute;pointer-events:none;font-size:22px;z-index:7;animation:ce24-zz 1.6s ease-out forwards}
@keyframes ce24-zz{from{transform:translate(-50%,-50%) scale(.5);opacity:0}30%{opacity:.9}to{transform:translate(-10%,-160%) scale(1.1);opacity:0}}
.ce24-sl{position:absolute;left:50%;top:50%;width:184px;height:86px;transform:translate(-50%,-50%) scale(var(--s,1))}
.ce24-sl>*{position:absolute;line-height:1}
.ce24-sack{left:0;top:16px;font-size:30px}
.ce24-santa{left:28px;top:4px;font-size:40px}
.ce24-body{left:6px;top:42px;width:82px;height:30px;background:linear-gradient(180deg,#ef3b48,#a3121f);border-radius:8px 6px 24px 34px;box-shadow:inset 0 0 0 3px #ffd166,inset 0 6px 0 rgba(255,255,255,.25)}
.ce24-curl{left:80px;top:30px;width:20px;height:24px;border:5px solid #ffd166;border-left:0;border-bottom:0;border-radius:0 18px 0 0}
.ce24-run{left:0;top:76px;width:104px;height:5px;background:#ffd166;border-radius:4px;box-shadow:0 0 8px rgba(255,209,102,.7)}
.ce24-rein{left:92px;top:48px;width:84px;height:2px;background:#ffd166;transform:rotate(-4deg);transform-origin:0 0}
.ce24-deer{top:20px;font-size:40px;animation:ce24-gallop .45s ease-in-out infinite alternate}
.ce24-nose{left:178px;top:36px;width:9px;height:9px;border-radius:50%;background:#ff3030;box-shadow:0 0 10px 4px rgba(255,60,60,.8);animation:ce24-gallop .45s ease-in-out infinite alternate}
@keyframes ce24-gallop{from{transform:scaleX(-1) translateY(2px)}to{transform:scaleX(-1) translateY(-4px)}}
.ce24-dust{position:absolute;width:7px;height:7px;margin:-3px;border-radius:50%;background:#fff6c2;box-shadow:0 0 8px 2px #ffd84d;pointer-events:none;z-index:4;animation:ce24-dust 1.2s ease-out forwards}
@keyframes ce24-dust{to{transform:translate(-20px,30px) scale(.2);opacity:0}}
.ce24-friend{animation:ce24-wave 1s ease-in-out infinite alternate}
@keyframes ce24-wave{from{transform:translateY(0) rotate(-6deg)}to{transform:translateY(-6px) rotate(6deg)}}
`;

function injectCss() {
  if (document.getElementById('ce24-css')) return;
  document.head.append(h('style', { id: 'ce24-css' }, CSS));
}

/** One bauble colour per present each family member opened this season, interleaved. */
function seasonBaubles(real) {
  const me = store.player();
  const data = real ? net.familyData() : null;
  const counts = [];
  if (data?.members?.length) for (const m of data.members) counts.push({ c: m.color, n: m.id === me?.id ? store.presents() : net.memberTotal(m.id).presents });
  else if (me) counts.push({ c: me.color, n: store.presents() });
  const out = [];
  const left = counts.map(c => c.n);
  while (left.some(n => n > 0)) counts.forEach((c, i) => { if (left[i] > 0) { out.push(c.c); left[i]--; } });
  return out;
}

export default {
  title: 'Christmas Eve Flight',
  icon: '🌟',
  goal: { n: 24, icon: '🕯️' },
  stars: [24, 60, 110],
  music: 'holynight',
  background: 'linear-gradient(180deg, #050a22 0%, #0f1a48 40%, #2b2f6e 72%, #4a3f7e 100%)',
  setup(api) {
    injectCss();
    const stage = api.stage;
    const W = api.W, H = api.H;
    const S = clamp(Math.min(W / 400, H / 640), 0.85, 1.45);
    const layer = (style, ...kids) => { const el = h('div', { style: { position: 'absolute', pointerEvents: 'none', zIndex: 0, ...style } }, ...kids); stage.append(el); return el; };
    const ch = challenge(api, { per: 8, onLevel: lv => { if (lv >= 5) startCrescendo(); } });

    // ---------------------------------------------------------------- night sky
    stars(stage, 70, 55);
    layer({ left: '-15%', right: '-15%', top: '0', height: '42%', background: 'radial-gradient(ellipse 35% 55% at 20% 45%, rgba(90, 255, 180, .2), transparent 70%), radial-gradient(ellipse 30% 45% at 55% 30%, rgba(120, 200, 255, .16), transparent 70%), radial-gradient(ellipse 30% 50% at 85% 50%, rgba(200, 120, 255, .18), transparent 70%)', animation: 'aurora 10s ease-in-out infinite alternate' });
    const moonSize = 92 * S;
    const moonX = W * 0.2, moonY = H * 0.13;
    layer({ left: moonX - moonSize / 2 + 'px', top: moonY - moonSize / 2 + 'px', width: moonSize + 'px', height: moonSize + 'px', borderRadius: '50%', background: 'radial-gradient(circle at 40% 40%, #fffdf0, #f6e8bb 60%, #dccb92)', boxShadow: '0 0 50px 16px rgba(255, 240, 190, .35), 0 0 140px 50px rgba(255, 240, 190, .14)' });
    // warm dawn wash for the finale
    const warm = layer({ inset: 0, background: 'radial-gradient(ellipse 90% 60% at 50% 100%, rgba(255, 170, 90, .35), transparent 70%)', opacity: 0, transition: 'opacity 2.5s', zIndex: 1 });
    // far hills and the village hill
    layer({ left: '-5%', right: '-5%', bottom: '24%', height: '26%', background: 'radial-gradient(ellipse 50% 100% at 50% 100%, #1d2752 98%, transparent 100%) 0 100% / 300px 100% repeat-x' });
    const hillTop = H * 0.62;
    layer({ left: '-10%', right: '-10%', top: hillTop + 'px', bottom: 0, background: 'linear-gradient(180deg, #e9f0ff, #b9c8e6)', borderRadius: '50% 50% 0 0 / 40px 40px 0 0', zIndex: 1 });
    for (let i = 0; i < 34; i++) {
      const s = rand(2, 5);
      const f = h('i', { class: 'ce24-flake', style: { left: rand(0, 100) + '%', width: s + 'px', height: s + 'px', opacity: rand(0.5, 0.95), animationDuration: rand(6, 11) + 's', animationDelay: -rand(0, 11) + 's' } });
      f.style.setProperty('--fall', H + 30 + 'px');
      f.style.setProperty('--dx', rand(-30, 30) + 'px');
      stage.append(f);
    }
    api.every(() => rand(2500, 5000), () => {
      const s = h('i', { class: 'ce24-shoot', style: { left: rand(-10, 60) + '%', top: rand(2, 30) + '%' } });
      stage.append(s);
      setTimeout(() => s.remove(), 1200);
    }, 1500);

    // ---------------------------------------------------------------- the tree
    const groundY = H * 0.95;
    const trunkH = H * 0.05;
    const treeH = Math.min(H * 0.6, W * 0.5 * 1.45);
    const treeW = treeH / 1.45;
    const treeTop = groundY - trunkH - treeH;
    const treeLeft = W / 2 - treeW / 2;
    const tree = layer({ left: treeLeft + 'px', top: treeTop + 'px', width: treeW + 'px', height: treeH + 'px', zIndex: 2, transition: 'filter 1s', filter: 'brightness(.55) saturate(.7)' });
    tree.append(h('div', { style: { position: 'absolute', left: '43%', width: '14%', top: '96%', height: trunkH + 4 + 'px', background: '#5a3520', borderRadius: '4px' } }));
    tree.append(h('div', { style: { position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #2a8a58, #155c3a 60%, #0f4a2e)', clipPath: 'polygon(50% 0, 62% 22%, 56% 22%, 74% 45%, 66% 45%, 87% 70%, 77% 70%, 100% 96%, 0 96%, 23% 70%, 13% 70%, 34% 45%, 26% 45%, 44% 22%, 38% 22%)' } }));
    // snow on the tips of each tier
    tree.append(h('div', { style: { position: 'absolute', inset: 0, background: 'linear-gradient(180deg, transparent 19%, rgba(240,246,255,.85) 19% 23%, transparent 23% 42%, rgba(240,246,255,.85) 42% 46%, transparent 46% 67%, rgba(240,246,255,.85) 67% 71%, transparent 71% 93%, rgba(240,246,255,.85) 93% 97%, transparent 97%)', clipPath: 'polygon(50% 0, 62% 22%, 56% 22%, 74% 45%, 66% 45%, 87% 70%, 77% 70%, 100% 96%, 0 96%, 23% 70%, 13% 70%, 34% 45%, 26% 45%, 44% 22%, 38% 22%)', opacity: 0.8 } }));
    // spots on the tree for lights and baubles
    const spots = [];
    for (let r = 0; r < 12; r++) {
      const v = 0.12 + r * 0.071;
      const count = 2 + Math.round(r * 1.3);
      const half = v * 0.4;
      for (let i = 0; i < count; i++) spots.push([0.5 + (i / (count - 1) - 0.5) * 2 * half + rand(-0.015, 0.015), v + rand(-0.015, 0.015)]);
    }
    const order = shuffle(spots);
    const lightSpots = order.filter((_, i) => i % 2 === 0);
    const baubleSpots = order.filter((_, i) => i % 2 === 1);
    let lights = 0;
    const starSize = 58 * S;
    const star = api.sprite({ html: `<div class="ce24-star" style="position:relative;filter:grayscale(1) brightness(.45)"><div class="ce24-rays"></div>${di('⭐')}</div>`, size: starSize, x: W / 2, y: treeTop + 2, z: 3 });
    const starInner = star.el.firstChild;

    function treePoint(sp) { return { x: treeLeft + sp[0] * treeW, y: treeTop + sp[1] * treeH }; }

    function hangLight(color) {
      const sp = lightSpots[lights % lightSpots.length];
      if (lights < lightSpots.length) tree.append(h('i', { class: 'ce24-light', style: { left: sp[0] * 100 + '%', top: sp[1] * 100 + '%', background: color, boxShadow: `0 0 10px 3px ${color}`, animationDelay: `0s, ${-rand(0, 2)}s` } }));
      lights++;
      const b = clamp(0.55 + lights / 24 * 0.45, 0.55, 1);
      tree.style.filter = `brightness(${b}) saturate(${0.7 + b * 0.3})`;
      const p = treePoint(sp);
      return p;
    }

    // ---------------------------------------------------------------- houses
    const fam = api.family;
    const avatar = (m, size) => fam.avatar(m, size);
    const people = [fam?.me, ...(fam?.members || [])].filter(Boolean).slice(0, 10);
    const familyHouses = people.slice(0, 6);
    const windows = [];
    let famIdx = 0;

    function house(cx, bottom, w, floors, z) {
      const roofH = w * 0.42;
      const floorH = w * 0.46;
      const wallH = floors * floorH;
      const el = layer({ left: cx - w / 2 + 'px', top: bottom - wallH - roofH + 'px', width: w + 'px', height: wallH + roofH + 'px', zIndex: z });
      el.append(h('div', { style: { position: 'absolute', left: w * 0.66 + 'px', top: roofH * 0.1 + 'px', width: w * 0.13 + 'px', height: roofH * 0.6 + 'px', background: 'repeating-linear-gradient(0deg, #7a3528 0 6px, #5e271d 6px 7px)' } },
        h('div', { style: { position: 'absolute', left: '-15%', right: '-15%', top: '-6px', height: '8px', background: '#f4f8ff', borderRadius: '5px' } })));
      el.append(h('div', { style: { position: 'absolute', left: -w * 0.07 + 'px', width: w * 1.14 + 'px', top: 0, height: roofH + 'px', clipPath: 'polygon(50% 0, 100% 100%, 0 100%)', background: `linear-gradient(180deg, #f6f9ff 0 55%, #d8e4f6 55% 63%, ${pick(ROOFS)} 63%)` } }));
      el.append(h('div', { style: { position: 'absolute', left: 0, top: roofH - 1 + 'px', width: w + 'px', height: wallH + 'px', background: pick(WALLS), boxShadow: 'inset 0 10px 14px rgba(0,0,0,.35), inset -10px 0 14px rgba(0,0,0,.2)' } }));
      // icicles under the eaves
      el.append(h('div', { style: { position: 'absolute', left: 0, width: w + 'px', top: roofH - 1 + 'px', height: '10px', background: 'repeating-linear-gradient(90deg, rgba(230,240,255,.9) 0 3px, transparent 3px 11px)', WebkitMask: 'linear-gradient(180deg,#000,transparent)', mask: 'linear-gradient(180deg,#000,transparent)' } }));
      const who = famIdx < familyHouses.length && floors > 1 ? familyHouses[famIdx++] : null;
      const winSize = Math.max(34, Math.min(w * 0.3, floorH * 0.62));
      for (let f = 0; f < floors; f++) {
        for (const col of [0.27, 0.73]) {
          if (f === floors - 1 && floors > 1 && col === 0.73) {
            // ground floor right: the front door with a wreath, and a face if it's family
            const dw = w * 0.24, dh = floorH * 0.7;
            el.append(h('div', { style: { position: 'absolute', left: col * w - dw / 2 + 'px', top: roofH + wallH - dh + 'px', width: dw + 'px', height: dh + 'px', background: 'linear-gradient(180deg, #7a2a24, #561b17)', borderRadius: '30px 30px 0 0' } },
              h('div', { style: { position: 'absolute', left: '50%', top: '16%', width: dw * 0.5 + 'px', height: dw * 0.5 + 'px', transform: 'translateX(-50%)', borderRadius: '50%', border: `${Math.max(3, dw * 0.1)}px solid #2f8a4a` } })));
            continue;
          }
          const x = cx - w / 2 + col * w;
          const y = bottom - wallH + floorH * (f + 0.45);
          const s = api.sprite({ html: '<div class="ce24-win"><span class="in"></span></div>', size: winSize, x, y, z: z + 1, r: Math.max(winSize / 2, 36), tap: tapWindow });
          s.el.style.fontSize = winSize + 'px';
          s.data = { on: false, until: 0, who };
          windows.push(s);
        }
      }
      return el;
    }

    // front row on both sides of the square, a small back row on the hill
    const sideW = (W - treeW * 0.55) / 2;
    const frontW = clamp(sideW / Math.max(1, Math.round(sideW / (130 * S))), 96 * S, 150 * S);
    const nFront = Math.max(1, Math.floor(sideW / frontW));
    const backBottom = hillTop + 16;
    const backW = frontW * 0.7;
    const nBack = Math.max(1, Math.floor((W / 2 - treeW * 0.42) / (backW * 1.1)));
    for (const side of [-1, 1]) {
      for (let i = 0; i < nBack; i++) {
        const cx = W / 2 + side * (treeW * 0.42 + backW * 0.6 + i * backW * 1.1);
        if (cx - backW / 2 < -10 || cx + backW / 2 > W + 10) continue;
        house(cx, backBottom, backW, 1, 2);
      }
      for (let i = 0; i < nFront; i++) {
        const cx = W / 2 + side * (W / 2 - frontW / 2 - 4 - i * (frontW + 6));
        house(cx, groundY + 6, frontW, 2, 4);
      }
    }
    windows.sort((a, b) => b.y - a.y || a.x - b.x);
    api.hint(windows.find(w => w.x < W / 2) || windows[0]);

    // ---------------------------------------------------------------- lighting windows
    const sparks = [];
    let lit = 0;

    function tapWindow(s) {
      if (s.data.on) {
        api.sfx.tap();
        api.sparkle(s.x, s.y, 5, ['#ffe08a', '#ffffff']);
        return;
      }
      const pts = s.data.who ? 2 : 1;
      const si = street ? street.list.indexOf(s) : -1;
      if (si >= 0 && si !== street.i) {
        // not this one yet: follow the star along the street
        ch.miss();
        api.sfx.soft();
        s.el.animate([{ rotate: '0deg' }, { rotate: '-8deg' }, { rotate: '7deg' }, { rotate: '0deg' }], { duration: 320 });
        return;
      }
      setWindow(s, true);
      lit++;
      const color = GLOW[lit % GLOW.length];
      api.sfx.chime();
      const tint = s.data.who ? s.data.who.color : undefined;
      if (si >= 0) {
        s.data.until = 999;
        const st = street;
        st.i++;
        api.sfx.note(st.i);
        ch.hit(pts + 1, s.x, s.y - 20, tint);
        // (a level up may have started the crescendo and cleared the street)
        if (street === st) { if (st.i >= st.list.length) streetDone(); else placeMarks(); }
      } else if (!api.goalDone || crescendo) ch.hit(pts, s.x, s.y - 20, tint);
      else api.addPoints(pts, s.x, s.y - 20, tint);
      if (crescendo && !crescendo.done && windows.every(w => w.data.on)) crescendoDone();
      if (s.data.who) { api.sfx.giggle(); api.after(250, () => api.float(s.x + 20, s.y - 50, '❤️')); }
      api.goalStep();
      // a little light flies over to the tree
      const sp = api.sprite({ html: `<i class="ce24-spark" style="--c:${color}"></i>`, size: 14, x: s.x, y: s.y, z: 8 });
      const target = lightSpots[(lights + sparks.length) % lightSpots.length];
      sp.data = { t: 0, sx: s.x, sy: s.y, target, color };
      sparks.push(sp);
    }

    // little hands: before the present is open, a tap near a dark window lights it
    api.onMiss((x, y) => {
      api.ripple(x, y);
      if (api.goalDone) { api.sfx.tap(); return; }
      let best = null, bd = 95 * S;
      for (const w of windows) {
        const d = Math.hypot(w.x - x, w.y - y);
        if (!w.data.on && d < bd) { bd = d; best = w; }
      }
      if (best) tapWindow(best); else api.sfx.tap();
    });

    function setWindow(s, on) {
      s.data.on = on;
      const box = s.el.firstChild;
      const inner = box.firstChild;
      if (on) {
        // gentle until the present is open; then windows fall asleep sooner each level
        s.data.until = crescendo ? 999 : api.time + rand(3.5, 6) / (api.goalDone ? ch.speed : 1);
        inner.replaceChildren();
        if (s.data.who) inner.append(avatar(s.data.who, s.size * 0.62));
        else inner.innerHTML = di(pick(INSIDE));
        box.classList.add('on');
        s.scale = 1.25;
        s.tap = null; // taps now go to the dark windows nearby
      } else {
        box.classList.remove('on');
        s.tap = tapWindow;
      }
    }

    // ---------------------------------------------------------------- streets
    // After the present: a street of windows falls asleep and a star shows
    // which one to light next. Light them all in order for a combo.
    let street = null;
    let streetWait = 1.2;
    const marks = [];
    function rowsOfWindows() {
      const rows = [];
      for (const w of [...windows].sort((a, b) => a.y - b.y)) {
        const r = rows.find(q => Math.abs(q[0].y - w.y) < 10);
        if (r) r.push(w); else rows.push([w]);
      }
      return rows.map(r => r.sort((a, b) => a.x - b.x));
    }
    function startStreet() {
      const rows = shuffle(rowsOfWindows());
      const n = ch.pick([3, 3, 4, 5, 6]);
      let list = [];
      let dir = Math.random() < 0.5;
      // a row, snaking into the next row the other way round when it is short
      for (const r of rows) {
        if (list.length >= n) break;
        list = list.concat(dir ? r : [...r].reverse());
        dir = !dir;
      }
      list = list.slice(0, n);
      if (list.length < 2) return;
      street = { list, i: 0 };
      // the street goes to sleep...
      list.forEach(w => {
        if (w.data.on) {
          setWindow(w, false);
          const z = h('div', { class: 'ce24-zz', style: { left: w.x + 'px', top: w.y + 'px' } }, '💤');
          stage.append(z);
          setTimeout(() => z.remove(), 1700);
        }
      });
      // ...and little stars show the way
      list.forEach(() => {
        const m = api.sprite({ html: di('⭐'), size: 30 * S, z: 10 });
        m.el.style.fontSize = 26 * S + 'px';
        marks.push(m);
      });
      api.sfx.bell();
      placeMarks();
    }
    function placeMarks() {
      marks.forEach((m, k) => {
        const w = street?.list[k];
        if (!w || k < street.i) { m.opacity = 0; return; }
        const next = k === street.i;
        m.x = w.x; m.y = w.y - w.size * 0.62;
        m.opacity = next ? 1 : 0.45;
        m.scale = next ? 1.15 : 0.6;
      });
    }
    function clearStreet() {
      marks.forEach(m => m.remove());
      marks.length = 0;
      street = null;
    }
    function streetDone() {
      const list = street.list;
      clearStreet();
      ch.hit(5, W / 2, H * 0.3, '#ffd84d');
      api.sfx.bonus();
      // a garland of sparkles runs along the street
      list.forEach((w, k) => api.after(k * 90, () => { api.sparkle(w.x, w.y, 10, GLOW); api.sfx.note(k + 2); }));
      api.after(1500, () => list.forEach(w => { if (w.data.on && !crescendo && !finale) w.data.until = api.time + rand(2, 4) / ch.speed; }));
      streetWait = 1.6;
    }

    // the crescendo: no window sleeps any more; light every window in the village
    let crescendo = null;
    function startCrescendo() {
      if (crescendo || finale || !api.goalDone) return;
      crescendo = { done: false };
      clearStreet();
      windows.forEach(w => { if (w.data.on) w.data.until = 999; });
      warm.style.opacity = 0.5;
      star.scale = 1.6;
      api.sfx.sleigh();
      api.sparkle(star.x, star.y, 20, ['#ffd84d', '#ffffff']);
      if (sleigh.data.t < 0) launchSleigh();
    }
    function crescendoDone() {
      crescendo.done = true;
      api.sfx.win();
      ch.hit(10, W / 2, H * 0.35, '#ffd84d');
      api.addPoints(20, W / 2, H * 0.25, '#ff9de0');
      for (let i = 0; i < 6; i++) api.after(i * 150, () => {
        api.sparkle(rand(0, W), rand(H * 0.1, H * 0.5), 14, GLOW);
        const sh = h('i', { class: 'ce24-shoot', style: { left: rand(-10, 60) + '%', top: rand(2, 30) + '%' } });
        stage.append(sh);
        setTimeout(() => sh.remove(), 1200);
      });
      // a little later the village may doze off again (unless the night is ending)
      api.after(3000, () => {
        if (finale || api.timeLeft < 6) return;
        crescendo = null;
        warm.style.opacity = 0;
        windows.forEach(w => { if (w.data.on) w.data.until = api.time + rand(1, 4); });
      });
    }

    // play-test bot: follow the street's star, catch Santa and his presents
    api.bot = () => {
      const at = s => ({ x: s.x, y: s.y, wait: 220 });
      if (street) return at(street.list[street.i]);
      if (sleigh.data.t >= 0 && !sleigh.data.tapped && sleigh.x > 30 && sleigh.x < W - 30) return at(sleigh);
      const g = gifts.find(q => q.tap && q.y < groundY - 60);
      if (g) return { x: g.x, y: g.y, wait: 150 };
      const c = comets.find(q => q.x > 20 && q.x < W - 20);
      if (c) return at(c);
      const w = windows.find(q => !q.data.on);
      return w ? at(w) : null;
    };

    // ---------------------------------------------------------------- Santa's sleigh
    const sleigh = api.sprite({
      html: `<div class="ce24-sl" style="--s:${S * 0.72}"><div class="ce24-sack">${di('🎁')}</div><div class="ce24-santa">${di('🎅')}</div><div class="ce24-body"></div><div class="ce24-curl"></div><div class="ce24-run"></div><div class="ce24-rein"></div><div class="ce24-deer" style="left:100px">${di('🦌')}</div><div class="ce24-deer" style="left:140px;animation-delay:-.2s">${di('🦌')}</div><div class="ce24-nose"></div></div>`,
      size: 110 * S * 0.72, r: 70 * S * 0.72, x: -200, y: H * 0.2, z: 9, tap: tapSleigh,
    });
    sleigh.data = { t: -1, dur: 6, y0: H * 0.2, finale: false };
    const gifts = [];
    const pile = [];

    function launchSleigh(finale = false) {
      const d = sleigh.data;
      d.t = 0; d.finale = finale;
      d.dur = finale ? 3.2 : 6.5 / (api.goalDone ? ch.speed : 1);
      d.y0 = finale ? moonY : rand(H * 0.12, H * 0.3);
      d.tapped = false;
      api.sfx.sleigh();
    }
    api.after(2200, () => launchSleigh());
    api.every(() => rand(7000, 9000) / (api.goalDone ? ch.speed : 1), () => { if (sleigh.data.t < 0 && api.timeLeft > 7) launchSleigh(); }, 9000);

    function tapSleigh(s) {
      if (s.data.t < 0) return;
      if (s.data.tapped) { api.sfx.tap(); api.sparkle(s.x, s.y, 5, ['#ffd84d', '#fff6c2']); return; }
      s.data.tapped = true; // one shower of presents per flight
      api.sfx.bonus();
      api.sfx.sleigh();
      ch.hit(5, s.x, s.y - 30, '#ffd84d');
      api.sparkle(s.x, s.y, 16, ['#ffd84d', '#fff6c2', '#ff6b7a']);
      s.scale = 1.25;
      // more presents at every level; after the present is open you can catch them
      const n = api.goalDone ? ch.pick([3, 4, 5, 6, 7]) : 3;
      for (let i = 0; i < n; i++) {
        const g = api.sprite({ emoji: pick(['🎁', '🎁', '🧸', '🎀']), size: (api.goalDone ? 44 : 34) * S, r: 34 * S, x: s.x + rand(-30, 30), y: s.y + 10, z: 7, tap: api.goalDone ? catchGift : null });
        g.data = { vx: (W / 2 + rand(-treeW * 0.35, treeW * 0.35) - s.x) / 1.1, vy: -120 - rand(0, 80), spin: rand(-5, 5) };
        gifts.push(g);
      }
    }

    function catchGift(g) {
      gifts.splice(gifts.indexOf(g), 1);
      g.tap = null;
      api.sfx.pop();
      ch.hit(2, g.x, g.y - 20);
      api.sparkle(g.x, g.y, 10, ['#ffd84d', '#ff6b7a', '#ffffff']);
      // it hops straight onto the pile under the tree
      if (pile.length < 18) {
        g.x = W / 2 + ((pile.length % 6) - 2.5) * 22 * S + rand(-4, 4);
        g.y = groundY - 12 - Math.floor(pile.length / 6) * 14;
        g.rot = rand(-0.2, 0.2);
        g.size = 34 * S;
        g.data = {};
        pile.push(g);
      } else g.remove();
    }

    // a cheer from a relative: a shooting star carrying their face
    const comets = [];
    const comet = m => {
      const size = 72 * S;
      const c = api.sprite({ html: '<div style="position:relative;width:100%;height:100%;display:grid;place-items:center;border-radius:50%;background:radial-gradient(circle,#fff6c2,#ffd84d 55%,transparent 72%);box-shadow:0 0 26px 8px rgba(255,216,77,.55)"></div>', size, x: -size, y: rand(H * 0.1, H * 0.3), z: 9, tap: catchComet });
      c.el.firstChild.append(avatar(m, size * 0.62));
      c.data = { t: 0, y0: c.y };
      comets.push(c);
      api.sfx.bell();
    };
    fam?.onCheer(comet);
    // a relative's turn: a shooting star carrying their face; catch it and their light joins the tree
    fam?.onTurn(comet);
    // a relative playing along: a window glints where they lit one
    fam?.onTap((m, x, y) => api.sparkle(x, y, 7, [m.color, '#ffe9a8', '#ffffff']));
    function catchComet(c) {
      comets.splice(comets.indexOf(c), 1);
      api.sfx.bonus();
      api.addPoints(3, c.x, c.y, '#ffd84d');
      api.goalStep();
      api.sparkle(c.x, c.y, 18, ['#ffd84d', '#ffffff', '#7ab8ff']);
      api.float(c.x, c.y - 40, '❤️');
      // their light goes onto the tree too
      const sp = api.sprite({ html: '<i class="ce24-spark" style="--c:#ffd84d"></i>', size: 14, x: c.x, y: c.y, z: 8 });
      sp.data = { t: 0, sx: c.x, sy: c.y, target: lightSpots[(lights + sparks.length) % lightSpots.length], color: '#ffd84d' };
      sparks.push(sp);
      c.remove();
    }

    // ---------------------------------------------------------------- the family gathers
    let celebrated = false;
    function celebrate() {
      celebrated = true;
      starInner.classList.add('lit');
      starInner.style.filter = 'drop-shadow(0 0 16px #ffd84d) drop-shadow(0 0 40px rgba(255, 216, 77, .6))';
      star.scale = 1.6;
      tree.style.filter = 'brightness(1.08) saturate(1.1)';
      api.sparkle(star.x, star.y, 28, ['#ffd84d', '#ffffff', '#fff6c2']);
      api.sfx.sleigh();
      // the season's family tree: every present the family opened becomes a bauble
      const colors = seasonBaubles(api.family?.real).slice(0, baubleSpots.length);
      colors.forEach((c, i) => api.after(250 + i * 110, () => {
        const sp = baubleSpots[i];
        tree.append(h('i', { class: 'ce24-bauble', style: { left: sp[0] * 100 + '%', top: sp[1] * 100 + '%', background: `radial-gradient(circle at 35% 30%, #fff 0 14%, ${c} 48%)` } }));
        if (i % 3 === 0) api.sfx.note(i / 3);
      }));
      // everyone gathers round the tree, waving
      const n = people.length;
      const ring = Math.min(W * 0.46, treeW * 0.75 + 40);
      people.forEach((p, i) => api.after(400 + i * 160, () => {
        const a = n === 1 ? Math.PI / 2 : Math.PI * (0.05 + 0.9 * i / (n - 1));
        const size = 44 * S;
        const f = api.sprite({ html: '', size, x: W / 2 - Math.cos(a) * ring, y: groundY - size * 0.35 - Math.sin(a) * 14, z: 6 });
        const av = avatar(p, size);
        av.classList.add('ce24-friend');
        av.style.animationDelay = -i * 0.3 + 's';
        f.el.append(av);
        f.scale = 0;
        f.data = { pop: 0 };
        friends.push(f);
        api.sfx.giggle();
      }));
    }
    const friends = [];

    // the last seconds: Christmas morning is near, every window wakes up
    let finale = false;
    function startFinale() {
      finale = true;
      clearStreet();
      warm.style.opacity = 1;
      windows.forEach((s, i) => api.after(i * 60, () => { if (!s.data.on) { setWindow(s, true); s.data.until = 999; } else s.data.until = 999; }));
      sleigh.data.t = -1;
      launchSleigh(true);
    }

    // ---------------------------------------------------------------- every frame
    api.every(140, () => {
      if (sleigh.data.t < 0) return;
      const d = h('i', { class: 'ce24-dust', style: { left: sleigh.x - 55 * S * 0.72 + 'px', top: sleigh.y + 22 * S * 0.72 + 'px' } });
      stage.append(d);
      setTimeout(() => d.remove(), 1250);
    });

    api.loop(dt => {
      // windows drift back to sleep
      for (const s of windows) {
        s.scale += (1 - s.scale) * Math.min(1, dt * 8);
        if (s.data.on && api.time > s.data.until) {
          setWindow(s, false);
          if (Math.random() < 0.4) {
            const z = h('div', { class: 'ce24-zz', style: { left: s.x + 'px', top: s.y + 'px' } }, '💤');
            stage.append(z);
            setTimeout(() => z.remove(), 1700);
          }
        }
      }
      // lights flying to the tree
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        const d = sp.data;
        d.t += dt / 0.7;
        const t = Math.min(1, d.t);
        const end = treePoint(d.target);
        const cx = (d.sx + end.x) / 2, cy = Math.min(d.sy, end.y) - 90;
        sp.x = (1 - t) * (1 - t) * d.sx + 2 * (1 - t) * t * cx + t * t * end.x;
        sp.y = (1 - t) * (1 - t) * d.sy + 2 * (1 - t) * t * cy + t * t * end.y;
        if (t >= 1) {
          sparks.splice(i, 1);
          sp.remove();
          const p = hangLight(d.color);
          api.sparkle(p.x, p.y, 4, [d.color, '#ffffff']);
          if (lights === 24 && !celebrated) celebrate();
        }
      }
      if (!celebrated && api.goalDone && !sparks.length) celebrate();
      star.scale += ((celebrated ? 1 + Math.sin(api.time * 3) * 0.06 : 1) - star.scale) * Math.min(1, dt * 4);

      for (let i = comets.length - 1; i >= 0; i--) {
        const c = comets[i];
        c.data.t += dt;
        c.x += W * 0.16 * dt;
        c.y = c.data.y0 + c.data.t * 12 + Math.sin(c.data.t * 3) * 8;
        c.rot = Math.sin(c.data.t * 2) * 0.2;
        if (c.x > W + c.size) { c.remove(); comets.splice(i, 1); }
      }

      // the sleigh's flight
      const sd = sleigh.data;
      if (sd.t >= 0) {
        sd.t += dt / sd.dur;
        const t = sd.t;
        sleigh.x = -120 + t * (W + 240);
        sleigh.y = sd.y0 + (sd.finale ? -Math.sin(t * Math.PI) * 30 : Math.sin(t * Math.PI * 2) * 22);
        sleigh.rot = sd.finale ? -0.15 : Math.cos(t * Math.PI * 2) * 0.12;
        sleigh.scale += (1 - sleigh.scale) * Math.min(1, dt * 6);
        if (t >= 1) { sd.t = -1; sleigh.x = -200; }
      }
      // presents tumbling down to the tree
      for (let i = gifts.length - 1; i >= 0; i--) {
        const g = gifts[i];
        g.data.vy += 520 * dt;
        g.x += g.data.vx * dt;
        g.y += g.data.vy * dt;
        g.rot += g.data.spin * dt;
        const floor = groundY - 12 - Math.floor(pile.length / 6) * 14;
        if (g.y >= floor) {
          gifts.splice(i, 1);
          g.tap = null;
          api.sfx.thud();
          if (pile.length < 18) {
            g.y = floor; g.rot = rand(-0.2, 0.2);
            g.x = W / 2 + ((pile.length % 6) - 2.5) * 22 * S + rand(-4, 4);
            g.y = groundY - 12 - Math.floor(pile.length / 6) * 14;
            g.data = {};
            pile.push(g);
          } else g.remove();
        }
      }
      for (const f of friends) { f.data.pop = Math.min(1, f.data.pop + dt * 3); f.scale = f.data.pop; }
      if (!finale && api.timeLeft < 3.6) startFinale();
      // streets after the present is open, the crescendo near the end
      if (api.goalDone && !finale) {
        if (api.timeLeft < 12) startCrescendo();
        if (!street && !crescendo) { streetWait -= dt; if (streetWait <= 0) startStreet(); }
        if (street) marks.forEach((m, k) => { if (k === street.i) m.y = street.list[k].y - street.list[k].size * 0.62 + Math.sin(api.time * 6) * 4; });
      }
    });
  },
};
