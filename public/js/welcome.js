// The welcome screen: what anyone sees before they are in a family. It says
// what this is (24 doors, a little story, played together), how it works and
// why it feels like being together, and leads into "start your family" or
// "join with a code". Opened from an invite link, it greets you with the real
// family's faces and a "join the family" button instead.
//
//   const close = showWelcome({ onStart, onJoinCode })
//   const close = showWelcome({ invite: { name, members }, onJoin })
//
// Styles live in css/welcome.css (loaded on first use, scoped to .welcome).
// Battery: two composited snow layers, a gentle bob on the faces, no filters.

import { h } from './fx.js';
import { t, lang, nextLang, toggleLang } from './i18n.js';
import { avatarSvg } from './avatar.js';
import * as store from './store.js';

const FONTS = 'https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght,SOFT,WONK@1,9..144,500..800,0..100,0..1&family=Nunito:wght@600..900&display=swap';

function loadStyles() {
  if (document.getElementById('welcome-css')) return;
  document.head.append(
    h('link', { id: 'welcome-css', rel: 'stylesheet', href: 'css/welcome.css' }),
    h('link', { rel: 'stylesheet', href: FONTS }));
}

// a made-up family for the picture: grandpa, a little elf, grandma, a kid, dad and the reindeer
const SAMPLE_FAMILY = [
  { face: '🧑1742031', hat: 'beanie', color: '#2f9a62', size: 'big' },
  { face: '🧝2120300', hat: 'elf', color: '#d2473f', size: 'small' },
  { face: '🧑0552012', hat: 'none', color: '#4f86d6', size: '' },
  { face: '🧑1431125', hat: 'bobble', color: '#f2c14e', size: 'small' },
  { face: '🧑3002104', hat: 'santa', color: '#d2473f', size: 'big' },
  { face: '🦌', hat: 'none', color: '#a8650f', size: 'small' },
];

export const village = () => {
  // a moonlit hill with a few houses, lit windows and pines (400 x 160, slices to any width)
  const pine = (x, y, s, c = '#1f3f63') => `<path d="M${x} ${y - 30 * s} L${x + 11 * s} ${y - 10 * s} L${x + 6 * s} ${y - 10 * s} L${x + 14 * s} ${y} L${x - 14 * s} ${y} L${x - 6 * s} ${y - 10 * s} L${x - 11 * s} ${y - 10 * s}Z" fill="${c}"/><path d="M${x} ${y - 30 * s} L${x + 5 * s} ${y - 21 * s} L${x - 5 * s} ${y - 21 * s}Z" fill="#eef3fb" opacity=".8"/>`;
  const house = (x, y, w, hgt, roof = '#7a2f35') => `<rect x="${x}" y="${y - hgt}" width="${w}" height="${hgt}" fill="#2b3a6e"/><path d="M${x - 4} ${y - hgt} L${x + w / 2} ${y - hgt - w * .45} L${x + w + 4} ${y - hgt}Z" fill="${roof}"/><path d="M${x - 5} ${y - hgt + 1} L${x + w / 2} ${y - hgt - w * .45 + 1} L${x + w + 5} ${y - hgt + 1}" fill="none" stroke="#eef3fb" stroke-width="3" stroke-linecap="round"/><rect x="${x + w * .2}" y="${y - hgt * .7}" width="${w * .22}" height="${hgt * .3}" rx="1" fill="#ffd27a"/><rect x="${x + w * .58}" y="${y - hgt * .7}" width="${w * .22}" height="${hgt * .3}" rx="1" fill="#ffd27a"/>`;
  const svg = `<svg class="village" viewBox="0 0 400 160" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <path d="M0 92 C60 70 120 78 170 88 C230 100 300 66 400 80 L400 160 L0 160Z" fill="#5e77b4" opacity=".55"/>
    ${pine(28, 92, .9, '#24406e')}${pine(372, 84, 1, '#24406e')}${pine(352, 88, .7, '#24406e')}
    <path d="M0 112 C70 96 140 104 200 108 C270 112 330 96 400 104 L400 160 L0 160Z" fill="#8fa5d3"/>
    ${house(70, 110, 30, 22)}${house(108, 108, 22, 18, '#2f6a52')}${house(286, 106, 34, 24, '#7a2f35')}${house(328, 104, 22, 16, '#a8650f')}
    ${pine(52, 112, .8)}${pine(152, 110, 1.1)}${pine(170, 112, .75)}${pine(262, 108, .9)}${pine(364, 106, 1.05)}
    <path d="M0 128 C90 116 160 122 210 124 C280 126 330 118 400 122 L400 160 L0 160Z" fill="#eef3fb"/>
    <path d="M0 140 C120 132 260 134 400 138 L400 160 L0 160Z" fill="#dfe7f6"/>
  </svg>`;
  return h('div', { html: svg, style: { position: 'absolute', inset: '0' } });
};

