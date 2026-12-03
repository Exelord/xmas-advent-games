// The shared game shell: top bar, 45 second timer, score, sprites with
// forgiving tap detection, tap hints, countdown and the round clock.
//
// A game is a module exporting:
//   { title, icon, stars: [one, two, three], duration?, setup(api) }
// setup(api) draws the scene and registers loops/timers. Loops and timers run
// on the game clock, which only ticks during the round (not during the
// countdown), so setup can safely schedule things.

import { h, sparkle, ripple, floatText, pauseSnow } from './fx.js';
import { sfx } from './audio.js';
import { t } from './i18n.js';
import { artFor, artHTML, artSVG } from './art.js';

const SLOP = 28; // extra px around every target: near misses count

// Watch mode (opts.watch): the round mirrors a relative playing somewhere else.
// It starts at once, local taps are ignored, their taps are replayed into it
// with handle.replayTap(nx, ny), and the score and goal meter show their real
// numbers via handle.setHud(score, goal). It never finishes by itself.

export function runGame(game, stageHost, { onQuit, onFinish, onPoints, onGoal, onStep, footer, badge, family, title, watch = null, autostart = false, resumeFrom = null }) {
  const duration = (game.duration ?? 45) * 1000;
  const goal = game.goal || { n: 10, icon: '⭐' };
  let goalCount = 0;
  let done = false;

  const timerFill = h('i');
  const scoreNum = h('span', {}, '0');
  const scorePill = h('div', { class: 'pill score-pill' }, h('span', { class: 'emoji' }, '⭐'), scoreNum);
  const homeBtn = h('button', { class: 'round-btn emoji', 'aria-label': t('home'), onclick: () => (paused ? null : running && !watch ? pause() : quit()) }, '🏠');
  const goalFill = h('i');
  const goalNum = h('span', { class: 'goal-num' }, '0/' + goal.n);
  // the meter ends in a little present: fill the bar to win it (no words needed)
  const goalGift = h('span', { class: 'goal-gift' });
  goalGift.innerHTML = artSVG('gift', 22);
  const goalPill = h('div', { class: 'goal-pill', 'aria-label': t('goal') },
    h('span', { class: 'emoji goal-icon' }, goal.icon),
    h('div', { class: 'goal-track' }, h('div', { class: 'goal-bar' }, goalFill, goalNum), goalGift));
  const top = h('div', { class: 'game-top' }, homeBtn,
    h('div', { class: 'top-mid' }, h('div', { class: 'timer' }, timerFill), goalPill),
    badge || null, scorePill);
  const stage = h('div', { class: 'stage' });
  if (game.background) stage.style.background = game.background;
  stageHost.replaceChildren(top, stage);
  if (footer) stageHost.append(footer);

  let W = 0, H = 0;
  const measure = () => { const r = stage.getBoundingClientRect(); W = r.width; H = r.height; };
  measure();

  const sprites = new Set();
  const loops = [];
  const timers = [];
  const missHandlers = [];
  const tapHandlers = [];
  const endHandlers = [];
  let score = 0;
  let clock = 0; // ms of game time
  let running = false;
  let paused = false;  // the 🏠 button pauses a running round first, so a toddler's stray tap never ends it
  let pauseCard = null;
  let finished = false;
  let raf = 0;
  let last = 0;
  let hand = null;
  let handTarget = null;
  let hintUntil = 0;

  class Sprite {
    constructor({ emoji = '', html = null, size = 64, x = 0, y = 0, r = null, tap = null, z = 1, cls = '' }) {
      this.el = h('div', { class: 'sprite emoji ' + cls });
      // emoji we have a storybook drawing for are drawn (art.js), the rest stay emoji
      const art = html == null ? artFor(emoji) : null;
      if (art) { html = artHTML(art, size * 1.15); this._shown = emoji; }
      if (html != null) this.el.innerHTML = html; else this.el.textContent = emoji;
      this.size = size;
      this.el.style.fontSize = size + 'px';
      this.el.style.width = this.el.style.height = size + 'px';
      this.el.style.display = 'grid';
      this.el.style.placeItems = 'center';
      this.el.style.zIndex = z;
      this.x = x; this.y = y; this.scale = 1; this.rot = 0; this.opacity = 1;
      this.r = r ?? size / 2;
      this.tap = tap;
      this.alive = true;
      this.data = {};
      stage.append(this.el);
      sprites.add(this);
      this.render();
    }
    set(emoji) {
      if (this._shown === emoji) return this;
      this._shown = emoji;
      const art = artFor(emoji);
      if (art) this.el.innerHTML = artHTML(art, this.size * 1.15); else this.el.textContent = emoji;
      return this;
    }
    /** a happy squash and stretch, like jelly (on every tap) */
    boing() { this._boing = clock; return this; }
    render() {
      const s = this.size;
      let sx = this.scale, sy = this.scale;
      if (this._boing != null) {
        const t = (clock - this._boing) / 1000;
        if (t > 0.45) this._boing = null;
        else { const k = Math.sin(t / 0.45 * Math.PI * 2.5) * (1 - t / 0.45) * 0.24; sx *= 1 + k; sy *= 1 - k; }
      }
      // round so a sprite that barely moves doesn't restyle every frame
      const r2 = v => Math.round(v * 200) / 200;
      const tf = `translate(${Math.round((this.x - s / 2) * 2) / 2}px, ${Math.round((this.y - s / 2) * 2) / 2}px) rotate(${r2(this.rot)}rad) scale(${r2(sx)}, ${r2(sy)})`;
      if (tf !== this._tf) { this._tf = tf; this.el.style.transform = tf; }
      if (this.el.style.opacity !== String(this.opacity)) this.el.style.opacity = this.opacity;
    }
    remove() {
      this.alive = false;
      sprites.delete(this);
      this.el.remove();
      if (handTarget === this) hideHand();
    }
  }

  function hideHand() {
    hand?.remove();
    hand = null;
    handTarget = null;
  }

  const api = {
    stage,
    get W() { return W; },
    get H() { return H; },
    get score() { return score; },
    get time() { return clock / 1000; },
    get timeLeft() { return Math.max(0, (duration - clock) / 1000); },
    /** 0 at the start of the round, 1 at the end */
    get progress() { return Math.min(1, clock / duration); },
    get running() { return running && !paused; },
    /** the family: faces, live cheers, who else is playing this door (see family.js) */
    family,
    sfx,
    sprite(opts) { return new Sprite(opts); },
    /** every frame: fn(dtSeconds) */
    loop(fn) { loops.push(fn); },
    after(ms, fn) { timers.push({ at: clock + ms, fn }); },
    every(ms, fn, firstDelay = ms) {
      const t = { at: clock + firstDelay, fn: () => { fn(); t.at = clock + (typeof ms === 'function' ? ms() : ms); timers.push(t); } };
      timers.push(t);
    },
    addPoints(n, x, y, color) {
      if (!running || n <= 0) return;
      if (watch) { // their real score comes from setHud; just show the moment
        if (x != null) { floatText(stage, x, y, '+' + n, color); sparkle(stage, x, y, n >= 5 ? 18 : 10); }
        return;
      }
      score += n;
      scoreNum.textContent = score;
      onPoints?.(n);
      scorePill.classList.remove('bump');
      void scorePill.offsetWidth;
      scorePill.classList.add('bump');
      if (x != null) {
        floatText(stage, x, y, '+' + n, color);
        sparkle(stage, x, y, n >= 5 ? 18 : 10);
      }
    },
    /** Count progress toward this game's goal (reaching it opens the day's present). */
    goalStep(k = 1) {
      if (!running || watch) return;
      goalCount = Math.min(goal.n, goalCount + k);
      for (let i = 0; i < k; i++) family?._localStep?.();
      onStep?.(goalCount);
      flyToGoal();
      showGoal();
    },
    get goalDone() { return done; },
    get goalCount() { return goalCount; },
  };

  // a step toward the goal: the goal's icon flies from where it was earned into
  // the meter, so everyone sees which taps count and where they go
  let lastTap = null;
  function flyToGoal() {
    if (done || !lastTap || clock - lastTap.at > 900) return;
    const art = artFor(goal.icon);
    if (!art || document.hidden) return;
    const sr = stage.getBoundingClientRect(), gr = goalPill.querySelector('.goal-icon').getBoundingClientRect();
    const x0 = sr.left + lastTap.x, y0 = sr.top + lastTap.y;
    const f = h('div', { class: 'goal-fly' });
    f.innerHTML = artSVG(art, 34);
    f.style.left = x0 + 'px'; f.style.top = y0 + 'px';
    document.body.append(f);
    const dx = gr.left + gr.width / 2 - x0, dy = gr.top + gr.height / 2 - y0;
    const a = f.animate([
      { transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 },
      { transform: 'translate(-50%,-50%) scale(1.15)', opacity: 1, offset: 0.2 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.7)`, opacity: 0.9 },
    ], { duration: 650, easing: 'cubic-bezier(.5,0,.6,1)' });
    a.onfinish = a.oncancel = () => f.remove();
    setTimeout(() => f.remove(), 1200);
  }

  function showGoal() {
    goalNum.textContent = goalCount + '/' + goal.n;
    goalFill.style.transform = `scaleX(${goalCount / goal.n})`;
    goalPill.classList.remove('bump'); void goalPill.offsetWidth; goalPill.classList.add('bump');
    if (!done && goalCount >= goal.n) {
      done = true;
      goalPill.classList.add('done');
      sfx.win();
      const b = h('div', { class: 'goal-banner emoji' }, '🎁');
      stage.append(b);
      setTimeout(() => b.remove(), 1800);
      sparkle(stage, W / 2, H / 2, 24);
      onGoal?.();
    }
  }

  Object.assign(api, {
    sparkle: (x, y, n, c) => sparkle(stage, x, y, n, c),
    ripple: (x, y) => ripple(stage, x, y),
    float: (x, y, t, c) => {
      const art = artFor(t);
      if (!art) return floatText(stage, x, y, t, c);
      // a little drawing floats up instead of the emoji
      const f = h('div', { class: 'floater drawn-float' });
      f.innerHTML = artHTML(art, 46);
      f.style.left = x + 'px'; f.style.top = y + 'px';
      stage.append(f);
      setTimeout(() => f.remove(), 950);
    },
    /** Called on a tap that hit no target. Default: ripple + soft sound. */
    onMiss(fn) { missHandlers.push(fn); },
    /** Called on every tap before target detection; return true to consume it. */
    onTap(fn) { tapHandlers.push(fn); },
    onEnd(fn) { endHandlers.push(fn); },
    /** Show the looping hand over a sprite (or point) until the first hit. */
    hint(target) {
      hideHand();
      hand = h('div', { class: 'hand' });
      // drawn as inline vectors (not an emoji <img>) so the hint stays crisp on retina phones
      hand.innerHTML = artSVG(artFor('👆'), 84, { shadow: true });
      stage.append(hand);
      handTarget = target;
      hintUntil = clock + 7000;
      placeHand();
    },
    hideHint: hideHand,
    sprites() { return [...sprites]; },
  });

  function placeHand() {
    if (!hand || !handTarget) return;
    if (handTarget.alive === false) { hideHand(); return; }
    hand.style.left = handTarget.x + 'px';
    hand.style.top = handTarget.y + 'px';
  }

  function pointerDown(e) {
    if (!running || watch || paused) return;
    e.preventDefault();
    const r = stage.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    const hit = tapAt(x, y);
    if (W && H) family?._localTap?.(Math.round(x / W * 1000) / 1000, Math.round(y / H * 1000) / 1000, hit);
  }

  function tapAt(x, y) {
    if (!running || paused) return false;
    lastTap = { x, y, at: clock };
    for (const fn of tapHandlers) if (fn(x, y)) { hideHand(); return true; }
    let best = null, bestScore = Infinity;
    for (const s of sprites) {
      if (!s.tap || !s.alive) continue;
      const d = Math.hypot(s.x - x, s.y - y);
      const reach = s.r * s.scale + SLOP;
      if (d <= reach) {
        const sc = d / reach;
        if (sc < bestScore) { bestScore = sc; best = s; }
      }
    }
    if (best) {
      hideHand();
      best.boing();
      best.tap(best, x, y);
      return true;
    }
    if (missHandlers.length) missHandlers.forEach(fn => fn(x, y));
    else { ripple(stage, x, y); sfx.tap(); }
    return false;
  }
  stage.addEventListener('pointerdown', pointerDown);
  const onResize = () => measure();
  addEventListener('resize', onResize);
  // leaving the tab (or locking the phone) pauses the round; ▶️ carries on
  const onVisibility = () => { if (document.hidden) pause(); };
  document.addEventListener('visibilitychange', onVisibility);

  // (a quick double tap on 🏠, a toddler mashing, must not throw anyone out of
  // the round: the top 🏠 only pauses, and the pause card's 🏠 needs a moment
  // before it works)
  function pause() {
    if (!running || paused || finished || watch) return;
    paused = true;
    hideHand();
    const pausedAt = performance.now();
    pauseCard = h('div', { class: 'pause-card' },
      h('button', { class: 'big-btn pulse emoji', 'aria-label': t('start'), onclick: resume }, '▶️'),
      h('button', { class: 'round-btn emoji', 'aria-label': t('home'), onclick: e => { e.stopPropagation(); if (performance.now() - pausedAt > 800) quit(); } }, '🏠'));
    stage.append(pauseCard);
    stage.classList.add('paused');
  }
  function resume(e) {
    e?.stopPropagation();
    if (!paused) return;
    paused = false;
    pauseCard?.remove();
    pauseCard = null;
    stage.classList.remove('paused');
    last = performance.now();
    kick();
  }
  // Battery: while the round waits (before the start, or paused) nothing in
  // the stage moves, so the frame loop sleeps instead of redrawing a still,
  // blurred picture 60 times a second. kick() wakes it.
  function kick() { if (!raf && !finished) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  let timerTf = '';
  function frame(t) {
    const dt = Math.min(0.05, (t - last) / 1000 || 0);
    last = t;
    if (running && !paused) {
      clock += dt * 1000;
      // timers
      for (let i = timers.length - 1; i >= 0; i--) {
        if (timers[i].at <= clock) { const tm = timers.splice(i, 1)[0]; tm.fn(); }
      }
      for (const fn of loops) fn(dt);
      // the candy cane shortens in small steps (a few a second, not every frame:
      // each change repaints the top bar, which keeps phones warm)
      const tf = `scaleX(${Math.round((1 - api.progress) * 240) / 240})`;
      if (tf !== timerTf) { timerTf = tf; timerFill.style.transform = tf; }
      if (hand && clock > hintUntil) hideHand();
      if (watch) clock = Math.min(clock, duration - 1);
      else if (clock >= duration) finish();
    }
    for (const s of sprites) s.render();
    placeHand();
    raf = 0;
    if (!finished && (running && !paused || watch)) raf = requestAnimationFrame(frame);
  }

  function cleanup() {
    cancelAnimationFrame(raf);
    pauseSnow(false);
    stage.removeEventListener('pointerdown', pointerDown);
    removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVisibility);
  }

  function finish() {
    if (finished) return;
    running = false;
    finished = true;
    endHandlers.forEach(fn => fn());
    cleanup();
    if (!done) sfx.soft(); else sfx.bonus();
    onFinish(score, done);
  }

  function quit() {
    if (finished) return;
    finished = true;
    running = false;
    paused = false;
    cleanup();
    endHandlers.forEach(fn => fn());
    onQuit();
  }

  // Picking a round up again after the page reloaded (see app.js): the clock,
  // the points, the goal and the level carry on from where they stopped, in
  // every game, before the scene is built (so its timers count from there).
  if (resumeFrom && !watch) {
    clock = Math.max(0, Math.min(duration - 3000, (resumeFrom.t || 0) * 1000));
    api.resumed = { level: resumeFrom.level || 1 };
  }
  // Build the scene, then show the start button and countdown.
  family?._bind?.(api, { watch: !!watch, goal: goal.n });
  game.setup(api);
  if (resumeFrom && !watch) {
    score = Math.max(0, resumeFrom.score || 0);
    scoreNum.textContent = score;
    goalCount = Math.min(goal.n, Math.max(0, resumeFrom.goal || 0));
    goalNum.textContent = goalCount + '/' + goal.n;
    goalFill.style.transform = `scaleX(${goalCount / goal.n})`;
    if (goalCount >= goal.n) { done = true; goalPill.classList.add('done'); }
    timerFill.style.transform = `scaleX(${1 - api.progress})`;
  }
  // where the round stands, for the checkpoint (app.js keeps it in the tab)
  const state = () => ({ t: Math.round(clock / 100) / 10, score, goal: goalCount, level: api._level || 1, running: running && !finished });
  // the game covers the page snow: it holds still until the round is over
  pauseSnow(true);
  calmDecor(stage);
  const calmTimer = setInterval(() => calmDecor(stage), 4000);
  endHandlers.push(() => clearInterval(calmTimer));
  last = performance.now();
  raf = requestAnimationFrame(frame);

  if (watch) {
    clock = Math.min(duration - 1, (watch.t || 0) * 1000);
    running = true;
    return {
      quit,
      replayTap(nx, ny) { tapAt(nx * W, ny * H); },
      setHud(s, g) {
        if (s !== score) {
          score = s;
          scoreNum.textContent = score;
          scorePill.classList.remove('bump'); void scorePill.offsetWidth; scorePill.classList.add('bump');
        }
        if (g !== goalCount) { goalCount = Math.min(goal.n, g); showGoal(); }
      },
      sync(sec) { if (Math.abs(sec * 1000 - clock) > 3000) clock = Math.min(duration - 1, sec * 1000); },
    };
  }

  // picked up again after a reload: it waits paused (the ▶️ button carries
  // on, no 3-2-1), right where it stopped
  if (resumeFrom) {
    running = true;
    pause();
    return { quit, state, get time() { return clock / 1000; } };
  }

  // started from a game lobby: after the family's countdown (autostart true)
  // the round goes at once; 'count' (playing alone) still counts 3, 2, 1
  if (autostart === true) {
    sfx.go();
    running = true;
    return { quit, state, get time() { return clock / 1000; } };
  }

  const go = h('div', { class: 'countdown-big' },
    h('button', { class: 'big-btn pulse emoji', 'aria-label': t('start') + (title ? ': ' + title : ''), style: { pointerEvents: 'auto' }, onclick: start }, '▶️'),
    title ? h('div', { class: 'game-title' }, title) : null);
  stage.append(go);
  // the game waits behind a soft blur until it starts, so the big button stands out
  stage.classList.add('pre-start');

  function start(e) {
    e?.stopPropagation();
    go.replaceChildren();
    let n = 3;
    const step = () => {
      if (finished) return;
      if (n === 0) {
        go.remove();
        stage.classList.remove('pre-start');
        sfx.go();
        running = true;
        kick();
        return;
      }
      sfx.count();
      go.replaceChildren(h('span', {}, n));
      n--;
      setTimeout(step, 700);
    };
    step();
  }

  if (autostart === 'count') start();
  return { quit, state, get time() { return clock / 1000; } };
}

/**
 * Battery guard: endless decorative CSS loops (twinkling lights, flickering
 * windows) each cost style work every frame on a phone. Keep at most
 * MAX_LOOPS of them running in a game and freeze the rest where they stand.
 * Game pieces (sprites) and the tap hint are never touched.
 */
const MAX_LOOPS = 8;
function calmDecor(stage) {
  if (!stage.getAnimations) return;
  let n = 0;
  for (const a of stage.getAnimations({ subtree: true })) {
    const el = a.effect?.target;
    if (!el || a.effect.getTiming().iterations !== Infinity) continue;
    if (el.matches('.sprite, .hand') || el.closest('.countdown-big')) continue;
    // inside a game piece, only calm pure decoration (lights), never its motion
    if (el.closest('.sprite') && !/^(twinkle|flicker)$/.test(a.animationName)) continue;
    if (++n > MAX_LOOPS) { if (a.animationName) el.style.animation = 'none'; else a.pause(); }
  }
}
