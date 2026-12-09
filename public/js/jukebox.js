// Carol jukebox: /jukebox.html lists the menu tune and every door's carol and
// plays them with the real band (band.js), so the music can be tried without
// opening the doors. Tap a row to play, tap again to stop.
import { h, startBackgroundSnow } from './fx.js';
import { unlock, startMusic, stopMusic, carolName } from './audio.js';
import { SONGS } from './carols.js';
import { KOLEDY } from './carols-pl.js';
import { DAYS, loadGames, gameFor } from './games/index.js';
import { setSetting, getSetting } from './store.js';

const app = document.getElementById('app');
startBackgroundSnow(document.getElementById('snow'));

// only doors that have opened (each door's carol is part of its game)
await loadGames(DAYS);
const days = DAYS.filter(d => gameFor(d));
const rows = [['🎄', 'jingle'], ...days.map(d => [d, gameFor(d).music || 'jingle'])];

let playing = null;
const list = h('div', { class: 'jb-list' });
for (const [label, name] of rows) {
  const song = typeof name === 'object' ? name : (KOLEDY[carolName(name)] || SONGS[name]);
  if (!song) continue;
  const row = h('button', { class: 'jb-row', onclick: () => {
    if ((getSetting('sound') ?? 2) < 2) setSetting('sound', 2);
    unlock();
    list.querySelectorAll('.jb-row').forEach(r => r.classList.remove('on'));
    if (playing === row) { stopMusic(); playing = null; return; }
    startMusic(name);
    row.classList.add('on');
    playing = row;
  } },
    h('span', { class: 'jb-day' }, String(label)),
    h('span', { class: 'jb-title' }, song.title || String(name)),
    h('span', { class: 'jb-style' }, song.style));
  list.append(row);
}
app.replaceChildren(h('div', { class: 'jb' },
  h('h2', {}, 'Carol jukebox'),
  h('p', {}, 'Every door has its own carol. Tap one to listen; it loops and changes a little each time round.'),
  list));