const tree = () => h('div', { html: `<svg class="tree" viewBox="0 0 120 150" aria-hidden="true">
  <circle class="glow" cx="60" cy="22" r="20" fill="#ffd27a" opacity=".35"/>
  <path d="M60 30 L92 74 L76 74 L104 116 L16 116 L44 74 L28 74Z" fill="#2f9a62"/>
  <path d="M60 30 L92 74 L76 74 L104 116 L60 116Z" fill="#257d50"/>
  <rect x="52" y="116" width="16" height="16" rx="2" fill="#7a4524"/>
  <g><circle cx="48" cy="70" r="4" fill="#d2473f"/><circle cx="70" cy="86" r="4" fill="#f2c14e"/><circle cx="40" cy="104" r="4" fill="#4f86d6"/><circle cx="82" cy="106" r="4" fill="#d2473f"/><circle cx="58" cy="98" r="4" fill="#f6ecd6"/></g>
  <path d="M60 10 L64.7 19.5 L75 21 L67.5 28.3 L69.3 38.6 L60 33.7 L50.7 38.6 L52.5 28.3 L45 21 L55.3 19.5Z" fill="#f2c14e" stroke="#a8650f" stroke-width="1.5" stroke-linejoin="round"/>
</svg>` });

/** The line under the buttons: when the first door opens, or which door is open. */
function whenLine() {
  const now = store.now();
  const first = store.releaseDate(1, now);
  const time = first.toLocaleTimeString(lang(), { hour: 'numeric', minute: '2-digit' });
  const open = store.todayDoor(now);
  if (open) return t('wDoorOpen', { n: open, time });
  if (store.isUnlocked(store.DAYS, now)) return t('wOver');
  const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(first) - startOfDay(now)) / 86400000);
  if (days <= 0) return t('wFirstDoorToday', { time });
  if (days === 1) return t('wFirstDoorTomorrow', { time });
  if (days <= 14) return t('wFirstDoorSoon', { n: days, time });
  return t('wFirstDoor', { time });
}

