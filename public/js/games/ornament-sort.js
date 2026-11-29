// Day 19: Ornament Sort. A snowy fir stands on a hill under the northern
// lights. Each tier of branches wears a garland of one colour, with faint
// "ghost" baubles showing where the ornaments go. Tap an ornament in the sled:
// it flies to a free hook of its colour. If its tier is already full it hops
// and bounces back gently. Fill all 12 hooks and the star lights up; the
// ornaments float off into the sky like lanterns and a new tree is ready.
// Magic rainbow baubles and family baubles (a relative's face inside the
// glass) fit on any hook. The skill is SORTING: deciding where each one goes.
// Before the present opens, tapping an ornament flies it home by itself (and
// tapping an empty ghost bauble calls a matching ornament up).
// Rising challenge after the goal: a golden ring marks the NEXT ornament in
// the sled and shrinks as its time runs out. Tapping the ornament still
// flies it home (plain points, for the little ones), but tapping the right
// tier of the tree yourself sends it there and builds the combo; the wrong
// tier makes it hop back and ends the combo, as does letting the ring run
// out (the ornament rolls away). Each star: the ring runs out sooner and
// ornaments arrive faster; from 3 stars two tiers swap colours now and then
// (the tree magically repaints, so look again); from 4 stars new trees use
// look-alike colours (red, coral and pink; blue, indigo and violet...) and
// you have to read the patterns.
import { h, rand, pick, shuffle, clamp } from '../fx.js';
import * as sc from '../scenes.js';
import { challenge } from '../challenge.js';

// Every colour also has its own pattern, so it can be matched without
// telling colours apart.
const PALETTE = [
  { key: 'red', c: '#e8343f', pat: 'flake' },
  { key: 'gold', c: '#f5b82e', pat: 'dots' },
  { key: 'blue', c: '#3d7bf0', pat: 'band' },
  { key: 'green', c: '#22b566', pat: 'stripes' },
  { key: 'purple', c: '#a55cf0', pat: 'star' },
  { key: 'pink', c: '#ff6fae', pat: 'heart' },
];
const TIERS = [3, 4, 5]; // hooks per tier, top to bottom: 12 in all = the goal
// look-alike colour families for the higher levels: same family, different pattern
const LOOK = [
  [{ key: 'red', c: '#e8343f', pat: 'flake' }, { key: 'coral', c: '#ff6a4a', pat: 'star' }, { key: 'pink', c: '#ff6fae', pat: 'heart' }],
  [{ key: 'blue', c: '#3d7bf0', pat: 'band' }, { key: 'indigo', c: '#5d5ff2', pat: 'stripes' }, { key: 'purple', c: '#a55cf0', pat: 'dots' }],
  [{ key: 'green', c: '#22b566', pat: 'stripes' }, { key: 'teal', c: '#17ad9f', pat: 'band' }, { key: 'lime', c: '#8acb2a', pat: 'dots' }],
];

const CSS = `
.os-ghost { animation: os-ghost 1.6s ease-in-out infinite; }
@keyframes os-ghost { 50% { opacity: .55; transform: scale(1.06); } }
.os-garland { transition: filter .4s, opacity .4s; }
.os-garland.lit { opacity: 1 !important; filter: drop-shadow(0 0 6px var(--gc)) drop-shadow(0 0 14px var(--gc)); animation: os-shine .9s ease-in-out infinite alternate; }
@keyframes os-shine { to { filter: drop-shadow(0 0 2px var(--gc)) drop-shadow(0 0 22px var(--gc)); } }
.os-garland.nope { animation: os-nope .45s ease-in-out; }
@keyframes os-nope { 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }
.os-halo { animation: os-spin 6s linear infinite; transition: opacity .6s; }
@keyframes os-spin { to { transform: rotate(360deg); } }
.os-flake { position: absolute; top: -10px; border-radius: 50%; background: #fff; pointer-events: none; animation: fall linear infinite; z-index: 1; }
.os-fairy { position: absolute; width: 6px; height: 6px; border-radius: 50%; pointer-events: none; animation: twinkle 2s ease-in-out infinite; }
`;

