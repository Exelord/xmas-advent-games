// Characters: { name, face, hat, color }. The drawing lives in avatar.js;
// this file has the options, names and the character maker.
import { h, pick } from './fx.js';
import {
  KINDS, PEOPLE, SKINS, HAIR_STYLES, HAIR_COLORS, EYES, MOUTHS, EXTRAS, SCARVES, HATS as HAT_IDS,
  parseFace, faceCode, faceKey, kindOf, hatId, hatEmoji, avatarEl,
} from './avatar.js';
import { t, faceName, langPicker } from './i18n.js';

export { faceKey, kindOf, hatEmoji, hatId };

/** the kinds of character (an emoji each; people and elves get skin and hair) */
export const FACES = KINDS;
export const HATS = HAT_IDS;
export const COLORS = ['#e63946', '#2a9d8f', '#457bf5', '#ffb703', '#c056e0', '#ff7aa2', '#3cc46b', '#ff8c42'];
export const FACE_NAMES = {
  '🧑': '', '🧝': 'Elf', '⛄': 'Snowman', '🍪': 'Gingerbread', '🦌': 'Reindeer', '🐧': 'Penguin', '🐻‍❄️': 'Polar Bear', '🦊': 'Fox',
  '🐰': 'Bunny', '🐱': 'Kitty', '🐶': 'Puppy', '🦉': 'Owl', '🐭': 'Mouse', '🐸': 'Froggy', '🐼': 'Panda', '🐯': 'Tiger', '🐨': 'Koala',
  '🐷': 'Piggy', '🐵': 'Monkey',
};

const rand = n => Math.floor(Math.random() * n);

/** A random character. Faces in `taken` (member list) are skipped. */
export function randomCharacter(taken = []) {
  const keys = new Set(taken.map(m => faceKey(m.face)));
  for (let i = 0; i < 60; i++) {
    const look = {
      kind: Math.random() < 0.35 ? pick(['🧑', '🧝']) : pick(KINDS),
      skin: rand(SKINS.length), hair: rand(HAIR_STYLES), hairColor: rand(HAIR_COLORS.length),
      eyes: rand(EYES), mouth: rand(MOUTHS), extra: Math.random() < 0.6 ? 0 : rand(EXTRAS), scarf: rand(SCARVES),
    };
    // grown-up looks are rarer, so most surprises stay cheerful
    if (look.hair === 7 && Math.random() < 0.5) look.hair = 0;
    if ((look.extra === 3 || look.extra === 4) && Math.random() < 0.5) look.extra = 0;
    const face = faceCode(look);
    if (!keys.has(faceKey(face))) return { face, hat: pick(HATS), color: pick(COLORS), name: '' };
  }
  return { face: '🧑', hat: 'santa', color: pick(COLORS), name: '' };
}

export function displayName(ch) {
  return ch.name || faceName(ch.face) || t('friend');
}

/** The member in `members` who already has this face (same animal, or the same-looking person), or null. */
export function faceTakenBy(face, members = []) {
  const k = faceKey(face);
  return members.find(m => m && m.face && faceKey(m.face) === k) || null;
}

/** Render a character as a round badge `size` px across. */
export function avatar(ch, size = 64) {
  return avatarEl(ch || {}, size);
}

// ------------------------------------------------------------------ maker

/**
 * Full-screen character maker. Calls onDone(character).
 * opts.taken: the other family members; their faces can't be picked.
 */
