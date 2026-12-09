// Whole-browser idle cost: CPU time of every browser process (page, compositor,
// GPU, audio) while a screen just sits there. Headless Chromium draws frames in
// software, so screen redraws show up here as CPU, like they drain a phone.
// Run: npx wrangler dev --port 8787, then node tests/idle-cpu.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const U = process.env.U || 'http://localhost:8787';
const SECS = +(process.env.SECS || 10);
const HZ = 100;
function cpuTicks(by) {
  let t = 0;
  for (const pid of fs.readdirSync('/proc').filter(x => /^\d+$/.test(x))) {
    try {
      const comm = fs.readFileSync(`/proc/${pid}/comm`, 'utf8');
      if (!/chrom|headless/i.test(comm)) continue;
      const f = fs.readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ')[1].split(' ');
      const v = +f[11] + +f[12]; t += v;
      if (by) { const ty = (fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').match(/--type=([a-z-]+)/) || [0, 'browser'])[1]; by[ty] = (by[ty] || 0) + v; }
    } catch {}
  }
  return t;
}
async function measure(p, label) {
  await p.waitForTimeout(1500);
  const A = {}, Z = {}; const a = cpuTicks(A); await p.waitForTimeout(SECS * 1000); const z = cpuTicks(Z);
  const pct = (z - a) / HZ / SECS * 100;
  if (process.env.V) console.log(await p.evaluate(() => { const m = {}; for (const a of document.getAnimations()) { if (a.playState !== 'running') continue; const t = a.effect.target; const k = (a.animationName || 'js') + ' @' + String(t.className?.baseVal ?? t.className).slice(0, 26) + (a.effect.getTiming().iterations === Infinity ? ' (loop)' : ''); m[k] = (m[k] || 0) + 1; } return JSON.stringify(m); }));
  console.log(`${label.padEnd(34)} ${pct.toFixed(1).padStart(5)}% of one CPU core` + (process.env.V ? `  ${JSON.stringify(Object.fromEntries(Object.keys(Z).map(k => [k, Math.round((Z[k] - (A[k] || 0)) / SECS)])))}` : ''));
  return pct;
}
(async () => {
  const R = Math.random().toString(36).slice(2, 7), tok = 'y'.repeat(48) + R;
  const H = { 'content-type': 'application/json', 'x-token': tok };
  const f = await (await fetch(U + '/api/families', { method: 'POST', headers: H, body: JSON.stringify({ name: 'P' }) })).json();
  await fetch(U + '/api/players/pb' + R, { method: 'PUT', headers: H, body: JSON.stringify({ token: tok, family: f.code, character: { name: 'M', face: '🦊', hat: 'none', color: '#e63946' } }) });
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const c = await b.newContext({ viewport: { width: +(process.env.W || 390), height: +(process.env.H || 844) }, deviceScaleFactor: +(process.env.DPR || 3) });
  await c.addInitScript(`{ const C='${f.code}'; localStorage.setItem('xmas-advent:profiles:v1', JSON.stringify({active:C,codes:[C]}));
    localStorage.setItem('xmas-advent:v1:'+C, JSON.stringify({version:3, player:{id:'pb${R}',name:'M',face:'🦊',hat:'none',color:'#e63946',pin:'1234'}, scores:{}, settings:{sound:${process.env.SOUND ?? 2}}}));
    localStorage.setItem('xmas-advent:family:v1:'+C, JSON.stringify({code:C, token:'${tok}'})); }`);
  if (process.env.CSS) await c.addInitScript(`addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = ${JSON.stringify(process.env.CSS)}; document.head.append(s); });`);
  const p = await c.newPage();
  const only = (process.env.ONLY || 'home,music,calm,top,real').split(',');
  await p.goto(U + '/'); await p.waitForSelector('.calendar-wrap', { timeout: 20000 }); await p.waitForTimeout(3000);
  await p.evaluate(() => document.querySelectorAll('.overlay').forEach(o => o.remove()));
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '.home.png' });
  if (only.includes('home')) await measure(p, 'main page (trail at today)');
  if (only.includes('music')) { await p.mouse.click(5, 400); await p.evaluate(() => document.querySelectorAll('.overlay').forEach(o => o.remove())); await measure(p, 'main page, carol playing'); }
  if (only.includes('calm')) { await p.waitForTimeout(31000); await measure(p, 'main page, untouched 30 s (calm)'); }
  if (only.includes('top')) { await p.evaluate(() => { const w = document.querySelector('.calendar-wrap'); w.scrollTop = 0; }); await measure(p, 'main page scrolled to top'); }
  if (only.includes('real')) {
    // the real way in: door 1, Play, the lobby (alone: straight in), the round
    await p.locator('.door.today').first().click({ force: true }); await p.waitForTimeout(1500); if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '.door.png' });
    await p.evaluate(() => document.querySelectorAll('.overlay').forEach(o => o.remove()));
    await p.locator('.lobby-btn').first().click({ force: true });
    await p.waitForTimeout(5000);
    if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
    await measure(p, 'door 1 in the app, playing');
    if (process.env.PROF) {
      const cdp = await c.newCDPSession(p); await cdp.send('Performance.enable'); await cdp.send('Profiler.enable'); await cdp.send('Profiler.start');
      const M = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value]));
      const a = await M(); await p.waitForTimeout(5000); const z = await M();
      const { profile } = await cdp.send('Profiler.stop');
      for (const k of ['RecalcStyleCount', 'LayoutCount', 'ScriptDuration', 'RecalcStyleDuration', 'LayoutDuration', 'TaskDuration']) console.log(k, ((z[k] - a[k]) / 5).toFixed(3));
      const self = {}; const dt = profile.timeDeltas; const byId = new Map(profile.nodes.map(n => [n.id, n]));
      profile.samples.forEach((id, i) => { const n = byId.get(id); const k = n.callFrame.functionName + ' ' + n.callFrame.url.split('/').pop() + ':' + n.callFrame.lineNumber; self[k] = (self[k] || 0) + (dt[i] || 0); });
      console.log(Object.entries(self).sort((x, y) => y[1] - x[1]).slice(0, 15).map(([k, v]) => (v / 1000).toFixed(0) + 'ms ' + k).join('\n'));
    }
  }
  if (only.includes('game')) {
    const g = await c.newPage();
    await p.close();
    await g.goto(U + '/dev.html?day=1'); await g.waitForTimeout(2500);
    await measure(g, 'door 1, start screen');
    await g.locator('.countdown-big button').first().click({ force: true, timeout: 3000 }).catch(() => {});
    await g.waitForTimeout(4000);
    await measure(g, 'door 1, playing (no taps)');
  }
  await b.close();
})();
