// Day 6: Present Peek. Gifts ride past on a belt; tap to unwrap and a toy
// bounces out. Two of the same toy in a row earns a bonus. (Sharp eyes will
// notice each toy always comes in the same colour of wrapping.)
import { h, pick } from '../fx.js';
import * as sc from '../scenes.js';
import { artHTML } from '../art.js';

const TOYS = [
  { toy: '🧸', hue: 0 },     // red wrap
  { toy: '🚂', hue: 110 },   // green wrap
  { toy: '🦆', hue: 200 },   // blue wrap
  { toy: '🪀', hue: 280 },   // purple wrap
];

export default {
  title: 'Present Peek',
  icon: '🎁',
  stars: [12, 35, 60],
  goal: { n: 12, icon: '🧸' },
  music: 'adeste',
  setup(api) {
    sc.wood(api.stage, '#4a2c1c');
    sc.garland(api.stage);
    sc.hearthGlow(api.stage);
    const beltY = () => api.H * 0.62;
    const belt = h('div', { style: {
      position: 'absolute', left: 0, right: 0, height: '70px',
      background: 'repeating-linear-gradient(90deg, #555 0 30px, #444 30px 60px)', boxShadow: 'inset 0 6px 0 #777, inset 0 -6px 0 #2a2a2a',
      pointerEvents: 'none', backgroundSize: '60px 100%',
    } });
    api.stage.append(belt);
    const lastBox = h('div', { class: 'emoji', style: {
      position: 'absolute', left: '50%', top: '8%', transform: 'translateX(-50%)', width: '110px', height: '110px', borderRadius: '50%',
      background: 'rgba(255,255,255,.15)', display: 'grid', placeItems: 'center', fontSize: '70px', pointerEvents: 'none', boxShadow: 'inset 0 0 0 4px rgba(255,255,255,.3)',
    } }, '');
    api.stage.append(lastBox);

    let last = null;
    const gifts = [];
    const toys = [];
    let beltOffset = 0;

    function speed() { return 95 + api.progress * 90; }

    let made = 0;
    function spawn(x, member = null) {
      const t = pick(TOYS);
      const size = member ? 100 : 84;
      const wrap = member ? 'prize4' : { 0: 'gift', 110: 'giftGreen', 200: 'giftBlue', 280: 'giftPurple' }[t.hue];
      const g = api.sprite({ html: artHTML(wrap, size * 1.15), size, x: x ?? -50, y: beltY() - 50, z: 3, tap: open });
      g.data = { ...t, gift: !!member };
      // every third present carries a relative's face: a present from them (or for them)
      if (member || ++made % 3 === 0) api.family?.wear(g, member || undefined, { size: member ? 48 : 36, dy: 10 });
      gifts.push(g);
      return g;
    }

    function open(g) {
      gifts.splice(gifts.indexOf(g), 1);
      api.sfx.pop();
      api.sparkle(g.x, g.y, 12, ['#ff4d6d', '#ffd23f', '#ffffff']);
      const t = api.sprite({ emoji: g.data.toy, size: 80, x: g.x, y: g.y, z: 6 });
      t.data = { sx: g.x, sy: g.y, toy: g.data.toy, t: 0 };
      toys.push(t);
      const match = last === g.data.toy;
      if (match) { api.sfx.bonus(); api.addPoints(1 + 5, g.x, g.y - 40, '#ffd84d'); }
      else if (g.data.gift) { api.sfx.bonus(); api.addPoints(3, g.x, g.y - 40, '#ffd84d'); }
      else { api.sfx.chime(); api.addPoints(1, g.x, g.y - 40); }
      if (g.data.member) {
        api.sfx.giggle();
        // their face pops out of the present with the toy
        const f = api.sprite({ size: 56, x: g.x, y: g.y, z: 7 });
        api.family.wear(f, g.data.member, { size: 56 });
        let ft = 0;
        api.loop(dt => { if (!f.alive) return; ft += dt; f.y -= 60 * dt; f.opacity = Math.max(0, 1 - ft); if (ft > 1) f.remove(); });
      }
      last = g.data.toy;
      api.goalStep();
      g.remove();
    }

    // start with gifts already on the belt; the first one waits under the hand
    const first = spawn(api.W * 0.35);
    api.hint(first);
    spawn(api.W * 0.05);

    // a relative's turn (or cheer): a big golden present from them rides in on the belt
    api.family?.onTurn(m => { spawn(-60, m); api.sfx.sleigh(); });
    api.family?.onCheer(m => spawn(-60, m));
    // a relative playing along: confetti where they unwrapped theirs
    api.family?.onTap((m, x, y) => api.sparkle(x, y, 10, [m.color, '#ffd23f', '#ffffff']));

    let gap = 0;
    api.loop(dt => {
      const by = beltY();
      belt.style.top = by - 10 + 'px';
      const sp = speed();
      beltOffset = (beltOffset + sp * dt) % 60;
      belt.style.backgroundPosition = beltOffset + 'px 0';
      gap -= sp * dt;
      if (gap <= 0) { spawn(); gap = 150 + Math.random() * 140; }
      for (let i = gifts.length - 1; i >= 0; i--) {
        const g = gifts[i];
        g.x += sp * dt;
        g.y = by - 50 + Math.sin((g.x + i) / 25) * 2;
        if (g.x > api.W + 60) { gifts.splice(i, 1); g.remove(); }
      }
      for (let i = toys.length - 1; i >= 0; i--) {
        const t = toys[i];
        t.data.t += dt;
        const p = Math.min(1, t.data.t / 0.5);
        const tx = api.W / 2, ty = api.H * 0.08 + 55;
        t.x = t.data.sx + (tx - t.data.sx) * p;
        t.y = t.data.sy + (ty - t.data.sy) * p - Math.sin(Math.PI * p) * 120;
        t.rot += dt * 8;
        t.scale = 1 + Math.sin(Math.PI * p) * 0.4;
        if (p >= 1) {
          lastBox.textContent = t.data.toy;
          lastBox.animate([{ transform: 'translateX(-50%) scale(1.3)' }, { transform: 'translateX(-50%) scale(1)' }], { duration: 250 });
          toys.splice(i, 1);
          t.remove();
        }
      }
    });
  },
};