export function characterMaker(initial, onDone, { sfx, canCancel = false, onCancel, taken = [], title = null } = {}) {
  const base = initial || randomCharacter(taken);
  const ch = { ...base, hat: hatId(base.hat) };
  let look = parseFace(ch.face);
  const others = (taken || []).filter(m => m && m.face);
  const sync = () => { ch.face = faceCode(look); };
  sync();

  const preview = h('div', { class: 'maker-preview' });
  const note = h('div', { class: 'maker-note' });
  const panel = h('div', { class: 'maker-panel' });

  const takenBy = l => faceTakenBy(faceCode(l), others);

  // ---- tabs
  const TABS = [
    { id: 'who', icon: '🐾', key: 'tabWho' },
    { id: 'look', icon: '💇', key: 'tabLook', people: true },
    { id: 'face', icon: '😊', key: 'tabFace' },
    { id: 'hat', icon: '🎩', key: 'tabHat' },
    { id: 'scarf', icon: '🧣', key: 'tabScarf' },
  ];
  let tab = 'who';
  const tabBtns = TABS.map(tb => {
    const b = h('button', { class: 'maker-tab emoji', 'aria-label': t(tb.key), onclick: () => { tab = tb.id; sfx?.tap(); redraw(false); } }, tb.icon);
    b.tab = tb;
    return b;
  });
  const tabBar = h('div', { class: 'maker-tabs' }, ...tabBtns);

  // An option button that shows the character wearing that option.
  // zoom: 'face' or 'hair' shows a close-up; bare: without the hat, so the option is easy to see.
  function lookOpt(patch, { swatch, size = 50, zoom = null, bare = false } = {}) {
    const l = { ...look, ...patch };
    const c = { ...ch, face: faceCode(l), ...(patch.hat !== undefined ? { hat: patch.hat } : {}), ...(patch.color ? { color: patch.color } : {}) };
    if (bare) c.hat = 'none';
    const on = Object.entries(patch).every(([k, v]) => (k === 'hat' || k === 'color' ? ch[k] : look[k]) === v);
    const clash = ('kind' in patch || 'skin' in patch || 'hair' in patch || 'hairColor' in patch) ? takenBy(l) : null;
    const b = h('button', {
      class: 'maker-opt' + (on ? ' on' : '') + (clash ? ' taken' : ''),
      'aria-pressed': on ? 'true' : 'false',
      onclick: () => {
        if (clash) { sfx?.thud?.(); b.animate([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], { duration: 220 }); showTaken(clash); return; }
        if ('hat' in patch) ch.hat = patch.hat;
        if ('color' in patch) ch.color = patch.color;
        look = { ...look, ...Object.fromEntries(Object.entries(patch).filter(([k]) => k !== 'hat' && k !== 'color')) };
        sync();
        sfx?.pop();
        redraw(true);
      },
    }, swatch ? h('span', { class: 'swatch', style: { background: swatch } }) : zoomed(c, size, zoom));
    if (clash) b.append(h('span', { class: 'maker-lock' }, avatarEl(clash, 24, { blink: false })));
    return b;
  }
  function zoomed(c, size, zoom) {
    if (!zoom) return avatarEl(c, size, { blink: false });
    // a big avatar seen through the 62px button: the face (or the hair) fills it
    const big = 96, cy = zoom === 'hair' ? 0.4 : 0.54;
    const el = avatarEl(c, big, { blink: false });
    el.style.position = 'absolute';
    el.style.left = (31 - big / 2) + 'px';
    el.style.top = (31 - big * cy) + 'px';
    el.style.marginTop = '0';
    return h('span', { class: 'maker-zoom' }, el);
  }
  const row = (...btns) => h('div', { class: 'maker-grid' }, ...btns);
  const range = n => Array.from({ length: n }, (_, i) => i);

  function panelFor(id) {
    switch (id) {
      case 'who': return [h('div', { class: 'maker-grid' }, ...KINDS.map(kind => lookOpt({ kind }, { bare: true })))];
      case 'look': return [
        row(...SKINS.map((c, i) => lookOpt({ skin: i }, { swatch: c }))),
        row(...range(HAIR_STYLES).map(i => lookOpt({ hair: i }, { zoom: 'hair', bare: true }))),
        row(...HAIR_COLORS.map((c, i) => lookOpt({ hairColor: i }, { swatch: c }))),
      ];
      case 'face': return [
        row(...range(EYES).map(i => lookOpt({ eyes: i }, { zoom: 'face', bare: true }))),
        row(...range(MOUTHS).map(i => lookOpt({ mouth: i }, { zoom: 'face', bare: true }))),
        row(...range(EXTRAS).map(i => lookOpt({ extra: i }, { zoom: 'face', bare: true }))),
      ];
      case 'hat': return [h('div', { class: 'maker-grid' }, ...HATS.map(hat => lookOpt({ hat })))];
      case 'scarf': return [
        row(...range(SCARVES).map(i => lookOpt({ scarf: i }, { bare: true }))),
        row(...COLORS.map(c => lookOpt({ color: c }, { swatch: c }))),
      ];
    }
    return [];
  }

  function showTaken(m) {
    note.replaceChildren(avatarEl(m, 34, { blink: false }), h('span', {}, t('lookTaken', { name: displayName(m) })));
    note.classList.add('show');
  }

  function redraw(bounce) {
    preview.replaceChildren(avatarEl(ch, 150));
    if (bounce) preview.animate([{ transform: 'scale(1.12) rotate(-4deg)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'cubic-bezier(.2,1.6,.4,1)' });
    const people = PEOPLE.has(look.kind);
    if (tab === 'look' && !people) tab = 'who';
    for (const b of tabBtns) {
      b.hidden = !!b.tab.people && !people;
      b.classList.toggle('on', b.tab.id === tab);
    }
    panel.replaceChildren(...panelFor(tab));
    const clash = takenBy(look);
    if (clash) showTaken(clash); else note.classList.remove('show');
    ok.classList.toggle('pulse', !clash);
    ok.disabled = !!clash;
  }

  const dice = h('button', { class: 'round-btn emoji maker-dice', 'aria-label': t('surpriseMe'), onclick: () => {
    Object.assign(ch, randomCharacter(others), { name: ch.name });
    look = parseFace(ch.face);
    sfx?.whoosh();
    redraw(true);
  } }, '🎲');

  const ok = h('button', { class: 'big-btn emoji pulse', 'aria-label': t('done'), onclick: () => {
    if (takenBy(look)) return;
    sync();
    sfx?.bonus(); overlay.remove();
    // then the name, in its own big friendly card; ↩️ comes back to the maker
    askName(ch, name => onDone({ ...ch, name }), { sfx, title, onBack: () => { document.body.append(overlay); redraw(false); } });
  } }, '✅');
  const cancel = canCancel ? h('button', { class: 'big-btn red emoji', 'aria-label': t('back'), onclick: () => { overlay.remove(); onCancel?.(); } }, '↩️') : null;

  // language switch, right on the first screen a new player sees
  const langBtn = langPicker(() => {
    sfx?.tap();
    for (const b of tabBtns) b.setAttribute('aria-label', t(b.tab.key));
    dice.setAttribute('aria-label', t('surpriseMe'));
    ok.setAttribute('aria-label', t('done'));
    cancel?.setAttribute('aria-label', t('back'));
    redraw(false);
  }, 'maker-lang');

  const overlay = h('div', { class: 'overlay' },
    h('div', { class: 'card maker' }, langBtn,
      title ? h('div', { class: 'maker-title' }, title) : '',
      h('div', { class: 'maker-top' }, preview, dice),
      note,
      tabBar,
      panel,
      h('div', { class: 'btn-row' }, cancel, ok)));
  document.body.append(overlay);
  redraw(false);
  return overlay;
}

// ------------------------------------------------------------------ name

/** Quick picks so grandparents and parents can just tap instead of typing. */
const NAME_PICKS = ['nameMum', 'nameDad', 'nameGrandma', 'nameGrandpa', 'nameAunt', 'nameUncle'];

/**
 * The "what's your name?" card: the character waves above one big input.
 * A name is required: ✅ stays off until there is one. Calls onDone(name).
 * opts.onBack: show a ↩️ button (e.g. back to the character maker).
 */
export function askName(ch, onDone, { sfx, title = null, onBack = null } = {}) {
  const input = h('input', {
    class: 'name-input name-big', maxlength: 16, autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false',
    enterkeyhint: 'done', 'aria-label': t('whatsYourName'), placeholder: t('yourName'),
    value: (ch.name || '').trim(),
  });
  const clean = () => input.value.replace(/\s+/g, ' ').trim().slice(0, 16);
  const hero = h('div', { class: 'name-hero' }, avatarEl(ch, 120));
  const finish = () => {
    const name = clean();
    if (!name) {
      sfx?.thud?.();
      input.animate([{ transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'none' }], { duration: 260 });
      input.focus();
      return;
    }
    sfx?.bonus?.();
    overlay.remove();
    onDone(name);
  };
  const ok = h('button', { class: 'big-btn emoji', 'aria-label': t('done'), onclick: finish }, '✅');
  const sync = () => {
    const has = !!clean();
    ok.disabled = !has;
    ok.classList.toggle('pulse', has);
    for (const c of chips.children) c.classList.toggle('on', c.textContent === clean());
  };
  const chips = h('div', { class: 'name-picks' }, ...NAME_PICKS.map(k => h('button', {
    class: 'name-pick',
    onclick: () => { input.value = t(k); sfx?.pop?.(); hero.animate([{ transform: 'scale(1.1) rotate(-5deg)' }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,1.6,.4,1)' }); sync(); },
  }, t(k))));
  input.addEventListener('input', sync);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); finish(); } });
  const back = onBack ? h('button', { class: 'big-btn red emoji', 'aria-label': t('back'), onclick: () => { sfx?.tap?.(); overlay.remove(); onBack(); } }, '↩️') : null;

  const overlay = h('div', { class: 'overlay' },
    h('div', { class: 'card name-card' },
      title ? h('div', { class: 'maker-title' }, title) : '',
      hero,
      h('h2', { class: 'name-ask' }, t('whatsYourName')),
      h('p', { class: 'name-hint' }, t('nameHint')),
      input,
      chips,
      h('div', { class: 'btn-row' }, back, ok)));
  document.body.append(overlay);
  sync();
  // focus opens the keyboard on phones; a beat later so the card is in place first
  setTimeout(() => { try { input.focus({ preventScroll: true }); } catch {} }, 250);
  return overlay;
}
