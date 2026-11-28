// Characters: a face, a hat and a colour, plus an optional name.
import { h, pick } from './fx.js';
import { t, faceName, nextLang, toggleLang } from './i18n.js';

export const FACES = ['🦌', '🐧', '🧝', '⛄', '🐻‍❄️', '🦊', '🐰', '🐱', '🐶', '🦉', '🐸', '🐼', '🐯', '🐨', '🐷', '🐵'];
export const HATS = ['none', 'santa', 'beanie', '🎩', '👑', '🧢', '🎀', '🎓'];
export const COLORS = ['#e63946', '#2a9d8f', '#457bf5', '#ffb703', '#c056e0', '#ff7aa2', '#3cc46b', '#ff8c42'];

export function randomCharacter() {
  return { face: pick(FACES), hat: pick(HATS), color: pick(COLORS), name: '' };
}

export function displayName(ch) {
  return ch.name || faceName(ch.face) || t('friend');
}

function hatEl(hat, size) {
  if (!hat || hat === 'none') return null;
  if (hat === 'santa') {
    return h('div', { class: 'av-hat', style: { width: size * 0.62 + 'px', height: size * 0.42 + 'px', top: -size * 0.2 + 'px' } },
      h('div', { style: { position: 'absolute', inset: 0, background: '#d7263d', clipPath: 'polygon(8% 100%, 55% 0, 92% 30%, 92% 100%)', borderRadius: '6px' } }),
      h('div', { style: { position: 'absolute', left: 0, right: 0, bottom: -size * 0.04 + 'px', height: size * 0.13 + 'px', background: '#fff', borderRadius: size + 'px' } }),
      h('div', { style: { position: 'absolute', right: -size * 0.04 + 'px', top: size * 0.04 + 'px', width: size * 0.15 + 'px', height: size * 0.15 + 'px', background: '#fff', borderRadius: '50%' } }));
  }
  if (hat === 'beanie') {
    return h('div', { class: 'av-hat', style: { width: size * 0.6 + 'px', height: size * 0.32 + 'px', top: -size * 0.1 + 'px' } },
      h('div', { style: { position: 'absolute', inset: 0, background: 'repeating-linear-gradient(90deg,#2a9d8f 0 8px,#21867a 8px 12px)', borderRadius: size + 'px ' + size + 'px 6px 6px' } }),
      h('div', { style: { position: 'absolute', left: '50%', top: -size * 0.1 + 'px', width: size * 0.16 + 'px', height: size * 0.16 + 'px', marginLeft: -size * 0.08 + 'px', background: '#fff', borderRadius: '50%' } }));
  }
  return h('div', { class: 'av-hat emoji', style: { fontSize: size * 0.42 + 'px', top: -size * 0.24 + 'px' } }, hat);
}

/** Render a character as a round badge `size` px across. */
export function avatar(ch, size = 64) {
  const el = h('div', { class: 'avatar', style: { width: size + 'px', height: size + 'px' } },
    h('div', { class: 'av-bg', style: { background: `radial-gradient(circle at 35% 30%, color-mix(in srgb, ${ch.color} 55%, #fff), ${ch.color})` } }),
    h('div', { class: 'av-face emoji', style: { fontSize: size * 0.6 + 'px' } }, ch.face),
    h('div', { class: 'av-scarf', style: { background: `repeating-linear-gradient(90deg, #fff 0 ${size * 0.08}px, ${ch.color} ${size * 0.08}px ${size * 0.2}px)`, height: size * 0.12 + 'px' } }),
  );
  const hat = hatEl(ch.hat, size);
  if (hat) el.append(hat);
  return el;
}

/** Full-screen character maker. Calls onDone(character). */
export function characterMaker(initial, onDone, { sfx, canCancel = false, onCancel } = {}) {
  const ch = { ...(initial || randomCharacter()) };
  const preview = h('div', { class: 'maker-preview' });
  const nameInput = h('input', { class: 'name-input', maxlength: 16, autocomplete: 'off', value: ch.name || '' });
  nameInput.addEventListener('input', () => { ch.name = nameInput.value; });

  function redraw() {
    preview.replaceChildren(avatar(ch, 150));
    preview.animate([{ transform: 'scale(1.15) rotate(-4deg)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'cubic-bezier(.2,1.6,.4,1)' });
    nameInput.placeholder = faceName(ch.face) || t('yourName');
    for (const row of rows) row.mark();
  }

  function row(key, values, render) {
    const el = h('div', { class: 'maker-row' });
    const btns = values.map(v => {
      const b = h('button', { class: 'maker-opt', onclick: () => { ch[key] = v; sfx?.pop(); redraw(); } }, render(v));
      el.append(b);
      return [v, b];
    });
    el.mark = () => btns.forEach(([v, b]) => b.classList.toggle('on', ch[key] === v));
    return el;
  }

  const rows = [
    row('face', FACES, v => h('span', { class: 'emoji' }, v)),
    row('hat', HATS, v => v === 'none' ? h('span', { class: 'emoji', style: { opacity: .35 } }, '🚫') : v === 'santa' || v === 'beanie' ? hatSwatch(v) : h('span', { class: 'emoji' }, v)),
    row('color', COLORS, v => h('span', { class: 'swatch', style: { background: v } })),
  ];

  const dice = h('button', { class: 'round-btn emoji maker-dice', 'aria-label': t('surpriseMe'), onclick: () => {
    Object.assign(ch, randomCharacter(), { name: ch.name });
    sfx?.whoosh();
    redraw();
  } }, '🎲');

  const ok = h('button', { class: 'big-btn emoji pulse', 'aria-label': t('done'), onclick: () => { sfx?.bonus(); overlay.remove(); onDone({ ...ch }); } }, '✅');
  const cancel = canCancel ? h('button', { class: 'big-btn red emoji', 'aria-label': t('back'), onclick: () => { overlay.remove(); onCancel?.(); } }, '↩️') : null;

  // language switch, right on the first screen a new player sees
  const langBtn = h('button', { class: 'round-btn maker-lang' });
  const paintLang = () => {
    const next = nextLang();
    langBtn.textContent = next.label;
    langBtn.lang = next.code;
    langBtn.setAttribute('aria-label', t('langSwitch') + ': ' + next.name);
    dice.setAttribute('aria-label', t('surpriseMe'));
    ok.setAttribute('aria-label', t('done'));
    cancel?.setAttribute('aria-label', t('back'));
    nameInput.placeholder = faceName(ch.face) || t('yourName');
  };
  langBtn.addEventListener('click', () => { sfx?.tap(); toggleLang(); paintLang(); });
  paintLang();

  const overlay = h('div', { class: 'overlay' },
    h('div', { class: 'card maker' }, langBtn,
      h('div', { class: 'maker-top' }, preview, dice),
      ...rows,
      nameInput,
      h('div', { class: 'btn-row' }, cancel, ok)));
  document.body.append(overlay);
  redraw();
  return overlay;
}

function hatSwatch(v) {
  const wrap = h('span', { style: { position: 'relative', display: 'inline-block', width: '48px', height: '40px' } });
  const hat = hatEl(v, 70);
  hat.style.top = '4px';
  wrap.append(hat);
  return wrap;
}
