import { h, celebrate, startBackgroundSnow, pauseSnow } from './fx.js';
import * as store from './store.js';
import { unlock, sfx, cycleLevel, level, startMusic, stopMusic } from './audio.js';
import { runGame } from './engine.js';
import { gameFor, loadGames, isLoaded } from './games/index.js';
import { avatar, characterMaker, displayName, askName } from './character.js';
import * as characters from './character.js';
import { createCrowd } from './social.js';
import { createFamily } from './family.js';
import * as net from './net.js';
import { bringToLife } from './life.js';
import { askSetPin, thatsMe, confirmLeave } from './pin.js';
import { t, gameTitle, langPicker, onLangChange } from './i18n.js';
import * as story from './story.js';
import { vignette } from './vignettes.js';
import { showWelcome, whenLine } from './welcome.js';
import { village, trailFriend, bigTree, icon, storyArt } from './decor.js';
import { trailSurprise, placeSurprise } from './surprise.js';
import { artFor, artURL } from './art.js';
import { showMyTicket, showTheirTicket, maybeShowTicket } from './ticket.js';
import { photosStrip, loadPhotos, onPhotos, othersPhotos, photosReady, winnersLine, dayLine, askPhoto, memoriesBlock, playMemories, playCollage, journeyDays, journeyPrint, beforePlay, pendingVote, askVote, canAddPhoto, owedPhoto } from './photos.js';

/** replaceChildren that skips null/false (optional parts of a card) */
const fill = (el, ...kids) => el.replaceChildren(...kids.filter(k => k != null && k !== false));
import { watchPlayer } from './watch.js';
import { openLobby } from './lobby.js';
import { playJourney } from './journey.js';
import { todayTree, familyCard, NUDGE } from './today.js';
import { isPreview, previewRequested, unlockPreview, setPreviewDate, previewDate, exitPreview } from './preview.js';

// "new photos" news (see photoNews)
const PHOTOS_SEEN = 'xmas-advent:photos-seen:';
let photoNewsShown = false;

const app = document.getElementById('app');
const DAYS = store.DAYS;
// a fixed jumble, like a real advent calendar
// doors in day order, 1 to 24
const DOOR_ORDER = Array.from({ length: DAYS }, (_, i) => i + 1);
const SOUND_ICONS = ['🔇', '🔈', '🔊'];
const CHEER_EMOJI = ['👏', '❤️', '🎉', '🤗', '⭐', '😘'];

let view = 'calendar'; // calendar | lobby | game | watch
let crowd = null;      // crowd of the running game
let gameFamily = null; // api.family of the running game
let lobbyNow = null;   // the open lobby (closed whenever another screen takes over)
let enterSeq = 0;      // the newest tap on a game: older, slower taps never pull you away

/** A new screen takes over (trail, lobby, game, watching): the old lobby stops
 *  listening (a lobby left open could still start its countdown round or turn
 *  into "watching" and pull me out of the game I am playing), and toasts from
 *  the trail go away so a stray tap in a game can't open another door. */
function leaveLobby() {
  lobbyNow?.close();
  lobbyNow = null;
}
/** Stop watching a relative (when anything else takes the screen). Left
 *  running, the watch would draw their next round over my own game. */
let watchNow = null;
function leaveWatch() {
  const w = watchNow;
  watchNow = null;
  w?.close();
}
function enteringScreen() {
  leaveLobby();
  leaveWatch();
  enterSeq++;
  document.querySelectorAll('.toasts .toast').forEach(t => t.remove());
}
let topTotal = null;
let mailBtn = null; // the mailbox in the top bar, only while there are hugs to look at

startBackgroundSnow(document.getElementById('snow'), 26);

// first touch anywhere wakes up audio (browsers require a gesture)
addEventListener('pointerdown', () => {
  unlock();
  if (level() >= 2 && view === 'calendar') startMusic();
}, { once: true });

function closeOverlays() {
  document.querySelectorAll('.overlay, .welcome').forEach(o => o.remove());
}

// ---------------------------------------------------------------- calendar

function renderCalendar({ toToday = true } = {}) {
  if (view !== 'calendar') { leaveLobby(); leaveWatch(); }
  if (view === 'game') forgetRound();   // left the game: a reload no longer brings it back
  view = 'calendar';
  crowd = null;
  pauseSnow(false);
  const me = store.player();
  if (!me && isPreview()) {
    // preview mode tests on a stand-in profile kept apart from the real family
    characterMaker(null, ch => { store.savePlayer(ch); renderCalendar(); }, { sfx });
    return;
  }
  if (!isPreview() && (!me || !net.familyCode())) {
    // no solo play: everyone starts by starting or joining a family
    app.replaceChildren(h('div', { class: 'screen' }));
    if (!document.querySelector('.overlay, .welcome')) familyOnboarding(net.codeFromUrl());
    return;
  }
  if (!isPreview() && net.isWaiting()) { renderWaiting(); return; }
  if (level() >= 2) startMusic();
  net.setStatus('calendar');

  const soundBtn = h('button', { class: 'round-btn sound-btn emoji', 'aria-label': t('sound'), onclick: () => { unlock(); const l = cycleLevel(); soundBtn.textContent = SOUND_ICONS[l]; l >= 2 ? startMusic() : stopMusic(); } }, SOUND_ICONS[level()]);
  topTotal = h('span', {}, String(store.presents()));
  const top = h('div', { class: 'topbar' },
    h('button', { class: 'round-btn me-btn', 'aria-label': t('myCharacter'), onclick: () => { sfx.tap(); showProfile(); } }, avatar(me, 40)),
    h('div', { class: 'spacer' }),
    mailBtn = h('button', { class: 'round-btn mail-btn', hidden: true, 'aria-label': t('hugInbox'), onclick: () => showHugs() },
      h('span', { class: 'emoji' }, '📮'), h('b', { class: 'mail-count' })),
    h('button', { class: 'round-btn ticket-btn emoji', 'aria-label': t('ticketTitle'), onclick: () => { sfx.tap(); showMyTicket(); } }, '🎫'),
    h('button', { class: 'pill', 'aria-label': t('presentsTree'), onclick: () => { sfx.tap(); familyCard({ onPlay: gatedPlay }); } }, h('span', { class: 'emoji' }, '🎁'), topTotal),
    soundBtn,
  );

  // fetch the games and story chapters behind open doors; redraw once they arrive
  const open = [];
  for (let d = 1; d <= DAYS; d++) if (store.isUnlocked(d) && (!isLoaded(d) || !story.chapter(d))) open.push(d);
  if (open.length) Promise.all([loadGames(open), story.loadStory(open)]).then(() => refreshCalendar());

  const today = store.todayDoor();
  const wrap = h('div', { class: 'calendar-wrap' });
  // the line of each day's best photo (voted by the family), scrolling sideways
  const head = h('div', { class: 'trail-head' }, familySwitcher(), familyStrip(), winnersLine());
  // today's shared goal: everyone's bulb on the family tree
  const tree = todayTree({ onPlay: gatedPlay });
  if (tree) head.append(tree);
  const next = store.nextDoor();
  const sleeps = store.sleepsUntilStart();
  if (next && next.at - store.now() < 36 * 3600000) head.append(nextDoorClock(next));
  else if (sleeps > 0) {
    // a small paper sign: "The first door opens in 3 days, at 18:00"
    const words = h('span', { class: 'sign-text' });
    words.innerHTML = whenLine();
    head.append(tapToToday(h('div', { class: 'countdown sign', title: t('sleeps') }, icon('moon'), words)));
  }
  const path = snowTrail(today);
  wrap.append(head, path);
  app.replaceChildren(h('div', { class: 'screen' }, top, wrap));
  renderDevBar();
  drawTrail(path);
  checkMyName();
  // start where the story is today
  if (toToday) requestAnimationFrame(() => scrollToToday(wrap));
  // the golden ticket: flies in the first time, punches holes after a new present
  setTimeout(() => { if (view === 'calendar') maybeShowTicket(); }, 900);
  // a photo still owed comes back each time (after the ticket, if it shows)
  setTimeout(askOwedPhoto, 1600);
}

/** The countdown sign is also the way to today's door: tap it and the trail
 *  glides there. A small bobbing arrow and a short pulse say "tap me". */
function tapToToday(sign) {
  const go = () => { sfx.tap(); const w = sign.closest('.calendar-wrap'); if (w) scrollToToday(w, true); };
  sign.classList.add('to-today');
  sign.setAttribute('role', 'button');
  sign.tabIndex = 0;
  sign.addEventListener('click', go);
  sign.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  sign.append(h('span', { class: 'to-today-arrow', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="11" fill="#f2c14e"/><path d="M12 6.5v10M7.5 12.5 12 17l4.5-4.5" fill="none" stroke="#5a3a06" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>' }));
  return sign;
}

/** Scroll the trail so my next door sits in the middle of the screen: the
 *  first open door I have not passed yet (the road goes door by door). When
 *  every open door is passed, today's door (or, before the first door, where
 *  the friends wait). */
function scrollToToday(wrap, smooth = false) {
  const next = nextToPass();
  const target = (next && wrap.querySelector(`.stop[data-day="${next}"] .door`)) || wrap.querySelector('.door.today') || wrap.querySelector('.stop.here') || wrap.querySelector('.door.locked') || wrap.querySelector('.stop:not(.later)');
  if (!target) return;
  const w = wrap.getBoundingClientRect(), r = target.getBoundingClientRect();
  const top = wrap.scrollTop + r.top - w.top - (wrap.clientHeight - r.height) / 2;
  wrap.scrollTo({ top: Math.max(0, top), behavior: smooth ? 'smooth' : 'auto' });
}

/** The first open door I have not passed yet, or 0 when all open doors are passed. */
function nextToPass() {
  for (let d = 1; d <= DAYS; d++) {
    if (!store.isUnlocked(d)) return 0;
    if (!store.isPassed(d)) return d;
  }
  return 0;
}

// ---------------------------------------------------------------- the snowy trail

/** The calendar as a winding snowy path: the story's intro, then each day's
 *  chapter and door (left, right, left...), and the big tree at the end.
 *  A chapter shows once its door has opened; later ones stay frosted. */
function snowTrail(today) {
  const lastOpen = (() => { for (let d = DAYS; d >= 1; d--) if (store.isUnlocked(d)) return d; return 0; })();
  const here = today || lastOpen;
  const trail = h('div', { class: 'trail' });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'trail-path');
  svg.setAttribute('aria-hidden', 'true');
  trail.append(svg);
  trail.append(village(), storyCard(story.INTRO, story.INTRO.scene, 'intro', 'intro'));
  // like a board game: every family member is a pawn on the trail and stands
  // just past the last door they passed (in order); whoever passed nothing yet
  // waits at the start, just below the story's beginning. drawTrail() stands
  // them along the road after their door, one behind the other.
  const pawns = pawnSquares(lastOpen);
  for (const day of DOOR_ORDER) {
    const open = store.isUnlocked(day);
    const ch = story.chapter(day);
    const side = day === DAYS ? 'mid' : day % 2 ? 'left' : 'right';
    const stop = h('div', { class: `stop ${side}` + (open ? '' : ' later') + (day === here ? ' here' : '') });
    stop.dataset.day = day;
    const spot = h('div', { class: 'door-spot' }, door(day, today), doorLive(day));
    const chapter = open && ch
      ? storyCard(ch, [story.PIP, story.MOSS, story.SPARK, ch.prop], '', day)
      : h('div', { class: 'story frosted', 'aria-hidden': 'true' },
          h('div', { class: 'scene' }, icon('flake')),
          h('p', {}, t('storyLater', { n: day })));
    // a little scene by the path at every other stop (a lamp, a snowman, a
    // bunny...), so the snow can breathe; lamps light up once the trail reaches them
    const deco = day % 2 === 0 && day < DAYS ? h('span', { class: 'trail-deco', 'aria-hidden': 'true' }, trailFriend(day / 2 - 1, day <= here)) : null;
    if (open && net.photosEnabled()) {
      // the door's own string of photos (and my "+" once I won today's present) on its story page
      const line = open && ch ? dayLine(day) : null;
      if (line) chapter.append(line);
    }
    stop.append(spot, chapter);
    if (deco && day !== here) stop.append(deco);
    // on a wide screen the snowfield is big: one more friend out in the snow beside each stop
    if (day < DAYS) stop.append(h('span', { class: 'trail-deco wide', 'aria-hidden': 'true' }, trailFriend(day + 3, day <= here)));
    trail.append(stop);
  }
  // Pip, Moss and Spark have walked the trail this far, and wait on the road for the next door
  // (before December the friends wait at the start of the trail for door 1)
  trail.append(trailParty(here));
  // and every day Filip hides a little surprise in the snow along the walked trail
  const surprise = trailSurprise(here);
  if (surprise) trail.append(surprise);
  trail.append(pawnLayer(pawns));
  if (!here) trail.classList.add('prestart');
  // the big tree waiting at the end of the trail
  const eve = store.isUnlocked(DAYS);
  trail.append(h('div', { class: 'trail-end' + (eve ? ' lit' : '') },
    // once door 24 is open, a tap on the big tree plays our journey: the film of the whole December
    bringToLife(h('div', { class: 'big-tree' + (eve ? ' plays' : ''), ...(eve ? { role: 'button', tabindex: '0', 'aria-label': t('jyTitle'), onclick: () => { unlock(); sfx.tap(); openJourney(); } } : {}) }, bigTree(eve),
      eve ? h('span', { class: 'tree-play' }, t('jyTitle')) : null), 'gift'),
    // Christmas Eve: every photo of December as one memory, and a collage to keep
    eve ? memoriesBlock() : null,
    eve && story.ending() ? storyCard(story.ending(), story.ending().scene, 'ending', 'ending') : null));
  return trail;
}

/** Where everyone's pawn stands: Map square -> members (most points first). Square N is
 *  door N, the last door passed (doors are passed in order); 0 is the start of the trail. */
function pawnSquares(lastOpen) {
  const me = store.player();
  const members = [...(net.familyData()?.members || [])];
  if (me && !members.some(m => m.id === me.id)) members.push(me);
  const squares = new Map();
  for (const m of members) {
    const isMe = m.id === me?.id;
    // the road: a pawn stands just past the last door passed one after another
    // (my own steps show on this device at once, before the server answers)
    const walked = isMe ? Math.max(store.passedRun(), net.memberPassed(m.id)) : net.memberPassed(m.id);
    const sq = Math.max(0, Math.min(walked, lastOpen));
    if (!squares.has(sq)) squares.set(sq, []);
    // my own pawn is the one drawn from this device (my latest face and hat)
    const pts = isMe ? Math.max(store.total(), net.memberTotal(m.id).points) : net.memberTotal(m.id).points;
    squares.get(sq).push({ ...(isMe ? { ...m, ...me } : m), pts });
  }
  // on each square, the one with the most points walks in front
  for (const list of squares.values()) list.sort((a, b) => b.pts - a.pts);
  return squares;
}

/** Every pawn of the family, in one layer over the trail; drawTrail() puts
 *  each on the road by its square (data-square). Mine is gold. */
function pawnLayer(squares) {
  const meId = store.player()?.id;
  const layer = h('div', { class: 'pawn-layer', 'aria-hidden': 'true' });
  for (const [sq, list] of [...squares].sort((x, y) => x[0] - y[0])) {
    for (const m of list) {
      const mine = m.id === meId;
      const el = h('span', { class: 'pawn' + (mine ? ' me' : ''), title: displayName(m) }, avatar(m, mine ? 36 : 30));
      el.dataset.id = m.id;
      el.dataset.square = sq;
      layer.append(el);
    }
  }
  return layer;
}

/** The trail's road measured in plain JS: the same curves drawTrail() draws
 *  (one cubic from each stop to the next), sampled every couple of pixels.
 *  SVG getPointAtLength() re-measures the whole path on every call, which on
 *  a long trail and a slow phone took most of a minute. */
function roadMeasure(pts) {
  const xs = [pts[0][0]], ys = [pts[0][1]], ls = [0];
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], my = (y0 + y1) / 2;
    const n = Math.max(8, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2));
    for (let k = 1; k <= n; k++) {
      const t = k / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
      const x = a * x0 + b * x0 + c * x1 + d * x1, y = a * y0 + b * my + c * my + d * y1;
      ls.push(ls[ls.length - 1] + Math.hypot(x - xs[xs.length - 1], y - ys[ys.length - 1]));
      xs.push(x); ys.push(y);
    }
  }
  const total = ls[ls.length - 1];
  const point = l => {
    l = Math.max(0, Math.min(total, l));
    let lo = 0, hi = ls.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ls[m] <= l) lo = m; else hi = m; }
    const f = ls[hi] > ls[lo] ? (l - ls[lo]) / (ls[hi] - ls[lo]) : 0;
    return { x: xs[lo] + (xs[hi] - xs[lo]) * f, y: ys[lo] + (ys[hi] - ys[lo]) * f };
  };
  return { total, point };
}

