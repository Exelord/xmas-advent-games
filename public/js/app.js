import { h, celebrate, startBackgroundSnow } from './fx.js';
import * as store from './store.js';
import { unlock, sfx, cycleLevel, level, startMusic, stopMusic } from './audio.js';
import { runGame } from './engine.js';
import { gameFor } from './games/index.js';
import { avatar, characterMaker, displayName } from './character.js';
import { getCrowd, getRanking, createCrowd } from './social.js';
import { isPreview, previewRequested, unlockPreview, setPreviewDate, previewDate, exitPreview } from './preview.js';

const app = document.getElementById('app');
const DAYS = store.DAYS;
// a fixed jumble, like a real advent calendar
const DOOR_ORDER = [7, 1, 18, 12, 3, 22, 15, 9, 24, 5, 20, 2, 11, 17, 6, 14, 23, 4, 10, 19, 13, 8, 21, 16];
const SOUND_ICONS = ['🔇', '🔈', '🔊'];

let current = null; // running game handle

startBackgroundSnow(document.getElementById('snow'));

// first touch anywhere wakes up audio (browsers require a gesture)
addEventListener('pointerdown', () => {
  unlock();
  if (level() >= 2 && !current) startMusic();
}, { once: true });

function starsFor(game, points) {
  const s = game.stars || [10, 30, 60];
  return points >= s[2] ? 3 : points >= s[1] ? 2 : 1;
}

function starString(n) {
  return '⭐'.repeat(n) + '☆'.repeat(3 - n);
}

// ---------------------------------------------------------------- calendar

function renderCalendar() {
  current = null;
  const me = store.player();
  if (!me) return makeCharacter(true);
  if (level() >= 2) startMusic();

  const soundBtn = h('button', { class: 'round-btn emoji', 'aria-label': 'Sound', onclick: () => { unlock(); const l = cycleLevel(); soundBtn.textContent = SOUND_ICONS[l]; l >= 2 ? startMusic() : stopMusic(); } }, SOUND_ICONS[level()]);
  const top = h('div', { class: 'topbar' },
    h('button', { class: 'round-btn me-btn', 'aria-label': 'My character', onclick: () => makeCharacter(false) }, avatar(me, 54)),
    h('div', { class: 'title' }, 'Advent Games'),
    h('button', { class: 'pill', 'aria-label': 'Score and ranking', onclick: showRanking }, h('span', { class: 'emoji' }, '🏆'), String(store.total())),
    soundBtn,
  );

  const today = store.todayDoor();
  const grid = h('div', { class: 'calendar' });
  for (const day of DOOR_ORDER) grid.append(door(day, today));

  const wrap = h('div', { class: 'calendar-wrap' });
  const sleeps = store.sleepsUntilStart();
  if (sleeps > 0) {
    wrap.append(h('div', { class: 'countdown' }, h('span', { class: 'emoji' }, '🌙'), String(sleeps), h('span', { class: 'emoji' }, '💤')));
  }
  wrap.append(grid, h('div', { class: 'footer-links' }, h('a', { href: '#', onclick: e => { e.preventDefault(); showCredits(); } }, 'credits')));

  app.replaceChildren(h('div', { class: 'screen' }, top, wrap));
  renderDevBar();
}

function door(day, today) {
  const game = gameFor(day);
  const unlocked = store.isUnlocked(day);
  const rec = store.dayRecord(day);
  const played = rec.best !== null || rec.fun !== null;
  const cls = ['door'];
  if (!unlocked) cls.push('locked');
  if (day === today) cls.push('today');
  if (played) cls.push('played');

  const el = h('button', { class: cls.join(' '), 'aria-label': 'Day ' + day });
  el.append(h('span', { class: 'num' }, day));
  if (unlocked && played && game) {
    el.append(h('span', { class: 'icon emoji' }, game.icon));
    if (rec.best !== null) el.append(h('span', { class: 'stars emoji' }, '⭐'.repeat(starsFor(game, rec.best))));
    else el.append(h('span', { class: 'stars emoji' }, '🎈'));
  } else if (!unlocked) {
    el.append(h('span', { class: 'lock emoji' }, '❄️'));
  }

  el.addEventListener('click', () => {
    unlock();
    if (!unlocked) {
      sfx.locked();
      el.classList.remove('wobble');
      void el.offsetWidth;
      el.classList.add('wobble');
      return;
    }
    if (!game) {
      sfx.locked();
      el.classList.add('wobble');
      setTimeout(() => el.classList.remove('wobble'), 500);
      return;
    }
    sfx.tap();
    playDay(day);
  });
  return el;
}

