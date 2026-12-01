// Today's family tree: the shared goal of the day. One bulb per family member
// on a little Christmas tree under the family strip. A bulb lights up (with
// their face) once they've earned today's present in its own 24 hours (just
// playing doesn't count); when everyone has, the star on top lights up and the family
// celebrates. Tap the tree (or the 🎁 at the top) for the family tree card:
// everyone's face hanging on a big tree, their presents, my presents, and a
// friendly nudge for whoever hasn't earned it yet: a 🔔 in the app, or a WhatsApp /
// text message with the link.

import { h, celebrate } from './fx.js';
import { sfx } from './audio.js';
import { avatar, displayName } from './character.js';
import { bigTree } from './decor.js';
import { artURL } from './art.js';
import { bringToLife } from './life.js';
import { gameFor } from './games/index.js';
import { t, gameTitle } from './i18n.js';
import * as net from './net.js';
import * as store from './store.js';

export const NUDGE = '🔔';

/** Who played today's door: [{ m, played, opened, me }], or null without a door today or a family. */
export function todayStatus(day = store.todayDoor()) {
  const data = net.familyData();
  if (!day || !data?.members || data.members.length < 2) return null;
  const meId = store.player()?.id;
  return data.members.map(m => {
    const r = net.dayOf(m.id, day);
    // only earning today's present counts: just playing changes nothing
    return { m, played: !!r?.d, opened: !!r?.d, me: m.id === meId };
  });
}

// bulb spots on the tree, top to bottom (x, y as fractions of the tree box)
const SPOTS = [[.5, .3], [.36, .46], [.64, .46], [.28, .62], [.5, .6], [.72, .62], [.2, .8], [.4, .78], [.6, .78], [.8, .8], [.5, .9], [.3, .92], [.7, .92]];

/** The tree element for the calendar, or null. onPlay(day) starts today's game. */
export function todayTree({ onPlay }) {
  const day = store.todayDoor();
  const list = todayStatus(day);
  if (!list) return null;
  const played = list.filter(x => x.played).length;
  const all = played === list.length;

  const tree = h('div', { class: 'tt-tree' + (all ? ' all' : '') },
    h('div', { class: 'tt-green' }),
    h('div', { class: 'tt-star emoji' }, '⭐'));
  const shown = list.slice(0, SPOTS.length);
  shown.forEach((x, i) => {
    // spread the bulbs over the whole tree, top to bottom
    const [u, v] = SPOTS[shown.length < 2 ? 4 : Math.round(i * (SPOTS.length - 1) / (shown.length - 1))];
    const b = h('div', { class: 'tt-bulb' + (x.played ? ' on' : ''), style: { left: u * 100 + '%', top: v * 100 + '%' } }, avatar(x.m, 28));
    b.style.setProperty('--c', x.m.color);
    tree.append(b);
  });

  const jar = net.jarOf(day);
  const el = h('button', { class: 'today-tree', 'aria-label': t('treeTitle'), onclick: () => { sfx.tap(); familyCard({ onPlay }); } },
    tree,
    h('div', { class: 'tt-info' },
      h('div', { class: 'tt-count' }, h('b', {}, played), '/' + list.length),
      h('div', { class: 'tt-faces' }, ...list.filter(x => !x.played).slice(0, 4).map(x => avatar(x.m, 26))),
      jar ? h('div', { class: 'tt-jar' }, h('span', { class: 'emoji' }, '⭐'), String(jar)) : null,
      all ? h('div', { class: 'tt-all emoji' }, '🎉') : h('div', { class: 'tt-nudge emoji' }, NUDGE)));

  if (all) celebrateOnce(day);
  return el;
}

function celebrateOnce(day) {
  const k = `xmas-advent:allplayed:${store.seasonYear()}-${day}:${net.familyCode()}`;
  try {
    if (localStorage.getItem(k)) return;
    localStorage.setItem(k, '1');
  } catch { return; }
  setTimeout(() => { celebrate('confetti', 3500); sfx.win(); }, 400);
}

/** The message sent to someone who hasn't played yet. */
function nudgeText(m, day) {
  const g = gameFor(day);
  return t('nudgeText', { name: displayName(m), game: g ? gameTitle(day, g) : '' }) + '\n' + net.inviteLink();
}

// ---------------------------------------------------------------- the family tree card

/** Everyone in the family, with today's door and their presents so far:
 *  [{ m, played, opened, me, presents, points }]. played is null without a door today. */
