// Day 22: Toy Workshop. Pick the right piece. A plain wooden toy rides the
// elves' belt to the bench, missing a piece: its empty spot shows the shape of
// what goes there (a wheel, a bow, a star, a crown...). The elf holds out a
// tray of parts; tap the one that fits and it snaps on, the toy bursts into
// colour, wakes up, and hops into a family member's stocking on the mantel.
// Little hands can't go wrong: tapping the toy (or the belt) makes the elf hand
// over the right part, and a wrong part gives a funny wobble before the elf
// helps, so every toy gets finished. Picking right first time builds the combo.
// Rising challenge (after the present is open): the belt keeps rolling instead
// of waiting at the bench, then rolls faster (unfinished toys ride off and the
// combo ends); 4 then 5 parts in the tray (2 and 5 stars), lookalike parts of
// the same shape in other colours where the colour matters (3 stars), and toys
// missing two pieces (4 stars).
import { h, rand, pick, clamp, shuffle } from '../fx.js';
import * as sc from '../scenes.js';
import { avatar, randomCharacter } from '../character.js';
import { artFor, artURL } from '../art.js';
import { challenge } from '../challenge.js';

// a drawing from art.js where there is one, else the emoji
const drawn = (e, size) => { const a = artFor(e); return a ? h('img', { src: artURL(a), alt: '', draggable: 'false', style: { width: size + 'px', height: size + 'px', display: 'block' } }) : e; };

// Each toy and the pieces it can miss, with where each piece sits on the toy
// (fractions of the toy's size from its centre, before the toy faces the belt).
const TOYS = [
  { toy: '🚗', parts: [['⚙️', [0.26, 0.3]], ['🔑', [-0.44, -0.12]]], sound: s => s.tap() },
  { toy: '🚂', parts: [['⚙️', [0.2, 0.32]], ['🔔', [0.18, -0.42]]], sound: s => s.sleigh() },
  { toy: '🤖', parts: [['🔑', [0.44, 0.08]], ['💡', [0, -0.5]]], sound: s => s.tick() },
  { toy: '🧸', parts: [['🎀', [0, 0.02]], ['🧢', [0, -0.46]]], sound: s => s.giggle() },
  { toy: '🦆', parts: [['🎀', [-0.12, 0]], ['🧢', [-0.16, -0.46]]], sound: s => s.pop() },
  { toy: '🐴', parts: [['🎀', [0.12, -0.28]], ['🔔', [0.05, 0.08]]], sound: s => s.giggle() },
  { toy: '🚀', parts: [['⭐', [0, -0.5]], ['⚙️', [0, 0.12]]], sound: s => s.whoosh() },
  { toy: '🥁', parts: [['🎵', [0.1, -0.5]], ['⭐', [0, 0.06]]], sound: s => s.drum() },
  { toy: '🛷', parts: [['🔔', [0.3, -0.25]], ['🎀', [-0.26, -0.22]]], sound: s => s.bell() },
  { toy: '🪀', parts: [['🧵', [0, -0.46]], ['⭐', [0, 0]]], sound: s => s.chime() },
  { toy: '🪁', parts: [['🧵', [0.26, 0.42]], ['🎀', [0.2, 0.1]]], sound: s => s.whoosh() },
  { toy: '⛄', parts: [['🥕', [0.14, -0.2]], ['🧢', [0, -0.5]]], sound: s => s.giggle() },
  { toy: '🪆', parts: [['👑', [0, -0.52]], ['🎀', [0, 0.1]]], sound: s => s.chime() },
  { toy: '🐧', parts: [['🧢', [0, -0.5]], ['🎀', [0, 0.04]]], sound: s => s.pop() },
];
const GIFT = { toy: '🎁', parts: [['🎀', [0, -0.42]]], sound: s => s.bonus() };
const ALL_PARTS = [...new Set(TOYS.flatMap(t => t.parts.map(p => p[0])))];
// parts whose colour shows: at 3 stars these come in lookalike colours
const COLOURFUL = new Set(['🎀', '🧢', '⭐', '🔔', '🧵', '💡']);
const HUES = [0, 125, 235];
const hueFilter = hue => (hue ? `hue-rotate(${hue}deg) saturate(1.25)` : 'none');
const WOOD = 'grayscale(1) sepia(.75) brightness(1.08) contrast(.9)';

