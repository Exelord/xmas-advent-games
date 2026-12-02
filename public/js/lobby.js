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
  let push = false;         // ready and tired of waiting: start with those who are ready
  let readyAt = 0;          // when I tapped Ready (the "start without them" button comes after a while)
  let pushTimer = null;
  let myGo = null;          // the start time I last heard; kept if the room forgets it in the very last moment
  let seatSig = '', awaySig = '', watchSig = '', btnSig = '';

  const PUSH_AFTER = 15000;
  function setReady(on) {
    ready = on;
    if (!on) { push = false; myGo = null; } // said "not yet": don't keep counting to the old time
    readyAt = on ? Date.now() : 0;
    clearTimeout(pushTimer);
    if (on) pushTimer = setTimeout(render, PUSH_AFTER + 100);
    status();
    render();
  }
  const status = () => net.setStatus('lobby', day, 0, { ready, watcher, push });
  status();

  const pic = artFor(game.icon);
  const gamePic = h('div', { class: 'lobby-game' },
    pic ? h('img', { src: artURL(pic), alt: '', draggable: 'false' }) : h('span', { class: 'emoji' }, game.icon),
    h('span', { class: 'lobby-door' }, String(day)));
  const seats = h('div', { class: 'lobby-seats' });
  const watchers = h('div', { class: 'lobby-watchers' });
  // relatives already playing this door (a round started before I came): tap to watch them live
  const playingNow = h('div', { class: 'lobby-playing' });
  let playSig = '';
  const line = h('p', { class: 'lobby-line' });
  const elsewhere = h('div', { class: 'lobby-elsewhere' });
  const buttons = h('div', { class: 'btn-row lobby-btns' });
  const card = h('div', { class: 'card lobby-card' },
    gamePic,
    h('h2', {}, title || ''),
    playingNow, seats, line, watchers, elsewhere, buttons);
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
    const busy = withM(net.onlineList().filter(o => o.id !== me.id && o.state === 'playing' && o.day === day));

    // I only watch: when one of the players I sat with starts, watch their round
    if (watcher) {
      const started = net.onlineList().find(o => o.id !== me.id && o.state === 'playing' && o.day === day && (players.has(o.id) || alone));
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
    else if (myGo && Date.now() > myGo - 1500) goAt = myGo;
    else myGo = null;
    const left = goAt ? Math.max(0, Math.ceil((goAt - Date.now()) / 1000)) : null;
    if (left === 0 && ready && !watcher) { start(true); return; }
    // came in late (or never tapped Ready) and the round starts without me: I watch it
    if (left === 0 && !ready && !watcher) { watcher = true; status(); }
    // left alone (everyone else went home): Ready again once someone comes
    if (alone && ready && left == null) { ready = false; push = false; status(); }
    if (!alone && !others.some(x => !x.o.ready) && push) { push = false; status(); }

    // the seats: the players, me first (unless I only watch); two empty chairs while alone
    const sig = [ready, watcher, busy.length > 0, ...others.map(({ o }) => o.id + o.ready)].join();
    if (sig !== seatSig) {
      seatSig = sig;
      const n = others.length + (watcher ? 0 : 1);
      faceSize = n <= 3 ? 84 : n <= 6 ? 66 : 52;
      seats.style.setProperty('--face', faceSize + 'px');
      seats.classList.toggle('many', n > 6);
      seats.replaceChildren(...[
        watcher ? null : seat(me, { isMe: true, isReady: ready }),
        ...others.map(({ o, m }) => seat(m, { isReady: o.ready })),
        ...(alone && !watcher && !busy.length ? [emptySeat(), emptySeat()] : [])].filter(Boolean));
    }

    // who is already playing this door: their faces with a live ring and score; tap one to watch
    const pSig = busy.map(({ o }) => o.id + ':' + (o.score ?? 0)).join();
    if (pSig !== playSig) {
      playSig = pSig;
      playingNow.replaceChildren(...(busy.length ? [
        h('span', { class: 'lobby-elsewhere-label' }, t('lobbyPlayingNow')),
        h('div', { class: 'lobby-away' }, ...busy.map(({ o, m }) => h('button', {
          class: 'away-face live', 'aria-label': t('lobbyWatchBtn') + ': ' + displayName(m),
          onclick: () => { sfx.tap(); close(); onWatch?.(m); },
        }, avatar(m, 56), h('span', { class: 'live-score' }, String(o.score ?? 0)), h('b', { class: 'seat-name' }, displayName(m))))),
      ] : []));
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
      const cSig = left + ':' + ready + ':' + watcher;
      if (cSig !== lastN) {
        if (!String(lastN).startsWith(left + ':')) sfx.count();
        lastN = cSig;
        // late in the room (the others are already counting): hop in, or just watch
        const late = !ready && !watcher;
        count.replaceChildren(...[
          h('span', { class: 'count-num' }, String(left)),
          h('p', { class: 'count-line' }, watcher ? t('lobbyWatchSoon') : late ? t('lobbyHopIn') : t('lobbyStarting')),
          ready && !watcher ? btn('red', '✖️', t('lobbyNotYet'), () => { sfx.tap(); setReady(false); }) : null,
          late ? h('div', { class: 'btn-row' },
            btn('pulse', '👍', t('lobbyReadyBtn'), () => { sfx.chime(); setReady(true); }),
            btn('blue small', '👀', t('lobbyJustWatch'), () => { sfx.tap(); watcher = true; setReady(false); })) : null,
        ].filter(Boolean));
      }
    } else if (lastN != null) {
      count.replaceChildren();
      lastN = null;
    }
    if (left == null) {
      if (watcher) line.textContent = alone ? t('lobbyWatchAlone') : t('lobbyWatchWait');
      else if (alone && busy.length) {
        const who = busy.length === 1 ? displayName(busy[0].m) : null;
        line.textContent = waiting ? (who ? t('lobbyWaitingNext', { who }) : t('lobbyWaitingNextMany')) : (who ? t('lobbyPlayingLine', { who }) : t('lobbyPlayingLineMany'));
      }
      else if (alone) line.textContent = lookers.length ? t('lobbyAudience') : waiting ? t('lobbyWaiting') : t('lobbyAlone');
      else {
        const n = others.filter(x => x.o.ready).length + Number(ready);
        line.textContent = t('lobbyReadyCount', { n, m: others.length + 1 });
      }
    }

    // relatives on the site but not here: tap a face to wave them over
    const away = net.onlineList().filter(o => o.id !== me.id && !((o.state === 'lobby' || o.state === 'playing') && o.day === day))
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
    // I'm ready, someone else isn't, and it's been a while: offer to start without them
    const slow = others.filter(x => !x.o.ready).length;
    const canPush1 = ready && !watcher && !push && slow > 0 && others.length > slow && Date.now() - readyAt >= PUSH_AFTER;
    const bSig = [alone, waiting, ready, watcher, canPush1, busy.length > 0].join();
    if (bSig !== btnSig) { btnSig = bSig; drawButtons(alone, canPush1, busy); }

    // tick once a second while the countdown runs
    if (left != null && !tick) tick = setInterval(render, 250);
    if (left == null && tick) { clearInterval(tick); tick = null; }
  }

  function drawButtons(alone, canPush, busy) {
    const watchBtn = () => btn('blue small', '👀', t('lobbyJustWatch'), () => { sfx.tap(); watcher = true; setReady(false); });
    if (watcher) {
      // changed my mind: play after all
      buttons.replaceChildren(btn('pulse', '▶️', t('lobbyPlayToo'), () => { sfx.tap(); watcher = false; status(); render(); }));
    } else if (alone && busy.length) {
      // the family is mid-round: watch them, or wait here to play the next round together (or play now)
      buttons.replaceChildren(...[
        btn('blue', '👀', t('lobbyWatchBtn'), () => { sfx.tap(); const b = busy[0]; close(); onWatch?.(b.m); }),
        waiting ? null : btn('blue', '⏳', t('lobbyWaitNext'), () => {
          sfx.tap(); waiting = true;
          // let them know someone is waiting for them
          for (const { m } of busy) if (!waved.has(m.id)) { net.cheer(m.id, '👋'); waved.add(m.id); }
          render();
        }),
        btn('pulse', '▶️', t('lobbySolo'), () => start(false)),
      ].filter(Boolean));
    } else if (alone) {
      buttons.replaceChildren(...[
        btn(waiting ? '' : 'pulse', '▶️', t('lobbySolo'), () => start(false)),
        waiting ? null : btn('blue', '⏳', t('lobbyWait'), () => { sfx.tap(); waiting = true; render(); }),
      ].filter(Boolean));
    } else {
      buttons.replaceChildren(...[
        ready
          ? btn('ready-on', '✅', t('lobbyReady'), () => { sfx.tap(); setReady(false); })
          : btn('pulse', '👍', t('lobbyReadyBtn'), () => { sfx.chime(); setReady(true); }),
        // the others who are ready can start; whoever isn't ready yet can still hop in or watch
        canPush ? btn('pulse', '▶️', t('lobbyStartWithout'), () => { sfx.chime(); push = true; status(); render(); }) : null,
        canPush ? null : watchBtn(),
      ].filter(Boolean));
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
    clearTimeout(pushTimer);
    offs.forEach(f => f());
  }
  return { close };
}
