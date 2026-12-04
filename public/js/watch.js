// Watch live: a grandparent (or anyone) watches a relative's round as it
// happens. The same game runs here in watch mode: their taps are replayed into
// it, their face pops up where they tap, and the score and goal meter show
// their real numbers. Big cheer buttons send cheers straight into their game
// (where a cheer drops a bonus item with the watcher's face).
//
// Nothing here is needed to play: the player never waits for a watcher.

import { h } from './fx.js';
import { sfx, startMusic, stopMusic, level } from './audio.js';
import { runGame } from './engine.js';
import { loadGames, gameFor } from './games/index.js';
import { avatar, displayName } from './character.js';
import { createFamily } from './family.js';
import * as net from './net.js';
import { t } from './i18n.js';

const CHEERS = ['👏', '❤️', '🎉', '⭐', '😘'];

/**
 * Watch `member` play. host: element to render into. onClose(): back to the calendar.
 * Returns { close }.
 */
export function watchPlayer(member, host, { onClose, flyEmoji, onSwitch } = {}) {
  let closed = false;
  let round = null;    // { day, handle, fam }
  let cheersSent = 0;
  const offs = [];

  const face = () => h('div', { class: 'watch-face' }, avatar(member, 62), h('span', { class: 'live-dot' }));

  /** Everyone else playing the same door right now: small faces with their goal
   *  ring; tap one to watch them instead. A watcher sees the whole family round. */
  function othersRow() {
    const row = h('div', { class: 'watch-others' });
    const paint = () => {
      const st = net.statusOf(member.id);
      const day = st?.day;
      const ids = day ? net.onlineList().filter(o => o.id !== member.id && o.state === 'playing' && o.day === day) : [];
      row.replaceChildren(...ids.map(o => {
        const m = net.member(o.id);
        if (!m) return null;
        const goalN = round?.goalN || 10;
        const k = Math.min(1, (o.goal || 0) / goalN);
        const ring = h('div', { class: 'crowd-ring', style: { background: `conic-gradient(#ffd84d ${k * 360}deg, rgba(255,255,255,.18) 0)` } });
        return h('button', { class: 'watch-other', 'aria-label': t('watchLive'), onclick: () => { sfx.tap(); close(); onSwitch?.(m); } }, ring, avatar(m, 40));
      }).filter(Boolean));
    };
    paint();
    offs.push(net.on('presence', paint));
    return row;
  }

  function cheerBar() {
    const target = face();
    const bar = h('div', { class: 'watch-bar' },
      othersRow(),
      target,
      h('div', { class: 'watch-cheers' }, ...CHEERS.map(e => h('button', { class: 'cheer-btn big emoji', 'aria-label': t('cheer') + ' ' + e, onclick: ev => {
        net.cheer(member.id, e);
        cheersSent++;
        sfx.chime();
        flyEmoji?.(e, ev.clientX, ev.clientY, target);
      } }, e))));
    return bar;
  }

  function stopRound() {
    if (!round) return;
    // forget the round first: quitting it calls onQuit, which must not close the whole watch
    const r = round;
    round = null;
    r.handle.quit();
    r.fam._destroy();
  }

  async function startRound(st) {
    stopRound();
    await loadGames([st.day]);
    if (closed) return;
    const game = gameFor(st.day);
    if (!game) return waiting();
    stopMusic();
    if (game.music && level() >= 2) startMusic(game.music, { quiet: true });
    const screen = h('div', { class: 'screen with-crowd watching' });
    host.replaceChildren(screen);
    const fam = createFamily(st.day);
    const handle = runGame(game, screen, {
      family: fam,
      watch: { member, t: st.t || 0 },
      footer: cheerBar(),
      badge: h('div', { class: 'game-me' }, avatar(member, 50)),
      onQuit: () => { if (round?.handle === handle) close(); }, // the 🏠 button; not when the round is swapped out
      onFinish: () => {},
    });
    handle.setHud(st.score || 0, st.goal || 0);
    round = { day: st.day, handle, fam, goalN: game.goal?.n || 10 };
    net.setStatus('watching', st.day, 0, { watch: member.id });
  }

  /** They are between rounds (or not playing yet): show their face and wait. */
  function waiting(last = null) {
    stopRound();
    stopMusic();
    // their round ended: their score; a present they won sits in THEIR hands
    // (by their face), never on its own in the middle as if it were mine
    const result = last
      ? h('div', { class: 'watch-result' },
        last.done ? null : h('span', { class: 'emoji big' }, '🔁'),
        h('b', {}, '⭐ ' + last.score))
      : h('div', { class: 'watch-result' }, h('span', { class: 'emoji big' }, '⏳'));
    host.replaceChildren(h('div', { class: 'screen watch-wait' },
      h('div', { class: 'game-top' }, h('button', { class: 'round-btn emoji', 'aria-label': t('home'), onclick: () => close() }, '🏠')),
      h('div', { class: 'watch-wait-body' },
        h('div', { class: 'watch-big' }, avatar(member, 140), last?.done ? h('span', { class: 'emoji watch-their-gift', 'aria-hidden': 'true' }, '🎁') : null),
        h('h2', {}, displayName(member)),
        result),
      cheerBar()));
    net.setStatus('watching', null, 0, { watch: member.id });
  }

  function onPresence() {
    if (closed) return;
    const st = net.statusOf(member.id);
    if (!st) { close(); return; }
    if (st.state === 'playing' && st.day) {
      if (!round || round.day !== st.day) { startRound(st); return; }
      round.handle.setHud(st.score || 0, st.goal || 0);
      round.handle.sync(st.t || 0);
    } else if (round) {
      const done = Math.max(st.goal || 0, round.lastGoal || 0) >= round.goalN;
      waiting({ score: st.score || 0, done });
    }
    if (round) round.lastGoal = st.goal || 0;
  }

  offs.push(net.on('presence', onPresence));
  offs.push(net.on('live', msg => {
    if (round && msg.from === member.id && msg.day === round.day && msg.k === 'tap') round.handle.replayTap(msg.x, msg.y);
  }));

  function close() {
    if (closed) return;
    closed = true;
    offs.forEach(f => f());
    stopRound();
    stopMusic();
    onClose?.(cheersSent);
  }

  const st = net.statusOf(member.id);
  if (st?.state === 'playing' && st.day) startRound(st); else waiting();
  return { close };
}
