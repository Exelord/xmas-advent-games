// Today's family tree: the shared goal of the day. One bulb per family member
// on a little Christmas tree under the family strip. A bulb lights up (with
// their face, in their colour) once they've played today's door in its own 24
// hours; when everyone has, the star on top lights up and the family
// celebrates. Tap the tree to see who still needs to play and give them a
// friendly nudge: a 🔔 in the app, or a WhatsApp / text message with the link.

import { h, celebrate } from './fx.js';
import { sfx } from './audio.js';
import { avatar, displayName } from './character.js';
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
    return { m, played: !!r, opened: !!r?.d, me: m.id === meId };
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
    const b = h('div', { class: 'tt-bulb' + (x.played ? ' on' : ''), style: { left: u * 100 + '%', top: v * 100 + '%', '--c': x.m.color } }, avatar(x.m, 28));
    if (x.opened) b.append(h('span', { class: 'tt-gift emoji' }, '🎁'));
    tree.append(b);
  });

  const jar = net.jarOf(day);
  const el = h('button', { class: 'today-tree', 'aria-label': t('treeTitle'), onclick: () => { sfx.tap(); treeCard(day, onPlay); } },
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
  return t('nudgeText', { name: displayName(m), game: g ? gameTitle(day, g) : '', icon: g?.icon || '🎄' }) + '\n' + net.inviteLink();
}

/** Who played and who hasn't, with ways to nudge them. */
function treeCard(day, onPlay) {
  const list = todayStatus(day);
  if (!list) return;
  const close = () => overlay.remove();
  const rows = list.map(x => {
    const row = h('div', { class: 'tt-row' + (x.played ? ' played' : '') }, avatar(x.m, 44), h('span', { class: 'tt-name' }, displayName(x.m)));
    if (x.played) row.append(h('span', { class: 'emoji tt-done' }, x.opened ? '🎁' : '✅'));
    else if (x.me) row.append(h('button', { class: 'big-btn emoji pulse tt-play', 'aria-label': t('start'), onclick: () => { close(); onPlay(day); } }, '▶️'));
    else {
      const text = nudgeText(x.m, day);
      const bell = h('button', { class: 'cheer-btn emoji', 'aria-label': t('nudge'), onclick: () => {
        net.cheer(x.m.id, NUDGE);
        sfx.bell();
        bell.textContent = '✅';
        bell.disabled = true;
      } }, NUDGE);
      row.append(bell,
        h('a', { class: 'cheer-btn emoji', 'aria-label': t('shareWhatsApp'), href: 'https://wa.me/?text=' + encodeURIComponent(text), target: '_blank', rel: 'noopener' }, '💬'),
        h('a', { class: 'cheer-btn emoji', 'aria-label': t('shareSms'), href: 'sms:?&body=' + encodeURIComponent(text) }, '✉️'));
    }
    return row;
  });
  const played = list.filter(x => x.played).length;
  const g = gameFor(day);
  const overlay = h('div', { class: 'overlay', onpointerdown: e => { if (e.target === overlay) close(); } },
    h('div', { class: 'card tt-card' },
      h('div', { class: 'big-icon emoji' }, played === list.length ? '🌟' : '🎄'),
      h('h2', {}, t('treeTitle')),
      h('p', {}, g ? g.icon + ' ' + gameTitle(day, g) + ' · ' + played + '/' + list.length : played + '/' + list.length),
      h('div', { class: 'tt-list' }, ...rows),
      h('div', { class: 'btn-row' }, h('button', { class: 'big-btn emoji', 'aria-label': t('done'), onclick: close }, '👍'))));
  document.body.append(overlay);
}
