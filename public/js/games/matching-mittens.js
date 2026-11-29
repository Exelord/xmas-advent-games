// Day 17: Matching Mittens. Knitted mittens hang back-to-front on washing
// lines in a snowy garden at dusk. Tap one to turn it round; find its twin and
// the pair hugs and flies into the basket by the cottage door. The skill is
// MEMORY. Boards grow from 2 to 4 pairs. Nothing is ever lost: a wrong pair
// just turns back, and before the present opens the twin starts to wiggle
// after a miss or two so little ones always get there.
// Rising challenge after the goal: no more wiggle hints; boards grow to 4, 5,
// 6, 7 and 8 pairs (more washing lines); the opening peek gets shorter every
// star and is gone at 5 stars. Matches in a row build the combo (a wrong pair
// ends it), and a board cleared without a single miss earns a big bonus.
import { h, rand, shuffle } from '../fx.js';
import * as sc from '../scenes.js';
import { artFor, artURL } from '../art.js';
import { challenge } from '../challenge.js';

// Each pair has its own wool colour and knitted picture, so toddlers can match
// by colour and grown-ups by both.
const WOOL = [
  { c: '#d8343f', d: '#a51f2a', m: '❤️' },
  { c: '#2f9e5b', d: '#1d7040', m: '🎄' },
  { c: '#3a78d6', d: '#2654a0', m: '❄️' },
  { c: '#8a4fd0', d: '#6333a0', m: '⭐' },
  { c: '#e8892b', d: '#b8641a', m: '🔔' },
  { c: '#e65a9c', d: '#b33a74', m: '🍬' },
  { c: '#18a39d', d: '#0f7570', m: '☃️' },
  { c: '#d9b12a', d: '#a8851a', m: '🦌' },
];
const BOARDS = [2, 2, 3, 4]; // pairs per board, then 4 forever

function mittenSVG(fill, dark, motif) {
  // A knitted mitten drawn with CSS: body, thumb, ribbed cuff and a knitted
  // zigzag band. `motif` is the picture on the back of the hand (or none).
  const knit = `repeating-linear-gradient(0deg, transparent 0 6px, rgba(255,255,255,.08) 6px 7px), repeating-linear-gradient(90deg, transparent 0 6px, rgba(0,0,0,.06) 6px 7px), radial-gradient(circle at 35% 30%, ${fill}, ${dark})`;
  return `
    <div style="position:absolute;left:58%;top:30%;width:26%;height:30%;border-radius:50% 50% 45% 45%;transform:rotate(32deg);background:${knit};box-shadow:inset -3px -3px 0 rgba(0,0,0,.15)"></div>
    <div style="position:absolute;left:16%;top:6%;width:56%;height:68%;border-radius:48% 48% 22% 22% / 40% 40% 18% 18%;background:${knit};box-shadow:inset -5px -6px 0 rgba(0,0,0,.14), inset 4px 4px 0 rgba(255,255,255,.12)"></div>
    <div style="position:absolute;left:16%;top:47%;width:56%;height:9%;background:repeating-linear-gradient(135deg, rgba(255,255,255,.85) 0 4px, transparent 4px 8px);opacity:.75"></div>
    <div style="position:absolute;left:12%;top:70%;width:64%;height:24%;border-radius:10px;background:repeating-linear-gradient(90deg, #fffdf8 0 5px, #e3e9f2 5px 8px);box-shadow:inset 0 -4px 0 rgba(0,0,0,.08), 0 3px 6px rgba(0,0,0,.25)"></div>
    ${motif ? `<div class="mm-motif" style="position:absolute;left:16%;top:12%;width:56%;height:34%;display:grid;place-items:center;font-size:.32em">${artFor(motif) ? `<img src="${artURL(artFor(motif))}" alt="" draggable="false" style="height:100%;aspect-ratio:1">` : motif}</div>` : ''}`;
}

const BACK = mittenSVG('#efe6d6', '#cbbfa8', `<img src="${artURL('snowflake')}" alt="" draggable="false" style="height:90%;aspect-ratio:1;opacity:.5">`);