function pattern(p, S) {
  const w = 'rgba(255,255,255,.75)';
  switch (p) {
    case 'flake': return `<div style="position:absolute;inset:0;display:grid;place-items:center;color:#fff;font-size:${S * 0.42}px;line-height:1;text-shadow:0 0 4px rgba(255,255,255,.8)">❄&#xFE0E;</div>`;
    case 'dots': return `<div style="position:absolute;inset:0;background:radial-gradient(circle, ${w} 0 18%, transparent 22%) 0 0 / 33% 33%"></div>`;
    case 'band': return `<div style="position:absolute;left:0;right:0;top:38%;height:24%;background:${w};box-shadow:0 0 0 3px rgba(255,255,255,.25)"></div>`;
    case 'stripes': return `<div style="position:absolute;inset:0;background:repeating-linear-gradient(45deg, ${w} 0 10%, transparent 10% 24%)"></div>`;
    case 'star': return `<div style="position:absolute;inset:0;display:grid;place-items:center;color:#fff;font-size:${S * 0.46}px;line-height:1;text-shadow:0 0 6px #fff">★</div>`;
    case 'heart': return `<div style="position:absolute;inset:0;display:grid;place-items:center;color:#fff;font-size:${S * 0.4}px;line-height:1">♥&#xFE0E;</div>`;
    default: return '';
  }
}

function baubleHTML(S, { c, pat, magic = false, glass = false }) {
  const ball = magic
    ? 'background:radial-gradient(circle at 34% 28%, #fff 0 6%, transparent 30%), conic-gradient(from 0deg, #ff5d73, #ffc94a, #6dff9e, #5ab0ff, #c58cff, #ff5d73);box-shadow:0 0 18px #fff6, 0 0 30px #ffd86b88'
    : glass
      ? `background:radial-gradient(circle at 34% 28%, rgba(255,255,255,.9) 0 6%, rgba(255,255,255,.25) 18%, color-mix(in srgb, ${c} 30%, transparent) 70%, color-mix(in srgb, ${c} 55%, transparent));box-shadow:0 0 16px color-mix(in srgb, ${c} 70%, transparent), inset 0 0 0 3px rgba(255,255,255,.55)`
      : `background:radial-gradient(circle at 34% 28%, #fff 0 5%, color-mix(in srgb, ${c} 50%, #fff) 13%, ${c} 46%, color-mix(in srgb, ${c} 55%, #000) 100%);box-shadow:0 0 14px color-mix(in srgb, ${c} 65%, transparent), inset 0 -5px 9px rgba(0,0,0,.25)`;
  return `<div style="position:relative;width:100%;height:100%">
    <div style="position:absolute;left:44%;top:-5%;width:12%;height:10%;border:2px solid #e8c467;border-radius:50%"></div>
    <div style="position:absolute;left:38%;top:3%;width:24%;height:12%;background:linear-gradient(90deg,#9c6d1e,#ffe7a0,#9c6d1e);border-radius:3px 3px 2px 2px;z-index:1"></div>
    <div class="os-ball" style="position:absolute;left:6%;top:13%;width:88%;height:87%;border-radius:50%;overflow:hidden;${ball}">${magic || glass ? '' : pattern(pat, S)}</div>
  </div>`;
}

