// Rising challenge, shared by every game.
//
// The goal (the day's present) must stay reachable for a 2 year old, so until
// the goal is reached a game stays at level 1: slow, big, forgiving. Once the
// present is open the game starts climbing levels for the grown-ups and teens:
// every `per` skilled hits is a level up (to `max`), with a fanfare, a points
// bonus and whatever the game makes harder (ch.level, ch.speed, ch.pick()).
//
// Hits in a row build a combo (a miss or a slip resets it, never costs points).
// Points for a hit = base × (level + combo bonus), so a toddler's round scores
// like before and a sharp player can chase a much bigger number.
//
//   const ch = challenge(api, { per: 6, onLevel: lv => { ... } });
//   ch.hit(1, x, y);        // a good hit: points, combo, progress to next level
//   ch.miss();              // a miss: combo back to 0
//   ch.level, ch.speed      // 1..max, 1 + 0.22 per level
//   ch.pick([a, b, c, d, e])// a value for the current level
//
// Works in watch mode too (taps are replayed, so the levels follow along).
import { h } from './fx.js';

export function challenge(api, { per = 6, max = 5, comboEvery = 4, comboMax = 3, early = false, onLevel } = {}) {
  let level = 1, combo = 0, hits = 0, best = 0;
  const handlers = onLevel ? [onLevel] : [];

  // a little pill under the top bar: one star per level, and the combo
  const stars = h('span', { class: 'ch-stars' });
  const comboEl = h('span', { class: 'ch-combo' });
  const pill = h('div', { class: 'ch-pill', 'aria-hidden': 'true' }, stars, comboEl);
  pill.style.display = 'none';
  api.stage.append(pill);
  function show() {
    const on = api.goalDone || early || level > 1;
    pill.style.display = on ? '' : 'none';
    if (!on) return;
    stars.textContent = '★'.repeat(level) + '☆'.repeat(max - level);
    const b = bonus();
    comboEl.textContent = b ? '×' + (level + b) : '';
    comboEl.style.display = b ? '' : 'none';
  }
  const bonus = () => Math.min(comboMax, Math.floor(combo / comboEvery));

  function levelUp() {
    if (level >= max) return;
    level++;
    hits = 0;
    api._level = level;
    api.sfx.bonus();
    const b = h('div', { class: 'ch-banner' }, '★'.repeat(level));
    api.stage.append(b);
    setTimeout(() => b.remove(), 1500);
    api.sparkle(api.W / 2, api.H * 0.3, 18, ['#ffd84d', '#fff', '#ffb3c7']);
    api.addPoints(level * 5, api.W / 2, api.H * 0.3, '#ffd84d');
    show();
    handlers.forEach(fn => fn(level));
  }

  const ch = {
    get level() { return level; },
    get combo() { return combo; },
    get best() { return best; },
    /** 1 at level 1, about 1.9 at level 5 */
    get speed() { return 1 + (level - 1) * 0.22; },
    /** the multiplier the next hit gets */
    get mult() { return level + bonus(); },
    /** a value for the current level: pick([lv1, lv2, ...]) (the last one repeats) */
    pick(list) { return list[Math.min(list.length - 1, level - 1)]; },
    /** a skilled hit: scores base × multiplier, grows the combo, climbs levels after the goal */
    hit(base = 1, x, y, color) {
      combo++;
      best = Math.max(best, combo);
      const pts = base * ch.mult;
      api.addPoints(pts, x, y, color || (pts > base ? '#ffd84d' : undefined));
      if (bonus() && combo % comboEvery === 0 && x != null) api.float(x, y - 46, '×' + ch.mult, '#ffb3c7');
      // levels reward runs: a hit right after a slip doesn't count toward the next level
      if ((api.goalDone || early) && combo >= 2) { if (++hits >= per) levelUp(); }
      show();
      return pts;
    },
    /** a slip or a miss: the combo starts again (points are never taken) */
    miss() {
      if (combo) { combo = 0; show(); }
    },
    /** call when the goal fills (or let hit() notice it); shows the pill */
    refresh: show,
    levelUp,
    onLevel(fn) { handlers.push(fn); },
  };
  // a round picked up again after a reload (engine.js resume): climb back to
  // its level quietly (no fanfare or bonus points, they were already counted),
  // letting the game make itself as hard as it was
  let restored = !(api.resumed?.level > 1);
  // the pill appears the moment the present opens
  api.loop(() => {
    if (!restored) {
      restored = true;
      while (level < Math.min(max, api.resumed.level)) { level++; api._level = level; handlers.forEach(fn => fn(level)); }
      show();
    }
    if (pill.style.display === 'none' && api.goalDone) show();
  });
  return ch;
}
