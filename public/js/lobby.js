// The game lobby: the little waiting room in front of a door's game.
//
// Tapping a door brings you here first. You see who from the family is in the
// lobby with you (their faces, a green tick when they are ready) and who else
// is on the site (small faces you can wave at to call them over).
//
//   alone         two buttons: play alone now, or wait for the family
//   with others   everyone taps Ready (no playing alone while others are here)
//   all ready     a big 10 second countdown over the blurred lobby, then the
//                 round starts for everyone at the same moment (the Durable
//                 Object keeps the time)
//   just watch    sit in the lobby with the family without playing; when they
//                 start, you watch their round live (and cheer them on)
//
// Playing together means everyone plays their own round of the same game side
// by side, started together: relatives' faces pop up where they tap, the
// family jar fills from all of them, and the crowd below cheers. Nobody waits
// for a slow connection and a toddler can't spoil grandpa's round.

import { h } from './fx.js';
import { sfx } from './audio.js';
import { avatar, displayName } from './character.js';
import * as net from './net.js';
import * as store from './store.js';
import { t } from './i18n.js';
import { artFor, artURL } from './art.js';

const COUNT = 10;

/**
 * Show the lobby of door `day` inside `host`.
 * onPlay(together, ids): start the round (together: started by the family countdown;
 *   ids: the others who start it with me).
 * onWatch(member): I came only to watch, and `member` just started playing.
 * onHome(): back to the trail.
 * Returns { close }.
 */