export default {
  title: 'Matching Mittens',
  icon: '🧤',
  goal: { n: 6, icon: '🧤' },
  stars: [15, 40, 80],
  music: 'ships',
  setup(api) {
    // Dusky garden: violet sky, moon, the village and a snowy lawn.
    const chg = challenge(api, { per: 4 });
    sc.sky(api.stage, '#1a1440', '#5a4a8a');
    sc.stars(api.stage, 36, 40);
    sc.moon(api.stage, '8%', '6%', 56);
    sc.aurora(api.stage);
    sc.village(api.stage, '16%');
    sc.snowGround(api.stage, '22%');
    const snowLayer = h('div', { style: { position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 8, overflow: 'hidden' } });
    for (let i = 0; i < 28; i++) {
      const s = rand(3, 7);
      snowLayer.append(h('i', { style: {
        position: 'absolute', left: rand(0, 100) + '%', top: rand(-10, 90) + '%', width: s + 'px', height: s + 'px',
        borderRadius: '50%', background: '#fff', opacity: rand(0.5, 0.9),
        animation: `snowfall ${rand(4, 9)}s linear ${-rand(0, 9)}s infinite`,
      } }));
    }
    api.stage.append(snowLayer);

    // The basket the matched pairs fly into, with a warm lantern beside it.
    const basket = api.sprite({ emoji: '🧺', size: 84, z: 4 });
    const lantern = api.sprite({ emoji: '🏮', size: 46, z: 3 });
    lantern.el.style.filter = 'drop-shadow(0 0 14px rgba(255,170,60,.9))';
    const pile = h('div', { style: { position: 'absolute', pointerEvents: 'none', zIndex: 5, width: '84px', height: '40px', display: 'flex', flexWrap: 'wrap-reverse', justifyContent: 'center', fontSize: '22px' } });
    pile.classList.add('emoji');
    api.stage.append(pile);

    const lines = []; // washing line elements, rebuilt per layout
    let cards = [];
    let open = [];
    let board = 0;
    let misses = 0;
    let busy = false;
    let backTimer = null;
    const tweens = [];

    function tween(dur, fn, done) { tweens.push({ t: 0, dur, fn, done }); }

    function sizeSprite(s, size) {
      s.size = size; s.r = size * 0.48;
      s.el.style.width = s.el.style.height = s.el.style.fontSize = size + 'px';
    }

    function grid(n) {
      // choose rows/cols that give the biggest mittens
      const top = api.H * 0.1, bottom = api.H * 0.7;
      let best = null;
      for (let rows = 1; rows <= (n > 8 ? 4 : 3); rows++) {
        const cols = Math.ceil(n / rows);
        const size = Math.min((api.W * 0.94) / cols - 10, (bottom - top) / rows - 26, 150);
        if (!best || size > best.size) best = { rows, cols, size };
      }
      const rowH = (bottom - top) / best.rows;
      return { ...best, top, rowH };
    }

    function layout() {
      sizeSprite(basket, Math.min(96, api.W * 0.2));
      basket.x = api.W * 0.16; basket.y = api.H - basket.size * 0.6 - 6;
      lantern.x = basket.x + basket.size * 0.75; lantern.y = basket.y - basket.size * 0.35;
      Object.assign(pile.style, { left: basket.x - 42 + 'px', top: basket.y - basket.size * 0.55 + 'px' });
      if (!cards.length) return;
      const g = grid(cards.length);
      lines.forEach(l => l.remove());
      lines.length = 0;
      for (let r = 0; r < g.rows; r++) {
        const y = g.top + r * g.rowH + 10;
        const line = h('div', { style: {
          position: 'absolute', left: '-2%', right: '-2%', top: y - 26 + 'px', height: '30px', pointerEvents: 'none', zIndex: 1,
          borderBottom: '3px solid rgba(240, 230, 210, .85)', borderRadius: '0 0 50% 50% / 0 0 100% 100%',
          filter: 'drop-shadow(0 2px 2px rgba(0,0,0,.3))',
        } });
        api.stage.append(line);
        lines.push(line);
      }
      cards.forEach((c, i) => {
        const r = Math.floor(i / g.cols);
        const inRow = Math.min(g.cols, cards.length - r * g.cols);
        const col = i % g.cols;
        const step = Math.min(api.W * 0.94 / inRow, g.size + 26);
        sizeSprite(c, g.size);
        c.data.hx = api.W / 2 + (col - (inRow - 1) / 2) * step;
        c.data.hy = g.top + r * g.rowH + 10 + g.size * 0.52;
        if (!c.data.flying) { c.x = c.data.hx; }
      });
    }

    function makeCard(wool, idx) {
      const html = `
        <div style="position:absolute;left:50%;top:-2px;width:12%;height:16%;margin-left:-6%;background:linear-gradient(90deg,#c58a4a,#9a6430);border-radius:3px;box-shadow:0 2px 2px rgba(0,0,0,.3);z-index:2"></div>
        <div class="mm-flip" style="position:absolute;inset:0;transition:transform .32s ease;transform-style:preserve-3d">
          <div style="position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden">${BACK}</div>
          <div style="position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;transform:rotateY(180deg)">${mittenSVG(wool.c, wool.d, wool.m)}</div>
        </div>`;
      const s = api.sprite({ html, size: 100, z: 3, tap: flip });
      s.el.style.perspective = '600px';
      s.el.style.filter = 'drop-shadow(0 6px 4px rgba(0,0,0,.3))';
      s.data = { wool, up: false, done: false, idx, phase: rand(0, 6), wiggle: 0 };
      s.flipEl = s.el.querySelector('.mm-flip');
      return s;
    }

    function turn(c, up) {
      c.data.up = up;
      if (up) c.data.seen = true;
      c.flipEl.style.transform = up ? 'rotateY(180deg)' : 'rotateY(0deg)';
    }

    function newBoard() {
      const pairs = api.goalDone ? chg.pick([4, 5, 6, 7, 8]) : BOARDS[Math.min(board, BOARDS.length - 1)];
      board++;
      misses = 0;
      open = [];
      const wools = shuffle(WOOL).slice(0, pairs);
      const deck = shuffle([...wools, ...wools]);
      cards = deck.map((w, i) => makeCard(w, i));
      layout();
      // one pair on every board is knitted with a relative's face
      const fam = api.family?.members || [];
      if (fam.length) {
        const m = fam[(board - 1) % fam.length];
        cards.filter(c => c.data.wool === wools[0]).forEach(c => {
          const spot = [...c.el.querySelectorAll('.mm-motif')].pop();
          const face = api.family.avatar(m, Math.round(c.size * 0.34));
          spot.replaceChildren(face);
          spot.style.fontSize = '';
          c.data.member = m;
        });
      }
      // mittens drop in onto the line one after another
      busy = true;
      // the first board is already hanging when the round starts
      const first = board === 1;
      if (first) cards.forEach(c => { c.y = c.data.hy; });
      else cards.forEach((c, i) => {
        c.data.flying = true;
        c.y = -c.size;
        c.opacity = 0;
        api.after(i * 70, () => {
          api.sfx.note(i);
          tween(0.45, p => {
            c.opacity = Math.min(1, p * 2);
            const e = 1 - (1 - p) ** 3;
            c.y = -c.size + (c.data.hy + c.size) * e + Math.sin(p * Math.PI) * 10;
          }, () => { c.data.flying = false; c.y = c.data.hy; });
        });
      });
      // a quick peek: all mittens turn round in a wave and back again
      const inDone = first ? 300 : cards.length * 70 + 500;
      const peek = api.goalDone ? chg.pick([900, 700, 500, 350, 0]) : board <= 2 ? 1200 : 900;
      if (peek) api.after(inDone, () => cards.forEach((c, i) => api.after(i * 40, () => turn(c, true))));
      api.after(inDone + peek, () => {
        cards.forEach((c, i) => api.after(i * 40, () => turn(c, false)));
        api.after(cards.length * 40 + 250, () => {
          busy = false;
          if (board === 1) api.hint(cards[0]);
        });
      });
    }

    function closeOpen() {
      clearTimeout(backTimer);
      backTimer = null;
      open.forEach(c => turn(c, false));
      open = [];
      cards.forEach(c => { c.data.wiggle = 0; });
    }

    function flip(c) {
      if (busy || c.data.done || c.data.flying) return;
      if (c.data.up) { api.sfx.tap(); c.data.wiggle = 0.4; return; }
      if (open.length >= 2) closeOpen(); // a wrong pair is still showing: tap moves on at once
      turn(c, true);
      api.sfx.chime();
      api.sparkle(c.x, c.y, 6, ['#ffffff', c.data.wool.c]);
      open.push(c);
      if (open.length === 1) {
        // after a few tries on this board, the twin wiggles to help
        if (!api.goalDone && misses >= (cards.length <= 6 ? 1 : 2)) {
          const twin = cards.find(o => o !== c && !o.data.done && o.data.wool === c.data.wool);
          if (twin) { twin.data.wiggle = 99; twin.data.helped = true; c.data.helped = true; }
        }
        return;
      }
      const [a, b] = open;
      if (a.data.wool === b.data.wool) match(a, b);
      else {
        misses++;
        chg.miss();
        api.sfx.soft();
        a.data.wiggle = b.data.wiggle = 0.5;
        // the wrong pair turns back on its own (or as soon as the next mitten is tapped)
        const pair = open;
        api.after(900, () => { if (open === pair) closeOpen(); });
      }
    }

    function match(a, b) {
      open = [];
      a.data.done = b.data.done = true;
      a.data.wiggle = b.data.wiggle = 0;
      const helped = a.data.helped || b.data.helped;
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 - 20;
      api.sfx.bonus();
      if (helped) api.addPoints(2, mx, my); else chg.hit(3, mx, my, '#ffd84d');
      if (a.data.member) api.float(mx, my - 70, '🤗');
      api.goalStep();
      // the two mittens fly together, hug with a little heart, then hop into the basket
      [a, b].forEach((c, k) => {
        c.data.flying = true;
        const sx = c.x, sy = c.y;
        const tx = mx + (k ? 22 : -22);
        tween(0.4, p => {
          const e = p * p * (3 - 2 * p);
          c.x = sx + (tx - sx) * e;
          c.y = sy + (my - sy) * e - Math.sin(p * Math.PI) * 30;
          c.rot = (k ? -1 : 1) * 0.3 * e;
          c.scale = 1 + 0.15 * Math.sin(p * Math.PI);
        }, () => {
          if (k === 0) { api.float(mx, my - 40, '💞'); api.sparkle(mx, my, 14, ['#ffffff', a.data.wool.c, '#ffd84d']); api.sfx.giggle(); }
          const fx = c.x, fy = c.y;
          api.after(250, () => tween(0.55, p => {
            const e = p * p;
            c.x = fx + (basket.x - fx) * e;
            c.y = fy + (basket.y - 20 - fy) * e - Math.sin(p * Math.PI) * 90;
            c.scale = 1 - 0.7 * e;
            c.rot += 0.12;
          }, () => {
            c.remove();
            if (k === 0) {
              api.sfx.pop();
              basket.scale = 1.25;
              api.sparkle(basket.x, basket.y - 20, 8);
              const tiny = h('img', { src: artURL('mitten'), alt: '', draggable: 'false', style: { width: '26px', height: '26px' } });
              pile.append(tiny);
              if (pile.children.length > 8) pile.firstChild.remove();
            }
          }));
        });
      });
      if (cards.every(c => c.data.done)) {
        busy = true;
        const perfect = misses === 0 && api.goalDone;
        api.after(1000, () => {
          if (perfect) {
            // a board without a single miss: a big bonus and a ring of stars
            api.addPoints(cards.length * 2 * chg.level, api.W / 2, api.H * 0.35, '#ffd84d');
            api.float(api.W / 2, api.H * 0.35 - 50, '🧤✨', '#ffd84d');
            api.sfx.bell();
          } else api.addPoints(5, api.W / 2, api.H * 0.35, '#ffd84d');
          api.sfx.win();
          api.sparkle(api.W / 2, api.H * 0.35, 20);
          cards = [];
          api.after(300, newBoard);
        });
      }
    }

    layout();
    addEventListener('resize', layout);
    api.onEnd(() => { removeEventListener('resize', layout); clearTimeout(backTimer); });

    api.onMiss((x, y) => {
      api.ripple(x, y); api.sparkle(x, y, 4, ['#ffffff', '#dfe8ff']);
      // before the present opens, a tap beside the mittens turns the nearest one (little fingers miss a lot)
      if (!api.goalDone && !busy) {
        let best = null, bd = Infinity;
        for (const c of cards) {
          if (c.data.done || c.data.flying || c.data.up) continue;
          const d = Math.hypot(c.x - x, c.y - y);
          if (d < bd) { bd = d; best = c; }
        }
        if (best) { flip(best); return; }
      }
      api.sfx.tap();
    });

    // A cheer from a relative sends a golden mitten with their face drifting
    // across the sky. Tap it and it finds a pair for you (+3 and a goal step).
    const helpers = [];
    const goldenMitten = m => {
      const fromLeft = Math.random() < 0.5;
      const g = api.sprite({ html: mittenSVG('#ffd84d', '#e0a520', ''), size: 92, x: fromLeft ? -50 : api.W + 50, y: api.H * rand(0.12, 0.5), z: 7, tap: useHelper });
      g.el.style.filter = 'drop-shadow(0 0 16px rgba(255, 215, 90, .95))';
      const face = api.family.avatar(m, 34);
      Object.assign(face.style, { position: 'absolute', left: '22px', top: '14px' });
      g.el.append(face);
      g.data = { vx: (fromLeft ? 1 : -1) * rand(55, 75), by: g.y, ph: rand(0, 6) };
      helpers.push(g);
      api.sfx.bell();
    };
    api.family?.onCheer(goldenMitten);
    // a relative's turn: they send a golden mitten with their face that finds a pair for you
    api.family?.onTurn(goldenMitten);
    // a relative playing along: the card nearest their tap gives a little wiggle and sparkle
    api.family?.onTap((m, x, y) => api.sparkle(x, y, 7, [m.color, '#ffffff', '#ffd84d']));
    function useHelper(g) {
      helpers.splice(helpers.indexOf(g), 1);
      api.sparkle(g.x, g.y, 16, ['#ffd84d', '#ffffff']);
      api.sfx.giggle();
      const pairOk = !busy && cards.some(c => !c.data.done && !c.data.flying);
      const target = pairOk && cards.find(c => !c.data.done && !c.data.flying);
      const twin = target && cards.find(c => c !== target && !c.data.done && !c.data.flying && c.data.wool === target.data.wool);
      g.remove();
      if (target && twin) {
        closeOpen();
        turn(target, true); turn(twin, true);
        target.data.helped = twin.data.helped = false; // a gift from family counts as a perfect pair
        open = [target, twin];
        busy = true;
        api.after(350, () => { busy = false; match(target, twin); });
      } else {
        api.addPoints(3, g.x, g.y, '#ffd84d');
        api.goalStep();
      }
    }

    // the skilled bot (tests): plays like a sharp grown-up who remembers every mitten seen
    api.bot = () => {
      if (busy) return null;
      const live = cards.filter(c => !c.data.done && !c.data.flying);
      if (!live.length) return null;
      const openOne = open.length === 1 ? open[0] : null;
      const at = c => ({ x: c.x, y: c.y, wait: 260 });
      if (openOne) {
        const twin = live.find(c => c !== openOne && c.data.seen && c.data.wool === openOne.data.wool);
        if (twin) return at(twin);
        const fresh = live.find(c => !c.data.seen && c !== openOne);
        return at(fresh || live.find(c => c !== openOne));
      }
      for (const a of live) {
        if (!a.data.seen) continue;
        if (live.some(b => b !== a && b.data.seen && b.data.wool === a.data.wool)) return at(a);
      }
      return at(live.find(c => !c.data.seen) || live[0]);
    };

    // Build the first board right away so it's on the line before the countdown.
    newBoard();

    api.loop(dt => {
      const t = api.time;
      for (let i = tweens.length - 1; i >= 0; i--) {
        const tw = tweens[i];
        tw.t += dt;
        const p = Math.min(1, tw.t / tw.dur);
        tw.fn(p);
        if (p >= 1) { tweens.splice(i, 1); tw.done?.(); }
      }
      basket.scale += (1 - basket.scale) * Math.min(1, dt * 8);
      for (let i = helpers.length - 1; i >= 0; i--) {
        const g = helpers[i];
        g.x += g.data.vx * dt;
        g.y = g.data.by + Math.sin(t * 2 + g.data.ph) * 18;
        g.rot = Math.sin(t * 3 + g.data.ph) * 0.2;
        if (g.x < -80 || g.x > api.W + 80) { helpers.splice(i, 1); g.remove(); }
      }
      for (const c of cards) {
        if (c.data.flying || c.data.done) continue;
        // mittens sway gently in the breeze; a helper twin wiggles
        let rot = Math.sin(t * 1.6 + c.data.phase) * 0.05;
        if (c.data.wiggle > 0) { rot += Math.sin(t * 22) * 0.16; c.data.wiggle -= dt; c.el.style.filter = 'drop-shadow(0 0 12px rgba(255, 215, 90, .95))'; }
        else if (c.el.style.filter.includes('215')) c.el.style.filter = 'drop-shadow(0 6px 4px rgba(0,0,0,.3))';
        c.rot = rot;
        c.x = c.data.hx;
        c.y = c.data.hy + Math.sin(t * 1.6 + c.data.phase) * 2;
      }
    });
  },
};
