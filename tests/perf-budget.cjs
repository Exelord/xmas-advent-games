// Run: npx wrangler dev --port 8787, then node tests/perf-budget.cjs
// (needs playwright). Exit code 1 means a change made the main page heavier
// than the budget below; keep it passing so phones stay cool and smooth.
// Perf budget for the main page on a phone-sized, 4x slowed CPU.
// Fails (exit 1) when idle work or animations go over budget.
const { chromium } = require('playwright');
const U = process.env.U || 'http://localhost:8787';
// idleBusy is the page's own thread only. The background snow is stepped from
// there ~20 times a second (about 0.06 of it here), which lets the screen
// redraw 3-6x less often than an endless CSS animation did; the whole-browser
// idle cost (what drains a phone) is checked by tests/idle-cpu.cjs.
const BUDGET = { idleBusy: 0.16, anims: 12, scrollFps: 40, paintsPerSecIdle: 40, gameFps: 40, gameLoops: 40 };
// GAMES=all checks every game (default: a sample of the heaviest ones).
(async () => {
  // every API call carries the device's token (x-token)
  const R = Math.random().toString(36).slice(2, 7), tok = 'y'.repeat(48) + R;
  const H = { 'content-type': 'application/json', 'x-token': tok };
  const f = await (await fetch(U + '/api/families', { method: 'POST', headers: H, body: JSON.stringify({ name: 'P' }) })).json();
  await fetch(U + '/api/players/pb' + R, { method: 'PUT', headers: H, body: JSON.stringify({ token: tok, family: f.code, character: { name: 'M', face: '🦊', hat: 'none', color: '#e63946' } }) });
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await c.addInitScript(`{ const T = ${Date.parse(process.env.AT || '2026-12-12T18:30:00Z')}, s = Date.now(); const D = Date; class F extends D { constructor(...a){ a.length ? super(...a) : super(T + (D.now() - s)); } static now(){ return T + (D.now() - s); } } globalThis.Date = F;
    const C='${f.code}'; localStorage.setItem('xmas-advent:profiles:v1', JSON.stringify({active:C,codes:[C]}));
    localStorage.setItem('xmas-advent:v1:'+C, JSON.stringify({version:3, player:{id:'pb${R}',name:'M',face:'🦊',hat:'none',color:'#e63946',pin:'1234'}, scores:{}, settings:{sound:0}}));
    localStorage.setItem('xmas-advent:family:v1:'+C, JSON.stringify({code:C, token:'${tok}'})); }`);
  const p = await c.newPage();
  const cdp = await c.newCDPSession(p);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.goto(U + '/'); await p.waitForTimeout(4000);
  await p.evaluate(() => document.querySelectorAll('.overlay').forEach(o => o.remove()));
  if (process.env.CSS) await p.addStyleTag({ content: process.env.CSS });
  await cdp.send('Performance.enable');
  const m = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value]));
  const anims = await p.evaluate(() => { const m = {}; for (const a of document.getAnimations()) { const t = a.effect.target; const k = (a.animationName || 'x') + ' @' + String(t.className?.baseVal ?? t.className).slice(0, 24); m[k] = (m[k] || 0) + 1; } return m; });
  const a = await m(); await p.waitForTimeout(8000); const z = await m();
  const idleBusy = (z.TaskDuration - a.TaskDuration) / 8;
  // scroll smoothness: frames rendered while scrolling the trail
  const scrollFps = await p.evaluate(async () => {
    const w = document.querySelector('.calendar-wrap'); let frames = 0, run = true;
    const tick = () => { frames++; if (run) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
    const t0 = performance.now();
    while (performance.now() - t0 < 3000) { w.scrollTop += 6; if (w.scrollTop + w.clientHeight >= w.scrollHeight - 2) w.scrollTop = 0; await new Promise(r => requestAnimationFrame(r)); }
    run = false; return frames / ((performance.now() - t0) / 1000);
  });
  const nAnims = Object.values(anims).reduce((x, y) => x + y, 0);
  const res = { idleBusy: +idleBusy.toFixed(3), anims: nAnims, scrollFps: +scrollFps.toFixed(1), nodes: z.Nodes, layers: undefined };
  const fails = [];
  if (res.idleBusy > BUDGET.idleBusy) fails.push(`idle CPU ${res.idleBusy} > ${BUDGET.idleBusy}`);
  if (res.anims > BUDGET.anims) fails.push(`${res.anims} running animations > ${BUDGET.anims}`);
  if (res.scrollFps < BUDGET.scrollFps) fails.push(`scroll ${res.scrollFps} fps < ${BUDGET.scrollFps}`);
  console.log(JSON.stringify(res), process.env.V ? JSON.stringify(anims) : '');
  // games: each runs in the game lab on the same slowed phone, without taps
  const days = process.env.GAMES === 'all' ? Array.from({ length: 24 }, (_, i) => i + 1) : (process.env.GAMES || '1,5,11,13,15,16,21,23,24').split(',').map(Number).filter(Boolean);
  for (const d of days) {
    const gc = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const gp = await gc.newPage();
    const gcdp = await gc.newCDPSession(gp);
    await gcdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await gp.goto(U + '/dev.html?day=' + d); await gp.waitForTimeout(2500);
    await gp.locator('.countdown-big button').first().click({ force: true, timeout: 3000 }).catch(() => {});
    await gp.waitForTimeout(5000);
    const g = await gp.evaluate(async () => {
      let f = 0, run = true; const tick = () => { f++; if (run) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
      await new Promise(r => setTimeout(r, 3000)); run = false;
      const loops = document.querySelector('.stage').getAnimations({ subtree: true }).filter(a => a.effect.getTiming().iterations === Infinity).length;
      return { fps: f / 3, loops };
    });
    console.log(`game ${d}: ${g.fps.toFixed(0)} fps, ${g.loops} endless loops`);
    if (g.fps < BUDGET.gameFps) fails.push(`game ${d} ${g.fps.toFixed(0)} fps < ${BUDGET.gameFps}`);
    if (g.loops > BUDGET.gameLoops) fails.push(`game ${d} has ${g.loops} endless loops > ${BUDGET.gameLoops}`);
    await gc.close();
  }
  console.log(fails.length ? 'OVER BUDGET: ' + fails.join('; ') : 'within budget');
  await b.close(); process.exit(fails.length ? 1 : 0);
})();
