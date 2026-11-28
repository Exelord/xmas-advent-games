// Coming back on a new device: every player has a 4-digit PIN for their
// profile in the family. On a new phone (or after the browser storage was
// wiped) they enter the family code, tap their own face and type their PIN,
// and carry on with the same character, presents and scores.

import { h } from './fx.js';
import { sfx } from './audio.js';
import { avatar } from './character.js';
import * as store from './store.js';
import * as net from './net.js';

/**
 * A big keypad with 4 dots. Calls onFull(pin) when 4 digits are in, and that
 * returns (or resolves to) true to accept, or false to shake and start over.
 */
export function pinPad(onFull) {
  let pin = '';
  let busy = false;
  const dots = h('div', { class: 'pin-dots' });
  const draw = () => dots.replaceChildren(...[0, 1, 2, 3].map(i => h('span', { class: 'pin-dot' + (i < pin.length ? ' on' : '') })));
  const press = async d => {
    if (busy) return;
    if (d === 'back') { pin = pin.slice(0, -1); sfx.soft(); draw(); return; }
    if (pin.length >= 4) return;
    pin += d;
    sfx.note(Number(d));
    draw();
    if (pin.length < 4) return;
    busy = true;
    const ok = await onFull(pin);
    busy = false;
    if (ok === false) {
      sfx.thud();
      dots.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-14px)' }, { transform: 'translateX(14px)' }, { transform: 'translateX(0)' }], { duration: 320 });
      pin = '';
      draw();
    }
  };
  const key = (d, label = d, extra = '') => h('button', { class: 'pin-key' + extra, 'aria-label': d === 'back' ? 'Delete' : d, onclick: () => press(d) }, label);
  const pad = h('div', { class: 'pin-pad' },
    ...'123456789'.split('').map(d => key(d)),
    h('span'), key('0'), key('back', '⌫', ' emoji'));
  draw();
  const el = h('div', { class: 'pin-box' }, dots, pad);
  // a keyboard works too (laptops)
  const onKey = e => {
    if (!el.isConnected) { window.removeEventListener('keydown', onKey); return; }
    if (/^\d$/.test(e.key)) press(e.key);
    else if (e.key === 'Backspace') press('back');
  };
  window.addEventListener('keydown', onKey);
  return el;
}

/** Ask the player to choose a PIN (typed twice). Calls onDone() once it is saved. */
export function askSetPin(onDone, { canSkip = false } = {}) {
  const card = h('div', { class: 'card' });
  const overlay = h('div', { class: 'overlay' }, card);
  const me = store.player();
  const finish = () => { overlay.remove(); onDone?.(); };

  function first() {
    card.replaceChildren(
      h('div', { class: 'pin-head' }, me ? avatar(me, 72) : null, h('span', { class: 'emoji pin-lock' }, '🔒')),
      h('p', {}, 'Pick a 4-digit PIN. With it you can be you again on another phone or tablet.'),
      pinPad(pin => { second(pin); return true; }),
      canSkip ? h('button', { class: 'small-link', onclick: finish }, 'later') : null);
  }
  function second(firstPin) {
    card.replaceChildren(
      h('div', { class: 'pin-head' }, me ? avatar(me, 72) : null, h('span', { class: 'emoji pin-lock' }, '🔁')),
      h('p', {}, 'Once more, the same PIN.'),
      pinPad(async pin => {
        if (pin !== firstPin) { setTimeout(first, 400); return false; }
        store.setPin(pin);
        sfx.bonus();
        if (net.familyCode()) await net.syncPlayer().catch(() => {});
        card.replaceChildren(
          h('div', { class: 'big-icon emoji' }, '🔐✨'),
          h('p', {}, 'Your PIN is ' + pin + '. Keep it somewhere safe. You can see it again under "credits".'),
          h('div', { class: 'btn-row' }, h('button', { class: 'big-btn emoji', 'aria-label': 'OK', onclick: finish }, '👍')));
        return true;
      }),
      h('button', { class: 'small-link', onclick: first }, '↩️'));
  }
  first();
  document.body.append(overlay);
}

/**
 * "That's me": put the faces of family `code` into `card`. Tapping one asks for
 * that member's PIN and continues as them on this device.
 * `members` come from net.peekFamily(code).members.
 */
