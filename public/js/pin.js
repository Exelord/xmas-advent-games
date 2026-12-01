// Coming back on a new device: every player has a 4-digit PIN for their
// profile in the family. On a new phone (or after the browser storage was
// wiped) they enter the family code, tap their own face and type their PIN,
// and carry on with the same character, presents and scores.

import { h } from './fx.js';
import { sfx } from './audio.js';
import { avatar, displayName } from './character.js';
import * as store from './store.js';
import * as net from './net.js';
import { t } from './i18n.js';

/** replaceChildren that skips null/false (optional parts of a card) */
const fill = (el, ...kids) => el.replaceChildren(...kids.filter(k => k != null && k !== false));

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
  const key = (d, label = d, extra = '') => h('button', { class: 'pin-key' + extra, 'aria-label': d === 'back' ? t('delete') : d, onclick: () => press(d) }, label);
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
export function askSetPin(onDone, { canSkip = false, title = null } = {}) {
  const card = h('div', { class: 'card' });
  const overlay = h('div', { class: 'overlay' }, card);
  const me = store.player();
  const finish = () => { overlay.remove(); onDone?.(); };

  function first() {
    fill(card, 
      title ? h('div', { class: 'maker-title' }, title) : null,
      h('div', { class: 'pin-head' }, me ? avatar(me, 72) : null, h('span', { class: 'emoji pin-lock' }, '🔒')),
      me?.name ? h('h2', {}, me.name) : null,
      h('p', {}, t('pinPick')),
      pinPad(pin => { second(pin); return true; }),
      canSkip ? h('button', { class: 'small-link', onclick: finish }, t('later')) : null);
  }
  function second(firstPin) {
    fill(card, 
      title ? h('div', { class: 'maker-title' }, title) : null,
      h('div', { class: 'pin-head' }, me ? avatar(me, 72) : null, h('span', { class: 'emoji pin-lock' }, '🔁')),
      h('p', {}, t('pinAgain')),
      pinPad(async pin => {
        if (pin !== firstPin) { setTimeout(first, 400); return false; }
        store.setPin(pin);
        sfx.bonus();
        if (net.familyCode()) await net.syncPlayer().catch(() => {});
        fill(card, 
          h('div', { class: 'big-icon emoji' }, '🔐✨'),
          h('p', {}, t('pinSaved', { pin })),
          h('div', { class: 'btn-row' }, h('button', { class: 'big-btn emoji', 'aria-label': t('ok'), onclick: finish }, '👍')));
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
    const msg = h('p', {}, t('pinType'));
    fill(card, 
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
          msg.textContent = e.status === 429 ? t('pinTooMany')
            : e.status === 409 ? t('pinNone')
            : e.status === 403 ? t('pinWrong')
            : t('serverDown');
          return false;
        }
      }),
      h('div', { class: 'btn-row' }, h('button', { class: 'big-btn red emoji', 'aria-label': t('back'), onclick: list }, '↩️')));
  };
  const list = () => {
    fill(card, 
      h('div', { class: 'big-icon emoji', style: { fontSize: '56px' } }, '🔑'),
      h('p', {}, t('whichOne')),
      h('div', { class: 'join-faces' }, ...members.map(m => {
        // the name under each face: grandparents can't always tell two reindeer apart
        const b = h('button', { class: 'face-pick named' + (m.has_pin ? '' : ' no-pin'), 'aria-label': displayName(m), onclick: () => pick(m) },
          avatar(m, 72), h('span', { class: 'pick-name' }, displayName(m)));
        return b;
      })),
      h('div', { class: 'btn-row' }, h('button', { class: 'big-btn red emoji', 'aria-label': t('back'), onclick: onBack }, '↩️')));
  };
  list();
}

/** Leave this family: my profile, presents and scores there are deleted
 *  (joining again starts fresh). A clear warning first, then my PIN if I set one. */
export function confirmLeave() {
  const card = h('div', { class: 'card' });
  const overlay = h('div', { class: 'overlay' }, card);
  const me = store.player();
  const code = net.familyCode();
  const msg = h('p', {}, t('leaveAsk', { code: code || '' }));
  const bye = () => { sfx.whoosh(); location.href = location.pathname; };
  const fail = e => e.status === 429 ? t('pinTooMany')
    : e.status === 403 ? t('pinWrong')
    : t('serverDown');
  const stay = h('button', { class: 'big-btn emoji', 'aria-label': t('stay'), onclick: () => overlay.remove() }, '↩️');
  const head = h('div', { class: 'pin-head' }, me ? avatar(me, 72) : null, h('span', { class: 'emoji pin-lock' }, '👋'));
  if (me?.pin && code) {
    // step 1: are you sure? step 2: PIN
    fill(card, head, msg,
      h('div', { class: 'btn-row' }, stay,
        h('button', { class: 'big-btn red emoji', 'aria-label': t('leaveFamily', { code }), onclick: () => {
          msg.textContent = t('pinConfirm');
          fill(card, head, msg,
            pinPad(async pin => {
              try { await net.leaveForGood(pin); bye(); return true; } catch (e) { msg.textContent = fail(e); return false; }
            }),
            h('div', { class: 'btn-row' }, stay));
        } }, '👋')));
  } else {
    fill(card, head, msg,
      h('div', { class: 'btn-row' }, stay,
        h('button', { class: 'big-btn red emoji', 'aria-label': t('leaveFamily', { code: code || '' }), onclick: async () => {
          try { await net.leaveForGood(); bye(); } catch (e) { msg.textContent = fail(e); }
        } }, '👋')));
  }
  document.body.append(overlay);
}
