// QA sweep: parallel bot rounds (days x modes) that flag what play-bot.cjs doesn't:
//   idle / onetap rounds that still fill the goal (the goal must need real play),
//   sprites drawn away from their spot (a CSS/WAAPI animation on a sprite's own
//   transform sends it to the stage corner), NaN positions, console errors,
//   and with EXTRA='&watch' any present shown to a watcher.
//   npx wrangler dev --port 8787            (in another terminal)
//   DAYS=5-24 MODES=toddler,skilled,idle,onetap PAR=4 VIEW=390x800 node tests/qa-sweep.cjs
const { chromium } = require('playwright');
const U = process.env.U || 'http://localhost:8787';
const DAYS = (process.env.DAYS || '1-24').split(',').flatMap(s => { const [a, b] = s.split('-').map(Number); return b ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : [a]; });
const MODES = (process.env.MODES || 'toddler,skilled,idle,onetap').split(',');
const [VW, VH] = (process.env.VIEW || '390x800').split('x').map(Number);
const PAR = +(process.env.PAR || 4);
const EXTRA = process.env.EXTRA || '';
const MAXS = +(process.env.MAXS || 110);
async function run(b, day, mode) {
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, hasTouch: true, locale: process.env.LOC || 'en-US' });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', e => errors.push('PE ' + e.message));
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type()[0] + ' ' + m.text().slice(0, 140)); });
  await p.route('**/js/engine.js', async route => {
    const r = await route.fetch();
    const body = (await r.text()).replace('const api = {', 'const api = window.__api = {');
    route.fulfill({ response: r, body, headers: { ...r.headers(), 'content-type': 'text/javascript' } });
  });
  try {
    await p.goto(U + '/dev.html?day=' + day + EXTRA);
    if (!EXTRA.includes('watch')) { await p.waitForSelector('.countdown-big button', { timeout: 8000 }); await p.click('.countdown-big button', { force: true }); }
    await p.waitForTimeout(2300);
  } catch (e) { await ctx.close(); return { day, mode, crash: 'start: ' + e.message.split('\n')[0], errors }; }
  const res = await p.evaluate(async ({ mode, MAXS }) => {
    const api = window.__api, stage = api.stage;
    const fire = (type, x, y) => {
      const r = stage.getBoundingClientRect();
      stage.dispatchEvent(new PointerEvent(type, { clientX: r.left + x, clientY: r.top + y, bubbles: true, pointerId: 1, pointerType: 'touch', isPrimary: true }));
      if (type === 'pointerup') window.dispatchEvent(new PointerEvent(type, { clientX: r.left + x, clientY: r.top + y, bubbles: true, pointerId: 1, pointerType: 'touch' }));
    };
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const tap = async (x, y, hold = 60) => { fire('pointerdown', x, y); await sleep(hold); fire('pointerup', x, y); };
    const seen = new Map(); let goalAt = null, topLevel = 0, taps = 0, jumps = [], nan = 0, goalAtTaps = null, maxSprites = 0;
    // sprite jump detector: computed transform vs where the sprite should be
    const check = () => {
      const all = api.sprites ? api.sprites() : [];
      maxSprites = Math.max(maxSprites, all.length);
      for (const s of all) {
        if (!s.alive || !s.el.isConnected) continue;
        if (!isFinite(s.x) || !isFinite(s.y)) { nan++; continue; }
        const cs = getComputedStyle(s.el);
        if (cs.display === 'none' || +cs.opacity < 0.2) continue;
        const m = new DOMMatrixReadOnly(cs.transform === 'none' ? undefined : cs.transform);
        const ex = s.x - s.size / 2, ey = s.y - s.size / 2;
        const d = Math.hypot(m.e - ex, m.f - ey);
        seen.set(s, d > 40 + s.size * 0.5 ? (seen.get(s)||0) + 1 : 0);
        if (d > 40 + s.size * 0.5 && (seen.get(s)||0) >= 1) jumps.push({ cls: s.el.className.slice(0, 40), html: (s.el.innerHTML || '').replace(/<[^>]+>/g, '').slice(0, 10) || s._shown, d: Math.round(d), ex: Math.round(ex), ey: Math.round(ey), gx: Math.round(m.e), gy: Math.round(m.f), anim: cs.animationName, waapi: s.el.getAnimations().map(a => a.effect?.getKeyframes?.().map(k => Object.keys(k).filter(x => !['offset', 'easing', 'composite', 'computedOffset'].includes(x)).join('+')).join('/')).join(';'), t: +api.time.toFixed(1) });
      }
    };
    const iv = setInterval(check, 150);
    const t0 = performance.now();
    let did1 = false;
    while (api.running || api.time < 1) {
      if (api.goalDone && goalAt == null) { goalAt = api.time; goalAtTaps = taps; }
      const pill = stage.querySelector('.ch-pill .ch-stars');
      if (pill) { const im = [...pill.querySelectorAll('img')]; topLevel = Math.max(topLevel, im.filter(i => i.src === im[0]?.src).length); }
      if (mode === 'idle' || (mode === 'onetap' && did1)) { await sleep(200); if (performance.now() - t0 > MAXS * 1000) break; continue; }
      if (mode === 'toddler') {
        const burst = Math.random() < 0.15 ? 4 : 1;
        for (let i = 0; i < burst; i++) { taps++; await tap(Math.random() * api.W, Math.random() * api.H); }
        await sleep(Math.random() < 0.1 ? 1200 : 280 + Math.random() * 200);
      } else {
        const hint = typeof api.bot === 'function' ? api.bot() : undefined;
        if (hint === null) { await sleep(40); continue; }
        if (hint) { taps++; await tap(hint.x, hint.y, hint.hold || 60); did1 = true; await sleep(hint.wait ?? 200); continue; }
        const ts = api.sprites().filter(s => s.tap && s.alive && s.opacity > 0.3 && s.x > 0 && s.x < api.W && s.y > 0 && s.y < api.H);
        if (ts.length) { const s = ts[Math.floor(Math.random() * Math.min(2, ts.length))]; taps++; await tap(s.x, s.y); did1 = true; }
        else if (mode !== 'onetap') { taps++; await tap(api.W / 2, api.H / 2); }
        await sleep(220);
      }
      if (performance.now() - t0 > MAXS * 1000) break;
    }
    clearInterval(iv);
    const giftEls = [...document.querySelectorAll('.goal-gift, [class*=present], [class*=won], [class*=unwrap]')].filter(e => e.offsetParent).map(e => e.className.toString().slice(0, 30));
    const dur = api.time;
    return { goal: api.goalDone, goalAt: goalAt && +goalAt.toFixed(1), goalAtTaps, count: api.goalCount, score: api.score, level: topLevel || 1, taps, nan, jumps: jumps.slice(0, 4), njumps: jumps.length, dur: +dur.toFixed(0), maxSprites, stillRunning: api.running, giftEls };
  }, { mode, MAXS }).catch(e => ({ crash: e.message.split('\n')[0] }));
  await ctx.close();
  return { day, mode, ...res, errors: [...new Set(errors)] };
}
(async () => {
  const b = await chromium.launch();
  const jobs = []; for (const d of DAYS) for (const m of MODES) jobs.push([d, m]);
  const out = [];
  await Promise.all(Array.from({ length: PAR }, async () => { while (jobs.length) { const [d, m] = jobs.shift(); const r = await run(b, d, m); out.push(r);
    const flags = [];
    if (r.crash) flags.push('CRASH ' + r.crash);
    if (m === 'toddler' && !r.goal) flags.push('TODDLER-NO-GOAL');
    if (m === 'idle' && r.goal) flags.push('IDLE-GOAL');
    if (m === 'idle' && r.count > 0) flags.push('IDLE-STEPS ' + r.count);
    if (m === 'onetap' && r.goal) flags.push('ONETAP-GOAL');
    if (r.njumps) flags.push('JUMPS ' + r.njumps + ' ' + JSON.stringify(r.jumps));
    if (EXTRA.includes('watch') && r.giftEls?.length) flags.push('WATCH-GIFT ' + r.giftEls.join(','));
    if (r.nan) flags.push('NAN ' + r.nan);
    if (r.errors?.length) flags.push('ERR ' + r.errors.slice(0, 4).join(' | '));
    console.log(`d${String(d).padStart(2)} ${m.padEnd(7)} goal ${r.goal ? 'yes@' + r.goalAt + 's/' + r.goalAtTaps + 't' : 'no(' + r.count + ')'} score ${r.score} lv ${r.level} dur ${r.dur} spr ${r.maxSprites} ${flags.length ? '<<< ' + flags.join(' ;; ') : ''}`);
  } }));
  await b.close();
  if (process.env.OUT) require('fs').writeFileSync(process.env.OUT || 'qa-sweep.json', JSON.stringify(out, null, 1));
})();