export default {
  title: 'Ornament Sort',
  icon: '🎄',
  goal: { n: 12, icon: '🔴' },
  stars: [14, 40, 75],
  music: 'midnight',
  background: 'linear-gradient(180deg, #070b26 0%, #15204d 45%, #2d3f78 75%, #4a5d98 100%)',
  setup(api) {
    const { stage } = api;
    const chg = challenge(api, { per: 8 });
    stage.append(h('style', {}, CSS));
    sc.stars(stage, 50, 55);
    sc.aurora(stage);
    sc.moon(stage, '82%', '6%', 46);

    // distant snowy hills and a soft glow behind the tree
    const glow = h('div', { style: { position: 'absolute', pointerEvents: 'none', zIndex: 0, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,226,160,.28), transparent 65%)' } });
    const hillBack = h('div', { style: { position: 'absolute', left: '-20%', right: '-20%', bottom: '18%', height: '22%', background: 'linear-gradient(180deg, #c7d6f0, #9fb3dc)', borderRadius: '50% 50% 0 0 / 60% 60% 0 0', opacity: 0.55, pointerEvents: 'none', zIndex: 0 } });
    const hill = h('div', { style: { position: 'absolute', left: '-10%', right: '-10%', bottom: 0, height: '30%', background: 'linear-gradient(180deg, #f6f9ff, #cfdcf2)', borderRadius: '50% 50% 0 0 / 40% 40% 0 0', boxShadow: '0 -8px 30px rgba(200,220,255,.3)', pointerEvents: 'none', zIndex: 0 } });
    stage.append(glow, hillBack, hill);
    // little distant firs on the back hill
    for (let i = 0; i < 7; i++) {
      stage.append(h('div', { class: 'emoji', style: { position: 'absolute', left: (i + 0.5) * 100 / 7 + rand(-4, 4) + '%', bottom: rand(31, 36) + '%', fontSize: rand(22, 34) + 'px', opacity: 0.55, filter: 'saturate(.5) brightness(.8)', pointerEvents: 'none', zIndex: 0, transform: 'translateX(-50%)' } }, '🌲'));
    }
    // falling snow
    for (let i = 0; i < 26; i++) {
      const s = rand(2, 5);
      const f = h('i', { class: 'os-flake', style: { left: rand(0, 100) + '%', width: s + 'px', height: s + 'px', opacity: rand(0.4, 0.9), animationDuration: rand(7, 14) + 's', animationDelay: -rand(0, 14) + 's' } });
      f.style.setProperty('--drift', rand(-30, 30) + 'px');
      stage.append(f);
    }

    // ---------------------------------------------------------- the tree
    const treeBox = h('div', { style: { position: 'absolute', pointerEvents: 'none', zIndex: 1 } });
    const trunk = h('div', { style: { position: 'absolute', left: '44%', width: '12%', top: '90%', height: '10%', background: 'linear-gradient(90deg, #5b3518, #8a5a2e, #5b3518)', borderRadius: '4px' } });
    treeBox.append(trunk);
    const TIER_BOX = [[0.08, 0.36, 0.5], [0.26, 0.64, 0.76], [0.5, 0.93, 1]]; // top, bottom, width (fractions)
    const tierEls = TIER_BOX.map(([t, b, w], i) => {
      const clip = 'polygon(50% 0, 100% 86%, 90% 82%, 80% 95%, 66% 86%, 50% 100%, 34% 86%, 20% 95%, 10% 82%, 0 86%)';
      const el = h('div', { style: { position: 'absolute', left: (1 - w) * 50 + '%', width: w * 100 + '%', top: t * 100 + '%', height: (b - t) * 100 + '%' } },
        h('div', { style: { position: 'absolute', inset: 0, clipPath: clip, background: `linear-gradient(180deg, ${['#2f9a5f', '#268a53', '#1e7a47'][i]}, #0f4f2c)` } }),
        h('div', { style: { position: 'absolute', inset: 0, clipPath: clip, background: 'linear-gradient(180deg, rgba(255,255,255,.55) 0 4%, transparent 14%, transparent 84%, rgba(240,246,255,.85) 95%)' } }));
      treeBox.append(el);
      return el;
    });
    // fairy lights twinkling in the branches
    for (let i = 0; i < 22; i++) {
      const v = rand(0.14, 0.9), u = (Math.random() - 0.5) * v * 0.9;
      treeBox.append(h('i', { class: 'os-fairy', style: { left: 50 + u * 100 + '%', top: v * 100 + '%', background: '#fff3c4', boxShadow: '0 0 8px 2px #ffd86b', animationDelay: -rand(0, 2) + 's', animationDuration: rand(1.4, 3) + 's' } }));
    }
    stage.append(treeBox);

    const halo = h('div', { class: 'os-halo', style: { position: 'absolute', pointerEvents: 'none', zIndex: 2, borderRadius: '50%', opacity: 0, background: 'repeating-conic-gradient(rgba(255,230,140,.55) 0 8deg, transparent 8deg 24deg)', maskImage: 'radial-gradient(circle, #000 20%, transparent 70%)', WebkitMaskImage: 'radial-gradient(circle, #000 20%, transparent 70%)' } });
    stage.append(halo);
    const star = api.sprite({ emoji: '⭐', size: 58, z: 6 });
    const starDim = 'grayscale(.7) brightness(.55)';
    star.el.style.filter = starDim;
    star.el.style.transition = 'filter .5s';

    // tiers: garland + hooks with ghost baubles
    const tiers = TIERS.map((n, i) => {
      const garland = h('div', { class: 'os-garland', style: { position: 'absolute', pointerEvents: 'none', zIndex: 2, opacity: 0.75, borderBottom: '4px dotted', borderRadius: '0 0 50% 50% / 0 0 100% 100%' } });
      stage.append(garland);
      const hooks = [];
      for (let k = 0; k < n; k++) {
        const ghost = h('div', { class: 'os-ghost', style: { position: 'absolute', pointerEvents: 'none', zIndex: 3, opacity: 0.32, filter: 'saturate(.8)' } });
        stage.append(ghost);
        hooks.push({ k, ghost, x: 0, y: 0, orn: null, reserved: false });
      }
      return { i, n, garland, hooks, col: null, full: false };
    });

    let S = 70;       // ornament size in the sled
    let HS = 44;      // hung size
    let slotXs = [], slotY = 0;
    const sled = h('div', { style: { position: 'absolute', pointerEvents: 'none', zIndex: 2 } },
      h('div', { style: { position: 'absolute', left: '4%', right: '4%', top: 0, height: '62%', borderRadius: '14px 14px 22px 22px', background: 'linear-gradient(180deg, #d63a3a, #9c1f25)', boxShadow: 'inset 0 4px 0 rgba(255,255,255,.25), inset 0 -6px 0 rgba(0,0,0,.2), 0 6px 14px rgba(0,0,0,.35)' } },
        h('div', { style: { position: 'absolute', left: '3%', right: '3%', top: '38%', height: '14%', background: 'repeating-linear-gradient(90deg, #ffd86b 0 14px, #e8b13a 14px 28px)', borderRadius: '4px', opacity: 0.85 } })),
      h('div', { style: { position: 'absolute', left: '0%', right: '0%', bottom: '4%', height: '22%', border: '5px solid #e8c467', borderTop: 'none', borderRadius: '0 0 30px 30px / 0 0 18px 18px' } }));
    stage.append(sled);

    function layout() {
      const W = api.W, H = api.H;
      const th = H * 0.7;
      const tw = Math.min(W * 0.92, th * 0.86);
      const left = (W - tw) / 2, top = H * 0.06;
      Object.assign(treeBox.style, { left: left + 'px', top: top + 'px', width: tw + 'px', height: th + 'px' });
      Object.assign(glow.style, { left: W / 2 - tw * 0.8 + 'px', top: top + th * 0.5 - tw * 0.8 + 'px', width: tw * 1.6 + 'px', height: tw * 1.6 + 'px' });
      star.x = W / 2; star.y = top + th * 0.07;
      const hs = 150;
      Object.assign(halo.style, { left: star.x - hs / 2 + 'px', top: star.y - hs / 2 + 'px', width: hs + 'px', height: hs + 'px' });

      S = clamp(Math.min(W / 5.4, H * 0.12), 60, 84);
      HS = clamp(Math.min(tw * 0.15, th * 0.1), 38, 56);
      tiers.forEach((t, i) => {
        const [tt, tb, tw2] = TIER_BOX[i];
        const yBase = top + (tb - 0.1) * th;
        const span = tw * tw2 * 0.74;
        const x0 = W / 2 - span / 2;
        t.hooks.forEach(hk => {
          const u = t.n === 1 ? 0.5 : hk.k / (t.n - 1);
          hk.x = x0 + u * span;
          hk.y = yBase + Math.sin(u * Math.PI) * th * 0.035;
          Object.assign(hk.ghost.style, { left: hk.x - HS / 2 + 'px', top: hk.y - HS / 2 + 'px', width: HS + 'px', height: HS + 'px' });
          if (hk.orn && hk.orn.data.state === 'hung') placeHung(hk.orn, hk);
        });
        Object.assign(t.garland.style, { left: x0 - 10 + 'px', width: span + 20 + 'px', top: yBase - HS * 0.75 + 'px', height: th * 0.035 + HS * 0.3 + 'px' });
      });

      const n = slotXs.length || (W < 520 ? 4 : 5);
      slotXs = [];
      for (let i = 0; i < n; i++) slotXs.push(W * (0.5 + (i - (n - 1) / 2) * Math.min(0.2, 0.86 / n)));
      slotY = H - Math.max(S * 0.62, H * 0.1);
      const sw = Math.min(W * 0.96, (slotXs[n - 1] - slotXs[0]) + S * 1.5);
      Object.assign(sled.style, { left: W / 2 - sw / 2 + 'px', width: sw + 'px', top: slotY + S * 0.05 + 'px', height: S * 0.75 + 'px' });
      for (const o of sledOrns) if (o && o.data.state === 'sled') { o.x = slotXs[o.data.slot]; o.data.homeY = slotY; }
    }

    // ---------------------------------------------------------- colours
    let treeNo = 0;
    function dressTree(first) {
      const cols = first ? [PALETTE[0], PALETTE[1], PALETTE[2]] : api.goalDone && chg.level >= 4 ? shuffle(pick(LOOK)) : shuffle(PALETTE).slice(0, 3);
      tiers.forEach((t, i) => {
        t.col = cols[i];
        t.full = false;
        t.garland.classList.remove('lit');
        t.garland.style.borderBottomColor = t.col.c;
        t.garland.style.setProperty('--gc', t.col.c);
        for (const hk of t.hooks) {
          hk.orn = null; hk.reserved = false;
          hk.ghost.innerHTML = baubleHTML(HS, t.col);
          hk.ghost.style.display = '';
        }
      });
    }
    const tierOf = col => tiers.find(t => t.col.key === col.key);
    const freeHooks = t => t.hooks.filter(hk => !hk.orn && !hk.reserved);
    const needs = col => { const t = tierOf(col); return t ? freeHooks(t).length : 0; };

    // ---------------------------------------------------------- family
    const family = () => api.family?.members?.length ? api.family.members : [{ face: '🧝', hat: 'santa', color: '#e63946' }];
    let famIdx = Math.floor(Math.random() * 6);

    // ---------------------------------------------------------- sled
    const sledOrns = [];
    let resetting = false;

    function makeOrn(slot, kind, col, member, gift = false) {
      const s = api.sprite({ size: S, x: slotXs[slot], y: slotY, z: 8, tap: o => tapOrn(o) });
      if (kind === 'magic') s.el.innerHTML = baubleHTML(S, { magic: true });
      else if (kind === 'family') {
        s.el.innerHTML = baubleHTML(S, { c: member.color, glass: true });
        const av = api.family.avatar(member, S * 0.62);
        Object.assign(av.style, { position: 'absolute', left: '50%', top: '57%', transform: 'translate(-50%, -50%)', zIndex: 2 });
        s.el.firstChild.append(av);
      } else s.el.innerHTML = baubleHTML(S, col);
      s.el.style.filter = 'drop-shadow(0 4px 4px rgba(0,0,0,.35))';
      s.scale = 0;
      s.data = { slot, kind, col, member, gift, state: 'sled', homeY: slotY, t: rand(0, 6), hop: 0 };
      if (gift) s.el.style.filter = 'drop-shadow(0 0 10px #ffd84d) drop-shadow(0 0 22px #ff9ec4)';
      sledOrns[slot] = s;
      return s;
    }

    function chooseKind(slot) {
      const others = sledOrns.filter((o, i) => o && i !== slot);
      if (api.time > 2 && Math.random() < 0.07 && !others.some(o => o.data.kind === 'magic')) return { kind: 'magic' };
      if (api.time > 4 && Math.random() < 0.09 && !others.some(o => o.data.kind === 'family')) {
        const fam = family();
        return { kind: 'family', member: fam[famIdx++ % fam.length] };
      }
      const cols = tiers.map(t => t.col);
      const needed = cols.filter(c => needs(c) > 0);
      // most new ornaments fit somewhere, and there is always at least one that does
      const placeable = others.some(o => o.data.kind !== 'color' || needs(o.data.col) > 0);
      if (needed.length && (!placeable || Math.random() < (api.goalDone ? 0.9 : 0.72))) {
        // weight by how many hooks are still free
        const bag = [];
        for (const c of needed) for (let i = 0; i < needs(c); i++) bag.push(c);
        return { kind: 'color', col: pick(bag) };
      }
      return { kind: 'color', col: pick(cols) };
    }

    function refill(slot) {
      if (sledOrns[slot]) return;
      const k = chooseKind(slot);
      makeOrn(slot, k.kind, k.col, k.member);
    }

    function tapOrn(o, wanted = null) {
      if (o.data.state !== 'sled') return;
      if (resetting) { o.data.hop = 0.01; api.sfx.tap(); return; }
      let hook = null;
      if (o.data.kind === 'color') {
        const t = tierOf(o.data.col);
        const free = t ? freeHooks(t) : [];
        if (!free.length) {
          // that branch is full: hop and bounce back
          o.data.hop = 0.01;
          api.sfx.soft();
          if (t) { t.garland.classList.remove('nope'); void t.garland.offsetWidth; t.garland.classList.add('nope'); }
          return;
        }
        hook = wanted && free.includes(wanted) ? wanted : pick(free);
      } else {
        // wildcards go to the tier with the most room
        const t = tiers.slice().sort((a, b) => freeHooks(b).length - freeHooks(a).length)[0];
        const free = freeHooks(t);
        if (!free.length) { o.data.hop = 0.01; api.sfx.soft(); return; }
        hook = wanted && !wanted.orn && !wanted.reserved ? wanted : pick(free);
      }
      hook.reserved = true;
      api.sfx.whoosh();
      sledOrns[o.data.slot] = null;
      api.after(api.goalDone ? chg.pick([450, 380, 320, 270, 230]) : 450, () => refill(o.data.slot));
      Object.assign(o.data, { state: 'fly', hook, fx: o.x, fy: o.y, ft: 0 });
      o.tap = null;
      o.z = 10; o.el.style.zIndex = 10;
    }

    let lastCol = null, streak = 0;
    function land(o) {
      const hk = o.data.hook;
      hk.reserved = false;
      hk.orn = o;
      hk.ghost.style.display = 'none';
      o.data.state = 'hung';
      o.data.swing = 0.5; o.data.st = 0;
      o.el.style.zIndex = 5;
      placeHung(o, hk);
      o.tap = tapHung;
      api.goalStep();
      // a tier chosen by the player builds the combo; an ornament that flew home by itself scores plainly
      const score = (n, col) => o.data.chosen ? chg.hit(n, hk.x, hk.y, col) : api.addPoints(n, hk.x, hk.y, col);
      if (o.data.kind === 'magic') {
        api.sfx.bonus();
        score(5, '#ffd84d');
      } else if (o.data.kind === 'family') {
        api.sfx.giggle(); api.sfx.chime();
        score(o.data.gift ? 4 : 3, '#ff8fb1');
        api.float(hk.x, hk.y - 40, '❤️');
      } else {
        api.sfx.chime();
        streak = o.data.col.key === lastCol ? streak + 1 : 1;
        lastCol = o.data.col.key;
        score(streak >= 3 && !api.goalDone ? 2 : 1, o.data.col.c);
      }
      const t = tiers.find(tt => tt.hooks.includes(hk));
      if (!t.full && t.hooks.every(x => x.orn)) {
        t.full = true;
        t.garland.classList.remove('nope');
        t.garland.classList.add('lit');
        api.after(150, () => { api.sfx.bell(); api.addPoints(3, api.W / 2, hk.y - 30, t.col.c); });
      }
      if (tiers.every(tt => tt.full)) treeDone();
    }

    function placeHung(o, hk) {
      // hung ornaments pivot from their cap
      const k = HS / S;
      o.scale = k;
      o.el.style.transformOrigin = '50% 0';
      o.x = hk.x;
      o.y = hk.y - k * S / 2 + S / 2;
    }

    function tapHung(o) {
      o.data.swing = 0.6; o.data.st = 0;
      api.sfx.note(Math.floor(rand(0, 10)));
      api.sparkle(o.x, o.data.hook.y, 6);
    }

    function treeDone() {
      resetting = true;
      treeNo++;
      star.el.style.filter = 'drop-shadow(0 0 12px #ffd84d) drop-shadow(0 0 30px #ffb300)';
      halo.style.opacity = 1;
      star.scale = 1.6;
      api.after(300, () => {
        if (api.goalDone && treeNo > 1) api.sfx.win();
        api.addPoints(5, star.x, star.y + 20, '#ffd84d');
        api.sparkle(star.x, star.y, 20);
      });
      // ornaments rise into the sky like little lanterns, then a fresh tree
      api.after(1500, () => {
        for (const t of tiers) for (const hk of t.hooks) {
          const o = hk.orn;
          if (!o) continue;
          o.tap = null;
          o.data.state = 'rise';
          o.data.vx = rand(-30, 30);
          o.data.vy = rand(-160, -110);
          o.data.st = 0;
        }
        api.sfx.whoosh();
      });
      api.after(2300, () => {
        dressTree(false);
        star.el.style.filter = starDim;
        halo.style.opacity = 0;
        // ornaments in the sled that no longer fit turn into new ones
        sledOrns.forEach((o, i) => {
          if (!o || o.data.kind !== 'color' || tierOf(o.data.col)) return;
          api.sparkle(o.x, o.y, 6);
          o.remove();
          sledOrns[i] = null;
          refill(i);
        });
        api.sfx.chime();
        resetting = false;
      });
    }

    // Forgiving taps: anywhere along the sled picks the closest ornament, and
    // tapping an empty ghost bauble on the tree calls a matching ornament up.
    api.onTap((x, y) => {
      if (resetting) return false;
      if (api.goalDone && y <= slotY - S * 0.75) return chooseTier(x, y);
      if (y > slotY - S * 0.75) {
        let best = null, bd = Infinity;
        for (const o of sledOrns) if (o && o.data.state === 'sled' && Math.abs(o.x - x) < bd) { bd = Math.abs(o.x - x); best = o; }
        if (best) { tapOrn(best); return true; }
        return false;
      }
      for (const t of tiers) for (const hk of t.hooks) {
        if (hk.orn || hk.reserved || Math.hypot(hk.x - x, hk.y - y) > HS * 1.1 + 26) continue;
        const o = sledOrns.find(q => q && q.data.state === 'sled' && q.data.kind === 'color' && q.data.col.key === t.col.key)
          || sledOrns.find(q => q && q.data.state === 'sled' && q.data.kind !== 'color');
        if (!o) { api.ripple(hk.x, hk.y); api.sfx.tap(); return true; }
        api.hideHint();
        tapOrn(o, hk);
        return true;
      }
      return false;
    });

    // A live cheer from a relative sends a family bauble with their face down
    // into the sled: it fits any hook and is worth extra.
    const familyBauble = m => {
      let i = sledOrns.findIndex(o => !o);
      if (i < 0) {
        const ok = sledOrns.map((o, j) => [o, j]).filter(([o]) => o.data.state === 'sled' && o.data.kind === 'color');
        if (!ok.length) return;
        const [old, j] = pick(ok);
        api.sparkle(old.x, old.y, 8);
        old.remove();
        sledOrns[j] = null;
        i = j;
      }
      const o = makeOrn(i, 'family', null, m, true);
      o.data.homeY = slotY;
      api.sfx.bell();
      api.sparkle(o.x, o.y - 40, 12);
    };
    api.family?.onCheer(familyBauble);
    // a relative's turn: they put a bauble with their face in the sled; it fits any hook
    api.family?.onTurn(familyBauble);
    // a relative playing along: a twinkle on the tree where they hung theirs
    api.family?.onTap((m, x, y) => api.sparkle(x, y, 7, [m.color, '#ffffff', '#ffd84d']));

    // ---------------------------------------------------------- after the goal: choose the tier
    const fits = o => o.data.kind !== 'color' || needs(o.data.col) > 0;
    const roomiest = () => tiers.slice().sort((a, b) => freeHooks(b).length - freeHooks(a).length)[0];
    let frontOrn = null, frontT = 0, lockUntil = 0;
    const ringLife = () => chg.pick([7, 5.2, 4.2, 3.4, 2.8]);
    const ring = api.sprite({ html: '<div style="width:100%;height:100%;border-radius:50%;border:4px solid #ffd84d;box-shadow:0 0 12px #ffd84d, inset 0 0 10px rgba(255,216,77,.6)"></div>', size: 90, x: -200, y: -200, z: 7 });
    ring.opacity = 0;
    function pickFront() {
      return sledOrns.filter(o => o && o.data.state === 'sled' && o.scale > 0.6 && fits(o)).sort((a, b) => a.data.slot - b.data.slot)[0] || null;
    }
    function chooseTier(x, y) {
      // the nearest hook tells which tier the player means
      let hk = null, bd = Infinity, tier = null;
      for (const t of tiers) for (const k of t.hooks) { const d = Math.hypot(k.x - x, k.y - y); if (d < bd) { bd = d; hk = k; tier = t; } }
      if (!hk || bd > HS * 1.7 + 30) return false;
      const o = frontOrn;
      if (!o || o.data.state !== 'sled' || api.time < lockUntil) { api.ripple(x, y); api.sfx.tap(); return true; }
      const ok = o.data.kind === 'color' ? tierOf(o.data.col) === tier : tier === roomiest() || freeHooks(tier).length > 0;
      const free = freeHooks(tier);
      if (!ok || !free.length) {
        // wrong branch: the ornament hops back, the garland shakes
        o.data.hop = 0.01;
        api.sfx.soft();
        tier.garland.classList.remove('nope'); void tier.garland.offsetWidth; tier.garland.classList.add('nope');
        chg.miss();
        lockUntil = api.time + 0.8; // the ornament needs a moment to settle before it can go again
        return true;
      }
      const near = free.slice().sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
      api.hideHint();
      tapOrn(o, near);
      if (o.data.state === 'fly') o.data.chosen = true;
      frontOrn = null;
      return true;
    }
    function rollAway(o) {
      // the ring ran out: the ornament rolls off the sled and a new one comes
      api.sfx.soft();
      api.sparkle(o.x, o.y, 6, ['#ffffff', '#dfe8ff']);
      chg.miss();
      sledOrns[o.data.slot] = null;
      o.tap = null;
      o.data.state = 'rise';
      o.data.vx = o.x < api.W / 2 ? -160 : 160; o.data.vy = -40; o.data.st = 0;
      api.after(300, () => refill(o.data.slot));
    }
    // from 3 stars two tiers swap colours now and then: the whole tree repaints
    function swapTiers() {
      const [a, b] = shuffle(tiers.slice()).slice(0, 2);
      [a.col, b.col] = [b.col, a.col];
      for (const t of [a, b]) {
        t.garland.style.borderBottomColor = t.col.c;
        t.garland.style.setProperty('--gc', t.col.c);
        for (const hk of t.hooks) {
          hk.ghost.innerHTML = baubleHTML(HS, t.col);
          const o = hk.orn;
          if (o && o.data.kind === 'color') { o.data.col = t.col; o.el.innerHTML = baubleHTML(S, t.col); }
          api.sparkle(hk.x, hk.y, 2, ['#ffffff', t.col.c]);
        }
      }
      for (const s of api.sprites()) {
        const d = s.data;
        if (d && d.state === 'fly' && d.kind === 'color' && [a, b].some(t => t.hooks.includes(d.hook))) {
          const t = [a, b].find(tt => tt.hooks.includes(d.hook));
          d.col = t.col; s.el.innerHTML = baubleHTML(S, t.col);
        }
      }
      api.sfx.whoosh(); api.sfx.chime();
      frontOrn = null;
    }
    let swapClock = 0;

    // the skilled bot (tests): before the goal tap an ornament that fits; after it, tap the right tier
    api.bot = () => {
      if (resetting) return null;
      if (!api.goalDone) {
        const o = sledOrns.find(q => q && q.data.state === 'sled' && fits(q));
        return o ? { x: o.x, y: o.y, wait: 260 } : null;
      }
      const o = frontOrn;
      if (!o || o.data.state !== 'sled' || frontT < 0.35) return null;
      const t = o.data.kind === 'color' ? tierOf(o.data.col) : roomiest();
      const hk = t && freeHooks(t)[0];
      return hk ? { x: hk.x, y: hk.y, wait: 200 } : null;
    };

    // ---------------------------------------------------------- start
    layout();
    dressTree(true);
    for (let i = 0; i < slotXs.length; i++) {
      const col = [PALETTE[0], PALETTE[1], PALETTE[2]][i % 3];
      makeOrn(i, 'color', col).scale = 1;
    }
    api.hint(sledOrns[0]);
    addEventListener('resize', layout);
    api.onEnd(() => removeEventListener('resize', layout));

    api.loop(dt => {
      star.scale += (1 - star.scale) * Math.min(1, dt * 3);
      // the golden ring around the next ornament, after the goal
      if (api.goalDone && !resetting) {
        if (!frontOrn || frontOrn.data.state !== 'sled' || !frontOrn.alive) { frontOrn = pickFront(); frontT = 0; }
        if (frontOrn) {
          frontT += dt;
          const left = Math.max(0, 1 - frontT / ringLife());
          ring.x = frontOrn.x; ring.y = frontOrn.y + S * 0.06;
          ring.size = S * 1.25; ring.el.style.width = ring.el.style.height = S * 1.25 + 'px';
          ring.scale = 0.55 + 0.6 * left;
          ring.opacity = 0.35 + 0.65 * left;
          if (left <= 0) { rollAway(frontOrn); frontOrn = null; }
        } else ring.opacity = 0;
        if (chg.level >= 3) {
          swapClock += dt;
          if (swapClock > chg.pick([99, 99, 9, 7, 5.5])) { swapClock = 0; swapTiers(); }
        }
      } else ring.opacity = 0;
      for (const s of api.sprites()) {
        const d = s.data;
        if (!d || !d.state) continue;
        if (d.state === 'sled') {
          d.t += dt;
          s.scale = Math.min(1, s.scale + dt * 4);
          let y = d.homeY + Math.sin(d.t * 2.2) * 3;
          let rot = Math.sin(d.t * 1.7) * 0.06;
          if (d.hop > 0) {
            d.hop += dt * 2.6;
            const p = Math.min(1, d.hop);
            y -= Math.sin(p * Math.PI) * 60;
            rot = Math.sin(p * Math.PI * 4) * 0.3 * (1 - p);
            if (p >= 1) d.hop = 0;
          }
          s.y = y; s.rot = rot;
        } else if (d.state === 'fly') {
          d.ft = Math.min(1, d.ft + dt / 0.55);
          const p = d.ft, e = 1 - (1 - p) * (1 - p);
          const hk = d.hook;
          const k = HS / S;
          const tx = hk.x, ty = hk.y; // the ornament's centre lands on the ghost bauble
          const cx = (d.fx + tx) / 2, cy = Math.min(d.fy, ty) - 120;
          s.x = (1 - e) * (1 - e) * d.fx + 2 * (1 - e) * e * cx + e * e * tx;
          s.y = (1 - e) * (1 - e) * d.fy + 2 * (1 - e) * e * cy + e * e * ty;
          s.scale = 1 + (k - 1) * e;
          s.rot = p * Math.PI * 2;
          if (p >= 1) { s.rot = 0; land(s); }
        } else if (d.state === 'hung') {
          d.st += dt;
          s.rot = d.swing * Math.sin(d.st * 7) * Math.exp(-d.st * 1.8) + Math.sin(api.time * 1.3 + d.hook.x) * 0.03;
        } else if (d.state === 'rise') {
          d.st += dt;
          s.x += d.vx * dt;
          s.y += d.vy * dt;
          d.vy -= 60 * dt;
          s.opacity = Math.max(0, 1 - d.st / 1.4);
          s.el.style.filter = 'drop-shadow(0 0 10px #fff) brightness(1.3)';
          if (d.st > 1.4) s.remove();
        }
      }
    });
  },
};