/** Stand the pawns on the road, out in front of the door they last passed
 *  (they have already walked past it): a loose little crowd, up to four side
 *  by side across the road, each row a step further on, every pawn a bit off
 *  the line so it looks like people walking, not a grid. Never on top of a
 *  door, a story page or another pawn. */
function placePawns(trail, box, road) {
  const pawns = [...trail.querySelectorAll('.pawn-layer .pawn')];
  if (!pawns.length || !road) return 0;
  // today's square: the furthest anyone can be; Filip and friends wait just past these pawns
  const hereSq = Number(trail.querySelector('.stop.here')?.dataset.day) || 0;
  let reach = 0;
  const rel = r => ({ l: r.left - box.left, t: r.top - box.top, r: r.right - box.left, b: r.bottom - box.top });
  // read every size and place before the first move: a read after a write
  // makes the browser lay out the whole trail again, once per try
  const size = new Map(pawns.map(p => [p, { w: p.offsetWidth || 32, h: p.offsetHeight || 40 }]));
  const stopBox = new Map([...trail.querySelectorAll('.stop[data-day]')].map(e => [+e.dataset.day, rel(e.getBoundingClientRect())]));
  const intro = trail.querySelector('.story.intro');
  if (intro) stopBox.set(0, rel(intro.getBoundingClientRect()));
  const blocks = [...trail.querySelectorAll('.story, .door-spot, .big-tree')].map(e => rel(e.getBoundingClientRect()));
  const total = road.total, samples = [];
  for (let l = 0; l <= total; l += 4) { const p = road.point(l); samples.push([l, p.x, p.y]); }
  const at = l => samples[Math.max(0, Math.min(samples.length - 1, Math.round(l / 4)))];
  const taken = [];
  const hits = (a, list, pad) => list.some(o => a.l < o.r + pad && a.r > o.l - pad && a.t < o.b + pad && a.b > o.t - pad);
  // a steady little wobble per person, so the crowd keeps its shape between redraws
  const wob = (id, k) => { let x = k * 7919; for (const c of id) x = (x * 31 + c.charCodeAt(0)) | 0; return ((x >>> 0) % 1000) / 1000 - 0.5; };
  const bySquare = new Map();
  for (const p of pawns) { const sq = +p.dataset.square; if (!bySquare.has(sq)) bySquare.set(sq, []); bySquare.get(sq).push(p); }
  for (const [sq, list] of bySquare) {
    const from = stopBox.get(sq);
    if (!from) continue;
    // past the door, out in the open snow on the way to the next one (right
    // after today's door, where the friends wait for the next one), and never
    // as far as the next door's story
    const fromB = from.b;
    const startY = fromB + (sq === hereSq ? 14 : 84);
    const next = stopBox.get(sq + 1);
    const limitY = next ? next.t - 6 : Infinity;
    let i = samples.findIndex(s => s[2] >= startY);
    let l = i < 0 ? total : samples[i][0];
    // the list is ordered by points, most first: the first row is the front one,
    // furthest down the road, so the rows are laid from the back (nearest the door)
    const rows = [];
    for (let k = 0; k < list.length; k += 4) rows.push(list.slice(k, k + 4));
    rows.reverse();
    for (const row of rows) {
      // move on down the road until this whole row fits in the open snow;
      // if the snow runs out before the next story, squeeze in where the row began
      const rowStart = l;
      for (let squeeze = false; ; l += 6) {
        if (!squeeze && (l > total || at(l)[2] > limitY)) { squeeze = true; l = rowStart; }
        if (squeeze && l > total) break;
        const [, x, y] = at(l);
        const spots = row.map((p, j) => {
          const { w, h: hgt } = size.get(p), id = p.dataset.id;
          // a level row across the road, each pawn just a little off the line
          const side = (j - (row.length - 1) / 2) * 34 + wob(id, 1) * 5;
          const fwd = wob(id, 2) * 6 + (j % 2 ? 3 : -3);
          const px = Math.max(w / 2 + 2, Math.min(box.width - w / 2 - 2, x + side));
          const py = y + fwd + 8;
          return { p, px, py, a: { l: px - w / 2, r: px + w / 2, t: py - hgt, b: py } };
        });
        if (!squeeze && spots.some(s => hits(s.a, blocks, 4) || hits(s.a, taken, -10))) continue;
        for (const { p, px, py, a } of spots) {
          p.style.left = (px - (a.r - a.l) / 2) + 'px';
          p.style.top = (py - (a.b - a.t)) + 'px';
          p.style.zIndex = String(Math.round(py));
          p.classList.add('placed');
          taken.push(a);
          if (sq === hereSq) reach = Math.max(reach, a.b);
        }
        // the next row stands a step further down the road
        const y0 = at(l)[2];
        while (l <= total && at(l)[2] < y0 + 38) l += 4;
        break;
      }
    }
  }
  return reach;
}

/** Pawns that moved since this device last saw the trail hop along the road
 *  from their old square to the new one, one little jump per door (at most 4).
 *  Remembered per family, so a move is shown once; when the calendar is redrawn
 *  in the middle of a hop, the new pawn carries on from where the old one was.
 *  A pawn further down the trail waits to hop until it comes into view. */
const HOP_DELAY = 450, HOP_STEP = 520;
const hops = new Map();   // member id -> { from, to, start (null: not seen yet) }
let hopIO = null;
function hopPawns(trail) {
  // only once the family has arrived from the server (before that, nobody's presents are known)
  if (!net.familyData()) return;
  const KEY = 'xmas-advent:pawns:v1:' + (net.familyCode() || 'preview');
  let seen = null;
  try { seen = JSON.parse(localStorage.getItem(KEY)); } catch { /* ignore */ }
  const squareOf = el => Number(el.dataset.square) || 0;
  const pawns = [...trail.querySelectorAll('.pawn[data-id]')];
  const now = {};
  for (const p of pawns) now[p.dataset.id] = squareOf(p);
  try { localStorage.setItem(KEY, JSON.stringify({ ...(seen || {}), ...now })); } catch { /* ignore */ }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate) return;
  const pending = [];
  for (const p of pawns) {
    const id = p.dataset.id, to = now[id];
    let hop = hops.get(id);
    if (hop && (hop.to !== to || (hop.start != null && performance.now() - hop.start > HOP_DELAY + HOP_STEP * Math.min(4, hop.to - hop.from)))) { hops.delete(id); hop = null; }
    if (!hop) {
      const from = seen?.[id];
      if (from == null || from >= to) continue;
      hop = { from, to, start: null };
      hops.set(id, hop);
    }
    if (hop.start != null || !('IntersectionObserver' in window)) { hop.start ??= performance.now(); playHop(trail, p, hop); continue; }
    // wait until the pawn's door is on screen (the page starts at the top of the trail)
    p.classList.add('hopping');
    p.style.visibility = 'hidden';
    pending.push(p);
  }
  hopIO?.disconnect();
  if (!pending.length) return;
  hopIO = new IntersectionObserver(es => {
    for (const e of es) {
      if (!e.isIntersecting || !e.target.isConnected) continue;
      hopIO.unobserve(e.target);
      const hop = hops.get(e.target.dataset.id);
      e.target.style.visibility = '';
      if (!hop) { e.target.classList.remove('hopping'); continue; }
      hop.start = performance.now();
      playHop(trail, e.target, hop);
    }
  }, { rootMargin: '0px 0px -12% 0px' });
  for (const p of pending) hopIO.observe(p);
}

function playHop(trail, p, hop) {
  const id = p.dataset.id;
  // land on each door along the way (at most 4 jumps, so a long way skips some)
  const n = Math.min(4, hop.to - hop.from), b = p.getBoundingClientRect();
  const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
  const spot = sq => {
    if (sq === hop.to) return [0, 0];
    const el = sq === 0 ? trail.querySelector('.story.intro') : trail.querySelector(`.stop[data-day="${sq}"] .door-spot`);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2 - cx, r.bottom - cy];
  };
  const stops = [];
  for (let i = 0; i <= n; i++) stops.push(spot(Math.round(hop.from + (hop.to - hop.from) * i / n)));
  if (stops.some(x => !x)) { p.classList.remove('hopping'); return; }
  const frames = [];
  stops.forEach(([x, y], i) => {
    if (i) { const [px, py] = stops[i - 1]; frames.push({ transform: `translate(${(x + px) / 2}px, ${(y + py) / 2 - 30}px) scale(1.1)` }); }
    frames.push({ transform: `translate(${x}px, ${y}px)` });
  });
  p.classList.add('hopping');
  const anim = p.animate(frames, { duration: HOP_STEP * n, delay: HOP_DELAY, easing: 'ease-in-out', fill: 'backwards' });
  anim.currentTime = performance.now() - hop.start;
  anim.onfinish = () => { p.classList.remove('hopping'); hops.delete(id); };
}

/** The three friends of the story on the road by today's door. The first time
 *  the page is drawn they walk in along the snow; then they wait for the next
 *  door (Pip waves, Moss bobs, Spark twinkles). They only move while on screen. */
let partyWalked = false, partyIO = null;
function trailParty(day) {
  const walk = !partyWalked;
  partyWalked = true;
  const next = day < DAYS && !store.isUnlocked(day + 1) ? day + 1 : 0;
  const pal = (sym, cls, i) => h('span', { class: 'pal ' + cls, style: { animationDelay: (i * 0.25) + 's' } }, storyArt(sym));
  const party = h('div', { class: 'party' + (walk ? ' walk' : ''), 'aria-hidden': 'true' },
    h('div', { class: 'party-pals' }, pal('🧝', 'pal-pip', 0), pal('🦌', 'pal-moss', 1), pal('⭐', 'pal-spark', 2)),
    next ? h('div', { class: 'party-wait' }, icon('moon'), h('span', {}, t('partyWait', { n: next }))) : null);
  partyIO?.disconnect();
  if ('IntersectionObserver' in window) {
    partyIO = new IntersectionObserver(([e]) => party.classList.toggle('on', e.isIntersecting));
    partyIO.observe(party);
  } else party.classList.add('on');
  return party;
}

/** One chapter: the friends and a picture, very short lines, and a button that reads it aloud. */
function storyCard(part, scene, extra = '', day = 0) {
  const lines = story.lines(part);
  // the friends are drawn; the day's picture sits in a little round frame
  const pic = (s, i) => {
    const art = storyArt(s);
    if (art) return h('span', { class: 'art', style: { animationDelay: (i * 0.35) + 's' } }, art);
    const p = picture(s, 'prop');
    p.style.animationDelay = (i * 0.35) + 's';
    return p;
  };
  // each day's page has its own Christmas colour: red, blue, green, gold, red...
  const title = day > 0 ? gameTitle(day, gameFor(day)) : '';
  const tint = day > 0 ? ' tint-' + ['red', 'blue', 'green', 'gold'][(day - 1) % 4] : '';
  const card = h('div', { class: 'story ' + extra + tint },
    // every chapter gets a little storybook picture (the row of friends is the fallback)
    vignette(day) || h('div', { class: 'scene' }, ...scene.map(pic)),
    // the name of the day's game, like a chapter heading; it arrives with the
    // chapter (served only once the door opens), so it is never seen early
    title ? h('h3', { class: 'story-title' }, h('span', { class: 'story-kicker' }, t('day', { n: day })), title) : null,
    // a little rhyme: one line of the verse per line
    h('p', { class: 'verse' }, ...lines.map(l => h('span', {}, l))));
  return card;
}

