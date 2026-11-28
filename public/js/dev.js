// Game lab: /dev.html?day=N runs a single game in the real shell, with a crowd,
// music and the goal meter, but saves nothing. Use it while building a game.
import { h, startBackgroundSnow } from './fx.js';
import { unlock, startMusic, stopMusic } from './audio.js';
import { runGame } from './engine.js';
import { GAME_FILES, loadGames, gameFor } from './games/index.js';
import { avatar, randomCharacter } from './character.js';
import { createCrowd } from './social.js';
import { createFamily } from './family.js';
import { gameTitle } from './i18n.js';

const app = document.getElementById('app');
const day = Number(new URLSearchParams(location.search).get('day')) || 1;
const fast = new URLSearchParams(location.search).has('fast');
startBackgroundSnow(document.getElementById('snow'));

function picker(msg) {
  app.replaceChildren(h('div', { class: 'card', style: { margin: '20px auto' } },
    h('h2', {}, 'Game lab'), msg ? h('p', {}, msg) : null,
    h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center' } },
      ...Object.entries(GAME_FILES).map(([d, f]) => h('a', { href: '?day=' + d, style: { color: 'inherit', padding: '6px 10px', border: '1px solid #555', borderRadius: '10px' } }, d + ' ' + f.replace('.js', ''))))));
}

async function play() {
  await loadGames([day]);
  const game = gameFor(day);
  if (!game) return picker(`No game file yet for day ${day} (expected js/games/${GAME_FILES[day]}).`);
  const screen = h('div', { class: 'screen with-crowd' });
  app.replaceChildren(screen);
  // stand-in relatives who send a cheer every few seconds, so you can test api.family.onCheer
  const family = createFamily(day, { live: false });
  const crowd = createCrowd(avatar, family.members);
  const fakeCheers = setInterval(() => {
    const ms = family.members;
    const m = ms[Math.floor(Math.random() * ms.length)];
    const e = ['👏', '❤️', '🎉', '🤗'][Math.floor(Math.random() * 4)];
    crowd.react(m.id, e);
    family._cheer(m.id, e);
  }, 7000);
  const g = fast ? { ...game, duration: 15 } : game;
  if (game.music) startMusic(game.music, { quiet: true });
  runGame(g, screen, {
    family,
    title: gameTitle(day, game),
    footer: crowd.el,
    badge: h('div', { class: 'game-me' }, avatar(randomCharacter(), 50)),
    onPoints: n => crowd.cheer(n >= 5),
    onGoal: () => crowd.cheer(true),
    onQuit: () => { clearInterval(fakeCheers); stopMusic(); picker(); },
    onFinish: (points, done) => {
      clearInterval(fakeCheers);
      console.log('[game-lab]', { day, points, done });
      document.body.append(h('div', { class: 'overlay' }, h('div', { class: 'card' },
        h('div', { class: 'big-icon emoji' }, done ? '🎁' : '🔁'), h('div', { class: 'result-points' }, '⭐ ' + points),
        h('div', { class: 'btn-row' }, h('button', { class: 'big-btn emoji', onclick: () => location.reload() }, '🔁')))));
    },
  });
}

addEventListener('pointerdown', () => unlock(), { once: true, capture: true });
new URLSearchParams(location.search).has('day') ? play() : picker();