// ---------------------------------------------------------------- game

function playDay(day) {
  const game = gameFor(day);
  stopMusic();
  const screen = h('div', { class: 'screen with-crowd' });
  app.replaceChildren(screen);
  const crowd = createCrowd(avatar, getCrowd(innerWidth < 500 ? 5 : 7));
  current = runGame(game, screen, {
    footer: crowd.el,
    badge: h('div', { class: 'game-me' }, avatar(store.player(), 50)),
    onPoints: n => crowd.cheer(n >= 5),
    onQuit: () => { crowd.destroy(); sfx.tap(); renderCalendar(); },
    onFinish: points => { crowd.cheer(true); setTimeout(() => crowd.destroy(), 1500); showResult(day, game, points); },
  });
}

function showResult(day, game, points) {
  const res = store.recordRound(day, points);
  const stars = starsFor(game, points);
  const starsEl = h('div', { class: 'result-stars emoji' },
    ...[0, 1, 2].map(i => h('span', { class: i < stars ? '' : 'off' }, '⭐')));
  const note = h('div', { class: 'result-note' });
  if (res.counted) {
    note.append(h('span', { class: 'tag' }, '✅ ', 'counts today'));
    if (res.newBest) note.append(h('span', { class: 'tag best' }, '🏅 best'));
    else note.append(h('span', { class: 'tag best' }, '🏅 ', String(res.best)));
  } else {
    note.append(h('span', { class: 'tag fun' }, '🎈 just for fun'));
  }

  const finale = res.counted && day === DAYS;
  const close = () => overlay.remove();
  const overlay = h('div', { class: 'overlay' },
    h('div', { class: 'card' },
      h('div', { class: 'big-icon emoji' }, game.icon),
      starsEl,
      h('div', { class: 'result-points' }, String(points)),
      note,
      h('div', { class: 'btn-row' },
        h('button', { class: 'big-btn blue emoji', 'aria-label': 'Play again', onclick: () => { close(); sfx.tap(); playDay(day); } }, '🔁'),
        finale
          ? h('button', { class: 'big-btn emoji pulse', 'aria-label': 'Grand total', onclick: () => { close(); renderCalendar(); showFinale(); } }, '🎁')
          : h('button', { class: 'big-btn emoji pulse', 'aria-label': 'Home', onclick: () => { close(); sfx.tap(); renderCalendar(); } }, '🏠'),
      ),
    ),
  );
  document.body.append(overlay);
  if (stars === 3 || res.newBest) celebrate('confetti', 2500);
}

// ---------------------------------------------------------------- character

function makeCharacter(firstRun) {
  stopMusic();
  characterMaker(store.player(), ch => { store.savePlayer(ch); renderCalendar(); }, {
    sfx,
    canCancel: !firstRun,
    onCancel: () => renderCalendar(),
  });
}

// ---------------------------------------------------------------- ranking & total

function giftGrid() {
  const grid = h('div', { class: 'gift-grid' });
  for (let d = 1; d <= DAYS; d++) {
    const r = store.dayRecord(d);
    if (r.best !== null) grid.append(h('div', { class: 'gift-slot got', style: { animationDelay: d * 0.03 + 's' } }, h('span', { class: 'emoji' }, '🎁'), String(r.best)));
    else grid.append(h('div', { class: 'gift-slot' }, String(d)));
  }
  return grid;
}

function showRanking() {
  sfx.tap();
  const list = h('ol', { class: 'rank-list' });
  const medals = ['🥇', '🥈', '🥉'];
  getRanking().forEach((p, i) => {
    list.append(h('li', { class: p.me ? 'me' : '' },
      h('span', { class: 'pos emoji' }, medals[i] || String(i + 1)),
      avatar(p, 44),
      h('span', { class: 'nm' }, displayName(p)),
      h('span', { class: 'pts' }, String(p.total))));
  });
  const close = () => overlay.remove();
  const overlay = h('div', { class: 'overlay', onpointerdown: e => { if (e.target === overlay) close(); } },
    h('div', { class: 'card' },
      h('div', { class: 'big-icon emoji', style: { fontSize: '64px' } }, '🏆'),
      list,
      giftGrid(),
      h('div', { class: 'btn-row' }, h('button', { class: 'big-btn emoji', 'aria-label': 'Close', onclick: close }, '👍')),
    ));
  document.body.append(overlay);
}

