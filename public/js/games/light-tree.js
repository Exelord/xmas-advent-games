// Day 3: Light the Tree: LIGHT THE WHOLE TREE, PART BY PART. In a cosy room
// by the fire, dark bulbs twinkle a short tune, one bulb and one bell note at
// a time (higher on the tree = higher note): short parts of 2, 2, 3, 3 and 4
// new bulbs (all 14). Tap each part back in its order: a right bulb
// lights up and STAYS lit, and lit bulbs never play again. When every bulb
// glows, the star on top lights up (that's the present).
// Toddlers: a wrong bulb only blinks; the right bulb wiggles and a hand points
// at it (always on the first parts, later after a short wait), and before the
// present a second wrong tap in a row (even beside the bulbs) lights the
// right bulb for them. The tune plays slowly before the present, and replays
// when idle.
// Wordless "watch, then you": a strip above the tree shows eyes while the part
// plays (one dot lights per twinkle), then a hand when it's your turn (each
// copied note fills its dot). The star grows brighter as the tree fills.
// Rising challenge (after the present is open): a dark tree, parts that start
// at 3-5 bulbs and grow by one, faster playback, and from level 3 no hints and a wrong bulb turns
// the part dark again and replays it.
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
  duration: 60,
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
      stripDots.replaceChildren(...Array.from({ length: k }, () => h('i')));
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
      // only the bulb inside wiggles: animating the sprite's own transform
      // would throw away its place on the tree (the bulb jumped to the corner)
      b.el.querySelector('.bulb').animate([{ rotate: '0deg' }, { rotate: '-14deg' }, { rotate: '14deg' }, { rotate: '0deg' }], { duration: 420, iterations: 3 });
      api.sparkle(b.x, b.y, 5, ['#fff', b.data.color]);
    }

    // ---- the tune ----
    // The tree lights up part by part: a few dark bulbs twinkle (2, 2, 3, 3, 4
    // before the present; after it each part is one longer). Tap
    // the part back in its order; each right bulb lights up and STAYS lit and
    // never plays again. When every bulb glows, the star on top lights up.
    let order = shuffle(bulbs);   // the order the bulbs light up in
    let start = 0;                // where this part starts in `order`
    // before the present the parts stay short: 2, 2, 3, 3, 4 (all 14 bulbs)
    const EASY = [2, 2, 3, 3, 4];
    let partNo = 0;
    let k = EASY[0];              // this part's length
    let stepIdx = 0;              // which note of the part the player is copying
    let phase = 'idle';           // 'show' | 'input' | 'wait' | 'win'
    let idleFor = 0;
    let pendingGift = null;
    let wrongs = 0;               // wrong taps in a row
    const hints = () => ch.level < 3;
    const part = () => order.slice(start, start + k);
    const next = () => (phase === 'input' ? order[start + stepIdx] : null);
    // before the present the tune plays slowly, so little ones can follow it
    const gap = () => (api.goalDone ? ch.pick([560, 480, 420, 370, 330]) : 800);
    let tunesShown = 0;
    // before the present: a hand points at the next right bulb (every note on
    // the first parts, later only after a little wait)
    let handWait = 0;
    function pointNext() {
      if (api.goalDone || !next()) return;
      api.hint(next());
    }
    const litCount = () => bulbs.filter(b => b.data.lit).length;

    function unlight(b) {
      b.data.lit = b.data.gift = false;
      b.el.querySelector('.bulb').classList.remove('pulse');
      b.el.querySelector(':scope > .worn-face')?.remove();
      paint(b);
    }
    function clearLit() { for (const b of bulbs) if (b.data.lit || b.data.gift) unlight(b); }

    // restart (harder levels, after a wrong bulb): this part's bulbs go dark again
    function play(restart) {
      phase = 'show';
      wrongs = 0;
      if (restart) for (const b of part()) unlight(b);
      stepIdx = part().filter(b => b.data.lit).length;
      const g = gap();
      api.hideHint();
      stripShow('watch');
      part().forEach((b, i) => api.after(500 + i * g, () => { dot(i, b.data.color); twinkle(b, g * 0.65); }));
      api.after(500 + k * g, startInput);
    }
    function startInput() {
      phase = 'input';
      idleFor = 0;
      stripShow('turn');
      for (let i = 0; i < stepIdx; i++) dot(i, order[start + i].data.color);
      tunesShown++;
      handWait = 0;
      if (tunesShown <= 2) pointNext();
      if (pendingGift) { giftBulb(pendingGift); pendingGift = null; }
    }

    function tapBulb(b) {
      idleFor = 0;
      // a lit bulb is done: it only sparkles
      if (b.data.lit) { api.sparkle(b.x, b.y, 5); api.sfx.tap(); return; }
      if (phase !== 'input') { twinkle(b, 200); return; }
      if (b === next()) return rightBulb(b);
      ch.miss();
      twinkle(b, 240);
      api.sfx.soft();
      strip.animate([{ transform: 'translateX(-50%)' }, { transform: 'translateX(calc(-50% - 8px))' }, { transform: 'translateX(calc(-50% + 8px))' }, { transform: 'translateX(-50%)' }], { duration: 300 });
      wrongTap();
    }
    function wrongTap() {
      if (hints()) {
        // little ones: the right bulb wiggles and the hand shows it; before the
        // present, a second wrong tap in a row lights the right bulb for them
        wrongs++;
        if (!api.goalDone && wrongs >= 2) return rightBulb(next());
        wiggle(next());
        pointNext();
        return;
      }
      // harder levels: this part goes dark and plays again
      phase = 'wait';
      api.after(700, () => play(true));
    }

    function rightBulb(b) {
      wrongs = 0;
      api.sfx.note(b.data.note);
      b.scale = 1.35;
      if (b.data.gift) {
        // a bulb a relative was holding for you: their face glows in it
        b.data.gift = false;
        b.el.querySelector('.bulb').classList.remove('pulse');
        b.el.querySelector(':scope > .worn-face')?.remove();
        api.sfx.bonus();
        ch.hit(3, b.x, b.y, '#ffd84d');
      } else ch.hit(1, b.x, b.y);
      b.data.lit = true;
      paint(b);
      api.sparkle(b.x, b.y, 8, ['#fff', b.data.color]);
      api.goalStep();
      dot(stepIdx, b.data.color);
      stepIdx++;
      handWait = 0;
      if (stepIdx < k) { if (tunesShown <= 2) pointNext(); else api.hideHint(); return; }
      partDone();
    }

    // a part copied: it rings out; the next part is one bulb longer
    function partDone() {
      phase = 'wait';
      api.hideHint();
      for (const d of stripDots.children) { d.style.background = '#ffd84d'; d.style.boxShadow = '0 0 10px #ffd84d'; }
      strip.classList.add('won');
      api.after(800, () => strip.classList.remove('won'));
      const p = part();
      ch.hit(k, p[k - 1].x, p[k - 1].y - 30, '#ffd84d');
      p.forEach((q, i) => api.after(150 + i * 110, () => { api.sfx.note(q.data.note); q.scale = 1.2; }));
      if (litCount() >= bulbs.length) return treeDone();
      start += k;
      partNo++;
      k = Math.min(api.goalDone ? k + 1 : (EASY[partNo] || 4), bulbs.length - start);
      api.after(900, () => play(false));
    }

    // the whole tree glows: the star on top lights up, then a new tree
    function treeDone() {
      phase = 'win';
      api.after(400, () => {
        api.sfx.bonus();
        star.opacity = 1;
        star.scale = 1.8;
        star.el.style.filter = 'drop-shadow(0 0 24px #ffd84d)';
        ch.hit(10, star.x, star.y + 40, '#ffd84d');
        api.sparkle(star.x, star.y, 18, ['#fff', '#ffd84d']);
      });
      // the lights ring out from the bottom of the tree up to the star
      [...bulbs].reverse().forEach((q, i) => api.after(600 + i * 80, () => { api.sfx.note(q.data.note); q.scale = 1.3; api.sparkle(q.x, q.y, 3, ['#fff', q.data.color]); }));
      api.after(3000, () => {
        star.el.style.filter = '';
        clearLit();
        order = shuffle(bulbs);
        start = 0;
        partNo = 0;
        k = ch.pick([3, 3, 4, 4, 5]);
        play(false);
      });
    }

    api.after(300, () => play(false));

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
      if (!next()) { pendingGift = m; return; }
      const b = next();
      b.data.gift = true;
      api.family.wear(b, m, { size: b.size * 0.8 });
      b.el.querySelector('.bulb').classList.add('pulse');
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
    api.onMiss((x, y) => {
      api.ripple(x, y); api.sfx.tap();
      // before the present, taps beside the bulbs help little ones along too
      if (phase === 'input' && hints() && !api.goalDone && ++wrongs >= 2) rightBulb(next());
    });

    // for the play-test bot: a good player copies the tune once it has played
    api.bot = () => (next() ? { x: next().x, y: next().y, wait: 260 } : null);

    api.loop(dt => {
      for (const b of bulbs) b.scale += (1 - b.scale) * Math.min(1, dt * 10);
      star.scale += (1 - star.scale) * Math.min(1, dt * 4);
      star.rot = Math.sin(api.time * 2) * 0.12;
      // the star on top grows brighter with every bulb lit; it shines when the tree is full
      if (phase !== 'win') star.opacity = 0.3 + 0.5 * (litCount() / bulbs.length);
      // before the present, a hand comes to help after a little wait
      if (phase === 'input' && !api.goalDone) { handWait += dt; if (handWait > 1.2) { handWait = -99; pointNext(); } }
      // nobody tapping for a while: the tune plays again (and the next bulb wiggles while hints are on)
      if (phase === 'input') {
        idleFor += dt;
        if (idleFor > 4.5) {
          idleFor = 0;
          play(false);
        }
      }
    });
  },
};