function familyList(day) {
  const data = net.familyData();
  const meId = store.player()?.id;
  const members = data?.members?.length ? data.members : (store.player() ? [store.player()] : []);
  return members.map(m => {
    const me = m.id === meId;
    const r = day ? net.dayOf(m.id, day) : null;
    const total = me ? { presents: store.presents(), points: store.total() } : net.memberTotal(m.id);
    // played = earned today's present (just playing changes nothing)
    return { m, me, played: day ? !!r?.d : null, opened: !!r?.d, presents: total.presents, points: total.points };
  });
}

// Where faces hang on the tree drawing (its box is 220 x 272, the green part
// from y 42 down to about 228): a little pyramid, more faces in each row going
// down, stacked up from the bottom branches. We try 1 to 8 rows and keep the
// layout with the biggest faces that still fit inside the tree.
const treeWidth = y => (y - 42) / 186 * 196;
function rowsOf(n, R) {
  const w = Array.from({ length: R }, (_, i) => i + 1.5), sum = w.reduce((a, b) => a + b, 0);
  const rows = w.map(x => Math.max(1, Math.floor(n * x / sum)));
  for (let i = R - 1, left = n - rows.reduce((a, b) => a + b, 0); left > 0; i = (i + R - 1) % R, left--) rows[i]++;
  return rows.reduce((a, b) => a + b, 0) === n ? rows.sort((a, b) => a - b) : null;
}
function fitRows(rows) {
  const r = rows.length;
  for (let size = 46; size >= 14; size *= 0.96) {
    const step = Math.max(size * 1.12, Math.min(62, 116 / Math.max(1, r - 1)));
    const ys = rows.map((_, i) => (r === 1 ? 160 : 200) - (r - 1 - i) * step);
    if (ys[0] - size / 2 >= 64 && rows.every((c, i) => (c - 1) * size * 1.14 + size * 0.95 <= treeWidth(ys[i]))) return { size, ys };
  }
  return null;
}
/** ways to split n faces into rows that never get shorter going down */
function* splits(n, min = 1, rows = []) {
  if (!n) { yield rows; return; }
  if (rows.length >= 8) return;
  for (let c = min; c <= n; c++) yield* splits(n - c, c, [...rows, c]);
}
function faceSpots(n) {
  let best = null;
  const tries = n <= 14 ? splits(n) : Array.from({ length: 8 }, (_, R) => rowsOf(n, R + 1)).filter(Boolean);
  for (const rows of tries) {
    const fit = fitRows(rows);
    if (!fit) continue;
    // bigger faces win; on a tie, the more pyramid-like shape, then fewer rows
    let shape = 0;
    for (let i = 1; i < rows.length; i++) shape += rows[i] - rows[i - 1] === 1 ? 1 : rows[i] === rows[i - 1] ? -1 : 0.5;
    if (!best || fit.size > best.size + 0.5 || (fit.size > best.size - 0.5 && shape > best.shape)) best = { rows, shape, ...fit };
  }
  if (!best) best = { rows: [n], size: 14, ys: [206] };
  const spots = [];
  best.rows.forEach((c, i) => {
    for (let j = 0; j < c; j++) spots.push([(110 + (j - (c - 1) / 2) * best.size * 1.14) / 220, best.ys[i] / 272]);
  });
  return { spots, size: best.size / 220 };
}

/** The family's Christmas tree with everyone's face hanging on it: bright once
 *  they've played today's door, asleep until then. The star lights when everyone has. */
export function faceTree(list, { allLit = false, gifts = null } = {}) {
  const everyone = allLit || (list.length > 1 && list.every(x => x.played));
  const box = h('div', { class: 'ft-tree' + (everyone ? ' all' : '') }, bringToLife(bigTree(everyone, { bare: true, gifts }), 'gift'));
  const { spots, size } = faceSpots(list.length);
  list.forEach((x, i) => {
    const [u, v] = spots[i];
    const on = allLit || x.played !== false;
    // each face is a share of the tree's width, so it fits any screen
    const pic = avatar(x.m, 48);
    Object.assign(pic.style, { width: '100%', height: 'auto', aspectRatio: '1' });
    const face = h('div', { class: 'ft-face' + (on ? ' on' : '') + (x.me ? ' me' : ''), style: { left: u * 100 + '%', top: v * 100 + '%', width: size * 100 + '%', animationDelay: i * 0.06 + 's' } },
      h('i', { class: 'ft-string' }), pic);
    face.style.setProperty('--c', x.m.color || '#f2c14e');
    if (x.played === false) face.append(h('span', { class: 'ft-zz emoji' }, '💤'));
    box.append(face);
  });
  return box;
}

