// Day number -> game module. Add new games here.
import snowGlobe from './snow-globe.js';
import baublePop from './bauble-pop.js';
import lightTree from './light-tree.js';
import snowman from './snowman.js';
import feedReindeer from './feed-reindeer.js';
import presentPeek from './present-peek.js';
import cookieDecorator from './cookie-decorator.js';
import jingleBand from './jingle-band.js';

export const GAMES = {
  1: snowGlobe,
  2: baublePop,
  3: lightTree,
  4: snowman,
  5: feedReindeer,
  6: presentPeek,
  7: cookieDecorator,
  8: jingleBand,
};

export function gameFor(day) {
  return GAMES[day] || null;
}
