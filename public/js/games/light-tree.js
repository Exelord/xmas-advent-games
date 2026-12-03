// Day 3: Light the Tree: COPY THE TWINKLE. In a cosy room by the fire, bulbs
// on the tree twinkle a short tune, one bulb and one bell note at a time
// (higher on the tree = higher note). Tap the bulbs in the same order: each
// right bulb stays lit, and the whole tune copied lights the star on top for a
// big bonus; the next tune is one twinkle longer.
// Toddlers: no failure. Any dark bulb tapped still lights with its note and
// counts toward the goal. After a wrong bulb the tune plays again and the
// right next bulb wiggles as a hint. If nobody taps for a while, it replays.
// Rising challenge (after the present is open): longer tunes, faster
// playback, from level 3 no hint wiggle and a wrong bulb means starting the
// tune again, from level 4 some twinkles are two bulbs at once (tap both).
// Wordless "watch, then you": a strip above the tree shows eyes while the
// tune plays (one dot lights per twinkle), then a hand when it's your turn
// (each copied twinkle fills its dot). Before the present, a hand points at
// the next right bulb (straight away on the first tune, later after a short
// wait), the tune plays slower, and the star on top grows brighter with every
// bulb lit, so the goal is to light up the tree.
// Family: relatives' faces hang as ornaments; on their turn a relative holds
// their face up to the next right bulb (tap it for 3).
import { h, shuffle } from '../fx.js';
import * as sc from '../scenes.js';
import { artURL, artSVG, artFor } from '../art.js';
import { challenge } from '../challenge.js';

const BULB_COLORS = ['#ff4d4d', '#ffd23f', '#4dd2ff', '#7cff6b', '#ff7ae0', '#ffa94d'];
const ROWS = [[0.3, 2], [0.47, 3], [0.64, 4], [0.82, 5]];