/** My presents, one slot per door. */
export function giftGrid() {
  const grid = h('div', { class: 'gift-grid' });
  for (let d = 1; d <= store.DAYS; d++) {
    const r = store.dayRecord(d);
    if (r.done) grid.append(bringToLife(h('div', { class: 'gift-slot got' + (r.gold ? ' gold' : ''), style: { animationDelay: d * 0.03 + 's' } },
      r.gold ? h('img', { class: 'gold-gift', src: artURL('prizeGold'), alt: '', draggable: 'false' }) : h('span', { class: 'emoji' }, '🎁'), String(r.best)), 'gift'));
    else grid.append(h('div', { class: 'gift-slot' }, String(d)));
  }
  return grid;
}

/** The family tree card: everyone's face on the tree (lit once they've played
 *  today), then each of us with our presents, a ▶️ for me and a nudge for the
 *  rest, and my own presents. Opened from the tree on the calendar and the 🎁. */
export function familyCard({ onPlay }) {
  const day = store.todayDoor();
  const list = familyList(day);
  if (!list.length) return;
  const close = () => overlay.remove();
  const goal = day && list.length > 1;
  const played = list.filter(x => x.played).length;
  const sum = list.reduce((a, x) => a + x.presents, 0);
  const g = day ? gameFor(day) : null;

  const ranked = [...list].sort((a, b) => b.presents - a.presents || b.points - a.points);
  const medals = ['🥇', '🥈', '🥉'];
  const rows = ranked.map((x, i) => {
    // the top three wear a medal on their face
    const pic = h('span', { class: 'tt-pic' }, avatar(x.m, 42), x.presents && medals[i] ? h('span', { class: 'tt-medal emoji' }, medals[i]) : null);
    const row = h('div', { class: 'tt-row' + (x.me ? ' me' : '') },
      pic,
      h('span', { class: 'tt-name' }, displayName(x.m)),
      h('span', { class: 'tt-pts' },
        h('span', { class: 'tt-gifts' }, h('span', { class: 'emoji' }, '🎁'), String(x.presents)),
        h('span', { class: 'tt-score' }, h('span', { class: 'emoji' }, '⭐'), String(x.points))));
    const act = h('span', { class: 'tt-act' });
    if (x.played === false && x.me) act.append(h('button', { class: 'big-btn emoji pulse tt-play', 'aria-label': t('start'), onclick: () => { close(); onPlay(day); } }, '▶️'));
    else if (x.played === false && goal) {
      const text = nudgeText(x.m, day);
      const bell = h('button', { class: 'cheer-btn emoji', 'aria-label': t('nudge'), onclick: () => {
        net.cheer(x.m.id, NUDGE);
        sfx.bell();
        bell.textContent = '✅';
        bell.disabled = true;
      } }, NUDGE);
      act.append(bell,
        h('a', { class: 'cheer-btn emoji', 'aria-label': t('shareWhatsApp'), href: 'https://wa.me/?text=' + encodeURIComponent(text), target: '_blank', rel: 'noopener' }, '💬'),
        h('a', { class: 'cheer-btn emoji', 'aria-label': t('shareSms'), href: 'sms:?&body=' + encodeURIComponent(text) }, '✉️'));
    }
    if (act.childNodes.length) row.append(act);
    return row;
  });

  const overlay = h('div', { class: 'overlay', onpointerdown: e => { if (e.target === overlay) close(); } },
    h('div', { class: 'card tt-card' },
      h('h2', {}, t(goal ? 'treeTitle' : 'presentsTree')),
      goal ? h('p', { class: 'tt-sub' }, (g ? g.icon + ' ' + gameTitle(day, g) + ' · ' : ''), h('b', {}, played), '/' + list.length) : null,
      faceTree(ranked, { gifts: sum }), // the leader hangs at the top
      h('div', { class: 'ft-total', title: t('presentsTree') }, h('span', { class: 'emoji' }, '🎁'), String(sum)),
      h('div', { class: 'tt-list' }, ...rows),
      h('div', { class: 'ft-mine' }, avatar(store.player(), 36), h('span', { class: 'emoji' }, '🎁'), h('b', {}, String(store.presents())), '/' + store.DAYS),
      giftGrid(),
      h('div', { class: 'btn-row' }, h('button', { class: 'big-btn emoji', 'aria-label': t('close'), onclick: close }, '👍'))));
  document.body.append(overlay);
}
