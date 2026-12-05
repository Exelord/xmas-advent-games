// The family as a game sees it: api.family. Built by the app for a round of
// `day`. Games put relatives' faces into the scene, react to live cheers, take
// turns with relatives, and mirror the taps of relatives playing the same door.
//
// When the player has no family yet (or plays in the game lab), the members are
// the friendly crowd characters (npc: true), so games always have faces to use.
//
// Besides what games call, this file draws a few shared "together" pieces on
// every stage (see bind()): the faces of relatives playing along or watching,
// their mirrored taps, the turn banner and the family jar.

import * as net from './net.js';
import * as store from './store.js';
import { h, rand } from './fx.js';
import { avatar } from './character.js';
import { getCrowd } from './social.js';

const TURN_EVERY = 9000;   // ms of game time between helper turns
const FIRST_TURN = 4500;

export function createFamily(day, { live = true, simulate = false } = {}) {
  const cheerFns = new Set();
  const presenceFns = new Set();
  const tapFns = new Set();
  const turnFns = new Set();
  const stepFns = new Set();
  const offs = [];
  const npcs = getCrowd(5);
  const useNet = live && net.others().length > 0;
  let rot = 0;
  let api = null;       // the running game's api, once bound
  let ui = null;        // shared together pieces on the stage
  let watching = false; // this stage mirrors someone else's round (watch mode)
  let crowd = null;     // the cheering crowd under the game: when set, playing-along faces show there, not in a side lane
  let jarLocal = 0;     // my steps this round (shown until the server answers)
  let goalN = 10;
  const sim = simulate ? { id: npcs[0].id, goal: 0, score: 0 } : null;
  const lastGoal = new Map();
  // everyone who played this door alongside me this round: their last score,
  // goal steps and whether they finished (kept after they finish, so their
  // final score stays on my screen and lands on my results card)
  const mates = new Map();

  function describe(m) {
    if (m.npc) {
      const playing = !!(sim && sim.id === m.id);
      return { ...m, online: true, playingNow: playing, score: playing ? sim.score : 0, goal: playing ? sim.goal : 0, opened: false, watchingMe: false };
    }
    const st = net.statusOf(m.id);
    const me = store.player()?.id;
    return {
      id: m.id, name: m.name, face: m.face, hat: m.hat, color: m.color, npc: false,
      online: !!st,
      playingNow: !!(st && st.state === 'playing' && st.day === day),
      score: st && st.day === day ? st.score : 0,
      goal: st && st.day === day ? (st.goal || 0) : 0,
      opened: !!net.dayOf(m.id, day)?.d,
      watchingMe: !!(st && st.state === 'watching' && st.watch === me),
    };
  }

  /** members ordered the way faces should be handed out: playing along, online, the rest */
  function ordered() {
    const ms = family.members;
    const rank = m => (m.playingNow ? 0 : m.watchingMe ? 1 : m.online ? 2 : 3);
    return ms.sort((a, b) => rank(a) - rank(b));
  }

  const family = {
    /** true when these are real relatives (not stand-in characters) */
    get real() { return useNet; },
    /** my own character */
    get me() { return store.player(); },
    /** everyone else: { id, name, face, hat, color, npc, online, playingNow, score, goal, opened, watchingMe } */
    get members() { return (useNet ? net.others() : npcs).map(describe); },
    /** relatives playing this same door right now, with their live score and goal steps */
    get playingNow() { return family.members.filter(m => m.playingNow); },
    /** relatives watching me play right now */
    get watchers() { return family.members.filter(m => m.watchingMe); },
    /** how many relatives already opened today's present on this door */
    get openedCount() { return family.members.filter(m => m.opened).length; },
    /** a round face for a member (or me), `size` px across: a DOM element to put in your scene */
    avatar: (m, size = 64) => avatar(m, size),

    /**
     * The next relative to hand a face to. Cycles through everyone, starting
     * with those playing along or watching, so faces keep changing.
     */
    next() {
      const ms = ordered();
      if (!ms.length) return null;
      return ms[rot++ % ms.length];
    },

    /**
     * Put a relative's face inside a sprite (or any element), e.g. inside a
     * bauble, on an elf, in a window. Returns the member (or null).
     *   size: face size in px (default 55% of the sprite)
     *   dx, dy: offset of the face centre from the sprite centre in px
     */
    wear(target, m = family.next(), { size, dx = 0, dy = 0 } = {}) {
      if (!target || !m) return null;
      const el = target.el || target;
      const base = target.size || el.offsetWidth || 64;
      const s = Math.round(size || base * 0.55);
      el.querySelector(':scope > .worn-face')?.remove();
      const face = avatar(m, s);
      face.classList.add('worn-face');
      Object.assign(face.style, { position: 'absolute', left: `calc(50% + ${dx - s / 2}px)`, top: `calc(50% + ${dy - s / 2}px)`, pointerEvents: 'none', fontSize: 'initial' });
      el.append(face);
      if (target.data) target.data.member = m;
      return m;
    },

    /** fn(member, emoji) when a relative sends a cheer during the round */
    onCheer(fn) { cheerFns.add(fn); },
    /** fn(members) when someone comes online, starts playing or scores */
    onPresence(fn) { presenceFns.add(fn); },
    /**
     * fn(member, x, y): a relative playing this same door tapped at x, y
     * (already scaled to your stage). Their face pops up there by default; use
     * this to show their move in your scene (their snowball, their paint...).
     * Show it, never take the player's targets away.
     */
    onTap(fn) { tapFns.add(fn); },
    /**
     * fn(member): a relative's turn. Every ~9 seconds a relative takes a turn
     * (their face slides in with a little fanfare). Do something helpful and
     * visible with their face in your scene: a bonus item with their face that
     * the player taps, a present they drop, a light they switch on...
     * Never block the player and never take their targets.
     */
    onTurn(fn) { turnFns.add(fn); },
    /** fn(member): a relative playing this door made a goal step */
    onStep(fn) { stepFns.add(fn); },
    /** everyone who played this door alongside me this round: [{ id, score, goal, done }] */
    roundScores() { track(); return [...mates].map(([id, r]) => ({ id, ...r })); },
    /** the family jar for this door: { n, target }, or null without a live family */
    get jar() {
      const n = net.jarOf(day);
      if (n == null || !store.isOnTime(day)) return null;
      return { n: Math.max(n, jarLocal), target: jarTarget() };
    },

    // ---- used by the engine, the app and the game lab, not by games
    _cheer(memberId, emoji) {
      const m = family.members.find(x => x.id === memberId);
      // a cheer (from a watcher, or a heart from someone playing along) drops
      // that game's bonus with their face: each person at most every 4 s and
      // all together at most every 1.5 s, so many cheering never make chaos
      // (their faces still jump in the crowd for every cheer)
      const now = Date.now();
      if (!m || now - lastDrop < 1500 || now - (dropBy.get(m.id) || 0) < 4000) return;
      lastDrop = now;
      dropBy.set(m.id, now);
      cheerFns.forEach(fn => fn(m, emoji));
    },
    /** a relative tapped at nx, ny (0..1 of their stage); hit: it caught something.
     *  While I play, only their catches show (calm, even with many playing); a
     *  watcher replays every tap elsewhere (watch.js). */
    _remoteTap(memberId, nx, ny, hit = true) {
      if (!api) return;
      const m = family.members.find(x => x.id === memberId);
      if (!m) return;
      if (!watching && !hit) return;
      const x = nx * api.W, y = ny * api.H;
      poke(m, x, y);
      if (!watching) { lastHit.set(m.id, performance.now()); if (performance.now() - myHit < HIGH_FIVE_MS) highFive(m); }
      if (!watching) tapFns.forEach(fn => fn(m, x, y));
    },
    /** the engine saw one of my taps */
    _localTap(nx, ny, hit = true) {
      if (hit) {
        myHit = performance.now();
        for (const [id, t] of lastHit) if (myHit - t < HIGH_FIVE_MS) { const m = family.members.find(x => x.id === id); if (m) { highFive(m); break; } }
      }
      if (useNet) net.sendTap(day, nx, ny, hit);
    },
    /** the engine counted one of my goal steps */
    _localStep() {
      // replaying an older door is just for fun: it doesn't fill the family jar
      if (!store.isOnTime(day)) return;
      jarLocal++;
      if (useNet) net.addToJar(day);
      paintJar();
    },
    /** called by the engine before game.setup */
    _bind(gameApi, opts = {}) { bind(gameApi, opts); },
    /** Show who plays along on the crowd's faces (progress ring) instead of a second column of faces. */
    _useCrowd(c) { crowd = c; paintLane(); },
    _destroy() {
      offs.forEach(f => f());
      cheerFns.clear(); presenceFns.clear(); tapFns.clear(); turnFns.clear(); stepFns.clear();
      ui?.lane.remove();
      ui?.jar.remove();
      ui = null;
      api = null;
    },
  };

  function jarTarget() { return goalN * (family.members.length + 1); }

  // ---------------------------------------------------------------- stage pieces

  function bind(gameApi, { watch = false, goal = 10 } = {}) {
    api = gameApi;
    watching = watch;
    goalN = goal;
    const lane = h('div', { class: 'together-lane', 'aria-hidden': 'true' });
    const jar = h('div', { class: 'family-jar', 'aria-hidden': 'true' },
      h('div', { class: 'jar-glass' }, h('i'), h('span', { class: 'emoji' }, '⭐')),
      h('b'));
    api.stage.append(lane, jar);
    ui = { lane, jar, faces: new Map() };
    paintLane();
    paintJar();
    if (watch) return;
    // turns: a relative helps out every few seconds (on the game clock)
    api.every(() => TURN_EVERY + rand(-1500, 1500), takeTurn, FIRST_TURN);
    if (sim) simulateRelative();
    // playing together: every relative in the round sends me one bonus with
    // their face, spread over the round (each game's own cheer bonus: a bird, a
    // lantern, a bauble...; a falling present where a game has none)
    api.after(3000, () => {
      const along = family.members.filter(m => m.playingNow && !m.npc);
      const span = Math.max(8000, api.timeLeft * 1000 - 12000);
      along.forEach((m, i) => api.after(1000 + (i + 0.5) * span / along.length, () => bonusFrom(m)));
    });
  }

  function bonusFrom(m) {
    if (!api || !api.running) return;
    // their face pops in the crowd with a gift, then the bonus arrives
    crowd?.react(m.id, '🎁');
    if (cheerFns.size) cheerFns.forEach(fn => fn(m, '🎁'));
    else defaultTurn(m);
  }

  /** Note the live score of everyone playing this door with me; someone who
   *  stops keeps their last score, marked done (their result score if sent). */
  function track() {
    for (const m of family.members) {
      if (m.playingNow) { mates.set(m.id, { score: m.score || 0, goal: m.goal || 0, done: false }); continue; }
      const r = mates.get(m.id);
      if (!r || r.done) continue;
      const st = m.npc ? null : net.statusOf(m.id);
      const fin = st && st.state === 'result' && st.day === day;
      mates.set(m.id, { score: fin ? st.score || 0 : r.score, goal: fin ? Math.max(r.goal, st.goal || 0) : r.goal, done: true });
    }
  }

  function paintLane() {
    track();
    if (!ui) return;
    if (crowd) {
      // each face once: co-players and watchers get their ring in the crowd, which puts them in front;
      // co-players also carry their live score (and keep their final one once they finish)
      for (const m of family.members) {
        const r = mates.get(m.id);
        const on = m.playingNow || m.watchingMe || !!r;
        const goal = r ? r.goal : m.goal || 0;
        const k = Math.min(1, goal / goalN);
        crowd.mark(m.id, on ? {
          ring: r ? k : null,
          tag: m.watchingMe && !r ? '👀' : (r && k >= 1 && !watching ? '🎁' : ''),
          score: r ? r.score : null,
          done: !!(r && r.done),
        } : null);
      }
      return;
    }
    const along = family.members.filter(m => m.playingNow || m.watchingMe).slice(0, 4);
    const ids = new Set(along.map(m => m.id));
    for (const [id, el] of ui.faces) if (!ids.has(id)) { el.remove(); ui.faces.delete(id); }
    for (const m of along) {
      let el = ui.faces.get(m.id);
      if (!el) {
        el = h('div', { class: 'lane-face' }, h('div', { class: 'lane-ring' }), avatar(m, 38), h('span', { class: 'lane-tag emoji' }));
        ui.faces.set(m.id, el);
        ui.lane.append(el);
      }
      const k = Math.min(1, (m.goal || 0) / goalN);
      el.querySelector('.lane-ring').style.background = m.playingNow
        ? `conic-gradient(#ffd84d ${k * 360}deg, rgba(255,255,255,.18) 0)`
        : 'rgba(255,255,255,.18)';
      el.querySelector('.lane-tag').textContent = m.watchingMe ? '👀' : (k >= 1 && !watching ? '🎁' : '');
    }
  }

  function paintJar() {
    if (!ui) return;
    const j = family.jar;
    ui.jar.style.display = j ? '' : 'none';
    if (!j) return;
    const k = Math.min(1, j.n / j.target);
    ui.jar.querySelector('i').style.transform = `scaleY(${k})`;
    ui.jar.querySelector('b').textContent = j.n;
    if (k >= 1 && !ui.jar.classList.contains('full')) {
      ui.jar.classList.add('full');
      api?.sparkle(api.W - 40, api.H - 60, 24);
      api?.sfx.bonus();
    }
    ui.jar.classList.remove('bump'); void ui.jar.offsetWidth; ui.jar.classList.add('bump');
  }

  /** A relative's face pops up where they tapped. */
  let lastDrop = 0;  // when a cheer last dropped a bonus into the game
  const dropBy = new Map();  // member id -> when their cheer last dropped one

  // ---- moments of playing side by side (no points, just the feeling)

  /** High five: a relative and I caught something at almost the same moment,
   *  so our two faces fly in and bump together with sparkles. */
  const HIGH_FIVE_MS = 700;
  const lastHit = new Map();   // member id -> when their last catch arrived
  let myHit = -1e9;
  let lastFive = -1e9;
  function highFive(m) {
    const now = performance.now();
    if (!api || !api.running || now - lastFive < 5000) return;
    lastFive = now;
    lastHit.delete(m.id);
    const me = store.player();
    if (!me) return;
    const el = h('div', { class: 'high-five', 'aria-hidden': 'true' },
      h('div', { class: 'hf-face left' }, avatar(me, 64)),
      h('span', { class: 'hf-clap emoji' }, '👏'),
      h('div', { class: 'hf-face right' }, avatar(m, 64)));
    api.stage.append(el);
    setTimeout(() => api?.sparkle(api.W / 2, api.H * 0.22, 22), 420);
    setTimeout(() => api?.sfx.chime?.(), 420);
    setTimeout(() => api?.sfx.bell?.(), 520);
    setTimeout(() => el.remove(), 1900);
  }

  /** A relative playing with me just won their present: their face jumps across
   *  the top of my game with a shower of sparkles. */
  function cheerTheirPresent(m) {
    if (!api || watching) return;
    const el = h('div', { class: 'their-present', 'aria-hidden': 'true' }, avatar(m, 70), h('span', { class: 'emoji' }, '🎁'));
    api.stage.append(el);
    for (let i = 0; i < 5; i++) setTimeout(() => api?.sparkle(api.W * (0.15 + i * 0.17), api.H * (0.12 + (i % 2) * 0.08), 16), 200 + i * 220);
    api.sfx.bonus?.();
    setTimeout(() => el.remove(), 2600);
  }
  let pokes = 0;   // relatives' faces on screen now: at most 3, so many players never fill the game
  function poke(m, x, y) {
    if (!api || pokes >= 3) return;
    pokes++;
    setTimeout(() => pokes--, 900);
    const s = 40;
    const el = h('div', { class: 'ghost-poke', style: { left: x - s / 2 + 'px', top: y - s / 2 + 'px' } }, avatar(m, s));
    api.stage.append(el);
    api.ripple(x, y);
    setTimeout(() => el.remove(), 900);
  }

  function takeTurn() {
    if (!api || !api.running) return;
    const m = family.next();
    if (!m) return;
    // their face slides in with a little fanfare
    const banner = h('div', { class: 'turn-banner' }, avatar(m, 56), h('span', { class: 'emoji' }, '✨'));
    api.stage.append(banner);
    setTimeout(() => banner.remove(), 2200);
    api.sfx.bell?.();
    if (turnFns.size) turnFns.forEach(fn => fn(m));
    else defaultTurn(m);
  }

  /** Without a game-specific turn: a present with their face floats down; tap it for 2 points. */
  function defaultTurn(m) {
    const x = rand(api.W * 0.2, api.W * 0.8);
    const g = api.sprite({ emoji: '🎁', size: 84, x, y: -50, z: 8, tap: s => {
      api.sfx.bonus();
      api.addPoints(2, s.x, s.y, '#ffd84d');
      s.remove();
    } });
    family.wear(g, m, { size: 42, dy: -6 });
    let t = 0;
    const fall = dt => {
      if (!g.alive) return;
      t += dt;
      g.y = Math.min(api.H * 0.55, g.y + 140 * dt);
      g.rot = Math.sin(t * 3) * 0.15;
      if (t > 6) { g.opacity = Math.max(0, 7 - t); if (t > 7) g.remove(); }
    };
    api.loop(fall);
  }

  // ---------------------------------------------------------------- game lab

  /** One stand-in relative plays along: taps now and then, and climbs their goal. */
  function simulateRelative() {
    api.every(() => rand(900, 1800), () => {
      const nx = rand(0.15, 0.85), ny = rand(0.2, 0.8);
      family._remoteTap(sim.id, nx, ny);
    }, 1500);
    api.every(() => rand(2500, 4000), () => {
      if (sim.goal < goalN) sim.goal++;
      sim.score += 1 + Math.floor(Math.random() * 3);
      const m = family.members.find(x => x.id === sim.id);
      stepFns.forEach(fn => fn(m));
      jarLocal++;
      paintLane();
    }, 2500);
  }

  // ---------------------------------------------------------------- live

  if (useNet) {
    offs.push(net.on('presence', () => {
      const ms = family.members;
      for (const m of ms) {
        const was = lastGoal.get(m.id) || 0;
        if (m.playingNow && m.goal > was) stepFns.forEach(fn => fn(m));
        if (m.playingNow && was < goalN && m.goal >= goalN) cheerTheirPresent(m);
        lastGoal.set(m.id, m.playingNow ? m.goal : 0);
      }
      presenceFns.forEach(fn => fn(ms));
      paintLane();
    }));
    offs.push(net.on('live', msg => {
      if (msg.day !== day || msg.k !== 'tap') return;
      family._remoteTap(msg.from, msg.x, msg.y, msg.hit !== 0);
    }));
    offs.push(net.on('jars', () => paintJar()));
    for (const m of family.members) lastGoal.set(m.id, m.playingNow ? m.goal : 0);
  }
  return family;
}