export default {
  title: 'Light the Tree',
  icon: '🎄',
  stars: [14, 60, 200],
  goal: { n: 14, icon: '💡' },
  music: 'noel',
  setup(api) {
    sc.sky(api.stage, '#1a1024', '#3b1f24');
    sc.frostWindow(api.stage, '4%', '8%');
    sc.hearthGlow(api.stage);
    const ch = challenge(api, { per: 6 });
    const tree = h('div', { style: {
      position: 'absolute', pointerEvents: 'none',
      background: 'linear-gradient(180deg, #2fbf71, #157a46 70%, #0f5c34)',
      clipPath: 'polygon(50% 0, 62% 24%, 55% 24%, 74% 47%, 66% 47%, 87% 72%, 77% 72%, 100% 96%, 0 96%, 23% 72%, 13% 72%, 34% 47%, 26% 47%, 45% 24%, 38% 24%)',
      filter: 'drop-shadow(0 8px 10px rgba(0,0,0,.4))',
    } });
    const trunk = h('div', { style: { position: 'absolute', background: '#7a4a24', borderRadius: '6px', pointerEvents: 'none' } });
    api.stage.append(trunk, tree);
    const star = api.sprite({ emoji: '⭐', size: 70, z: 3 });
    star.opacity = 0.55;

    const bulbs = [];
    let ci = 0;
    for (const [v, n] of ROWS) {
      for (let i = 0; i < n; i++) {
        const u = n === 1 ? 0 : (i / (n - 1) - 0.5) * v * 0.78;
        const color = BULB_COLORS[ci++ % BULB_COLORS.length];
        const b = api.sprite({ html: `<div class="bulb"><img class="bulb-face" src="${artURL('faceSleepy')}" alt="" draggable="false"></div>`, size: 54, z: 4, tap: tapBulb });
        b.data = { u, v, color, lit: false, flash: false, idx: bulbs.length };
        bulbs.push(b);
      }
    }
    // higher on the tree = higher bell note
    bulbs.forEach((b, i) => { b.data.note = 9 - Math.round(i * 9 / (bulbs.length - 1)); });

    function geom() {
      // wide, short screens: a fuller, wider tree, and the strip sits in the corner
      const wide = api.W > api.H * 1.2;
      const th = api.H * (wide ? 0.86 : 0.78);
      const tw = Math.min(api.W * 0.94, th * (wide ? 1.25 : 0.82));
      return { th, tw, left: (api.W - tw) / 2, top: api.H * (wide ? 0.1 : 0.17), wide };
    }
    function layout() {
      const g = geom();
      Object.assign(tree.style, { left: g.left + 'px', top: g.top + 'px', width: g.tw + 'px', height: g.th + 'px' });
      Object.assign(trunk.style, { left: api.W / 2 - g.tw * 0.07 + 'px', top: g.top + g.th * 0.9 + 'px', width: g.tw * 0.14 + 'px', height: g.th * 0.1 + 'px' });
      star.x = api.W / 2; star.y = g.top + 4;
      const size = Math.max(g.wide ? 38 : 46, Math.min(64, g.tw * 0.12));
      for (const b of bulbs) {
        b.x = api.W / 2 + b.data.u * g.tw;
        b.y = g.top + b.data.v * g.th;
        b.size = size; b.r = size / 2;
        b.el.style.width = b.el.style.height = size + 'px';
      }
    }
    // the "watch, then you" strip
    const stripIcon = h('span', { class: 'tune-icon' });
    const stripDots = h('span', { class: 'tune-dots' });
    const strip = h('div', { class: 'tune-strip' }, stripIcon, stripDots);
    api.stage.append(strip);
    let stripMode = '';
    function stripShow(mode) {
      if (mode !== stripMode) {
        stripMode = mode;
        stripIcon.innerHTML = artSVG(mode === 'watch' ? 'eyes' : artFor('👆'), 34);
        strip.classList.toggle('your-turn', mode === 'turn');
        strip.animate([{ transform: 'translateX(-50%) scale(1)' }, { transform: 'translateX(-50%) scale(1.12)' }, { transform: 'translateX(-50%) scale(1)' }], { duration: 360 });
      }
      stripDots.replaceChildren(...seq.map(() => h('i')));
    }
    function dot(i, color) {
      const d = stripDots.children[i];
      if (!d) return;
      d.style.background = color; d.style.boxShadow = `0 0 8px ${color}`;
      d.classList.add('on');
    }
    // above the star; on wide, short screens it moves to the top right corner
    function layoutStrip() {
      const g = geom(), starTop = g.top - 32;
      const wide = g.wide && starTop < 62;
      strip.style.top = (wide ? 10 : Math.max(8, starTop - 54)) + 'px';
      strip.style.left = (wide ? api.W - 100 : api.W / 2) + 'px';
    }

    layout();
    layoutStrip();
    addEventListener('resize', layout);
    addEventListener('resize', layoutStrip);
    api.onEnd(() => removeEventListener('resize', layoutStrip));
    api.onEnd(() => removeEventListener('resize', layout));

    function paint(b) {
      const on = b.data.lit || b.data.flash;
      const d = b.el.firstChild;
      d.style.background = on ? `radial-gradient(circle at 35% 30%, #fff 0 10%, ${b.data.color} 45%)` : 'radial-gradient(circle at 35% 30%, #888 0 8%, #3b3b4a 60%)';
      d.style.boxShadow = on ? `0 0 18px 6px ${b.data.color}` : 'inset 0 -4px 6px rgba(0,0,0,.4)';
      const f = d.querySelector('.bulb-face'), want = on ? 'faceHappy' : 'faceSleepy';
      if (f && f.dataset.k !== want) { f.dataset.k = want; f.src = artURL(want); f.style.opacity = on ? 1 : 0.55; }
    }
    bulbs.forEach(paint);

    // a bulb twinkles for a moment with its note
    function twinkle(b, ms = 380) {
      b.data.flash = true;
      paint(b);
      b.scale = 1.3;
      api.sfx.note(b.data.note);
      api.after(ms, () => { b.data.flash = false; paint(b); });
    }
    function wiggle(b) {
      b.el.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-14deg)' }, { transform: 'rotate(14deg)' }, { transform: 'rotate(0)' }], { duration: 420, iterations: 3 });
      api.sparkle(b.x, b.y, 5, ['#fff', b.data.color]);
    }

    // ---- the tune ----
    let seq = [];          // steps; each step is a list of bulbs (one, or two at once)
    let stepIdx = 0;       // which step the player is copying
    let left = [];         // bulbs of the current step still to tap
    let phase = 'idle';    // 'show' | 'input' | 'wait' | 'win'
    let idleFor = 0;
    let firstHint = true;
    let pendingGift = null;
    const hints = () => ch.level < 3;
    // before the present the tune plays slowly, so little ones can follow it
    const gap = () => (api.goalDone ? ch.pick([640, 540, 460, 400, 350]) : 820);
    let tunesShown = 0;
    // before the present: a hand points at the next right bulb (straight away
    // on the first tune, later only after a little wait)
    let handWait = 0;
    function pointNext() {
      if (api.goalDone || phase !== 'input' || !left[0]) return;
      api.hint(left[0]);
    }

    function addStep() {
      const used = new Set(seq.flat());
      const free = shuffle(bulbs.filter(b => !used.has(b)));
      if (!free.length) return;
      const two = free.length > 1 && Math.random() < ch.pick([0, 0, 0, 0.35, 0.5]);
      seq.push(two ? [free[0], free[1]] : [free[0]]);
    }
    function newTune() {
      seq = [];
      const n = api.goalDone ? ch.pick([3, 3, 4, 4, 5]) : 2;
      for (let i = 0; i < n; i++) addStep();
    }
    function clearLit() {
      for (const b of bulbs) {
        if (!b.data.lit && !b.data.gift) continue;
        b.data.lit = b.data.gift = false;
        b.el.classList.remove('pulse');
        b.el.querySelector(':scope > .worn-face')?.remove();
        paint(b);
      }
    }

    function play(restart) {
      phase = 'show';
      if (restart) { stepIdx = 0; clearLit(); }
      const g = gap();
      api.hideHint();
      stripShow('watch');
      seq.forEach((step, i) => api.after(500 + i * g, () => { dot(i, step[0].data.color); step.forEach(b => twinkle(b, g * 0.65)); }));
      api.after(500 + seq.length * g, startInput);
    }
    function startInput() {
      phase = 'input';
      idleFor = 0;
      left = seq[stepIdx].filter(b => !b.data.lit);
      stripShow('turn');
      for (let i = 0; i < stepIdx; i++) dot(i, seq[i][0].data.color);
      tunesShown++;
      handWait = 0;
      if (firstHint || tunesShown <= 2) { firstHint = false; pointNext(); }
      if (pendingGift) { giftBulb(pendingGift); pendingGift = null; }
    }

    function tapBulb(b) {
      idleFor = 0;
      if (b.data.lit) { api.sparkle(b.x, b.y, 5); api.sfx.tap(); return; }
      if (phase === 'input' && left.includes(b)) return rightBulb(b);
      // any other dark bulb still lights up with its note, and counts toward the goal
      twinkle(b);
      if (!api.goalDone) api.addPoints(1, b.x, b.y);
      api.goalStep();
      if (phase !== 'input') return;
      ch.miss();
      api.sfx.soft();
      phase = 'wait';
      strip.animate([{ transform: 'translateX(-50%)' }, { transform: 'translateX(calc(-50% - 8px))' }, { transform: 'translateX(calc(-50% + 8px))' }, { transform: 'translateX(-50%)' }], { duration: 300 });
      const restart = !hints();
      api.after(700, () => {
        play(restart);
        if (hints()) api.after(500 + seq.length * gap() + 50, () => { const nb = left[0]; if (nb && phase === 'input') wiggle(nb); });
      });
    }

    function rightBulb(b) {
      left.splice(left.indexOf(b), 1);
      b.data.lit = true;
      paint(b);
      b.scale = 1.35;
      api.sfx.note(b.data.note);
      if (b.data.gift) {
        // a bulb a relative was holding for you: their face glows in it
        b.data.gift = false;
        b.el.classList.remove('pulse');
        api.sfx.bonus();
        ch.hit(3, b.x, b.y, '#ffd84d');
      } else ch.hit(1, b.x, b.y);
      api.goalStep();
      handWait = 0;
      if (left.length) { if (tunesShown <= 2) pointNext(); return; }
      dot(stepIdx, b.data.color);
      stepIdx++;
      if (stepIdx < seq.length) { left = seq[stepIdx].filter(q => !q.data.lit); if (tunesShown <= 2) pointNext(); return; }
      winTune();
    }

    function winTune() {
      phase = 'win';
      api.hideHint();
      for (const d of stripDots.children) { d.style.background = '#ffd84d'; d.style.boxShadow = '0 0 10px #ffd84d'; }
      strip.classList.add('won');
      api.after(1600, () => strip.classList.remove('won'));
      // the whole tune copied: the star lights up and the tune rings out
      const count = seq.flat().length;
      api.after(250, () => {
        api.sfx.bonus();
        star.opacity = 1;
        star.scale = 1.6;
        star.el.style.filter = 'drop-shadow(0 0 20px #ffd84d)';
        ch.hit(2 + count, star.x, star.y + 40, '#ffd84d');
        for (const q of seq.flat()) api.sparkle(q.x, q.y, 6);
      });
      seq.flat().forEach((q, i) => api.after(500 + i * 110, () => { api.sfx.note(q.data.note); q.scale = 1.25; }));
      api.after(1700, () => {
        star.el.style.filter = '';
        clearLit();
        const cap = api.goalDone ? ch.pick([5, 6, 7, 8, 9]) : 4;
        if (seq.length >= cap) newTune(); else addStep();
        play(true);
      });
    }

    newTune();
    api.after(300, () => play(true));

    // the whole family decorates: relatives' faces hang on the tree as little ornaments
    const faceSpots = [[0.38, 0.4], [0.62, 0.55], [0.32, 0.72], [0.7, 0.78], [0.5, 0.3]];
    const ornaments = faceSpots.map(([u, v]) => {
      const o = api.sprite({ size: 40, z: 3 });
      o.data = { u, v };
      if (!api.family?.wear(o, undefined, { size: 38 })) o.remove();
      o.opacity = 0.9;
      return o;
    }).filter(o => o.alive);
    function placeOrnaments() {
      const g = geom();
      for (const o of ornaments) { o.x = g.left + o.data.u * g.tw; o.y = g.top + o.data.v * g.th; }
    }
    placeOrnaments();
    addEventListener('resize', placeOrnaments);
    api.onEnd(() => removeEventListener('resize', placeOrnaments));

    // a relative's turn: they hold their face up to the next right bulb; tap it for 3 points
    function giftBulb(m) {
      if (phase !== 'input' || !left.length) { pendingGift = m; return; }
      const b = left[0];
      b.data.gift = true;
      api.family.wear(b, m, { size: b.size * 0.8 });
      b.el.classList.add('pulse');
      b.scale = 1.4;
    }
    api.family?.onTurn(giftBulb);
    api.family?.onCheer(m => {
      giftBulb(m);
      star.el.style.filter = 'drop-shadow(0 0 20px #ffd84d)';
      api.after(900, () => { if (phase !== 'win') star.el.style.filter = ''; });
    });
    // a relative playing along: the bulb nearest their tap twinkles in their colour
    api.family?.onTap((m, x, y) => {
      let best = null, bd = 1e9;
      for (const b of bulbs) { const d = Math.hypot(b.x - x, b.y - y); if (d < bd) { bd = d; best = b; } }
      if (best) { api.sparkle(best.x, best.y, 6, [m.color, '#fff']); best.scale = 1.2; }
    });

    // taps between the bulbs: a soft sparkle
    api.onMiss((x, y) => { api.ripple(x, y); api.sfx.tap(); });

    // for the play-test bot: a good player copies the tune once it has played
    api.bot = () => (phase === 'input' && left.length ? { x: left[0].x, y: left[0].y, wait: 260 } : null);

    api.loop(dt => {
      for (const b of bulbs) b.scale += (1 - b.scale) * Math.min(1, dt * 10);
      star.scale += (1 - star.scale) * Math.min(1, dt * 4);
      star.rot = Math.sin(api.time * 2) * 0.12;
      // the star on top grows brighter with every bulb lit toward the present
      if (phase !== 'win') star.opacity = api.goalDone ? 1 : 0.35 + 0.65 * (api.goalCount / 14);
      // before the present, a hand comes to help after a little wait
      if (phase === 'input' && !api.goalDone) { handWait += dt; if (handWait > 1.6) { handWait = -99; pointNext(); } }
      // nobody tapping for a while: the tune plays again (and the next bulb wiggles while hints are on)
      if (phase === 'input') {
        idleFor += dt;
        if (idleFor > 4.5) {
          idleFor = 0;
          play(false);
          if (hints()) api.after(500 + seq.length * gap() + 50, () => { if (phase === 'input' && left[0]) wiggle(left[0]); });
        }
      }
    });
  },
};
