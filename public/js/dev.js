// Game lab: /dev.html?day=N runs a single game in the real shell, with a crowd,
// music and the goal meter, but saves nothing. Use it while building a game.
import { h, startBackgroundSnow } from './fx.js';
import { unlock, startMusic, stopMusic } from './audio.js';
import { runGame } from './engine.js';
import { DAYS, loadGames, gameFor } from './games/index.js';
import { loadStory } from './story.js';
import { avatar, randomCharacter } from './character.js';
import { createCrowd } from './social.js';
import { createFamily } from './family.js';
import { gameTitle } from './i18n.js';

const app = document.getElementById('app');
const day = Number(new URLSearchParams(location.search).get('day')) || 1;
const fast = new URLSearchParams(location.search).has('fast');
// &watch: try the game in watch mode (as a grandparent watching someone play)
const watchMode = new URLSearchParams(location.search).has('watch');
startBackgroundSnow(document.getElementById('snow'));

function picker(msg) {
  app.replaceChildren(h('div', { class: 'card', style: { margin: '20px auto' } },
    h('h2', {}, 'Game lab'), msg ? h('p', {}, msg) : null,
    h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center' } },
      ...DAYS.map(d => h('a', { href: '?day=' + d, style: { color: 'inherit', padding: '6px 10px', border: '1px solid #555', borderRadius: '10px' } }, String(d))))));
}

async function play() {
  await Promise.all([loadGames([day]), loadStory([day])]);
  const game = gameFor(day);
  if (!game) return picker(`Door ${day} isn't open yet (test mode opens every door: /?preview).`);
  const screen = h('div', { class: 'screen with-crowd' });
  app.replaceChildren(screen);
  // stand-in relatives who send a cheer every few seconds, so you can test api.family.onCheer;
  // one of them plays along (mirrored taps, goal steps) to test onTap / onStep, and turns run as usual
  const family = createFamily(day, { live: false, simulate: !watchMode });
  const crowd = createCrowd(avatar, family.members);
  family._useCrowd(crowd);   // co-players' rings and live scores in the crowd, as in the real game
  const fakeCheers = setInterval(() => {
    const ms = family.members;
    const m = ms[Math.floor(Math.random() * ms.length)];
    const e = ['👏', '❤️', '🎉', '🤗'][Math.floor(Math.random() * 4)];
    crowd.react(m.id, e);
    family._cheer(m.id, e);
  }, 7000);
  const g = fast ? { ...game, duration: 15 } : game;
  if (game.music) startMusic(game.music, { quiet: true });
  if (watchMode) {
    // a stand-in relative "plays": random taps replayed into the game, score and goal climbing
    const who = family.members[0];
    const handle = runGame(g, screen, { family, watch: { member: who, t: 0 }, footer: crowd.el,
      badge: h('div', { class: 'game-me' }, avatar(who, 50)), onQuit: () => { clearInterval(fakeCheers); clearInterval(taps); stopMusic(); picker(); }, onFinish: () => {} });
    let score = 0, goalN = 0;
    const taps = setInterval(() => {
      const x = 0.15 + Math.random() * 0.7, y = 0.2 + Math.random() * 0.6;
      family._remoteTap(who.id, x, y);
      handle.replayTap(x, y);
      score += Math.random() < 0.6 ? 1 : 0;
      if (Math.random() < 0.3) goalN++;
      handle.setHud(score, goalN);
    }, 700);
    return;
  }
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