let trailRO = null;
/** Draw the snowy path through the doors, once they are laid out. */
function drawTrail(trail) {
  const svg = trail.querySelector('.trail-path');
  if (!svg) return;
  const paint = () => {
    if (!trail.isConnected) return;
    const box = trail.getBoundingClientRect();
    const pts = [...trail.querySelectorAll('.door-spot .door')].map(d => {
      const r = d.getBoundingClientRect();
      return [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2];
    });
    const intro = trail.querySelector('.story.intro');
    const end = trail.querySelector('.big-tree');
    if (intro) { const r = intro.getBoundingClientRect(); pts.unshift([box.width / 2, r.bottom - box.top]); }
    if (end) { const r = end.getBoundingClientRect(); pts.push([box.width / 2, r.top - box.top + r.height / 2]); }
    if (pts.length < 2) return;
    let d = `M ${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      const my = (y0 + y1) / 2;
      d += ` C ${x0} ${my}, ${x1} ${my}, ${x1} ${y1}`;
    }
    // how far the trail has been walked: up to today's door
    const hereIdx = [...trail.querySelectorAll('.stop')].findIndex(s => s.classList.contains('here'));
    let walked = '', upto = null;
    if (hereIdx >= 0) {
      upto = pts.slice(0, hereIdx + 2);
      walked = `M ${upto[0][0]} ${upto[0][1]}`;
      for (let i = 1; i < upto.length; i++) {
        const [x0, y0] = upto[i - 1], [x1, y1] = upto[i];
        const my = (y0 + y1) / 2;
        walked += ` C ${x0} ${my}, ${x1} ${my}, ${x1} ${y1}`;
      }
    }
    svg.setAttribute('viewBox', `0 0 ${box.width} ${trail.scrollHeight}`);
    svg.setAttribute('width', box.width);
    svg.setAttribute('height', trail.scrollHeight);
    svg.innerHTML = `<path class="snow-shade" d="${d}"/><path class="snow-bank" d="${d}"/><path class="snow-road" d="${d}"/>`
      + (walked ? `<path class="walked" d="${walked}"/>` : '');
    // little boot prints in the snow, as far as the family has walked
    const wp = svg.querySelector('.walked');
    if (wp) {
      const walk = roadMeasure(upto), len = walk.total, gap = 26;
      let prints = '';
      for (let l = gap, i = 0; l < len - 8; l += gap, i++) {
        const a = walk.point(l), b = walk.point(Math.min(len, l + 1));
        const ang = Math.atan2(b.y - a.y, b.x - a.x), side = i % 2 ? 6 : -6;
        const x = a.x - Math.sin(ang) * side, y = a.y + Math.cos(ang) * side;
        // a boot print: sole and heel, as two rotated ellipses in one path
        const deg = (ang * 180 / Math.PI + 90).toFixed(0), c = Math.cos(ang + Math.PI / 2), sn = Math.sin(ang + Math.PI / 2);
        const oval = (oy, rx, ry) => {
          const cx = x - sn * oy, cy = y + c * oy, dx = c * rx, dy = sn * rx;
          return `M${(cx - dx).toFixed(1)} ${(cy - dy).toFixed(1)}a${rx} ${ry} ${deg} 1 0 ${(2 * dx).toFixed(1)} ${(2 * dy).toFixed(1)}a${rx} ${ry} ${deg} 1 0 ${(-2 * dx).toFixed(1)} ${(-2 * dy).toFixed(1)}`;
        };
        prints += oval(-2, 3.2, 4.6) + oval(5, 2.6, 2.4);
      }
      wp.outerHTML = `<path class="prints" d="${prints}"/>`;
    }
    // the family's pawns along the road; those who caught up with today's door
    // stand right after it, and the friends wait for the next door just past them
    const road = roadMeasure(pts);
    const reach = placePawns(trail, box, road);
    // the friends stand on the road just past today's stop (or the story's
    // start, before December), clear of its page
    const party = trail.querySelector('.party');
    const after = trail.querySelector('.stop.here') || (hereIdx < 0 ? intro : null);
    if (party && after && road) {
      const below = Math.max(after.getBoundingClientRect().bottom - box.top + (hereIdx < 0 ? 8 : 30), reach + 26), total = road.total;
      let l = 0, p = road.point(l);
      while (p.y < below && l < total) { l += 8; p = road.point(l); }
      const w = party.offsetWidth || 130;
      party.style.left = Math.max(4, Math.min(box.width - w - 4, p.x - w / 2)) + 'px';
      party.style.top = (p.y - (hereIdx < 0 ? 4 : 22)) + 'px';
      party.classList.add('placed');
    }
    // Filip's surprise of the day, in the snow clear of all of the above
    placeSurprise(trail, box, road);
  };
  requestAnimationFrame(() => { paint(); if (trail.isConnected) hopPawns(trail); });
  // one observer for the trail on screen (the calendar is redrawn often)
  trailRO?.disconnect();
  if ('ResizeObserver' in window) {
    let w = 0;
    trailRO = new ResizeObserver(([e]) => {
      if (!trail.isConnected) { trailRO.disconnect(); return; }
      const nw = Math.round(e.contentRect.width);
      if (nw !== w) { w = nw; paint(); }
    });
    trailRO.observe(trail);
  }
}

/** A little paper tag on the next door: days and hours while it is far off,
 *  then h:mm:ss. Ticks once a second only while the door is on screen. */
let doorClockIO = null, doorClockTimer = 0;
function doorClock(el, next) {
  const tag = h('span', { class: 'door-clock', 'aria-live': 'off' });
  el.append(tag);
  el.classList.add('counting');
  const draw = () => {
    const ms = next.at - store.now();
    if (ms <= 0) { stop(); Promise.all([loadGames([next.day]), story.loadStory([next.day])]).then(() => refreshCalendar()); refreshCalendar(); return; }
    const sec = Math.floor(ms / 1000);
    const d = Math.floor(sec / 86400), hh = Math.floor(sec / 3600) % 24, mm = Math.floor(sec / 60) % 60, ss = sec % 60;
    tag.textContent = d >= 1 ? `${d}d ${hh}h` : `${Math.floor(sec / 3600)}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  };
  const stop = () => { clearInterval(doorClockTimer); doorClockTimer = 0; };
  const start = () => { stop(); draw(); doorClockTimer = setInterval(() => (el.isConnected ? draw() : (stop(), doorClockIO?.disconnect())), 1000); };
  draw();
  doorClockIO?.disconnect();
  if (!('IntersectionObserver' in window)) { start(); return; }
  doorClockIO = new IntersectionObserver(es => { for (const e of es) (e.isIntersecting ? start() : stop()); });
  doorClockIO.observe(el);
}