export function showWelcome({ invite = null, onStart, onJoinCode, onJoin } = {}) {
  loadStyles();
  const root = h('div', { class: 'welcome', role: 'main' });
  const toast = h('div', { class: 'toast', role: 'status' });

  const shareSite = async () => {
    const url = location.origin + location.pathname;
    if (navigator.share) {
      try { await navigator.share({ title: t('wTitle'), text: t('wShareText'), url }); return; } catch { /* cancelled */ }
    }
    try { await navigator.clipboard.writeText(url); toast.textContent = t('wCopied'); } catch { toast.textContent = url; }
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2200);
  };

  function primary(cls = '') {
    return invite
      ? h('button', { class: 'btn green ' + cls, onclick: onJoin }, t('wJoin'))
      : h('button', { class: 'btn ' + cls, onclick: onStart }, t('wStart'));
  }

  function render() {
    const scroll = root.scrollTop;
    const people = invite?.members?.length ? invite.members.slice(0, 7).map((m, i) => ({ ...m, size: i === 0 ? 'big' : '' })) : SAMPLE_FAMILY;
    const familyRow = h('div', { class: 'family' }, ...people.map(p =>
      h('div', { class: 'av ' + (p.size || ''), html: avatarSvg(p, { blink: false }) })));

    const step = (n, title, text, extra) => h('li', {},
      h('span', { class: 'num' }, String(n)),
      h('div', { class: 'paper' }, h('h3', {}, title), h('p', {}, text), extra));
    const feature = (icon, title, text) => h('div', { class: 'paper feature' },
      h('span', { class: 'icon emoji' }, icon), h('div', {}, h('h3', {}, title), h('p', {}, text)));
    const friend = (emoji, name, who) => h('div', { class: 'friend' }, h('span', { class: 'emoji' }, emoji), h('b', {}, name), h('span', {}, who));

    const page = h('div', { class: 'page' },
      h('div', { class: 'bar' },
        h('span', { class: 'brand' }, '🎄 ' + t('appTitle')),
        h('button', { class: 'lang-btn', lang: nextLang().code, onclick: () => { toggleLang(); render(); } }, '🌐 ' + nextLang().name)),

      h('header', { class: 'hero' },
        h('div', { class: 'stars' }), h('div', { class: 'moon' }),
        h('div', { class: 'wrap' },
          h('p', { class: 'kicker' }, invite ? t('wInvited') : t('wKicker')),
          h('h1', { class: 'title-font' }, invite?.name || t('wTitle')),
          h('p', { class: 'lead' }, t('wLead')),
          h('div', { class: 'cta-row' },
            primary(),
            invite ? null : h('button', { class: 'btn ghost', onclick: onJoinCode }, '🔗 ' + t('wJoinCode')),
            h('p', { class: 'when', html: '<span class="emoji">🚪</span><span>' + whenLine() + '</span>' }))),
        h('div', { class: 'scene' }, village(), familyRow)),

      h('div', { class: 'wrap' },
        h('section', {},
          h('h2', { class: 'title-font' }, t('wStoryTitle')),
          h('div', { class: 'paper story' },
            h('p', { class: 'story-text' }, t('wStory')),
            h('div', { class: 'friends' },
              friend('🧝', t('wPip'), t('wPipWho')),
              friend('🦌', t('wMoss'), t('wMossWho')),
              friend('⭐', t('wSpark'), t('wSparkWho'))))),

        h('section', {},
          h('h2', { class: 'title-font' }, t('wForTitle')),
          h('div', { class: 'paper' },
            h('div', { class: 'ages' }, h('span', { class: 'emoji' }, '👶'), h('span', { class: 'line' }), h('span', { class: 'emoji' }, '👵')),
            h('p', { style: { textAlign: 'center' } }, t('wForText')),
            h('p', { class: 'big-quote' }, t('wForQuote')),
            h('p', { style: { textAlign: 'center', marginTop: '12px' } }, t('wForMore')))),

        h('section', {},
          h('h2', { class: 'title-font' }, t('wHowTitle')),
          h('ol', { class: 'steps' },
            step(1, t('wStep1'), t('wStep1Text')),
            step(2, t('wStep2'), t('wStep2Text'), h('span', { class: 'code-chip' }, 'K7M2QX')),
            step(3, t('wStep3'), t('wStep3Text')))),

        h('section', {},
          h('h2', { class: 'title-font' }, t('wWhyTitle')),
          h('div', { class: 'features' },
            feature('👀', t('wF1'), t('wF1Text')),
            feature('👨‍👩‍👧', t('wF2'), t('wF2Text')),
            feature('🎄', t('wF3'), t('wF3Text')),
            feature('🔔', t('wF4'), t('wF4Text')),
            feature('🎁', t('wF5'), t('wF5Text')),
            feature('🎶', t('wF6'), t('wF6Text')))),

        h('section', {},
          h('div', { class: 'paper privacy' },
            h('span', { class: 'emoji' }, '🔒'),
            h('div', {}, h('strong', {}, t('wPrivacy')), h('p', {}, t('wPrivacyText'))))),

        h('section', { class: 'final' },
          tree(),
          h('h2', { class: 'title-font' }, t('wFinal')),
          h('div', { class: 'row' },
            primary(),
            h('button', { class: 'btn ghost', onclick: shareSite }, '💌 ' + t('wShare'))))),

      h('footer', {}, '❄ ' + t('appTitle') + ' ❄'));

    root.replaceChildren(h('div', { class: 'snow', 'aria-hidden': 'true' }, h('i'), h('i')), page, toast);
    root.scrollTop = scroll;
  }

  render();
  document.body.append(root);
  return () => root.remove();
}
