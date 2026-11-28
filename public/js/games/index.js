// Day number -> game file. Every day already has a slot, so adding a game only
// means creating its file; nothing else needs to change. A missing file just
// shows the door as "coming soon".
export const GAME_FILES = {
  1: 'snow-globe.js',
  2: 'bauble-pop.js',
  3: 'light-tree.js',
  4: 'snowman.js',
  5: 'feed-reindeer.js',
  6: 'present-peek.js',
  7: 'cookie-decorator.js',
  8: 'jingle-band.js',
  9: 'elf-peekaboo.js',
  10: 'gingerbread-house.js',
  11: 'star-map.js',
  12: 'bird-feeder.js',
  13: 'aurora-painter.js',
  14: 'snowflake-catch.js',
  15: 'sleigh-hop.js',
  16: 'penguin-slide.js',
  17: 'matching-mittens.js',
  18: 'cocoa-tower.js',
  19: 'ornament-sort.js',
  20: 'snowball-toss.js',
  21: 'ice-skater.js',
  22: 'toy-workshop.js',
  23: 'chimney-drop.js',
  24: 'christmas-eve-flight.js',
};

const loaded = new Map();   // day -> module default export, or null if missing
const pending = new Map();  // day -> promise

/** Load the games for the given days (once each). Resolves when all settle. */
export function loadGames(days) {
  return Promise.all(days.map(day => {
    if (loaded.has(day)) return null;
    if (!pending.has(day)) {
      pending.set(day, import('./' + GAME_FILES[day])
        .then(m => { loaded.set(day, m.default); })
        .catch(() => { loaded.set(day, null); }));
    }
    return pending.get(day);
  }));
}

export function isLoaded(day) { return loaded.has(day); }

export function gameFor(day) {
  return loaded.get(day) || null;
}