/** A small paper sign, "Next door 9 · 2:14:05": time until the next door opens (18:00 CET). Redraws the calendar when it opens. */
let clockTimer = null;
function nextDoorClock(next) {
  const time = h('span', { class: 'clock' });
  const el = tapToToday(h('div', { class: 'countdown sign next-door', 'aria-label': t('nextDoor') + ' ' + next.day + '. ' + t('toToday') },
    icon('door'), h('span', { class: 'sign-text' }, t('nextDoor') + ' ', h('b', {}, String(next.day))), h('span', { class: 'sign-dot', 'aria-hidden': 'true' }), time));
  let started = false;
  const tick = () => {
    const ms = next.at - store.now();
    if (ms <= 0 || (started && !el.isConnected)) {
      clearInterval(clockTimer);
      if (ms <= 0) { Promise.all([loadGames([next.day]), story.loadStory([next.day])]).then(() => refreshCalendar()); refreshCalendar(); }
      return;
    }
    const sec = Math.floor(ms / 1000);
    const hh = Math.floor(sec / 3600), mm = Math.floor(sec / 60) % 60, ss = sec % 60;
    time.textContent = `${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  };
  clearInterval(clockTimer);
  tick();
  started = true;
  clockTimer = setInterval(tick, 1000);
  return el;
}

let refreshT = 0;
function refreshCalendar() {
  clearTimeout(refreshT);
  if (view !== 'calendar') return;
  // never under a card: try again once it is gone (games that arrive while
  // a card such as the vote is open must still reach their doors)
  if (document.querySelector('.overlay')) { refreshT = setTimeout(refreshCalendar, 1000); return; }
  const scroll = document.querySelector('.calendar-wrap')?.scrollTop || 0;
  renderCalendar({ toToday: false });
  const w = document.querySelector('.calendar-wrap');
  if (w) w.scrollTop = scroll;
}

// Every door has its own look: a shape, a wrapping and a little picture. Door 24 (Christmas Eve) is wide and golden.
const DOOR_LOOKS = [
  { shape: 'round',  wrap: 'snow',    a: '#1c3a7a', b: '#0d1a40', rim: '#9fd3ff', hint: '🔮' },
  { shape: 'gift',   wrap: 'dots',    a: '#b3243a', b: '#6e1022', rim: '#ff6b78', hint: '🔴', ribbon: '#ffd36b' },
  { shape: 'arch',   wrap: 'plain',   a: '#174d33', b: '#0b2a1b', rim: '#2fd27a', hint: '💡' },
  { shape: 'house',  wrap: 'knit',    a: '#3c5aa8', b: '#1f3170', rim: '#cfe3ff', hint: '⛄' },
  { shape: 'tag',    wrap: 'plaid',   a: '#7a3b1e', b: '#3f1c0c', rim: '#ffb347', hint: '🥕' },
  { shape: 'gift',   wrap: 'stripes', a: '#1f6f5c', b: '#0e3b30', rim: '#57e3b5', hint: '🎁', ribbon: '#ff4d5e' },
  { shape: 'round',  wrap: 'dots',    a: '#a8652d', b: '#5e3313', rim: '#ffcf8a', hint: '🍪' },
  { shape: 'arch',   wrap: 'stars',   a: '#5b2a86', b: '#2c1145', rim: '#c79bff', hint: '🔔' },
  { shape: 'house',  wrap: 'zigzag',  a: '#2b7a3a', b: '#14401c', rim: '#ff4d5e', hint: '🧝' },
  { shape: 'house',  wrap: 'icing',   a: '#9a5526', b: '#552a0e', rim: '#fff3e0', hint: '🏠' },
  { shape: 'round',  wrap: 'stars',   a: '#16224f', b: '#070b22', rim: '#ffc94a', hint: '⭐' },
  { shape: 'tag',    wrap: 'leaves',  a: '#36603a', b: '#1a321c', rim: '#ff8c42', hint: '🐦' },
  { shape: 'arch',   wrap: 'aurora',  a: '#0f4a5c', b: '#1d1450', rim: '#6effc8', hint: '🌌' },
  { shape: 'gift',   wrap: 'snow',    a: '#4c7fc9', b: '#22457f', rim: '#e8f4ff', hint: '❄️', ribbon: '#e8f4ff' },
  { shape: 'tag',    wrap: 'stripes', a: '#c2283c', b: '#7a1020', rim: '#ffffff', hint: '🛷' },
  { shape: 'round',  wrap: 'ice',     a: '#6fb3d9', b: '#2d6a96', rim: '#ffffff', hint: '🐧' },
  { shape: 'gift',   wrap: 'knit',    a: '#8b2f6e', b: '#4c1239', rim: '#ff9ad5', hint: '🧤', ribbon: '#ffd36b' },
  { shape: 'arch',   wrap: 'dots',    a: '#5a3423', b: '#2d170e', rim: '#ffd9b0', hint: '☕' },
  { shape: 'house',  wrap: 'plaid',   a: '#1e5b44', b: '#0d2f22', rim: '#ffc94a', hint: '🎄' },
  { shape: 'round',  wrap: 'snow',    a: '#5d6fa8', b: '#2e3a6e', rim: '#ffffff', hint: '☃️' },
  { shape: 'tag',    wrap: 'ice',     a: '#8fc3e8', b: '#3c79a8', rim: '#ff9ad5', hint: '⛸️' },
  { shape: 'gift',   wrap: 'zigzag',  a: '#d26a1f', b: '#7a3608', rim: '#5ab0ff', hint: '🧸', ribbon: '#5ab0ff' },
  { shape: 'house',  wrap: 'bricks',  a: '#8a3324', b: '#4a1710', rim: '#ffb347', hint: '🏘️' },
  { shape: 'eve',    wrap: 'gold',    a: '#ffd86b', b: '#b8770f', rim: '#ffe9a8', hint: '🎅', ribbon: '#d7263d' },
];

// won presents only bounce while they are on screen (battery)
let seenIO = null;
function wakeWhenSeen(el) {
  if (!('IntersectionObserver' in window)) { el.classList.add('awake'); return; }
  seenIO ||= new IntersectionObserver(es => { for (const e of es) e.target.classList.toggle('awake', e.isIntersecting); });
  seenIO.observe(el);
}

/** a drawn picture for an emoji (see art.js), or the emoji itself when there is no drawing */
function picture(emoji, cls) {
  const name = artFor(emoji);
  if (!name) return h('span', { class: cls + ' emoji' }, emoji);
  return h('span', { class: cls + ' drawn' }, h('img', { class: 'art-img', src: artURL(name), alt: '', draggable: 'false', decoding: 'async' }));
}

/** relatives playing (or waiting to play) this door right now, not me */
function inDoor(day) {
  const meId = store.player()?.id;
  return net.onlineList().filter(o => (o.state === 'playing' || o.state === 'lobby') && o.day === day && o.id !== meId)
    .map(o => net.member(o.id)).filter(Boolean);
}

/** their faces on the door's top corner, each with a red "live" ring, so it is
 *  clear who is in there (sits on the door spot, outside the door's clip) */
function doorLive(day) {
  const inside = inDoor(day);
  if (!inside.length) return null;
  const faces = h('span', { class: 'door-live', 'aria-hidden': 'true' }, ...inside.slice(0, 2).map(m => avatar(m, 36)));
  if (inside.length > 2) faces.append(h('span', { class: 'more' }, '+' + (inside.length - 2)));
  return faces;
}

function door(day, today) {
  const game = gameFor(day);
  const unlocked = store.isUnlocked(day);
  const rec = store.dayRecord(day);
  const played = rec.best !== null || rec.fun !== null;
  // open, but further along the road than I have walked: earlier doors first
  const barred = unlocked && !played ? store.blockedBy(day) : 0;
  const cls = ['door'];
  if (!unlocked) cls.push('locked');
  if (barred) cls.push('barred');
  if (day === today) cls.push('today');
  if (played) cls.push('played');

  const look = DOOR_LOOKS[day - 1];
  cls.push('shape-' + look.shape, 'wrap-' + look.wrap);
  if (day === DAYS) cls.push('eve');
  const el = h('button', {
    class: cls.join(' '), 'aria-label': t('day', { n: day }) + (unlocked && game ? ': ' + gameTitle(day, game) : ''),
  });
  for (const k of ['a', 'b', 'rim']) el.style.setProperty('--' + k, look[k]);
  if (look.ribbon) { const r = h('span', { class: 'ribbon' }); r.style.setProperty('--rib', look.ribbon); el.append(r); }
  // a faint picture of what is behind the door (until it has been played)
  if (!played) el.append(picture(look.hint, 'hint'));
  if (day === DAYS) el.append(h('span', { class: 'eve-sparkles', 'aria-hidden': 'true' }, ...Array.from({ length: 9 }, () => h('i'))));
  el.append(h('span', { class: 'num' }, day));
  if (unlocked && played && game) {
    if (rec.done) {
      // the present that was won sits in the open door, wrapped and shiny;
      // once unwrapped it stays open, with the day's keepsake peeking out
      el.classList.add('opened');
      const art = (name, cls) => h('img', { class: 'art-img' + (cls ? ' ' + cls : ''), src: artURL(name), alt: '', draggable: 'false', decoding: 'async' });
      el.append(rec.unwrapped
        ? h('span', { class: 'won unwrapped', 'aria-hidden': 'true' },
          h('i', { class: 'glint g1' }), h('i', { class: 'glint g2' }),
          art(artFor(story.chapter(day)?.prop) || 'star', 'keep'), art(rec.gold ? 'prizeGold' : 'prize' + (day % 6), 'box'))
        : h('span', { class: 'won', 'aria-hidden': 'true' },
          h('i', { class: 'glint g1' }), h('i', { class: 'glint g2' }), art(rec.gold ? 'prizeGold' : 'prize' + (day % 6))));
      if (rec.gold) el.classList.add('gold-won');
      el.style.setProperty('--hop-delay', -((day * 0.7) % 3.6).toFixed(2) + 's');
      wakeWhenSeen(el);
    } else {
      el.append(picture(game.icon, 'icon'));
      if (rec.funDone) el.append(picture('🎈', 'stars'));
    }
  } else if (barred) {
    el.append(h('span', { class: 'keyhole', 'aria-hidden': 'true' }));
  } else if (!unlocked) {
    el.append(h('span', { class: 'keyhole', 'aria-hidden': 'true' }));
    // the next door to open counts down to its 18:00 CET opening
    const next = store.nextDoor();
    if (next && next.day === day) doorClock(el, next);
  }
  if (inDoor(day).length) el.classList.add('live');

  el.addEventListener('click', () => {
    unlock();
    if (unlocked && !rec.done && store.blockedBy(day)) { sfx.locked(); el.classList.remove('wobble'); void el.offsetWidth; el.classList.add('wobble'); roadFirst(day); return; }
    // the game may have arrived after this door was drawn: look it up now
    if (unlocked && !gameFor(day)) { loadGames([day]).then(() => { if (gameFor(day) && view === 'calendar') { sfx.tap(); enterLobby(day); } }); return; }
    if (!unlocked || !gameFor(day)) {
      sfx.locked();
      el.classList.remove('wobble');
      void el.offsetWidth;
      el.classList.add('wobble');
      return;
    }
    sfx.tap();
    // a won present: tap it to unwrap it again and see what was inside
    if (rec.done) openKeepsake(day);
    // played without a present: the family's results first (for good), with Play below
    else if (played && (store.isPassed(day) || store.seasonOver())) openResults(day);
    else enterLobby(day);
  });
  return el;
}

/** The road comes first: door `day` is open, but an earlier door is not
 *  passed yet. Say so, and a tap goes to that door. */
function roadFirst(day) {
  const need = store.blockedBy(day);
  if (!need) return false;
  toast(store.player(), h('span', { class: 'toast-text road' }, t('roadFirst', { n: need })), () => {
    const d = document.querySelector(`.stop[data-day="${need}"] .door`);
    if (!d) return;
    d.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => { d.classList.remove('wobble'); void d.offsetWidth; d.classList.add('wobble'); }, 600);
  });
  return true;
}

/** Everyone's best score on a door, best first, a present by those who won it.
 *  It stays there for good for anyone who played that door. */
function doorResults(day) {
  const me = store.player();
  const mine = store.dayRecord(day);
  const rows = (net.familyData()?.members || []).filter(m => m.id !== me.id)
    .map(m => ({ m, r: net.dayOf(m.id, day) })).filter(x => x.r)
    .map(({ m, r }) => ({ m, score: r.b || 0, won: !!r.d }));
  rows.push({ m: me, score: mine.best ?? mine.fun ?? 0, won: !!mine.done, me: true });
  rows.sort((a, b) => b.score - a.score || (a.me ? -1 : b.me ? 1 : 0));
  let rank = 0, prev = null;
  return h('div', { class: 'result-board' },
    h('div', { class: 'rb-title' }, t('doorResults')),
    ...rows.map((r, i) => {
      if (r.score !== prev) { rank = i + 1; prev = r.score; }
      return h('div', { class: 'rb-row' + (r.me ? ' me' : '') + (rank === 1 && r.score > 0 ? ' first' : '') },
        h('span', { class: 'rb-rank' }, String(rank)),
        h('span', { class: 'rb-face' }, avatar(r.m, 36)),
        h('span', { class: 'rb-name' }, displayName(r.m) || ''),
        r.won ? h('span', { class: 'rb-gift emoji' }, '🎁') : null,
        h('span', { class: 'rb-score' }, h('span', { class: 'emoji' }, '⭐'), String(r.score)));
    }));
}

/** A door I played without winning its present: the family's results, and Play. */
function openResults(day) {
  const close = () => overlay.remove();
  const overlay = h('div', { class: 'overlay', onpointerdown: e => { if (e.target === overlay) close(); } },
    h('div', { class: 'card door-results' },
      h('h2', {}, gameTitle(day, gameFor(day))),
      doorResults(day),
      h('div', { class: 'btn-row' }, playBtn(() => { close(); sfx.tap(); enterLobby(day); }, true)),
      h('button', { class: 'text-btn', onclick: () => { close(); sfx.tap(); } }, t('close'))));
  document.body.append(overlay);
}

/** Unwrap a won present: it shakes, the lid pops off with confetti, and the
 *  day's keepsake (the picture from its story chapter) jumps out with the best
 *  score. Once unwrapped it stays open, here and on its door. */
function openKeepsake(day) {
  const rec = store.dayRecord(day);
  const already = !!rec.unwrapped;
  const prize = artURL(rec.gold ? 'prizeGold' : 'prize' + (day % 6));
  const keep = artFor(story.chapter(day)?.prop) || 'star';
  const img = (src, cls) => h('img', { class: cls, src, alt: '', draggable: 'false' });
  // the door is redrawn once this card closes (the calendar never redraws under an open card)
  let unwrapped = false;
  const close = () => { clearTimeout(popT); overlay.remove(); if (unwrapped) refreshCalendar(); };
  const box = h('button', { class: 'ks-box', 'aria-label': t('unwrap') },
    img(prize, 'ks-lid'), img(prize, 'ks-body'),
    h('span', { class: 'ks-keep' }, img(artURL(keep), 'ks-keep-img')),
    h('i', { class: 'glint g1' }), h('i', { class: 'glint g2' }), h('i', { class: 'glint g3' }));
  const words = h('div', { class: 'ks-words' },
    h('h2', {}, t('keepsake', { n: day })),
    h('div', { class: 'result-points' }, h('span', { class: 'emoji' }, '⭐'), String(rec.best ?? 0)),
    doorResults(day));
  let popT = 0;
  const unwrap = () => {
    if (box.classList.contains('shaking') || box.classList.contains('open')) return;
    unlock();
    box.classList.add('shaking');
    sfx.tap();
    popT = setTimeout(() => {
      box.classList.remove('shaking');
      box.classList.add('open');
      card.classList.add('revealed');
      sfx.pop?.(); sfx.bonus?.();
      celebrate('confetti', 1600);
      // it stays unwrapped: the door shows it open from now on
      if (store.markUnwrapped(day)) unwrapped = true;
    }, 900);
  };
  box.addEventListener('click', () => {
    if (box.classList.contains('open')) { sfx.pop?.(); celebrate('confetti', 900); return; }
    unwrap();
  });
  const card = h('div', { class: 'card keepsake' },
    box, words,
    h('div', { class: 'btn-row' },
      playBtn(() => { close(); sfx.tap(); enterLobby(day); }, true)),
    h('button', { class: 'text-btn', onclick: () => { close(); sfx.tap(); } }, t('close')));
  const overlay = h('div', { class: 'overlay', onpointerdown: e => { if (e.target === overlay) close(); } }, card);
  document.body.append(overlay);
  if (already) { box.classList.add('open', 'still'); card.classList.add('revealed'); }
  else setTimeout(unwrap, 350);
}

/** The language switch: shows the other language, tapping switches and remembers. */
onLangChange(() => refreshCalendar());

// ---------------------------------------------------------------- family switcher

/** When this device plays in more than one family: a chip for each (my face
 *  there and my presents), tap to switch; ➕ adds another family. */
function familySwitcher() {
  const fams = net.myFamilies();
  if (fams.length < 2) return '';
  return h('div', { class: 'fam-switch' },
    ...fams.map(f => h('button', {
      class: 'fam-chip' + (f.active ? ' on' : ''), 'aria-label': t('familyChip', { code: f.code }),
      onclick: async () => { if (f.active) return; sfx.whoosh(); await net.switchTo(f.code); renderCalendar(); },
    }, f.player ? avatar(f.player, 30) : null, h('span', { class: 'fam-chip-name' }, f.name || f.code), h('small', {}, '🎁' + f.presents))),
    h('button', { class: 'fam-chip add emoji', 'aria-label': t('addFamily'), onclick: () => familyOnboarding(null, { switching: true }) }, '➕'));
}

// ---------------------------------------------------------------- family strip

function familyStrip() {
  const strip = h('div', { class: 'family-strip' });
  if (!net.familyCode()) {
    strip.append(h('button', { class: 'fam-join', 'aria-label': t('family'), onclick: () => familyOnboarding() },
      h('span', { class: 'emoji' }, '👨‍👩‍👧‍👦'), h('span', { class: 'emoji plus' }, '➕')));
    return strip;
  }
  // one scrollable line: who is online first, then the rest; within each group
  // the order never changes (who joined first). When someone comes or goes the
  // faces slowly shuffle to their new places instead of jumping (shuffleStrip).
  const before = stripSnapshot();
  const others = net.others();
  const on = others.filter(m => net.statusOf(m.id)), off = others.filter(m => !net.statusOf(m.id));
  for (const m of [...on, ...off]) {
    const st = net.statusOf(m.id);
    const playing = st?.state === 'playing' && st.day;
    // someone playing right now: one tap to watch them live
    const b = h('button', { class: 'fam-member' + (st ? ' online' : '') + (playing ? ' live' : ''), 'aria-label': displayName(m), onclick: () => (playing ? startWatch(m) : memberCard(m)) }, avatar(m, 54));
    b.dataset.id = m.id;
    if (playing) {
      const g = gameFor(st.day);
      b.append(h('span', { class: 'fam-badge emoji' }, g?.icon || '🎮'), h('span', { class: 'fam-score' }, h('span', { class: 'emoji' }, '⭐'), String(st.score ?? 0)));
    }
    b.append(h('span', { class: 'fam-name' }, displayName(m)));
    strip.append(b);
  }
  updateMail();
  strip.append(h('button', { class: 'fam-invite round-btn', 'aria-label': t('inviteFamily'), onclick: () => inviteCard(net.familyCode()) }, '+'));
  if (before) requestAnimationFrame(() => shuffleStrip(strip, before));
  return strip;
}

const calmMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Where each face sat in the strip on screen now (before it is redrawn). */
function stripSnapshot() {
  const old = document.querySelector('.trail-head .family-strip');
  if (!old || !old.isConnected) return null;
  // where faces are seen, glide included: the strip is redrawn often while
  // someone plays, and a shuffle half way must carry on from where it is
  const box = old.getBoundingClientRect();
  const pos = new Map();
  for (const b of old.querySelectorAll('.fam-member')) {
    const r = b.getBoundingClientRect();
    pos.set(b.dataset.id, { x: r.left - box.left + old.scrollLeft, y: r.top - box.top });
  }
  return { pos, scroll: old.scrollLeft };
}

/** The new strip keeps the old scroll spot, and faces that changed place glide
 *  there slowly from where they were, in a soft arc (rising when they move
 *  forward), so nothing jumps. Only transforms, one-shot; none with reduced motion. */
function shuffleStrip(strip, before) {
  if (!strip.isConnected) return;
  strip.scrollLeft = before.scroll;
  if (calmMotion || document.hidden) return;
  for (const b of strip.querySelectorAll('.fam-member')) {
    const was = before.pos.get(b.dataset.id);
    if (was == null) continue;
    const dx = was.x - b.offsetLeft, dy = was.y - b.offsetTop;
    if (Math.abs(dx) < 2 && Math.abs(dy) < 2) continue;
    const far = Math.min(1, Math.abs(dx) / 80);       // short hops arc less
    const lift = (dx > 0 ? -10 : 6) * far;
    // faces moving forward pass in front of the ones stepping back
    if (dx > 0) b.style.zIndex = '2';
    b.animate([
      { transform: `translate(${dx}px, ${dy}px)` },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 + lift}px)`, offset: 0.5 },
      { transform: 'translate(0, 0)' },
    ], { duration: Math.abs(dx) < 2 ? 500 : 1400, easing: 'cubic-bezier(.45, 0, .25, 1)' })
      .finished.then(() => { b.style.zIndex = ''; }, () => {});
  }
}

