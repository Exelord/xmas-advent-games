// Door N's game is js/games/day-N.js. The server only hands it out once door
// N has opened (in test mode, always), so nobody can play or peek at a game
// early. A door whose game can't be fetched yet shows as "coming soon" and is
// asked for again a little later.
export const DAYS = Array.from({ length: 24 }, (_, i) => i + 1);

const loaded = new Map();   // day -> module default export
const pending = new Map();  // day -> promise
const failed = new Map();   // day -> { at, n }: when it last failed, how many times
const RETRY_MS = 20000;

/** Load the games for the given days (once each). Resolves when all settle. */
export function loadGames(days) {
  const now = Date.now();
  return Promise.all(days.map(day => {
    if (loaded.has(day) || !DAYS.includes(day)) return null;
    const f = failed.get(day);
    if (f && now - f.at < RETRY_MS) return null;
    if (!pending.has(day)) {
      // a retry asks with a new query, as some browsers remember a failed import
      const q = f ? '?r=' + f.n : '';
      pending.set(day, import('./day-' + day + '.js' + q)
        .then(m => { loaded.set(day, m.default); failed.delete(day); })
        .catch(() => { failed.set(day, { at: Date.now(), n: (f?.n || 0) + 1 }); })
        .finally(() => pending.delete(day)));
    }
    return pending.get(day);
  }));
}

export function isLoaded(day) { return loaded.has(day) || (failed.has(day) && Date.now() - failed.get(day).at < RETRY_MS); }

export function gameFor(day) {
  return loaded.get(day) || null;
}