export function openLobby(day, host, { game, title, onPlay, onWatch, onHome }) {
  const me = store.player();
  let ready = false;
  let watcher = false;      // I am here only to watch
  let waiting = false;      // tapped "wait for the family" while alone
  let closed = false;
  let tick = null;
  let lastN = null;         // last countdown number shown (a tick sound per number)
  let seen = new Set();     // who was in the lobby last time (a bell when someone new arrives)
  let players = new Set();  // who played in this lobby last time (a watcher follows the first to start)
  const waved = new Set();
  let myGo = null;          // the start time I last heard; kept if the room forgets it in the very last moment
  let seatSig = '', awaySig = '', watchSig = '', btnSig = '';

  const status = () => net.setStatus('lobby', day, 0, { ready, watcher });
  status();

  const pic = artFor(game.icon);
  const gamePic = h('div', { class: 'lobby-game' },
    pic ? h('img', { src: artURL(pic), alt: '', draggable: 'false' }) : h('span', { class: 'emoji' }, game.icon),
    h('span', { class: 'lobby-door' }, String(day)));
  const seats = h('div', { class: 'lobby-seats' });
  const watchers = h('div', { class: 'lobby-watchers' });
  const line = h('p', { class: 'lobby-line' });
  const elsewhere = h('div', { class: 'lobby-elsewhere' });
  const buttons = h('div', { class: 'btn-row lobby-btns' });
  const card = h('div', { class: 'card lobby-card' },
    gamePic,
    h('h2', {}, title || ''),
    seats, line, watchers, elsewhere, buttons);
  // the countdown sits on top of the softly blurred lobby
  const count = h('div', { class: 'lobby-countdown', 'aria-live': 'polite' });
  const screen = h('div', { class: 'screen lobby' },
    h('div', { class: 'game-top' }, h('button', { class: 'round-btn emoji', 'aria-label': t('home'), onclick: () => { sfx.tap(); close(); onHome?.(); } }, '🏠')),
    h('div', { class: 'lobby-wrap' }, card),
    count);
  host.replaceChildren(screen);

  // a big family (12 or more) still fits on a phone: the faces get smaller as the lobby fills
  let faceSize = 84;
  function seat(m, { isMe = false, isReady = false } = {}) {
    return h('div', { class: 'seat' + (isMe ? ' me' : '') + (isReady ? ' ready' : '') },
      h('div', { class: 'seat-face' }, avatar(m, faceSize),
        h('span', { class: 'seat-badge emoji', 'aria-label': isReady ? t('lobbyReady') : t('lobbyNotReady') }, isReady ? '✅' : '⏳')),
      h('b', { class: 'seat-name' }, displayName(m)));
  }
  const emptySeat = () => h('div', { class: 'seat empty', 'aria-hidden': 'true' }, h('div', { class: 'seat-face' }), h('b', { class: 'seat-name' }, ' '));

  const btn = (cls, emoji, label, onclick) =>
    h('button', { class: 'big-btn lobby-btn ' + cls, onclick }, h('span', { class: 'emoji' }, emoji), h('span', { class: 'btn-label' }, label));

  function render() {
    if (closed) return;
    const here = net.lobbyOf(day);
    const withM = list => list.map(o => ({ o, m: net.member(o.id) })).filter(x => x.m);
    const others = withM(here.filter(o => o.id !== me.id && !o.watcher));
    const lookers = withM(here.filter(o => o.id !== me.id && o.watcher));
    const alone = others.length === 0;

    // I only watch: when one of the players I sat with starts, watch their round
    if (watcher) {
      const started = net.onlineList().find(o => players.has(o.id) && o.state === 'playing' && o.day === day);
      const m = started && net.member(started.id);
      if (m) { close(); onWatch?.(m); return; }
    }
    players = new Set(others.map(x => x.o.id));

    // someone new came in: a bell, and the waiting is over
    const ids = new Set(others.map(x => x.o.id));
    for (const id of ids) if (!seen.has(id)) { sfx.bell(); waiting = false; }
    seen = ids;

    // the room's start time; when the first of us starts a hair earlier the room
    // drops it, so in the last second and a half keep counting to the time we know
    let goAt = net.lobbyGo(day);
    if (goAt) myGo = goAt;
    else if (myGo && (ready || watcher) && Date.now() > myGo - 1500) goAt = myGo;
    else myGo = null;
    const left = goAt ? Math.max(0, Math.ceil((goAt - Date.now()) / 1000)) : null;
    if (left === 0 && ready && !watcher) { start(true); return; }
    // left alone (everyone else went home): Ready again once someone comes
    if (alone && ready && left == null) { ready = false; status(); }

    // the seats: the players, me first (unless I only watch); two empty chairs while alone
    const sig = [ready, watcher, ...others.map(({ o }) => o.id + o.ready)].join();
    if (sig !== seatSig) {
      seatSig = sig;
      const n = others.length + (watcher ? 0 : 1);
      faceSize = n <= 3 ? 84 : n <= 6 ? 66 : 52;
      seats.style.setProperty('--face', faceSize + 'px');
      seats.classList.toggle('many', n > 6);
      seats.replaceChildren(...[
        watcher ? null : seat(me, { isMe: true, isReady: ready }),
        ...others.map(({ o, m }) => seat(m, { isReady: o.ready })),
        ...(alone && !watcher ? [emptySeat(), emptySeat()] : [])].filter(Boolean));
    }

    // those who only watch: small faces with an eye
    const lookersAll = [...(watcher ? [me] : []), ...lookers.map(x => x.m)];
    const wSig = lookersAll.map(m => m.id).join();
    if (wSig !== watchSig) {
      watchSig = wSig;
      watchers.replaceChildren(...(lookersAll.length ? [
        h('span', { class: 'lobby-elsewhere-label' }, t('lobbyWatching')),
        h('div', { class: 'lobby-away' }, ...lookersAll.map(m => h('div', { class: 'away-face looking' + (m.id === me.id ? ' me' : '') }, avatar(m, 46), h('span', { class: 'emoji' }, '👀')))),
      ] : []));
    }

    // the big countdown when everyone is ready, over the blurred lobby
    screen.classList.toggle('counting', left != null);
    if (left != null) {
      if (left !== lastN) {
        lastN = left;
        sfx.count();
        count.replaceChildren(...[
          h('span', { class: 'count-num' }, String(left)),
          h('p', { class: 'count-line' }, watcher ? t('lobbyWatchSoon') : t('lobbyStarting')),
          ready && !watcher ? btn('red', '✖️', t('lobbyNotYet'), () => { sfx.tap(); ready = false; status(); render(); }) : null].filter(Boolean));
      }
    } else if (lastN != null) {
      count.replaceChildren();
      lastN = null;
    }
    if (left == null) {
      if (watcher) line.textContent = alone ? t('lobbyWatchAlone') : t('lobbyWatchWait');
      else if (alone) line.textContent = lookers.length ? t('lobbyAudience') : waiting ? t('lobbyWaiting') : t('lobbyAlone');
      else {
        const n = others.filter(x => x.o.ready).length + Number(ready);
        line.textContent = t('lobbyReadyCount', { n, m: others.length + 1 });
      }
    }

    // relatives on the site but not here: tap a face to wave them over
    const away = net.onlineList().filter(o => o.id !== me.id && !(o.state === 'lobby' && o.day === day))
      .map(o => net.member(o.id)).filter(Boolean);
    const aSig = away.map(m => m.id + waved.has(m.id)).join();
    if (aSig !== awaySig) awaySig = aSig, elsewhere.replaceChildren(...(away.length ? [
      h('span', { class: 'lobby-elsewhere-label' }, t('lobbyCall')),
      h('div', { class: 'lobby-away' }, ...away.map(m => h('button', {
        class: 'away-face' + (waved.has(m.id) ? ' waved' : ''), 'aria-label': t('lobbyCall') + ': ' + displayName(m),
        onclick: () => { net.cheer(m.id, '👋'); waved.add(m.id); sfx.chime(); render(); },
      }, avatar(m, 46), h('span', { class: 'emoji' }, '👋')))),
    ] : []));

    // the buttons (rebuilt only when what they say changes)
    const bSig = [alone, waiting, ready, watcher].join();
    if (bSig !== btnSig) { btnSig = bSig; drawButtons(alone); }

    // tick once a second while the countdown runs
    if (left != null && !tick) tick = setInterval(render, 250);
    if (left == null && tick) { clearInterval(tick); tick = null; }
  }

  function drawButtons(alone) {
    const watchBtn = () => btn('blue small', '👀', t('lobbyJustWatch'), () => { sfx.tap(); watcher = true; ready = false; status(); render(); });
    if (watcher) {
      // changed my mind: play after all
      buttons.replaceChildren(btn('pulse', '▶️', t('lobbyPlayToo'), () => { sfx.tap(); watcher = false; status(); render(); }));
    } else if (alone) {
      buttons.replaceChildren(...[
        btn(waiting ? '' : 'pulse', '▶️', t('lobbySolo'), () => start(false)),
        waiting ? null : btn('blue', '⏳', t('lobbyWait'), () => { sfx.tap(); waiting = true; render(); }),
      ].filter(Boolean));
    } else {
      buttons.replaceChildren(
        ready
          ? btn('ready-on', '✅', t('lobbyReady'), () => { sfx.tap(); ready = false; status(); render(); })
          : btn('pulse', '👍', t('lobbyReadyBtn'), () => { sfx.chime(); ready = true; status(); render(); }),
        watchBtn(),
      );
    }
  }

  function start(together) {
    if (closed) return;
    close();
    onPlay(together, together ? [...seen] : []);
  }

  const offs = [net.on('presence', render), net.on('family', render)];
  render();

  function close() {
    if (closed) return;
    closed = true;
    clearInterval(tick);
    offs.forEach(f => f());
  }
  return { close };
}