/** Send a hug/cheer to a relative (live or saved for later). */
function sendCheer(m, emoji) {
  return net.cheer(m.id, emoji);
}

function memberCard(m) {
  sfx.tap();
  const live = h('div', { class: 'member-live' });
  const paint = () => {
    const st = net.statusOf(m.id);
    if (!st) live.replaceChildren(h('span', { class: 'emoji' }, '💤'));
    else if (st.state === 'playing' && st.day) live.replaceChildren(h('span', { class: 'emoji' }, gameFor(st.day)?.icon || '🎮'), h('b', {}, '⭐ ' + st.score),
      h('button', { class: 'big-btn blue emoji pulse watch-btn', 'aria-label': t('watchLive'), onclick: () => { close(); startWatch(m); } }, '👀'));
    else live.replaceChildren(h('span', { class: 'emoji' }, '🟢'));
  };
  paint();
  const off = net.on('presence', paint);
  const pic = h('div', { class: 'member-pic' }, avatar(m, 120));
  const buttons = h('div', { class: 'cheer-row' }, ...CHEER_EMOJI.map(e => h('button', { class: 'cheer-btn emoji', onclick: ev => {
    const how = sendCheer(m, e);
    sfx.chime();
    flyEmoji(e, ev.clientX, ev.clientY, pic);
    if (how === 'saved') live.replaceChildren(h('span', { class: 'emoji' }, '📮'), h('span', { class: 'emoji' }, e));
  } }, e)));
  const close = () => { off(); overlay.remove(); };
  const overlay = h('div', { class: 'overlay', onpointerdown: e => { if (e.target === overlay) close(); } },
    h('div', { class: 'card' },
      pic,
      // their status sits right by their name
      h('div', { class: 'member-name-row' }, h('h2', {}, displayName(m)), live),
      // their ticket sits right by their presents
      h('div', { class: 'member-total-row' }, totalsLine(net.memberTotal(m.id)),
      h('button', { class: 'their-ticket emoji', 'aria-label': t('ticketOf', { name: displayName(m) }), onclick: () => {
        sfx.tap();
        const won = [];
        for (let d = 1; d <= DAYS; d++) if (net.dayOf(m.id, d)?.d) won.push(d);
        showTheirTicket(m, won);
      } }, '🎫')),
      // the photos they took for the album
      photosStrip(m.id),
      h('p', { class: 'cheer-label' }, t('sendHug')),
      buttons,
      h('div', { class: 'btn-row' }, h('button', { class: 'big-btn emoji', 'aria-label': t('close'), onclick: close }, '👍'))));
  document.body.append(overlay);
}

/** An emoji that flies from (x,y) to the target element. */
function flyEmoji(emoji, x, y, target, size = 48) {
  const r = target.getBoundingClientRect();
  const f = h('div', { class: 'fly-emoji emoji', style: { left: x + 'px', top: y + 'px', fontSize: size + 'px' } }, emoji);
  document.body.append(f);
  f.animate([
    { transform: 'translate(-50%, -50%) scale(.6)', opacity: 1 },
    { transform: `translate(calc(-50% + ${(r.left + r.width / 2 - x) / 2}px), calc(-50% + ${(r.top - y) / 2 - 80}px)) scale(1.4)`, opacity: 1 },
    { transform: `translate(calc(-50% + ${r.left + r.width / 2 - x}px), calc(-50% + ${r.top + r.height / 2 - y}px)) scale(.8)`, opacity: 0 },
  ], { duration: 900, easing: 'ease-in-out' }).onfinish = () => f.remove();
}

/** A friendly pop-up at the bottom: avatar + message parts. */
function toast(m, ...parts) {
  let box = document.querySelector('.toasts');
  if (!box) { box = h('div', { class: 'toasts' }); document.body.append(box); }
  const onclick = typeof parts[parts.length - 1] === 'function' ? parts.pop() : null;
  const t = h('div', { class: 'toast' + (onclick ? ' tappable' : ''), onclick: onclick ? () => { t.remove(); onclick(); } : null }, m ? avatar(m, 48) : null, ...parts);
  box.append(t);
  setTimeout(() => t.classList.add('out'), 3800);
  setTimeout(() => t.remove(), 4300);
}

/** A hug from a relative: their small face with the emoji drifts up along the
 *  side of the screen and fades away by itself. Nothing to tap, never in the way. */
function floatHug(m, emoji, delay = 0) {
  let layer = document.querySelector('.hug-floats');
  if (!layer) { layer = h('div', { class: 'hug-floats', 'aria-hidden': 'true' }); document.body.append(layer); }
  if (layer.childElementCount >= 5) return;
  const right = Math.random() < 0.75; // mostly on the right, now and then the left
  const el = h('div', { class: 'hug-float', style: { [right ? 'right' : 'left']: (6 + Math.random() * 14) + 'px', opacity: '0' } },
    avatar(m, 40), h('span', { class: 'hug-float-emoji emoji' }, emoji));
  layer.append(el);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const side = right ? 1 : -1;
  const rise = Math.min(innerHeight * 0.42, 340);
  const frames = calm
    ? [{ opacity: 0 }, { opacity: 0.92, offset: 0.15 }, { opacity: 0.92, offset: 0.8 }, { opacity: 0 }]
    : [
      { transform: `translate(${side * 70}px, 0) scale(.6)`, opacity: 0 },
      { transform: 'translate(0, -20px) scale(1)', opacity: 0.92, offset: 0.12 },
      { transform: `translate(${-side * 10}px, ${-rise * 0.4}px) rotate(${-side * 6}deg)`, opacity: 0.9, offset: 0.45 },
      { transform: `translate(${side * 6}px, ${-rise * 0.75}px) rotate(${side * 5}deg)`, opacity: 0.7, offset: 0.75 },
      { transform: `translate(0, ${-rise}px) scale(.9)`, opacity: 0 },
    ];
  const a = el.animate(frames, { duration: 5200, delay, easing: 'ease-out', fill: 'both' });
  a.onfinish = () => el.remove();
  a.oncancel = () => el.remove();
}

// ---------------------------------------------------------------- family onboarding

// Every player belongs to a family: the first screen is "start a family" or
// "join with a code", and the character is made after that. The same screens
// let a player switch to another family later (their progress comes along).
// `switching`: I already play in a family and am adding another one. That
// makes a separate, new profile for the other family (nothing moves over).
function familyOnboarding(code = null, { switching = false } = {}) {
  closeOverlays();
  stopMusic();
  if (switching && code && net.myFamilies().some(f => f.code === code)) {
    // I already have a profile in that family on this device: just go there
    net.switchTo(code).finally(() => renderCalendar());
    return;
  }
  if (switching) net.beginNewProfile();
  const card = h('div', { class: 'card' });
  const overlay = h('div', { class: 'overlay' }, card);
  const close = () => { overlay.remove(); net.cancelNewProfile(); renderCalendar(); };
  const backBtn = onclick => h('button', { class: 'big-btn red emoji', 'aria-label': t('back'), onclick }, '↩️');

  /** The profile step, once the family is chosen: avatar and name, then PIN.
   *  Then `then()` runs. Existing players go straight on. */
  function profile(taken, familyName, then) {
    if (store.player()) return then();
    overlay.remove();
    const title = (step) => h('span', {}, '🏠 ', familyName || t('yourFamily'), h('small', {}, ' · ' + t('profileStep', { n: step })));
    characterMaker(null, ch => {
      store.savePlayer(ch);
      askSetPin(() => { document.body.append(overlay); then(); }, { title: title(2) });
    }, { sfx, taken, title: title(1), canCancel: true, onCancel: () => { document.body.append(overlay); home(); } });
  }

  // first time here: the welcome screen, which leads into create() or typeCode()
  let closeWelcome = null;
  function welcome(invite = null, code = null) {
    overlay.remove();
    closeWelcome?.();
    const into = step => () => { sfx.tap(); closeWelcome(); closeWelcome = null; document.body.append(overlay); step(); };
    closeWelcome = showWelcome(invite
      ? { invite: { name: invite.family.name, members: invite.members }, onJoin: into(() => preview(code, { welcomed: true })) }
      : { onStart: into(create), onJoinCode: into(typeCode) });
  }

  function home() {
    if (!switching) return welcome();
    fill(card, 
      h('div', { class: 'card-scene' }, village(), h('span', { class: 'emoji' }, '👨‍👩‍👧‍👦')),
      h('div', { class: 'btn-row' },
        h('button', { class: 'big-btn emoji', 'aria-label': t('startFamily'), onclick: create }, '🏠✨'),
        h('button', { class: 'big-btn blue emoji', 'aria-label': t('joinCode'), onclick: () => typeCode() }, '🔗')),
      switching ? h('div', { class: 'btn-row' }, backBtn(close)) : null,
      switching ? null : langPicker(() => { sfx.tap(); home(); }));
  }

  async function create() {
    sfx.tap();
    const name = h('input', { class: 'name-input', maxlength: 30, placeholder: t('familyNamePh'), autocomplete: 'off' });
    const go = h('button', { class: 'big-btn emoji', 'aria-label': t('create'), onclick: () => {
      go.disabled = true;
      const familyName = name.value.trim();
      fill(card, h('div', { class: 'big-icon emoji pulse' }, '❄️'));
      // the family is made first, then your profile in it
      net.newFamily(familyName).then(f => {
        sfx.bonus();
        profile([], familyName, async () => {
          fill(card, h('div', { class: 'big-icon emoji pulse' }, '❄️'));
          try {
            await net.joinFamily(f.code);
            overlay.remove();
            inviteCard(f.code, true);
          } catch {
            offline();
          }
        });
      }).catch(() => offline());
    } }, '✅');
    fill(card, h('div', { class: 'big-icon emoji', style: { fontSize: '72px' } }, '🏠✨'), name,
      h('div', { class: 'btn-row' }, backBtn(home), go));
  }

  function typeCode() {
    sfx.tap();
    const input = h('input', { class: 'name-input code-input', maxlength: 12, placeholder: 'ABC123', autocomplete: 'off', autocapitalize: 'characters' });
    const go = h('button', { class: 'big-btn emoji', 'aria-label': t('join'), onclick: () => preview(input.value.toUpperCase().replace(/[^A-Z0-9]/g, ''), { welcomed: true }) }, '✅');
    input.addEventListener('keydown', e => { if (e.key === 'Enter') go.click(); });
    fill(card, h('div', { class: 'big-icon emoji', style: { fontSize: '72px' } }, '🔗'), input,
      h('div', { class: 'btn-row' }, backBtn(home), go));
    setTimeout(() => input.focus(), 50);
  }

  async function preview(c, { welcomed = false } = {}) {
    if (!c) return;
    fill(card, h('div', { class: 'big-icon emoji pulse' }, '❄️'));
    let f;
    try { f = await net.peekFamily(c); } catch (e) {
      if (e.status === 404) {
        fill(card, h('div', { class: 'big-icon emoji' }, '🤔'), h('p', {}, t('codeNotFound')),
          h('div', { class: 'btn-row' }, backBtn(home)));
      } else offline();
      return;
    }
    if (c === net.familyCode() && store.player()) return close();   // already here
    if (net.myFamilies().some(x => x.code === c)) { overlay.remove(); net.cancelNewProfile(); net.switchTo(c).finally(() => renderCalendar()); return; }
    // opened from an invite link on a new device: say hello with the family's faces first
    if (!welcomed && !switching) return welcome(f, c);
    const others = f.members.filter(m => m.id !== store.player()?.id);
    const join = () => profile(others, f.family.name, async () => {
      fill(card, h('div', { class: 'big-icon emoji pulse' }, '❄️'));
      try { await net.joinFamily(c); sfx.bonus(); celebrate('confetti', 2000); close(); } catch (e) {
        if (e.status !== 409) return offline();
        // my face is already someone else's in this family: pick another, then join
        overlay.remove();
        characterMaker(store.player(), ch => { store.savePlayer(ch); document.body.append(overlay); join(); },
          { sfx, taken: others, canCancel: true, onCancel: () => { document.body.append(overlay); home(); } });
      }
    });
    const rejoinHere = () => thatsMe(card, c, others, {
      onDone: () => { celebrate('confetti', 2000); close(); },
      onBack: () => preview(c),
    });
    fill(card, 
      h('div', { class: 'card-scene' }, village(), h('span', { class: 'emoji' }, '🏠')),
      f.family.name ? h('h2', {}, f.family.name) : null,
      h('div', { class: 'join-faces' }, ...f.members.map(m => avatar(m, 64))),
      h('div', { class: 'btn-row' },
        backBtn(home),
        h('button', { class: 'big-btn emoji pulse', 'aria-label': store.player() ? t('joinFamily') : t('imNew'), onclick: join }, store.player() ? '✅' : '✨🙋')),
      others.length && !switching ? h('button', { class: 'small-link', onclick: rejoinHere }, '🔑 ' + t('alreadyPlay')) : null);
  }

  function offline() {
    fill(card, h('div', { class: 'big-icon emoji' }, '📡'), h('p', {}, t('offline')),
      h('div', { class: 'btn-row' }, h('button', { class: 'big-btn emoji', 'aria-label': t('tryAgain'), onclick: home }, '🔄')));
  }

  if (code) preview(code);
  else if (!switching) return welcome();
  else home();
  document.body.append(overlay);
}