/** Who gets the toys: me and my family (stand-in friends when there is no family yet). */
function stockingOwners(api, n) {
  const me = api.family?.me || randomCharacter();
  return [me, ...(api.family?.members || [])].slice(0, n);
}

export default {
  title: 'Toy Workshop',
  icon: '🧸',
  stars: [14, 36, 62],
  goal: { n: 10, icon: '🧸' },
  music: 'wassail',
  setup(api) {
    const stage = api.stage;
    const layer = (style, ...kids) => { const el = h('div', { style: { position: 'absolute', pointerEvents: 'none', ...style } }, ...kids); stage.append(el); return el; };

    // ---------------------------------------------------------------- the workshop
    sc.wood(stage, '#6b3d22');
    layer({ inset: 0, zIndex: 0, background: 'radial-gradient(ellipse 80% 60% at 50% 40%, rgba(255, 200, 120, .18), transparent 70%), linear-gradient(180deg, rgba(30, 10, 0, .35), transparent 30%, transparent 70%, rgba(30, 10, 0, .45))' });
    sc.hearthGlow(stage);
    sc.frostWindow(stage, '4%', '22%');
    sc.garland(stage);

    // shelves of finished toys glowing in the background
    const shelves = [0, 1].map(i => {
      const el = layer({ zIndex: 0, right: '4%', width: '34%', height: '44px', opacity: 0.75 });
      el.append(h('div', { style: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '8px', background: '#3d2010', borderRadius: '3px', boxShadow: '0 4px 8px rgba(0,0,0,.4)' } }));
      const row = h('div', { class: 'emoji', style: { position: 'absolute', left: 0, right: 0, bottom: '6px', display: 'flex', justifyContent: 'space-around', fontSize: '30px' } });
      for (const t of i ? ['🎁', '🪆', '🧩', '🎈'] : ['🪅', '🎲', '🧸', '🎺']) row.append(drawn(t, 40));
      el.append(row);
      return el;
    });

    // the mantel with a stocking for everyone
    const mantel = layer({ zIndex: 1, left: '3%', right: '3%', height: '14px', background: 'linear-gradient(180deg, #8a5a36, #4a2a16)', borderRadius: '4px', boxShadow: '0 6px 12px rgba(0,0,0,.4)' });
    const owners = stockingOwners(api, api.W < 500 ? 4 : 5);
    const faceOf = (m, size) => (api.family ? api.family.avatar(m, size) : avatar(m, size));
    const stockingRow = layer({ zIndex: 2, left: '3%', right: '3%', display: 'flex', justifyContent: 'space-around' });
    const stockings = owners.map((o, i) => {
      // a knitted stocking in the owner's own colour
      const col = o.color || ['#e63946', '#2a9d8f', '#457bf5', '#ffb703', '#c056e0'][i % 5];
      const knit = `repeating-linear-gradient(180deg, ${col} 0 7px, color-mix(in srgb, ${col} 80%, #000) 7px 9px)`;
      const sock = h('div', { style: { position: 'relative', width: '44px', height: '50px', filter: 'drop-shadow(0 4px 4px rgba(0,0,0,.35))' } },
        h('div', { style: { position: 'absolute', left: '8px', top: '6px', width: '24px', height: '34px', background: knit } }),
        h('div', { style: { position: 'absolute', left: '8px', top: '26px', width: '36px', height: '22px', background: knit, borderRadius: '4px 14px 14px 12px' } }),
        h('div', { style: { position: 'absolute', left: '4px', top: '0', width: '32px', height: '12px', background: '#fff', borderRadius: '6px', boxShadow: 'inset 0 -2px 0 #dfe6f0' } }),
        h('div', { style: { position: 'absolute', left: '22px', top: '38px', width: '7px', height: '7px', borderRadius: '50%', background: 'rgba(255,255,255,.75)' } }));
      const count = h('div', { style: { position: 'absolute', right: '-14px', top: '-4px', minWidth: '22px', height: '22px', borderRadius: '11px', background: '#ffd23f', color: '#5a2a00', font: '700 14px system-ui, sans-serif', display: 'grid', placeItems: 'center', boxShadow: '0 2px 6px rgba(0,0,0,.4)', transform: 'scale(0)', transition: 'transform .2s' } }, '0');
      const av = faceOf(o, 34);
      av.style.margin = '0 auto';
      const el = h('div', { style: { position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0', transition: 'transform .15s' } }, av, sock, count);
      stockingRow.append(el);
      return { el, sock, count, id: o.id, n: 0, bounce: 0 };
    });
    function stockingPos(st) {
      const r = st.sock.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      return { x: r.left - sr.left + r.width / 2, y: r.top - sr.top + r.height * 0.4 };
    }
    function bounceStocking(st, emoji) {
      st.el.animate([{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-10px) scale(1.12)' }, { transform: 'translateY(0) scale(1)' }], { duration: 380, easing: 'ease-out' });
      if (emoji) { const p = stockingPos(st); api.float(p.x, p.y - 40, emoji); }
    }

    // a live cheer from a relative: their stocking jumps, and they send a
    // present down the belt with their face on the tag (see spawn below)
    let cheerGifts = [];
    const familyGift = (m, emoji) => {
      const st = stockings.find(q => q.id === m.id);
      if (st) bounceStocking(st, emoji || '❤️');
      if (api.running && cheerGifts.length < 3) cheerGifts.push(m);
    };
    api.family?.onCheer(familyGift);
    // a relative's turn: their stocking jumps and they send a present with their face down the belt
    api.family?.onTurn(m => familyGift(m, '🎁'));
    // a relative playing along: a few wood shavings and sparkles where they fixed a toy
    api.family?.onTap((m, x, y) => api.sparkle(x, y, 7, [m.color, '#ffd9a0', '#ffffff']));

    // wrapped presents piling up under the belt
    const pile = layer({ zIndex: 1, left: '2%', right: '2%', bottom: '2%', display: 'flex', justifyContent: 'space-around', alignItems: 'flex-end' });
    for (let i = 0; i < 7; i++) {
      const w = rand(38, 64), hh = rand(30, 52), c = pick(['#d7263d', '#2a9d8f', '#457bf5', '#ffb703', '#c056e0', '#3cc46b']);
      pile.append(h('div', { style: { position: 'relative', width: w + 'px', height: hh + 'px', background: c, borderRadius: '4px', boxShadow: 'inset 0 -6px 0 rgba(0,0,0,.18), 0 4px 10px rgba(0,0,0,.35)' } },
        h('div', { style: { position: 'absolute', left: '50%', top: 0, bottom: 0, width: '8px', marginLeft: '-4px', background: '#fff3c4' } }),
        h('div', { style: { position: 'absolute', left: '50%', top: '-12px', width: '22px', height: '14px', marginLeft: '-11px', borderRadius: '50% 50% 4px 4px', border: '4px solid #fff3c4', borderBottom: 'none' } })));
    }

    // the conveyor belt
    const belt = layer({ zIndex: 2, left: '-2%', right: '-2%', height: '26px', borderRadius: '13px', border: '4px solid #2a1a12', boxShadow: '0 10px 18px rgba(0,0,0,.45), inset 0 3px 0 rgba(255,255,255,.12)' });
    const legs = layer({ zIndex: 1, left: '4%', right: '4%', height: '60px', display: 'flex', justifyContent: 'space-between' });
    for (let i = 0; i < 4; i++) legs.append(h('div', { style: { width: '12px', height: '100%', background: 'linear-gradient(90deg, #3a2416, #5a3a24)', borderRadius: '2px' } }));
    const gears = [0, 1].map(i => layer({ zIndex: 3, fontSize: '40px', lineHeight: 1, filter: 'drop-shadow(0 2px 3px rgba(0,0,0,.5))' }, drawn('⚙️', 44)));

    // the elf who helps you, by the end of the belt
    const elf = api.sprite({ emoji: '🧝', size: 76, z: 4, tap: s => { api.sfx.giggle(); s.scale = 1.25; api.float(s.x, s.y - 50, pick(['😄', '🎵', '✨'])); } });
    const hammer = api.sprite({ emoji: '🔨', size: 48, z: 8 });
    hammer.opacity = 0;

    let beltY = 0, toySize = 84, trayY = 0, partSize = 72, benchX = 0;
    function layout() {
      const W = api.W, H = api.H;
      const portrait = H > W * 1.1;
      toySize = clamp(Math.min(W, H) * 0.17, 72, 104);
      const mantelY = portrait ? H * 0.17 : H * 0.16;
      beltY = portrait ? H * 0.58 : H * 0.6;
      benchX = W * (portrait ? 0.48 : 0.45);
      Object.assign(mantel.style, { top: mantelY + 'px' });
      Object.assign(stockingRow.style, { top: mantelY - 20 + 'px' });
      Object.assign(belt.style, { top: beltY + 'px' });
      Object.assign(legs.style, { top: beltY + 30 + 'px' });
      gears[0].style.left = '-10px'; gears[1].style.right = '-10px';
      gears.forEach(gr => { gr.style.top = beltY - 6 + 'px'; });
      shelves.forEach((s, i) => { s.style.top = (portrait ? H * 0.3 : H * 0.28) + i * 64 + 'px'; s.style.display = portrait && i ? 'none' : ''; });
      elf.x = W - (portrait ? 46 : 60); elf.y = beltY - toySize * (portrait ? 1.9 : 2.2);
      for (const t of toys) t.s.y = beltY - toySize * 0.42;
      trayY = Math.min(H - 52, beltY + 34 + Math.min(96, H - beltY) * 0.55);
      Object.assign(tray.style, { top: trayY - 46 + 'px' });
      layoutTray();
    }

    // the elf's tray of parts under the belt
    const tray = layer({ zIndex: 3, left: '4%', right: '4%', height: '92px', borderRadius: '18px', background: 'linear-gradient(180deg, #a8703f, #7a4a26)', boxShadow: 'inset 0 4px 0 rgba(255,255,255,.18), inset 0 -6px 0 rgba(0,0,0,.25), 0 8px 16px rgba(0,0,0,.45)', border: '3px solid #4a2a16' });

    // ---------------------------------------------------------------- toys
    const ch = challenge(api, { per: 6 });
    const toys = [];
    const flying = [];
    const parts = [];    // parts flying from the tray to a toy
    let trayParts = [];  // { s, part, hue }
    let made = 0;
    let beltOffset = 0;
    let lastKind = null;
    let cur = null;      // the toy the tray is for: the front one on the belt
    const scale = () => clamp(api.W / 700, 0.75, 1.25);
    // until the present is open the belt waits at the bench for every toy
    const speed = () => {
      if (!api.goalDone) return cur && !cur.data.done && cur.x >= benchX ? 0 : 190 * scale();
      return ch.pick([92, 108, 122, 136, 152]) * scale();
    };

    function spawn(x, from = null) {
      let kind = GIFT;
      if (!from) { do kind = pick(TOYS); while (kind === lastKind); lastKind = kind; }
      const gold = !from && api.goalDone && Math.random() < 0.1;
      const two = !from && ch.level >= 4 && Math.random() < 0.55;
      const pieces = two ? shuffle(kind.parts.slice()) : [kind.parts[api.goalDone ? Math.floor(rand(0, kind.parts.length)) : 0]];
      const wrap = h('div', { style: { position: 'relative', width: '100%', height: '100%', display: 'grid', placeItems: 'center' } });
      // facing the way the belt moves
      const body = h('div', { class: 'emoji', style: { fontSize: toySize * 0.86 + 'px', lineHeight: 1, filter: WOOD, transition: 'filter .35s', transform: 'scaleX(-1)' } }, drawn(kind.toy, toySize * 0.95));
      wrap.append(body);
      const ps = toySize * 0.42;
      const slots = pieces.map(([part, at]) => {
        const hue = COLOURFUL.has(part) && ch.level >= 3 ? pick(HUES) : 0;
        // the empty spot: a dashed ring with a faint picture of the missing piece
        const ghost = drawn(part, ps * 0.8);
        if (typeof ghost !== 'string') Object.assign(ghost.style, { filter: hueFilter(hue), opacity: 0.45 });
        const el = h('div', { class: 'emoji', style: {
          position: 'absolute', left: `calc(50% + ${-at[0] * toySize - ps / 2}px)`, top: `calc(50% + ${at[1] * toySize - ps / 2}px)`,
          width: ps + 'px', height: ps + 'px', borderRadius: '50%', border: '3px dashed rgba(255,255,255,.9)', background: 'rgba(255,255,255,.16)',
          display: 'grid', placeItems: 'center', fontSize: ps * 0.6 + 'px', animation: 'pulse 1s ease-in-out infinite', zIndex: 1,
        } }, ghost);
        wrap.append(el);
        return { part, hue, el, at, filled: false };
      });
      if (gold || from) wrap.style.filter = 'drop-shadow(0 0 14px #ffd23f) drop-shadow(0 0 4px #fff3b0)';
      if (from) {
        // a gift tag with the sender's face
        const tag = faceOf(from, toySize * 0.42);
        Object.assign(tag.style, { position: 'absolute', left: '-4px', bottom: '-2px' });
        wrap.append(tag);
      }
      const s = api.sprite({ html: '', size: toySize, x, y: beltY - toySize * 0.42, z: 5, r: toySize * 0.55, tap: t => help(t, 300) });
      s.el.append(wrap);
      s.data = { kind, body, slots, gold, from, done: false, pending: false, wrong: false };
      toys.push({ s });
      return s;
    }

    // ---------------------------------------------------------------- the tray
    function layoutTray() {
      const n = trayParts.length;
      if (!n) return;
      const gap = Math.min(partSize + 18, (api.W * 0.92 - 16) / n);
      trayParts.forEach((p, i) => { p.s.x = api.W / 2 + (i - (n - 1) / 2) * gap; p.s.y = trayY; });
    }
    function buildTray() {
      trayParts.forEach(p => p.s.remove());
      trayParts = [];
      if (!cur) return;
      const need = cur.data.slots.filter(sl => !sl.filled);
      const n = Math.max(need.length + 1, ch.pick([3, 4, 4, 4, 5]));
      partSize = clamp((api.W * 0.92 - 16) / n - 14, 56, 80);
      const items = need.map(sl => ({ part: sl.part, hue: sl.hue }));
      const has = (part, hue) => items.some(it => it.part === part && it.hue === hue);
      // lookalikes: the same piece in other colours
      if (ch.level >= 3) {
        for (const sl of need) {
          if (!COLOURFUL.has(sl.part)) continue;
          for (const hue of shuffle(HUES.slice())) if (items.length < n && !has(sl.part, hue)) { items.push({ part: sl.part, hue }); if (Math.random() < 0.5) break; }
        }
      }
      for (const part of shuffle(ALL_PARTS.slice())) {
        if (items.length >= n) break;
        if (!items.some(it => it.part === part)) items.push({ part, hue: 0 });
      }
      for (const it of shuffle(items)) {
        const s = api.sprite({ html: '', size: partSize, z: 6, r: partSize * 0.5, tap: tapPart });
        const img = drawn(it.part, partSize * 0.78);
        if (typeof img !== 'string') img.style.filter = hueFilter(it.hue) + ' drop-shadow(0 3px 3px rgba(0,0,0,.35))';
        s.el.append(h('div', { class: 'emoji', style: { width: '100%', height: '100%', display: 'grid', placeItems: 'center', fontSize: partSize * 0.6 + 'px' } }, img));
        s.scale = 0.2;
        s.data = { part: it.part, hue: it.hue, used: false };
        trayParts.push({ s, part: it.part, hue: it.hue });
      }
      layoutTray();
    }
    function matchSlot(toy, part, hue) {
      return toy.data.slots.find(sl => !sl.filled && sl.part === part && sl.hue === hue);
    }

    function tapPart(ps) {
      if (ps.data.used) return;
      if (!cur || cur.data.done) { api.sfx.tap(); return; }
      const sl = matchSlot(cur, ps.data.part, ps.data.hue);
      if (sl) { place(cur, sl, ps, !cur.data.wrong); return; }
      // the wrong piece: it doesn't fit, the toy wobbles, and the elf helps out
      ch.miss();
      cur.data.wrong = true;
      api.sfx.burp();
      ps.el.animate([{ translate: '0 0' }, { translate: '-8px 0' }, { translate: '8px 0' }, { translate: '0 0' }], { duration: 300 });
      cur.el.animate([{ rotate: '0deg' }, { rotate: '-12deg' }, { rotate: '10deg' }, { rotate: '-5deg' }, { rotate: '0deg' }], { duration: 520 });
      api.float(cur.x, cur.y - toySize * 0.8, pick(['😵', '🙃', '😆']));
      help(cur, 700);
    }

    // the elf hands over the right piece (toddlers always finish their toy)
    function help(toy, delay) {
      const d = toy.data;
      if (d.done || d.pending) return;
      d.pending = true;
      d.wrong = true; // a helped piece is not a first-time pick
      api.after(delay, () => {
        d.pending = false;
        if (d.done || !toy.alive) return;
        const sl = d.slots.find(x => !x.filled);
        if (!sl) return;
        let ps = toy === cur ? trayParts.find(p => !p.s.data.used && p.part === sl.part && p.hue === sl.hue)?.s : null;
        if (!ps) {
          // straight from the elf's pocket
          ps = api.sprite({ html: '', size: partSize, x: elf.x, y: elf.y, z: 6 });
          const img = drawn(sl.part, partSize * 0.78);
          if (typeof img !== 'string') img.style.filter = hueFilter(sl.hue);
          ps.el.append(h('div', { class: 'emoji', style: { width: '100%', height: '100%', display: 'grid', placeItems: 'center' } }, img));
          ps.data = { part: sl.part, hue: sl.hue, used: false };
        }
        elf.scale = 1.3;
        api.sfx.giggle();
        place(toy, sl, ps, false);
      });
    }

    function bonk(x, y) {
      hammer.x = x + toySize * 0.35; hammer.y = y - toySize * 0.45;
      hammer.data.t = 0.25;
      hammer.opacity = 1;
    }

    // a piece flies from the tray to its spot on the toy
    function place(toy, sl, ps, skilled) {
      sl.filled = true;
      ps.data.used = true;
      ps.tap = null;
      trayParts = trayParts.filter(p => p.s !== ps);
      api.sfx.whoosh();
      parts.push({ ps, toy, sl, skilled, t: 0, sx: ps.x, sy: ps.y });
    }
    function slotPos(toy, sl) {
      return { x: toy.x - sl.at[0] * toySize, y: toy.y + sl.at[1] * toySize };
    }
    function snap(toy, sl, skilled) {
      const d = toy.data;
      bonk(toy.x, toy.y);
      api.sfx.stamp();
      // the piece snaps on
      sl.el.style.animation = 'none';
      sl.el.style.border = 'none';
      sl.el.style.background = 'none';
      const img = sl.el.firstChild;
      if (img && img.style) img.style.opacity = 1;
      sl.el.animate([{ transform: 'scale(1.7)' }, { transform: 'scale(1)' }], { duration: 260 });
      toy.scale = 1.15;
      const pos = slotPos(toy, sl);
      if (skilled) {
        ch.hit(d.gold ? 5 : d.from ? 3 : 2, pos.x, pos.y - 30, d.gold ? '#ffd23f' : undefined);
        if (ch.combo && ch.combo % 5 === 0) api.after(200, () => { api.sfx.bonus(); elf.scale = 1.4; api.float(elf.x, elf.y - 50, '🙌'); });
      } else api.addPoints(1, pos.x, pos.y - 30);
      if (d.slots.some(x => !x.filled)) { api.sfx.chime(); return; }

      // finished! it wakes up in full colour
      d.done = true;
      toy.tap = null;
      d.body.style.filter = 'none';
      d.kind.sound(api.sfx);
      api.after(120, () => api.sfx.chime());
      made++;
      api.goalStep();
      api.sparkle(toy.x, toy.y, 16, ['#ff4d6d', '#ffd23f', '#2fd27a', '#5ab0ff', '#ffffff', '#c084fc']);
      // then hops into the next stocking on the mantel
      // a relative's gift goes back to them with love; other toys take turns
      const st = (d.from && stockings.find(q => q.id === d.from.id)) || stockings[(made - 1) % stockings.length];
      toys.splice(toys.findIndex(t => t.s === toy), 1);
      api.after(380, () => {
        const to = stockingPos(st);
        flying.push({ s: toy, st, t: 0, from: { x: toy.x, y: toy.y }, to });
        api.sfx.whoosh();
      });
    }

    // a tap on the belt or the tray (but no part): the elf helps the toy at the bench
    api.onMiss((x, y) => {
      if (cur && !cur.data.done && y > beltY - toySize * 1.6 && y < trayY + 60) {
        api.ripple(x, y);
        help(cur, 350);
        return;
      }
      bonk(x - toySize * 0.2, y + toySize * 0.3);
      api.sfx.tap();
      api.ripple(x, y);
    });

    // play-test bot: tap the part that fits
    api.bot = () => {
      if (!cur || cur.data.done) return null;
      const p = trayParts.find(q => q.s.scale > 0.8 && matchSlot(cur, q.part, q.hue));
      return p ? { x: p.s.x, y: p.s.y, wait: 260 } : null;
    };

    // ---------------------------------------------------------------- start
    layout();
    addEventListener('resize', layout);
    api.onEnd(() => removeEventListener('resize', layout));
    const first = spawn(api.W * 0.3);
    spawn(api.W * 0.3 - toySize * 1.55);
    cur = first;
    buildTray();
    trayParts.forEach(p => { p.s.scale = 1; });
    api.hint(trayParts.find(p => matchSlot(first, p.part, p.hue)).s);

    api.loop(dt => {
      // the tray follows the front toy on the belt
      const front = toys.filter(t => !t.s.data.done && t.s.x > 0 && t.s.x < api.W - toySize * 0.2).reduce((m, t) => (!m || t.s.x > m.x ? t.s : m), null);
      if (front !== cur && !parts.some(p => p.toy === cur && cur.alive && !cur.data.done)) { cur = front; buildTray(); }
      for (const p of trayParts) p.s.scale += (1 - p.s.scale) * Math.min(1, dt * 10);

      const sp = speed();
      beltOffset = (beltOffset + sp * dt) % 40;
      belt.style.background = `repeating-linear-gradient(90deg, #3b3b46 0 20px, #2c2c36 20px 40px) ${beltOffset}px 0 / auto, #333`;
      gears.forEach(gr => { gr.style.transform = `rotate(${beltOffset * 9}deg)`; });

      // keep toys coming, one belt-gap apart
      const leftmost = toys.reduce((m, t) => Math.min(m, t.s.x), Infinity);
      if (leftmost > toySize * 0.95) spawn(leftmost === Infinity ? -toySize * 0.6 : leftmost - toySize * 1.55, cheerGifts.shift() || null);

      for (let i = toys.length - 1; i >= 0; i--) {
        const s = toys[i].s;
        s.x += sp * dt;
        s.rot = sp ? Math.sin(api.time * 6 + s.x * 0.05) * 0.04 : 0;
        s.scale += (1 - s.scale) * Math.min(1, dt * 8);
        if (s.x > api.W + toySize * 0.6) {
          // an unfinished toy rides on to the next elf; nothing is lost but the combo
          toys.splice(i, 1);
          s.remove();
          ch.miss();
        }
      }
      // pieces flying to their spot
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.t += dt / 0.26;
        const t = Math.min(1, p.t);
        const to = slotPos(p.toy, p.sl);
        p.ps.x = p.sx + (to.x - p.sx) * t;
        p.ps.y = p.sy + (to.y - p.sy) * t - Math.sin(t * Math.PI) * 50;
        p.ps.scale = 1 - t * 0.4;
        if (t >= 1) {
          parts.splice(i, 1);
          p.ps.remove();
          if (p.toy.alive) snap(p.toy, p.sl, p.skilled);
        }
      }
      // finished toys: a little hop of joy, then an arc into a stocking
      for (let i = flying.length - 1; i >= 0; i--) {
        const f = flying[i];
        f.t += dt * 1.6;
        const t = Math.min(1, f.t);
        f.s.x = f.from.x + (f.to.x - f.from.x) * t;
        f.s.y = f.from.y + (f.to.y - f.from.y) * t - Math.sin(t * Math.PI) * 120;
        f.s.scale = 1 - t * 0.55;
        f.s.rot = t * Math.PI * 2;
        if (t >= 1) {
          flying.splice(i, 1);
          f.s.remove();
          f.st.n++;
          f.st.count.textContent = f.st.n;
          f.st.count.style.transform = 'scale(1)';
          bounceStocking(f.st, Math.random() < 0.4 ? pick(['❤️', '😊', '🥰']) : null);
          api.sfx.pop();
        }
      }
      // hammer swing
      if (hammer.data.t > 0) {
        hammer.data.t -= dt;
        const t = 1 - hammer.data.t / 0.25;
        hammer.rot = -0.9 + Math.sin(t * Math.PI) * 1.3;
        hammer.opacity = hammer.data.t > 0 ? 1 : 0;
      }
      elf.scale += (1 - elf.scale) * Math.min(1, dt * 6);
      elf.rot = Math.sin(api.time * 3) * 0.06;
    });
  },
};