function showFinale() {
  const me = store.player();
  sfx.win();
  const stop = celebrate('fireworks', 6000);
  const close = () => { stop(); overlay.remove(); };
  const overlay = h('div', { class: 'overlay' },
    h('div', { class: 'card' },
      h('div', { class: 'under-tree' }, h('div', { class: 'tree emoji' }, '🎄')),
      giftGrid(),
      h('div', { class: 'grand-total' }, String(store.total())),
      h('div', { class: 'finale-me' }, avatar(me, 90)),
      h('div', { class: 'btn-row' }, h('button', { class: 'big-btn emoji', 'aria-label': 'Close', onclick: close }, '👍')),
    ));
  document.body.append(overlay);
}

function showCredits() {
  const close = () => overlay.remove();
  const overlay = h('div', { class: 'overlay', onpointerdown: e => { if (e.target === overlay) close(); } },
    h('div', { class: 'card', style: { textAlign: 'left' } },
      h('h2', {}, 'Credits'),
      h('p', {}, 'Games, code and sounds are original and made for this calendar. All sound effects are generated live in your browser.'),
      h('p', {}, 'Menu music: "Jingle Bells" by James Lord Pierpont (1857), public domain, played by a little built-in synthesizer.'),
      h('p', {}, 'Pictures are your device\'s own emoji.'),
      h('p', {}, 'Scores are saved only in this browser on this device.'),
      h('div', { class: 'btn-row' }, h('button', { class: 'big-btn emoji', 'aria-label': 'Close', onclick: close }, '👍')),
    ));
  document.body.append(overlay);
}

// ---------------------------------------------------------------- preview (dev)

function renderDevBar() {
  document.querySelector('.devbar')?.remove();
  if (!isPreview()) return;
  const sel = h('select', { 'aria-label': 'Pretend date' });
  const real = new Date();
  const y = store.seasonYear(real);
  const opts = [['', 'real date'], [`${y}-11-30`, 'Nov 30']];
  for (let d = 1; d <= 26; d++) opts.push([`${y}-12-${String(d).padStart(2, '0')}`, 'Dec ' + d]);
  const cur = previewDate();
  const curIso = cur ? `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}` : '';
  for (const [v, label] of opts) sel.append(h('option', { value: v, selected: v === curIso }, label));
  sel.addEventListener('change', () => { setPreviewDate(sel.value); renderCalendar(); });
  const bar = h('div', { class: 'devbar' },
    h('b', {}, 'PREVIEW'), sel,
    h('button', { onclick: () => { if (confirm('Clear all preview data?')) { store.resetAll(); location.reload(); } } }, 'clear test data'),
    h('button', { onclick: () => { exitPreview(); location.href = location.pathname; } }, 'exit'),
  );
  document.body.append(bar);
}

function askPreviewPass() {
  const input = h('input', { class: 'name-input', type: 'password', placeholder: 'passphrase', autocomplete: 'off' });
  const msg = h('p', {}, 'Preview mode lets you test future days. Test scores are kept apart from real ones.');
  const go = async () => {
    if (await unlockPreview(input.value)) { location.href = location.pathname; }
    else { msg.textContent = 'Not quite. Try again.'; input.value = ''; input.focus(); }
  };
  input.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  const overlay = h('div', { class: 'overlay' },
    h('div', { class: 'card' }, h('h2', {}, 'Preview'), msg, input,
      h('div', { class: 'btn-row' },
        h('button', { class: 'big-btn red emoji', 'aria-label': 'Cancel', onclick: () => { location.href = location.pathname; } }, '✖️'),
        h('button', { class: 'big-btn emoji', 'aria-label': 'Unlock', onclick: go }, '🔓'))));
  document.body.append(overlay);
  setTimeout(() => input.focus(), 50);
}

// ---------------------------------------------------------------- boot

renderCalendar();
if (previewRequested() && !isPreview()) askPreviewPass();