/** My PIN in the profile: hidden as dots until I tap the eye. */
function pinLine(pin) {
  const value = h('b', {}, '•'.repeat(pin.length));
  let shown = false;
  const eye = h('button', { class: 'pin-eye emoji', type: 'button', 'aria-label': t('showPin'), 'aria-pressed': 'false', onclick: e => {
    e.stopPropagation();
    shown = !shown;
    value.textContent = shown ? pin : '•'.repeat(pin.length);
    eye.textContent = shown ? '🙈' : '👁️';
    eye.setAttribute('aria-pressed', String(shown));
  } }, '👁️');
  return h('p', { class: 'profile-pin' }, '🔒 PIN ', value, ' ', eye);
}

function inviteCard(code, fresh = false) {
  const link = net.inviteLink(code);
  const close = () => { overlay.remove(); renderCalendar(); };
  const status = h('div', { class: 'emoji', style: { fontSize: '32px', minHeight: '40px' } });
  const share = async () => {
    sfx.tap();
    if (navigator.share) {
      try { await navigator.share({ title: t('appTitle'), text: t('shareText'), url: link }); return; } catch { /* cancelled */ }
    }
    try { await navigator.clipboard.writeText(link); status.textContent = '📋✅'; } catch { status.textContent = link; }
  };
  const overlay = h('div', { class: 'overlay', onpointerdown: e => { if (e.target === overlay) close(); } },
    h('div', { class: 'card' },
      h('div', { class: 'card-scene' }, village(), h('span', { class: 'emoji' }, fresh ? '🎉' : '💌')),
      h('p', {}, t('inviteText')),
      h('div', { class: 'family-code' }, code),
      h('div', { class: 'invite-link' }, link),
      status,
      h('div', { class: 'btn-row' },
        h('button', { class: 'big-btn blue emoji', 'aria-label': t('shareLink'), onclick: share }, '📤'),
        h('button', { class: 'big-btn emoji', 'aria-label': t('done'), onclick: close }, '👍'))));
  document.body.append(overlay);
}

// ---------------------------------------------------------------- game

/** The lobby in front of a door's game (lobby.js): see who is here, wait for
 *  the family and start together, or play alone right away. */
/** Today's tree "play" straight into the game: the vote and the day's photo come first. */
function gatedPlay(day) {
  const n = ++enterSeq;
  beforePlay(day, () => { if (n === enterSeq) playDay(day); });
}

function enterLobby(day, { checked = false } = {}) {
  const game = gameFor(day);
  if (!game) return;
  // the doors are a road: earlier doors first (every way in comes through here)
  if (store.blockedBy(day)) { roadFirst(day); return; }
  // first yesterday's vote and today's photo (they can't be skipped)
  // (the vote check can take a moment: if another door was tapped or a game
  // started meanwhile, this older tap is dropped)
  if (!checked) { const n = ++enterSeq; beforePlay(day, () => { if (n === enterSeq) enterLobby(day, { checked: true }); }); return; }
  enteringScreen();
  view = 'lobby';
  closeOverlays();
  document.querySelector('.devbar')?.remove();
  stopMusic();
  if (game.music && level() >= 2) startMusic(game.music, { quiet: true });
  const mine = enterSeq;   // this lobby is still the screen I'm on
  const here = () => enterSeq === mine && view === 'lobby';
  lobbyNow = openLobby(day, app, {
    game,
    title: gameTitle(day, game),
    onPlay: (together, group) => { if (here()) playDay(day, { autostart: together ? true : 'count', together, group }); },
    onWatch: m => { if (here()) startWatch(m); },
    onHome: () => renderCalendar(),
  });
}

// A round in progress is checkpointed in this tab (sessionStorage) every
// second: the door, the server's round, the time played, the points, the goal
// and the level. When the page reloads in the middle of it (a refresh, or a
// phone that ran short of memory and reloaded the page by itself) the player
// lands straight back in that round where it stopped (paused, ▶️ carries on), in
// every game. Points are never lost: a checkpoint too old to pick up again,
// or a round left with 🏠, is still saved as a played round.
const ROUND_KEY = 'xmas-advent:round';
const RESUME_MS = 3 * 60e3;
function noteRound(r) {
  try { sessionStorage.setItem(ROUND_KEY, JSON.stringify({ ...r, at: Date.now(), code: net.familyCode() })); } catch { /* private mode */ }
}
function forgetRound() {
  try { sessionStorage.removeItem(ROUND_KEY); } catch { /* private mode */ }
}
/** Keep the points of a round that didn't reach its end (left, or too old to pick up). */
function bankRound(day, points, done, roundId) {
  if (!(points > 0) && !done) return;
  store.recordRound(day, points, done);
  if (roundId !== undefined) net.continueRound(day, roundId);
  net.submitScore(day, points, done).catch?.(() => {});
}
async function resumeRound() {
  let r = null;
  try { r = JSON.parse(sessionStorage.getItem(ROUND_KEY) || 'null'); } catch { /* ignore */ }
  // (the note stays until the picked-up round has its own: a second reload
  // during the 3-2-1 still finds it)
  if (!r || !r.day || r.code !== net.familyCode() || !store.player() || !store.isUnlocked(r.day)) { forgetRound(); return; }
  await loadGames([r.day]).catch(() => {});
  const fresh = Date.now() - r.at <= RESUME_MS;
  // (a card that popped up on the trail meanwhile doesn't stop it: the round comes first)
  if (!fresh || !gameFor(r.day) || view !== 'calendar' || document.querySelector('.welcome')) {
    forgetRound();
    bankRound(r.day, r.score || 0, false, r.round || null);
    return;
  }
  playDay(r.day, { resume: r });
}

function playDay(day, { autostart = false, together = false, group = [], resume = null } = {}) {
  const game = gameFor(day);
  if (!resume && store.blockedBy(day)) { roadFirst(day); return; }
  enteringScreen();
  view = 'game';
  stopMusic();
  if (game.music && level() >= 2) startMusic(game.music, { quiet: true });
  closeOverlays();
  const screen = h('div', { class: 'screen with-crowd' });
  app.replaceChildren(screen);
  document.querySelector('.devbar')?.remove();

  // the crowd under the game: only relatives playing this door with me or
  // watching me (marked by api.family, see family.js); nobody else shows
  const members = net.others();
  crowd = createCrowd(avatar, members);
  crowd.el.classList.add('only-along');
  // tap a relative's face in the row to send them a heart (it pops up by my face on their screen)
  const LOVE = ['❤️', '👋', '😘', '🤗'];
  let loveN = 0;
  crowd.el.addEventListener('pointerdown', e => {
    const p = e.target.closest('.crowd-member.along, .crowd-member.visiting');
    if (!p) return;
    const em = LOVE[loveN++ % LOVE.length];
    net.cheer(p.dataset.id, em);
    sfx.chime();
    crowd.react(p.dataset.id, em);
  });
  // relatives who start watching me jump up in the crowd with 👀
  let watchers = new Set(net.watchersOf(store.player()?.id));
  const offPresence = net.on('presence', list => {
    crowd?.setAwake(list.map(o => o.id));
    const now = new Set(net.watchersOf(store.player()?.id));
    for (const id of now) if (!watchers.has(id)) { crowd?.react(id, '👀'); sfx.bell(); }
    watchers = now;
  });

  let lastStatus = 0;
  let score = resume?.score || 0;
  let goalNow = 0;
  const status = (state = 'playing', pts = score) => net.setStatus(state, day, pts, { goal: goalNow, t: Math.round(handle?.time || 0) });
  net.setStatus('playing', day, 0);
  // the server notes the start: a score needs a round it saw begin (a round
  // picked up again after a reload carries on the one it already saw)
  if (resume) net.continueRound(day, resume.round || null); else net.startRound(day);
  let roundId = resume?.round || null;
  net.roundNow()?.then(r => { if (r) roundId = r.id; });
  // the checkpoint, every second while the round runs and when the page goes away
  const checkpoint = () => {
    const st = handle?.state?.();
    if (st?.running && view === 'game' && app.contains(screen)) noteRound({ day, round: roundId, t: st.t, score: st.score, goal: st.goal, level: st.level });
  };
  const cpTimer = setInterval(checkpoint, 1000);
  addEventListener('pagehide', checkpoint);
  document.addEventListener('visibilitychange', checkpoint);
  const stopCheckpoint = () => { clearInterval(cpTimer); removeEventListener('pagehide', checkpoint); document.removeEventListener('visibilitychange', checkpoint); forgetRound(); };
  gameFamily?._destroy();
  const fam2 = gameFamily = createFamily(day);
  fam2._useCrowd(crowd);
  let handle = null;
  handle = runGame(game, screen, {
    family: fam2,
    autostart,
    resumeFrom: resume,
    title: gameTitle(day, game),
    footer: crowd.el,
    badge: h('div', { class: 'game-me' }, avatar(store.player(), 50)),
    onPoints: n => {
      score += n;
      crowd.cheer(n >= 5);
      const t = performance.now();
      if (t - lastStatus > 600) { lastStatus = t; status(); }
    },
    onStep: g => { goalNow = g; lastStatus = performance.now(); status(); },
    onQuit: () => {
      // left with 🏠: the points so far are kept all the same
      const st = handle?.state?.();
      stopCheckpoint();
      if (st) bankRound(day, st.score, st.goal >= (game.goal?.n || 10));
      offPresence(); fam2._destroy(); crowd.destroy(); sfx.tap(); renderCalendar();
    },
    onGoal: () => { crowd.cheer(true); status(); },
    onFinish: (points, done) => {
      const mates = fam2.roundScores();
      stopCheckpoint();
      offPresence();
      fam2._destroy();
      crowd.cheer(true);
      const c = crowd;
      setTimeout(() => c.destroy(), 1500);
      status('result', points);
      showResult(day, game, points, done, together, group, mates);
    },
  });
  return handle;
}

/** Watch a relative's round live (see watch.js). */
function startWatch(m) {
  // never while playing my own round: that round stays mine until it ends
  if (view === 'game' && !document.querySelector('.overlay .result-points')) return;
  sfx.tap();
  closeOverlays();
  enteringScreen();
  view = 'watch';
  crowd = null;
  document.querySelector('.devbar')?.remove();
  let switching = false;
  let leaving = false;
  const handle = { close: () => { leaving = true; w.close(); } };
  const w = watchPlayer(m, app, {
    flyEmoji,
    onSwitch: o => { switching = true; startWatch(o); },
    // the watched relative stopped (or I left): back to the trail, unless
    // another screen already took over
    onClose: () => { if (watchNow === handle) watchNow = null; if (view === 'watch' && !switching && !leaving) renderCalendar(); },
  });
  watchNow = handle;
}