export function thatsMe(card, code, members, { onDone, onBack }) {
  const pick = m => {
    sfx.tap();
    const msg = h('p', {}, 'Type your PIN.');
    card.replaceChildren(
      h('div', { class: 'pin-head' }, avatar(m, 96)),
      m.name ? h('h2', {}, m.name) : null,
      msg,
      pinPad(async pin => {
        try {
          await net.claimPlayer(code, m.id, pin);
          sfx.bonus();
          onDone?.();
          return true;
        } catch (e) {
          msg.textContent = e.status === 429 ? 'Too many tries. Wait 15 minutes and try again.'
            : e.status === 409 ? 'This player has no PIN yet. Set one on their old device first.'
            : e.status === 403 ? 'That PIN is not right. Try again.'
            : 'Could not reach the family server.';
          return false;
        }
      }),
      h('div', { class: 'btn-row' }, h('button', { class: 'big-btn red emoji', 'aria-label': 'Back', onclick: list }, '↩️')));
  };
  const list = () => {
    card.replaceChildren(
      h('div', { class: 'big-icon emoji', style: { fontSize: '56px' } }, '🔑'),
      h('p', {}, 'Which one are you?'),
      h('div', { class: 'join-faces' }, ...members.map(m => {
        const b = h('button', { class: 'face-pick' + (m.has_pin ? '' : ' no-pin'), 'aria-label': m.name || 'player', onclick: () => pick(m) }, avatar(m, 72));
        return b;
      })),
      h('div', { class: 'btn-row' }, h('button', { class: 'big-btn red emoji', 'aria-label': 'Back', onclick: onBack }, '↩️')));
  };
  list();
}

/** Log out of this device. Warns first when there is no PIN to come back with. */
export function confirmLogout() {
  const card = h('div', { class: 'card' });
  const overlay = h('div', { class: 'overlay' }, card);
  const me = store.player();
  const bye = () => { net.logout(); location.href = location.pathname; };
  const back = h('button', { class: 'big-btn emoji', 'aria-label': 'Stay', onclick: () => overlay.remove() }, '↩️');
  if (me && !me.pin && net.familyCode()) {
    card.replaceChildren(
      h('div', { class: 'pin-head' }, avatar(me, 72), h('span', { class: 'emoji pin-lock' }, '⚠️')),
      h('p', {}, 'You have no PIN yet. Without one you cannot come back as yourself. Set a PIN first?'),
      h('div', { class: 'btn-row' },
        h('button', { class: 'big-btn emoji pulse', 'aria-label': 'Set a PIN', onclick: () => { overlay.remove(); askSetPin(confirmLogout); } }, '🔒'),
        h('button', { class: 'big-btn red emoji', 'aria-label': 'Log out anyway', onclick: bye }, '🚪')),
      h('button', { class: 'small-link', onclick: () => overlay.remove() }, 'stay'));
  } else {
    const code = net.familyCode();
    card.replaceChildren(
      h('div', { class: 'pin-head' }, me ? avatar(me, 72) : null, h('span', { class: 'emoji pin-lock' }, '🚪')),
      h('p', {}, code
        ? 'Log out of this device? To come back, use the family code ' + code + ' and your PIN.'
        : 'Log out of this device? Your character and scores here will be forgotten.'),
      h('div', { class: 'btn-row' }, back, h('button', { class: 'big-btn red emoji', 'aria-label': 'Log out', onclick: bye }, '🚪')));
  }
  document.body.append(overlay);
}

/** Start over: delete my presents and scores (my character stays). Needs my PIN if I set one. */
export function confirmReset(onDone) {
  const card = h('div', { class: 'card' });
  const overlay = h('div', { class: 'overlay' }, card);
  const me = store.player();
  const msg = h('p', {}, 'Start over? All your presents 🎁 and points ⭐ will be deleted. Your character stays.');
  const done = () => {
    sfx.whoosh();
    card.replaceChildren(h('div', { class: 'big-icon emoji' }, '✨'),
      h('div', { class: 'btn-row' }, h('button', { class: 'big-btn emoji', 'aria-label': 'OK', onclick: () => { overlay.remove(); onDone?.(); } }, '👍')));
  };
  const fail = e => e.status === 429 ? 'Too many tries. Wait 15 minutes and try again.'
    : e.status === 403 ? 'That PIN is not right. Try again.'
    : 'Could not reach the family server.';
  const cancel = h('button', { class: 'big-btn emoji', 'aria-label': 'Keep my progress', onclick: () => overlay.remove() }, '↩️');
  if (me?.pin && net.familyCode()) {
    msg.textContent += ' Type your PIN to confirm.';
    card.replaceChildren(
      h('div', { class: 'pin-head' }, avatar(me, 72), h('span', { class: 'emoji pin-lock' }, '🗑️')),
      msg,
      pinPad(async pin => {
        try { await net.resetProgress(pin); done(); return true; } catch (e) { msg.textContent = fail(e); return false; }
      }),
      h('div', { class: 'btn-row' }, cancel));
  } else {
    card.replaceChildren(
      h('div', { class: 'pin-head' }, me ? avatar(me, 72) : null, h('span', { class: 'emoji pin-lock' }, '🗑️')),
      msg,
      h('div', { class: 'btn-row' }, cancel,
        h('button', { class: 'big-btn red emoji', 'aria-label': 'Start over', onclick: async () => {
          try { await net.resetProgress(); done(); } catch (e) { msg.textContent = fail(e); }
        } }, '🗑️')));
  }
  document.body.append(overlay);
}
