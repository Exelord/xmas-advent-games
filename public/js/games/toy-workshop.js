// Day 22: Toy Workshop. Plain wooden toys ride the elves' belt, each missing
// one little piece. Tap a toy and the elf's hammer adds it: the toy bursts
// into colour, wakes up, and hops into a family member's stocking on the
// mantel. Every toy you finish is a present for someone you love.
import { h, rand, pick, clamp } from '../fx.js';
import * as sc from '../scenes.js';
import { avatar, randomCharacter } from '../character.js';

// Here We Come A-wassailing (traditional English). Our own bouncy tracker
// arrangement: the verse, then the "Love and joy come to you" refrain.
const WASSAILING = {
  bpm: 150, beats: 3, style: 'tracker',
  bars: [
    ['D', 'D5:1 A5:0.5 A5:1 B5:0.5'], ['D', 'A5:1 A5:0.5 F#5:1 D5:0.5'], ['D', 'D5:1 E5:0.5 F#5:1 G5:0.5'], ['A', 'E5:2.5 E5:0.5'],
    ['D', 'D5:1 A5:0.5 A5:1 B5:0.5'], ['D', 'A5:1 A5:0.5 F#5:1 D5:0.5'], ['D', 'D5:1 E5:0.5 F#5:1 G5:0.5'], ['A', 'E5:1.5 A5:0.5 B5:0.5 C#6:0.5'],
    ['D', 'D6:1 D6:0.5 D6:1 D6:0.5'], ['C', 'C6:1.5 B5:1 B5:0.5'], ['D', 'A5:1 F#5:0.5 D5:0.5 E5:0.5 F#5:0.5'], ['G', 'G5:1.5 F#5:1 G5:0.5'],
    ['D', 'A5:1.5 A5:1 B5:0.5'], ['D', 'A5:1.5 A5:1 B5:0.5'], ['A', 'A5:1.5 G5:1 E5:0.5'], ['D', 'D5:3'],
  ],
};