function showResult(day, game, points, done, together = false, group = [], mates = []) {
  const res = store.recordRound(day, points, done);
  if (res.counted) net.submitScore(day, points, done);
  // (a round started together: if everyone in it wins, everyone gets a gold
  // present; the server decides that from the saved scores)

  const hero = done
    ? h('div', { class: 'result-present' + (res.opened ? ' opening' : '') }, h('span', { class: 'emoji gift' }, '🎁'), h('span', { class: 'emoji toy' }, game.icon))
    : h('div', { class: 'result-present not-yet' }, h('span', { class: 'emoji gift' }, '🎁'));

  const note = h('div', { class: 'result-note' });
  if (done && res.onTime) note.append(h('span', { class: 'tag' }, '✅ ', res.opened ? t('presentOpened') : t('alreadyOpen')));
  else if (done && res.counted) note.append(h('span', { class: 'tag fun' }, '⏰ ' + t('latePoints')));
  else if (done) note.append(h('span', { class: 'tag fun' }, '🎈 ' + t('justForFun')));
  else note.append(h('span', { class: 'tag fun' }, t('soClose')));

  // played together: everyone in this round, me included, ranked by score.
  // Their score stays live while they still play (dots), then settles; a
  // present by the face once they reached the goal. Alone: no faces at all.
  const famRow = h('div', { class: 'result-board' });
  const goalN = game.goal?.n || 10;
  const me = store.player().id;
  const known = new Map(mates.map(r => [r.id, r]));
  const ids = [...new Set([...group, ...mates.map(r => r.id)])].filter(id => id !== me && net.member(id));
  const board = together || ids.length > 0;
  const paintRow = () => {
    if (!board) { famRow.replaceChildren(); return; }
    const rows = ids.map(id => {
      const st = net.statusOf(id);
      const live = st && st.day === day && (st.state === 'playing' || st.state === 'result');
      const was = known.get(id) || { score: 0, goal: 0 };
      const r = live ? { score: st.score || 0, goal: Math.max(st.goal || 0, was.goal), playing: st.state === 'playing' } : { ...was, playing: false };
      known.set(id, { score: r.score, goal: r.goal, done: !r.playing });
      return { m: net.member(id), ...r };
    });
    rows.push({ m: store.player(), score: points, goal: done ? goalN : 0, playing: false, me: true });
    rows.sort((a, b) => b.score - a.score || (a.me ? -1 : b.me ? 1 : 0));
    const gold = hero.classList.contains('gold');
    let rank = 0, prev = null;
    famRow.replaceChildren(
      h('div', { class: 'rb-title' }, t('ourRound')),
      ...rows.map((r, i) => {
        if (r.score !== prev) { rank = i + 1; prev = r.score; }
        return h('div', { class: 'rb-row' + (r.me ? ' me' : '') + (rank === 1 && r.score > 0 ? ' first' : '') + (gold ? ' gold' : '') },
          h('span', { class: 'rb-rank' }, String(rank)),
          h('span', { class: 'rb-face' }, avatar(r.m, 36)),
          h('span', { class: 'rb-name' }, displayName(r.m) || ''),
          r.playing
            ? h('span', { class: 'rb-live', title: t('stillPlaying') }, h('i'), h('i'), h('i'))
            : (r.goal >= goalN ? h('span', { class: 'rb-gift emoji' }, '🎁') : null),
          h('span', { class: 'rb-score' + (r.playing ? ' live' : '') }, h('span', { class: 'emoji' }, '⭐'), String(r.score)));
      }));
  };
  paintRow();
  const offRow = board ? net.on('presence', paintRow) : () => {};

  // the gold present arrives once the last one in our round has won too
  const goldNow = () => {
    if (hero.classList.contains('gold')) return;
    hero.classList.add('gold');
    hero.replaceChildren(h('img', { class: 'gold-gift', src: artURL('prizeGold'), alt: '', draggable: 'false' }), h('span', { class: 'emoji toy' }, game.icon));
    note.replaceChildren(h('span', { class: 'tag gold-tag' }, '✨ ', t('goldPresent')));
    celebrate('confetti', 3000);
    sfx.bonus?.();
    paintRow();
  };
  // only the gold of THIS round: the room names everyone in it, me and the ones I started with
  const offGold = net.on('gold', msg => {
    if (!together || !done || msg.type !== 'gold' || msg.day !== day || !overlay.isConnected) return;
    if ([me, ...group].every(id => msg.ids.includes(id))) goldNow();
  });

  const finale = res.opened && day === DAYS;
  const snap = () => askPhoto(day, { hello: t('photoWon'), onSaved: () => photoBtn?.remove() });
  const photoBtn = canAddPhoto(day) ? h('button', { class: 'big-btn blue', onclick: () => { sfx.tap(); snap(); } }, h('span', { class: 'emoji' }, '📷'), h('span', { class: 'btn-word' }, t('photoResult'))) : null;
  const close = () => { offGold(); offRow(); overlay.remove(); };
  const overlay = h('div', { class: 'overlay' },
    h('div', { class: 'card' },
      hero,
      h('div', { class: 'result-points' }, h('span', { class: 'emoji' }, '⭐'), String(points), res.counted && !res.newBest ? h('small', {}, ' 🏅' + res.best) : null),
      note,
      famRow.childElementCount ? famRow : null,
      h('div', { class: 'btn-row' },
        // won the present: now my photo for this door's line in the family album
        photoBtn,
        finale
          ? h('button', { class: 'big-btn emoji pulse', 'aria-label': t('grandTotal'), onclick: () => { close(); renderCalendar(); openJourney(); } }, '🎄')
          // after a round the big green button goes back to the calendar (M); playing again is the small one
          : h('button', { class: 'big-btn play-btn', onclick: () => { close(); sfx.tap(); renderCalendar(); } }, h('span', { class: 'btn-word' }, t('home'))),
      ),
      finale ? null : h('button', { class: 'text-btn', onclick: () => { close(); sfx.tap(); enterLobby(day); } }, t('playAgain')),
    ),
  );
  document.body.append(overlay);
  if (res.opened) celebrate('confetti', 3000);
  // the present is won: the camera comes up by itself (once), for the family line
  if (res.opened && canAddPhoto(day)) setTimeout(() => {
    if (!overlay.isConnected || !canAddPhoto(day)) return;
    snap();
  }, 1800);
}

// ---------------------------------------------------------------- letting newcomers in

/** A newcomer's screen until someone in the family lets them in (checked every few seconds). */
function renderWaiting() {
  const me = store.player();
  app.replaceChildren(h('div', { class: 'screen' },
    h('div', { class: 'card waiting-card' },
      bringToLife(h('div', { class: 'waiting-face' }, avatar(me, 120))),
      h('h2', {}, t('waitTitle')),
      h('p', {}, t('waitText')),
      h('div', { class: 'boot-dots' }, h('i'), h('i'), h('i')),
      h('button', { class: 'text-btn', onclick: () => { sfx.tap(); confirmLeave(); } }, t('waitCancel')))));
}

/** Someone new asked to join: any member can let them in (one card at a time). */
const answered = new Set();
function checkNewcomers() {
  if (isPreview() || view !== 'calendar' || document.querySelector('.overlay, .welcome')) return;
  const m = net.pendingMembers().find(x => !answered.has(x.id));
  if (!m) return;
  answered.add(m.id);
  const close = () => { overlay.remove(); setTimeout(checkNewcomers, 300); };
  const answer = yes => {
    sfx.tap();
    close();
    net.answerNewcomer(m.id, yes).then(() => { if (yes) { sfx.bonus(); celebrate('confetti', 1800); } }).catch(() => answered.delete(m.id));
  };
  const overlay = h('div', { class: 'overlay' },
    h('div', { class: 'card newcomer-card' },
      bringToLife(h('div', { class: 'waiting-face' }, avatar(m, 110))),
      h('h2', {}, t('joinAsk', { name: displayName(m) || t('someone') })),
      h('p', {}, t('joinHint')),
      h('div', { class: 'btn-row' },
        h('button', { class: 'big-btn play-btn', onclick: () => answer(true) }, h('span', { class: 'btn-word' }, t('letIn')))),
      h('button', { class: 'text-btn', onclick: () => answer(false) }, t('notNow'))));
  document.body.append(overlay);
}

net.on('admitted', () => { sfx.bonus(); celebrate('confetti', 2500); renderCalendar(); });
net.on('turnedAway', () => {
  closeOverlays();
  renderCalendar();
  const overlay = h('div', { class: 'overlay' },
    h('div', { class: 'card' }, h('h2', {}, t('turnedAway')),
      h('div', { class: 'btn-row' }, h('button', { class: 'big-btn emoji', 'aria-label': t('close'), onclick: () => overlay.remove() }, '👍'))));
  document.body.append(overlay);
});

/** The one clear button on a door's cards: a play triangle and the word "Play". */
function playBtn(onclick, pulse = false) {
  return h('button', { class: 'big-btn play-btn' + (pulse ? ' pulse' : ''), onclick },
    h('span', { class: 'emoji' }, '▶️'), h('span', { class: 'btn-word' }, t('play')));
}

function totalsLine(t) {
  return h('div', { class: 'member-total' }, h('span', { class: 'emoji' }, '🎁'), String(t.presents), h('small', {}, h('span', { class: 'emoji' }, ' ⭐'), String(t.points)));
}

// ---------------------------------------------------------------- character

function makeCharacter() {
  stopMusic();
  const taken = net.others();
  characterMaker(store.player(), async ch => {
    store.savePlayer(ch);
    renderCalendar();
    net.syncPlayer().then(() => net.refresh()).catch(e => { if (e.status === 409) makeCharacter(); });
  }, { sfx, taken, canCancel: true, onCancel: () => renderCalendar() });
}

/** Names are required: a profile made before that (or without one) is asked for it once it is on screen. */
function checkMyName() {
  const me = store.player();
  if (!me || (me.name || '').trim() || view !== 'calendar' || document.querySelector('.overlay, .welcome')) return;
  askName(me, name => {
    store.savePlayer({ ...store.player(), name });
    if (view === 'calendar') renderCalendar({ toToday: false });
    net.syncPlayer().then(() => net.refresh()).catch(() => {});
  }, { sfx });
}

/** After a family refresh: if someone who joined before me has my face, ask me to pick another (once per visit). */
let faceChecked = false;
function checkMyFace() {
  const me = store.player();
  // (only on the trail: the character maker would take over a game being played)
  if (faceChecked || !me || isPreview() || view !== 'calendar' || document.querySelector('.overlay')) return;
  const members = net.familyData()?.members;
  const mine = members?.find(m => m.id === me.id);
  if (!mine || typeof characters.faceTakenBy !== 'function') return;
  faceChecked = true;
  const earlier = members.filter(m => m.id !== me.id && m.created < mine.created);
  if (characters.faceTakenBy(me.face, earlier)) makeCharacter();
}

// ---------------------------------------------------------------- family tree, ranking, totals

/** Our journey: the big show of the whole December (journey.js), with
 *  everyone's presents and points, and every photo. */
function openJourney() {
  const data = net.familyData();
  const meId = store.player()?.id;
  const members = data?.members?.length ? [...data.members] : [];
  if (store.player() && !members.some(m => m.id === meId)) members.push(store.player());
  const list = members.map(m => m.id === meId
    ? { m: { ...m, ...store.player() }, me: true, presents: store.presents(), points: store.total(), won: Array.from({ length: 24 }, (_, d) => !!(store.dayRecord(d + 1).done || net.dayOf(m.id, d + 1)?.d)) }
    : { m, me: false, ...net.memberTotal(m.id), won: Array.from({ length: 24 }, (_, d) => !!net.dayOf(m.id, d + 1)?.d) });
  playJourney({ members: list, days: journeyDays(), print: journeyPrint,
    onMemories: journeyDays().length ? playMemories : null, onCollage: journeyDays().length ? playCollage : null });
}

/** My profile (tap my own face): my character and everything about my
 *  account here. Each action is a big picture button with a short label. */
function showProfile() {
  const me = store.player();
  if (!me) return;
  const code = net.familyCode();
  const famName = net.familyData()?.family?.name;
  const close = () => overlay.remove();
  const then = fn => () => { sfx.tap(); close(); fn(); };
  const action = (icon, label, onclick, cls = '') => h('button', { class: 'profile-action ' + cls, onclick },
    h('span', { class: 'emoji' }, icon), h('span', {}, label));
  const overlay = h('div', { class: 'overlay', onpointerdown: e => { if (e.target === overlay) close(); } },
    h('div', { class: 'card profile' },
      h('div', { class: 'profile-me' }, avatar(me, 96)),
      h('h2', {}, displayName(me)),
      code ? h('p', { class: 'profile-fam' }, '🏠 ', famName || t('yourFamily'), ' · ', h('b', {}, code)) : '',
      me.pin ? pinLine(me.pin) : '',
      // my photos in the family album
      photosStrip(me.id) || '',
      h('div', { class: 'profile-actions' },
        action('🎫', t('ticketTitle'), then(() => showMyTicket())),
        action('✏️', t('editCharacter'), then(() => makeCharacter())),
        code ? action('🔗', t('inviteFamily'), then(() => inviteCard(code))) : '',
        action('🔒', me.pin ? t('changePin') : t('setPin'), then(() => askSetPin(() => renderCalendar()))),
        action('🏠', t('addFamily'), then(() => familyOnboarding(null, { switching: true }))),
        code ? action('👋', t('leaveFamily', { code }), then(() => confirmLeave()), 'warn') : ''),
      langPicker(() => { sfx.tap(); close(); showProfile(); }, 'profile-lang'),
      h('div', { class: 'btn-row' }, h('button', { class: 'big-btn emoji', 'aria-label': t('close'), onclick: close }, '👍'))));
  document.body.append(overlay);
}

// ---------------------------------------------------------------- live events

// a present won elsewhere (a gold one from a round together, or on my other
// device) owes its photo too: ask once it is known here
net.on('gold', () => { if (view === 'calendar') setTimeout(askOwedPhoto, 1600); });
onPhotos(() => { if (view === 'calendar') setTimeout(askOwedPhoto, 1600); });

net.on('family', () => {
  if (view === 'boot') return;   // boot() draws once everything is in
  if (topTotal) topTotal.textContent = String(store.presents());
  refreshCalendar();
  checkMyName();
  floatNewHugs();
  checkMyFace();
  checkNewcomers();
});

// someone just started a round: offer to watch them
const wasPlaying = new Set();
net.on('presence', list => {
  const me = store.player()?.id;
  for (const o of list) {
    const playing = o.state === 'playing' && o.day;
    if (playing && !wasPlaying.has(o.id) && o.id !== me && view === 'calendar') {
      const m = net.member(o.id);
      if (m) {
        toast(m, h('span', { class: 'emoji' }, gameFor(o.day)?.icon || '🎮'), h('span', { class: 'emoji big' }, '👀'), () => startWatch(m));
        sfx.bell();
      }
    }
  }
  wasPlaying.clear();
  for (const o of list) if (o.state === 'playing' && o.day) wasPlaying.add(o.id);
  // someone is waiting in a door's lobby: offer to join them
  for (const o of list) {
    const inLobby = o.state === 'lobby' && o.day;
    // (while only watching someone too: tapping it leaves the watch for the lobby)
    if (inLobby && !wasInLobby.has(o.id) && o.id !== me && (view === 'calendar' || view === 'watch')) lobbyToast(o, true);
  }
  wasInLobby.clear();
  for (const o of list) if (o.state === 'lobby' && o.day) wasInLobby.add(o.id);
  // presence comes often while someone plays (score, goal, seconds): redraw the
  // whole calendar only when who is online / what they play changes, otherwise
  // just the small family strip
  const sig = list.map(o => o.id + ':' + o.state + ':' + (o.day || '')).sort().join('|');
  if (sig !== presenceSig) { presenceSig = sig; refreshCalendar(); return; }
  if (view !== 'calendar' || document.querySelector('.overlay')) return;
  const strip = document.querySelector('.trail-head .family-strip-wrap') || document.querySelector('.trail-head .family-strip');
  if (strip) strip.replaceWith(familyStrip());
});
let presenceSig = '';
const wasInLobby = new Set();
const lobbyToasted = new Map(); // "id:day" -> when I last showed it (presence can flicker as others join)

/** A relative waits in the lobby of a door I can play: their face, the game, a wave; tap to join. */
function lobbyToast(o, once = false) {
  const m = net.member(o.id);
  if (!m || !store.isUnlocked(o.day) || !gameFor(o.day) || store.blockedBy(o.day)) return;
  const key = o.id + ':' + o.day;
  if (once && Date.now() - (lobbyToasted.get(key) || 0) < 3 * 60e3) return;
  lobbyToasted.set(key, Date.now());
  toast(m, h('span', { class: 'emoji' }, gameFor(o.day).icon), h('span', { class: 'toast-text' }, t('lobbyJoin')), h('span', { class: 'emoji big' }, '👋'), () => enterLobby(o.day));
  sfx.bell();
}

