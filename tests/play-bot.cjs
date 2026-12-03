// Play-test bot for the rising challenge: is every goal reachable by a toddler,
// and do grown-ups climb levels and find a bigger score?
//
//   npx wrangler dev --port 8787            (in another terminal)
//   node tests/play-bot.cjs 1 2 3           (days; default all 24)
//   MODES=toddler,skilled VIEW=390x800 node tests/play-bot.cjs 5
//
// Modes:
//   toddler  random taps anywhere, ~3 a second, sometimes a burst, sometimes a pause
//   skilled  taps the nearest tappable sprite (or the game's own __bot hint), ~4 a second
//   idle     never taps
// Prints per day and mode: goal reached?, seconds to goal, score, level, errors.
// A game can help the skilled bot by setting `api.bot = () => ({ x, y, hold })`
// (where a good player would tap now, or null to wait); see docs/GAMES.md.
const { chromium } = require('playwright');
const U = process.env.U || 'http://localhost:8787';
const days = process.argv.slice(2).map(Number).filter(Boolean);
const DAYS = days.length ? days : Array.from({ length: 24 }, (_, i) => i + 1);
const MODES = (process.env.MODES || 'toddler,skilled').split(',');
const [VW, VH] = (process.env.VIEW || '390x800').split('x').map(Number);

(async () => {
  const b = await chromium.launch();
  let bad = 0;
  for (const day of DAYS) {
    for (const mode of MODES) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, hasTouch: true });
      const p = await ctx.newPage();
      const errors = [];
      p.on('pageerror', e => errors.push(e.message));
      p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      await p.route('**/js/engine.js', async route => {
        const r = await route.fetch();
        const body = (await r.text()).replace('const api = {', 'const api = window.__api = {');
        route.fulfill({ response: r, body, headers: { ...r.headers(), 'content-type': 'text/javascript' } });
      });
      await p.goto(U + '/dev.html?day=' + day);
      await p.waitForSelector('.countdown-big button', { timeout: 8000 });
      await p.click('.countdown-big button', { force: true });
      await p.waitForTimeout(2300);
      const res = await p.evaluate(async mode => {
        const api = window.__api, stage = api.stage;
        const fire = (type, x, y) => {
          const r = stage.getBoundingClientRect();
          stage.dispatchEvent(new PointerEvent(type, { clientX: r.left + x, clientY: r.top + y, bubbles: true, pointerId: 1, pointerType: 'touch', isPrimary: true }));
          if (type === 'pointerup') window.dispatchEvent(new PointerEvent(type, { clientX: r.left + x, clientY: r.top + y, bubbles: true, pointerId: 1, pointerType: 'touch' }));
        };
        const sleep = ms => new Promise(r => setTimeout(r, ms));
        const tap = async (x, y, hold = 60) => { fire('pointerdown', x, y); await sleep(hold); fire('pointerup', x, y); };
        let goalAt = null, topLevel = 0;
        const t0 = performance.now();
        while (api.running || api.time < 1) {
          if (api.goalDone && goalAt == null) goalAt = api.time;
          // the ★ pill draws its stars as pictures: filled stars share the first one's picture
          const pill = stage.querySelector('.ch-pill .ch-stars');
          if (pill) { const im = [...pill.querySelectorAll('img')]; topLevel = Math.max(topLevel, im.filter(i => i.src === im[0]?.src).length); }
          if (mode === 'idle') { await sleep(200); continue; }
          if (mode === 'toddler') {
            const burst = Math.random() < 0.15 ? 4 : 1;
            for (let i = 0; i < burst; i++) await tap(Math.random() * api.W, Math.random() * api.H);
            await sleep(Math.random() < 0.1 ? 1200 : 280 + Math.random() * 200);
          } else {
            const hint = typeof api.bot === 'function' ? api.bot() : undefined;
            if (hint === null) { await sleep(40); continue; }
            if (hint) { await tap(hint.x, hint.y, hint.hold || 60); await sleep(hint.wait ?? 200); continue; }
            const ts = api.sprites().filter(s => s.tap && s.alive && s.opacity > 0.3 && s.x > 0 && s.x < api.W && s.y > 0 && s.y < api.H);
            if (ts.length) { const s = ts[Math.floor(Math.random() * Math.min(2, ts.length))]; await tap(s.x, s.y); }
            else await tap(api.W / 2, api.H / 2);
            await sleep(220);
          }
          if (performance.now() - t0 > 100000) break;
        }
        return { goal: api.goalDone, goalAt: goalAt && +goalAt.toFixed(1), count: api.goalCount, score: api.score, level: topLevel || 1 };
      }, mode).catch(e => ({ crash: e.message }));
      const ok = mode !== 'toddler' || res.goal;
      if (!ok || errors.length || res.crash) bad++;
      console.log(`day ${String(day).padStart(2)} ${mode.padEnd(7)} ${ok ? 'ok ' : 'NO!'} goal ${res.goal ? 'yes @' + res.goalAt + 's' : 'no (' + res.count + ')'}  score ${res.score}  level ${res.level}${res.crash ? '  CRASH ' + res.crash : ''}${errors.length ? '  ERRORS ' + errors.slice(0, 3).join(' | ') : ''}`);
      await ctx.close();
    }
  }
  await b.close();
  process.exit(bad ? 1 : 0);
})();