// Each toy and the piece it is missing. `at` is where the piece sits once added.
const TOYS = [
  { toy: '🚂', part: '🔑', at: [0.42, 0.05], sound: s => s.sleigh() },
  { toy: '🚗', part: '🔑', at: [0.42, -0.05], sound: s => s.tap() },
  { toy: '🤖', part: '🔑', at: [0.42, 0.1], sound: s => s.tick() },
  { toy: '🧸', part: '🎀', at: [0, -0.4], sound: s => s.giggle() },
  { toy: '🦆', part: '🎀', at: [-0.1, -0.1], sound: s => s.pop() },
  { toy: '🐴', part: '🎀', at: [0.1, -0.38], sound: s => s.giggle() },
  { toy: '🚀', part: '⭐', at: [0, -0.45], sound: s => s.whoosh() },
  { toy: '🥁', part: '🥢', at: [0.1, -0.42], sound: s => s.drum() },
  { toy: '🛷', part: '🔔', at: [0.3, -0.25], sound: s => s.bell() },
  { toy: '🪀', part: '🧵', at: [0, -0.45], sound: s => s.chime() },
  { toy: '🪁', part: '🧵', at: [0.25, 0.4], sound: s => s.whoosh() },
];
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
  music: WASSAILING,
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
      for (const t of i ? ['🎁', '🪆', '🧩', '🎈'] : ['🪅', '🎲', '🧸', '🎺']) row.append(h('span', {}, t));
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
    const gears = [0, 1].map(i => layer({ zIndex: 3, fontSize: '40px', lineHeight: 1, filter: 'drop-shadow(0 2px 3px rgba(0,0,0,.5))' }, h('span', { class: 'emoji' }, '⚙️')));

    // the elf who helps you, by the end of the belt
    const elf = api.sprite({ emoji: '🧝', size: 76, z: 4, tap: s => { api.sfx.giggle(); s.scale = 1.25; api.float(s.x, s.y - 50, pick(['😄', '🎵', '✨'])); } });
    const hammer = api.sprite({ emoji: '🔨', size: 48, z: 8 });
    hammer.opacity = 0;

    let beltY = 0, toySize = 84;
    function layout() {
      const W = api.W, H = api.H;
      const portrait = H > W * 1.1;
      toySize = clamp(Math.min(W, H) * 0.17, 72, 104);
      const mantelY = portrait ? H * 0.17 : H * 0.16;
      beltY = portrait ? H * 0.64 : H * 0.7;
      Object.assign(mantel.style, { top: mantelY + 'px' });
      Object.assign(stockingRow.style, { top: mantelY - 20 + 'px' });
      Object.assign(belt.style, { top: beltY + 'px' });
      Object.assign(legs.style, { top: beltY + 30 + 'px' });
      gears[0].style.left = '-10px'; gears[1].style.right = '-10px';
      gears.forEach(gr => { gr.style.top = beltY - 6 + 'px'; });
      shelves.forEach((s, i) => { s.style.top = (portrait ? H * 0.32 : H * 0.3) + i * 64 + 'px'; s.style.display = portrait && i ? 'none' : ''; });
      elf.x = W - (portrait ? 46 : 60); elf.y = beltY - toySize * (portrait ? 1.9 : 2.2);
      for (const t of toys) t.s.y = beltY - toySize * 0.42;
    }

    // ---------------------------------------------------------------- toys
    const toys = [];
    const flying = [];
    let combo = 0;
    let made = 0;
    let beltOffset = 0;
    let nextSpawn = 0;
    let lastKind = null;
    const speed = () => (62 + 85 * api.progress) * clamp(api.W / 700, 0.75, 1.25);

    const GIFT = { toy: '🎁', part: '🎀', at: [0, -0.42], sound: s => s.bonus() };
    function spawn(x, from = null) {
      let kind = GIFT;
      if (!from) { do kind = pick(TOYS); while (kind === lastKind); lastKind = kind; }
      const gold = !from && api.time > 5 && Math.random() < 0.09;
      const parts = !from && api.progress > 0.35 && Math.random() < 0.35 ? 2 : 1;
      const wrap = h('div', { style: { position: 'relative', width: '100%', height: '100%', display: 'grid', placeItems: 'center' } });
      // facing the way the belt moves
      const body = h('div', { class: 'emoji', style: { fontSize: toySize * 0.86 + 'px', lineHeight: 1, filter: WOOD, transition: 'filter .35s', transform: 'scaleX(-1)' } }, kind.toy);
      wrap.append(body);
      const bubbles = [];
      for (let i = 0; i < parts; i++) {
        const b = h('div', { class: 'emoji', style: {
          position: 'absolute', left: '50%', top: -toySize * 0.55 + 'px', width: toySize * 0.5 + 'px', height: toySize * 0.5 + 'px',
          marginLeft: (parts === 2 ? (i ? 4 : -toySize * 0.5 - 4) : -toySize * 0.25) + 'px',
          borderRadius: '50%', border: '3px dashed rgba(255,255,255,.85)', background: 'rgba(255,255,255,.18)',
          display: 'grid', placeItems: 'center', fontSize: toySize * 0.3 + 'px', animation: 'pulse 1s ease-in-out infinite',
        } }, kind.part);
        wrap.append(b);
        bubbles.push(b);
      }
      if (gold || from) wrap.style.filter = 'drop-shadow(0 0 14px #ffd23f) drop-shadow(0 0 4px #fff3b0)';
      if (from) {
        // a gift tag with the sender's face
        const tag = faceOf(from, toySize * 0.42);
        Object.assign(tag.style, { position: 'absolute', left: '-4px', bottom: '-2px' });
        wrap.append(tag);
      }
      const s = api.sprite({ html: '', size: toySize, x, y: beltY - toySize * 0.42, z: 5, r: toySize * 0.62, tap: addPart });
      s.el.append(wrap);
      s.data = { kind, body, bubbles, need: parts, gold, from, done: false };
      toys.push({ s });
      return s;
    }

    function bonk(x, y) {
      hammer.x = x + toySize * 0.35; hammer.y = y - toySize * 0.45;
      hammer.data.t = 0.25;
      hammer.opacity = 1;
    }

    function addPart(s) {
      const d = s.data;
      if (d.done) return;
      bonk(s.x, s.y);
      api.sfx.stamp();
      const b = d.bubbles.shift();
      d.need--;
      // the piece snaps on
      b.style.animation = 'none';
      b.style.border = 'none';
      b.style.background = 'none';
      b.animate([{ transform: 'scale(1.6)' }, { transform: 'scale(1)' }], { duration: 250 });
      const [ax0, ay] = d.kind.at;
      const ax = -ax0;
      Object.assign(b.style, { top: '50%', marginTop: -toySize * 0.25 + ay * toySize + 'px', marginLeft: -toySize * 0.25 + ax * toySize + (d.need ? -toySize * 0.2 : 0) + 'px', transition: 'top .2s, margin .2s' });
      api.addPoints(1, s.x, s.y - toySize * 0.6);
      s.scale = 1.15;
      if (d.need > 0) { api.sfx.chime(); return; }

      // finished! it wakes up in full colour
      d.done = true;
      s.tap = null;
      d.body.style.filter = 'none';
      d.kind.sound(api.sfx);
      api.after(120, () => api.sfx.chime());
      made++;
      combo++;
      api.goalStep();
      api.sparkle(s.x, s.y, 16, ['#ff4d6d', '#ffd23f', '#2fd27a', '#5ab0ff', '#ffffff', '#c084fc']);
      const extra = (d.gold ? 5 : d.from ? 3 : 1) + (combo % 5 === 0 ? 5 : 0);
      api.after(180, () => api.addPoints(extra, s.x, s.y - toySize * 0.9, d.gold || combo % 5 === 0 ? '#ffd23f' : undefined));
      if (combo % 5 === 0) {
        api.after(200, () => { api.sfx.bonus(); elf.scale = 1.4; api.float(elf.x, elf.y - 50, '🙌'); });
      }
      // then hops into the next stocking on the mantel
      // a relative's gift goes back to them with love; other toys take turns
      const st = (d.from && stockings.find(q => q.id === d.from.id)) || stockings[(made - 1) % stockings.length];
      toys.splice(toys.findIndex(t => t.s === s), 1);
      api.after(420, () => {
        const to = stockingPos(st);
        flying.push({ s, st, t: 0, from: { x: s.x, y: s.y }, to });
        api.sfx.whoosh();
      });
    }

    // little hands are not precise: a tap anywhere around the belt helps the
    // closest unfinished toy above it
    api.onTap((x, y) => {
      if (Math.hypot(x - elf.x, y - elf.y) < elf.r + 20) return false;
      if (y < beltY - toySize * 2 || y > beltY + toySize * 1.2) return false;
      let best = null, bd = toySize * 1.25;
      for (const { s } of toys) {
        if (s.data.done || s.x < 0 || s.x > api.W) continue;
        const d = Math.abs(s.x - x);
        if (d < bd) { bd = d; best = s; }
      }
      if (!best) return false;
      addPart(best);
      return true;
    });

    // a tap that misses: the hammer taps the bench
    api.onMiss((x, y) => {
      bonk(x - toySize * 0.2, y + toySize * 0.3);
      api.sfx.tap();
      api.ripple(x, y);
    });

    // ---------------------------------------------------------------- start
    layout();
    addEventListener('resize', layout);
    api.onEnd(() => removeEventListener('resize', layout));
    const first = spawn(api.W * 0.32);
    spawn(api.W * 0.32 - 200);
    nextSpawn = 1.2;
    api.hint(first);

    api.loop(dt => {
      const sp = speed();
      beltOffset = (beltOffset + sp * dt) % 40;
      belt.style.background = `repeating-linear-gradient(90deg, #3b3b46 0 20px, #2c2c36 20px 40px) ${beltOffset}px 0 / auto, #333`;
      gears.forEach(gr => { gr.style.transform = `rotate(${beltOffset * 9}deg)`; });

      // keep toys coming, one belt-gap apart
      nextSpawn -= dt;
      if (nextSpawn <= 0) {
        const leftmost = toys.reduce((m, t) => Math.min(m, t.s.x), Infinity);
        if (leftmost > toySize * 0.9) spawn(-toySize * 0.6, cheerGifts.shift() || null);
        nextSpawn = rand(2.0, 2.6) - api.progress * 0.9;
      }

      for (let i = toys.length - 1; i >= 0; i--) {
        const s = toys[i].s;
        s.x += sp * dt;
        s.rot = Math.sin(api.time * 6 + s.x * 0.05) * 0.04;
        s.scale += (1 - s.scale) * Math.min(1, dt * 8);
        if (s.x > api.W + toySize) {
          // an unfinished toy just rides on to the next elf; nothing is lost
          toys.splice(i, 1);
          s.remove();
          combo = 0;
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