net.on('scored', msg => {
  const m = net.member(msg.from);
  if (!m || msg.from === store.player()?.id) return;
  const g = gameFor(msg.day);
  if (view === 'game') { crowd?.react(m.id, '🎉'); return; }
  if (msg.done && msg.onTime) toast(m, h('span', { class: 'emoji' }, g?.icon || '🎮'), h('span', { class: 'emoji big' }, '🎁'));
  else toast(m, h('span', { class: 'emoji' }, g?.icon || '🎮'), h('b', {}, '⭐ ' + msg.points));
  sfx.chime();
});

net.on('cheer', msg => {
  const me = store.player()?.id;
  const from = net.member(msg.from);
  if (!from || msg.from === me) return;
  if (msg.to === me || !msg.to) {
    if (view === 'game' && crowd) {
      crowd.react(from.id, msg.emoji);
      gameFamily?._cheer(from.id, msg.emoji);
      sfx.chime();
    } else {
      // a wave from a relative waiting in a lobby: come and play together
      const st = net.statusOf(from.id);
      if (msg.emoji === '👋' && st?.state === 'lobby' && st.day && (view === 'calendar' || view === 'watch')) { lobbyToast(st); return; }
      // a relative's face floats by with the hug; it waits in the mailbox too
      floatHug(from, msg.emoji);
      if (msg.emoji !== NUDGE) {
        liveHugs.push({ from_id: from.id, emoji: msg.emoji, created: Date.now() });
        updateMail();
      }
      sfx.chime();
    }
  } else if (view === 'calendar') {
    // someone cheered someone else: show it on the family strip
    const target = document.querySelector(`.fam-member[data-id="${msg.to}"]`);
    const src = document.querySelector(`.fam-member[data-id="${msg.from}"]`);
    if (target) {
      const r = (src || target).getBoundingClientRect();
      flyEmoji(msg.emoji, r.left + r.width / 2, r.top + r.height / 2, target, 34);
    }
  }
});

/** The same hug from the same person, sent again and again, shows once with a count. */
function groupHugs(list) {
  const map = new Map();
  for (const x of list) {
    const k = x.from_id + '|' + x.emoji;
    const g = map.get(k);
    if (g) { g.count++; g.created = Math.max(g.created, x.created); } else map.set(k, { from: x.from_id, emoji: x.emoji, count: 1, created: x.created });
  }
  return [...map.values()].sort((a, b) => b.created - a.created);
}

// hugs that came live while the site was open (they are not saved for later)
const liveHugs = [];
const HUGS_SEEN = 'xmas-advent:hugs-seen';     // mailbox opened up to here
const HUGS_FLOATED = 'xmas-advent:hugs-floated'; // already floated by up to here
function readNum(key) { try { return Number(localStorage.getItem(key)) || 0; } catch { return 0; } }
function writeNum(key, n) { try { localStorage.setItem(key, String(n)); } catch { /* ignore */ } }

/** The top-bar mailbox shows up with a small count while hugs wait unread. */
function updateMail() {
  if (!mailBtn) return;
  const n = unreadHugs().length;
  const was = mailCount;
  mailCount = n;
  mailBtn.hidden = !n;
  if (!n) return;
  mailBtn.lastChild.textContent = n > 9 ? '9+' : String(n);
  // a little wiggle when a new hug lands in it
  if (n > was) { mailBtn.classList.remove('got'); void mailBtn.offsetWidth; mailBtn.classList.add('got'); }
}
let mailCount = 0;

/** Hugs I have not looked at in the mailbox yet. */
function unreadHugs() {
  const seen = readNum(HUGS_SEEN);
  return [...(net.familyData()?.hugs || []), ...liveHugs].filter(x => x.created > seen);
}

/** Hugs left while I was away float by once, gently, one after another. */
function floatNewHugs() {
  const hugs = net.familyData()?.hugs || [];
  if (!hugs.length || view !== 'calendar') return;
  const done = Math.max(readNum(HUGS_FLOATED), readNum(HUGS_SEEN));
  const fresh = hugs.filter(x => x.created > done);
  if (!fresh.length) return;
  writeNum(HUGS_FLOATED, Math.max(...fresh.map(x => x.created)));
  groupHugs(fresh).slice(0, 5).forEach((g, i) => {
    const m = net.member(g.from);
    if (m) floatHug(m, g.emoji, 600 + i * 1400);
  });
}

/** The mailbox: every hug I got, tap one to send the same back. */
function showHugs() {
  const fresh = unreadHugs();
  if (!fresh.length || document.querySelector('.overlay')) return;
  sfx.tap();
  writeNum(HUGS_SEEN, Math.max(...fresh.map(x => x.created)));
  liveHugs.length = 0;
  const close = () => overlay.remove();
  const overlay = h('div', { class: 'overlay', onpointerdown: e => { if (e.target === overlay) close(); } },
    h('div', { class: 'card' },
      h('div', { class: 'big-icon emoji' }, '📮'),
      h('div', { class: 'hug-list' }, ...groupHugs(fresh).slice(0, 12).map(g => {
        const m = net.member(g.from);
        if (!m) return null;
        // tap a hug to send the same one back
        const btn = h('button', { class: 'hug', 'aria-label': t('sendBack') + ': ' + displayName(m), onclick: ev => {
          if (btn.classList.contains('sent')) return;
          sendCheer(m, g.emoji);
          sfx.chime();
          btn.classList.add('sent');
          btn.querySelector('.hug-back').textContent = '✅';
          flyEmoji(g.emoji, ev.clientX, ev.clientY, btn.querySelector('.avatar') || btn);
        } }, avatar(m, 56), h('span', { class: 'emoji' }, g.emoji),
          g.count > 1 ? h('b', { class: 'hug-count' }, '×' + g.count) : null,
          h('span', { class: 'hug-back emoji' }, '↩️'));
        return btn;
      })),
      h('p', { class: 'hug-hint' }, t('tapToSendBack')),
      h('div', { class: 'btn-row' }, h('button', { class: 'big-btn emoji', 'aria-label': t('thanks'), onclick: close }, '🥰'))));
  document.body.append(overlay);
  updateMail();
}

// ---------------------------------------------------------------- preview (dev)

function renderDevBar() {
  document.querySelector('.devbar')?.remove();
  if (!isPreview()) return;
  const sel = h('select', { 'aria-label': t('pretendDate') });
  const real = new Date();
  const y = store.seasonYear(real);
  const opts = [['', t('realDate')], [`${y}-11-30`, t('nov30')]];
  for (let d = 1; d <= 26; d++) opts.push([`${y}-12-${String(d).padStart(2, '0')}`, t('dec', { n: d })]);
  const cur = previewDate();
  const curIso = cur ? `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}` : '';
  for (const [v, label] of opts) sel.append(h('option', { value: v, selected: v === curIso }, label));
  sel.addEventListener('change', () => { setPreviewDate(sel.value); renderCalendar(); });
  const bar = h('div', { class: 'devbar' },
    h('b', {}, 'PREVIEW'), sel,
    h('button', { onclick: () => { store.resetAll(); location.reload(); } }, t('clearTest')),
    h('button', { onclick: () => { exitPreview(); location.href = location.pathname; } }, t('exit')),
  );
  document.body.append(bar);
}

function askPreviewPass() {
  const input = h('input', { class: 'name-input', type: 'password', placeholder: t('passphrase'), autocomplete: 'off' });
  const msg = h('p', {}, t('previewIntro'));
  const go = async () => {
    if (await unlockPreview(input.value)) { location.href = location.pathname; }
    else { msg.textContent = t('previewWrong'); input.value = ''; input.focus(); }
  };
  input.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  const overlay = h('div', { class: 'overlay' },
    h('div', { class: 'card' }, h('h2', {}, t('previewTitle')), msg, input,
      h('div', { class: 'btn-row' },
        h('button', { class: 'big-btn red emoji', 'aria-label': t('cancel'), onclick: () => { location.href = location.pathname; } }, '✖️'),
        h('button', { class: 'big-btn emoji', 'aria-label': t('unlock'), onclick: go }, '🔓'))));
  document.body.append(overlay);
  setTimeout(() => input.focus(), 50);
}

// ---------------------------------------------------------------- boot

// a fresh page load (or refresh) always starts at the top of the trail
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
boot();

/** The trail only shows once the family (and who is online) has arrived and
 *  the fonts are in, so nobody pops in and nothing jumps; until then the
 *  loading star from index.html stays up. Never longer than a few seconds. */
async function boot() {
  const member = store.player() && net.familyCode() && !isPreview() && !previewRequested();
  if (member) {
    view = 'boot';   // family/presence events don't draw anything yet
    net.connect();
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const presence = new Promise(r => { const off = net.on('presence', () => { off(); r(); }); });
    const fonts = document.fonts ? Promise.all(['700 1em Fraunces', '800 1em Nunito', '600 1em Nunito'].map(f => document.fonts.load(f).catch(() => {}))) : null;
    const opened = [];
    for (let d = 1; d <= DAYS; d++) if (store.isUnlocked(d)) opened.push(d);
    // the photos too, so the line of best photos is there from the first paint
    await Promise.race([Promise.all([net.refresh().then(() => loadPhotos()), Promise.race([presence, wait(1500)]), fonts, story.loadStory(opened)]), wait(5000)]);
    view = 'calendar';
  }
  renderCalendar({ toToday: false });
  resumeRound();
  const el = document.getElementById('boot');
  if (el) { el.classList.add('gone'); setTimeout(() => el.remove(), 400); }
  afterBoot(member);
}

function afterBoot(fetched) {
  if (previewRequested() && !isPreview()) askPreviewPass();
  else if (store.player()) {
    const code = net.codeFromUrl();
    if (code && net.familyCode() && code !== net.familyCode()) familyOnboarding(code, { switching: true });   // an invite to another family
    if (net.familyCode() && !fetched) { net.refresh(); net.connect(); }
    // players from before PINs existed: ask once per visit
    if (net.familyCode() && !store.player().pin && !(code && code !== net.familyCode())) askSetPin(null, { canSkip: true });
  }
  // the family arrived while the star was up: the checks its arrival runs
  if (fetched && net.familyData()) { checkMyName(); floatNewHugs(); checkMyFace(); checkNewcomers(); }
  // the family's photos: yesterday's vote can't wait (it can't be skipped)
  // then a photo still owed: once a door's present is won, its photo is
  // required, so it's asked for again on every visit until it hangs there
  loadPhotos().then(() => {
    if (view !== 'calendar' || document.querySelector('.overlay')) { askOwedPhoto(); return; }
    const v = pendingVote();
    if (v) { askVote(v, askOwedPhoto); return; }
    askOwedPhoto();
  });
}

// A photo still owed comes back whenever the calendar is on screen: at the
// start, after the vote, after a game, after any other card (the ticket, a
// name...) is closed. It waits for those cards rather than being lost to them.
let owedT = 0;
function askOwedPhoto() {
  clearTimeout(owedT);
  if (!photosReady() || view !== 'calendar') return;
  const d = owedPhoto();
  if (!d) return;
  if (document.querySelector('.overlay')) { owedT = setTimeout(askOwedPhoto, 2000); return; }
  askPhoto(d, { hello: t('photoStill') });
}
// New photos from relatives: their faces float by with a camera (like hugs,
// never in the way), and the first time this visit a small "3 new photos"
// sign in the trail head leads to the newest door's string.
function photoNews() {
  const code = net.familyCode();
  if (!code || !photosReady()) return;
  const key = PHOTOS_SEEN + code;
  let seen = null;
  try { seen = localStorage.getItem(key); } catch { /* no storage: no news */ return; }
  const ps = othersPhotos();
  const newest = Math.max(0, ...ps.map(p => p.at || 0));
  // the first visit: everything so far counts as seen
  if (seen === null) { writeNum(key, newest); return; }
  const fresh = ps.filter(p => (p.at || 0) > Number(seen));
  if (!fresh.length) return;
  writeNum(key, newest);
  const who = [...new Set(fresh.map(p => p.id))];
  who.slice(0, 5).forEach((id, i) => { const m = net.member(id); if (m) floatHug(m, '📷', 400 + i * 1200); });
  if (photoNewsShown || view !== 'calendar') return;
  photoNewsShown = true;
  const day = Math.max(...fresh.map(p => p.day));
  // a small pill floats up at the bottom: never blocks, fades by itself
  const bye = () => { sign.classList.add('gone'); setTimeout(() => sign.remove(), 600); };
  const sign = h('button', { class: 'photo-news', onclick: () => {
    sfx.tap();
    bye();
    const target = document.querySelector(`.stop[data-day="${day}"] .day-photos`) || document.querySelector(`.stop[data-day="${day}"]`);
    target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } }, h('span', { class: 'news-faces' }, ...who.slice(0, 3).map(id => net.member(id)).filter(Boolean).map(m => avatar(m, 28))),
    h('span', { class: 'emoji' }, '📷'), ' ', t(fresh.length === 1 ? 'newPhoto' : 'newPhotos', { n: fresh.length }));
  document.body.append(sign);
  setTimeout(bye, 15000);
}

// photos come and go live: patch the strings of photos in place (a full
// redraw waits while a card is open, so the strings are kept fresh anyway)
onPhotos(() => {
  if (view !== 'calendar') return;
  for (const stop of document.querySelectorAll('.stop[data-day]')) {
    const day = Number(stop.dataset.day);
    const page = stop.querySelector(':scope > .story');
    if (!page || !store.isUnlocked(day)) continue;
    const old = page.querySelector('.day-photos');
    const line = dayLine(day);
    if (old && line) old.replaceWith(line); else if (old) old.remove(); else if (line) page.append(line);
  }
  photoNews();
  const top = document.querySelector('.trail-head .winners-line');
  const fresh = winnersLine();
  if (top && fresh) top.replaceWith(fresh); else if (top) top.remove(); else if (fresh) document.querySelector('.trail-head')?.append(fresh);
});
