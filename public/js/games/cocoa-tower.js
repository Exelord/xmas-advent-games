// Day 18: Cocoa Tower. A big mug of hot cocoa glides back and forth on the
// kitchen table by the frosty window. A little snow cloud hovers above with a
// marshmallow: tap anywhere to let it fall. Marshmallows stack into a wobbly
// tower; when it is tall enough it melts into the cocoa with a puff of steam
// and a bonus. A miss just bounces softly on the table. The skill is STACKING
// with timing: drop so the marshmallow lands dead centre on the tower.
// Before the present opens the mug glides slow and wide and a little magic
// pulls falling marshmallows onto the tower, so toddlers catch almost all.
// Rising challenge after the goal: the magic pull fades; the mug sways faster
// and wider (with a second rhythm in it), the mug gets narrower, and the
// tower has to grow taller (7, 8, then 9) before it melts. Only a perfect
// centre drop builds the combo; an off-centre landing or a miss ends it.
import { h, rand, clamp } from '../fx.js';
import * as sc from '../scenes.js';
import { artHTML, artURL } from '../art.js';
import { challenge } from '../challenge.js';

const MALLOW_W = 58, MALLOW_H = 40;

const MALLOW_HTML = tint => `<div style="position:absolute;left:50%;top:50%;width:${MALLOW_W}px;height:${MALLOW_H}px;transform:translate(-50%,-50%);border-radius:14px / 12px;
  background:linear-gradient(180deg, #ffffff 0 28%, ${tint} 100%);box-shadow:inset 0 -5px 0 rgba(0,0,0,.08), inset 0 5px 0 rgba(255,255,255,.9), 0 3px 4px rgba(0,0,0,.25)"></div>`;
const TINTS = ['#f3eee8', '#ffd9e6', '#f3eee8', '#e6f1ff', '#f3eee8', '#fff1c9'];

export default {
  title: 'Cocoa Tower',
  icon: '☕',
  goal: { n: 10, icon: '☕' },
  stars: [20, 60, 110],
  music: 'housetop',
  setup(api) {
    // Cosy kitchen at night: wood wall, frosty window, garland, warm hearth glow.
    const chg = challenge(api, { per: 5, onLevel: () => layout() });
    const meltAt = () => api.goalDone ? chg.pick([6, 7, 8, 8, 9]) : 6;
    sc.wood(api.stage, '#5b3a25');
    sc.frostWindow(api.stage, '8%', '14%');
    sc.garland(api.stage);
    sc.hearthGlow(api.stage);
    sc.bokeh(api.stage, 10, ['#ffb347', '#ffd86b', '#ff8a5c']);
    const table = h('div', { style: {
      position: 'absolute', left: 0, right: 0, bottom: 0, height: '22%', pointerEvents: 'none', zIndex: 1,
      background: 'repeating-linear-gradient(90deg, #c8333d 0 28px, #f6efe4 28px 56px), #c8333d',
      boxShadow: 'inset 0 10px 0 rgba(255,255,255,.25), 0 -6px 18px rgba(0,0,0,.35)',
    } });
    table.append(h('div', { style: { position: 'absolute', inset: 0, background: 'repeating-linear-gradient(0deg, transparent 0 28px, rgba(200,51,61,.45) 28px 56px)' } }));
    api.stage.append(table);
    // a plate of gingerbread on the table for company
    const plate = api.sprite({ emoji: '🍪', size: 50, z: 2 });

    const tableY = () => api.H * 0.78 + 6;

    // The mug (drawn with CSS) and its steam.
    const mugW = () => clamp(api.W * 0.34, 130, 190) * chg.pick([1, 0.92, 0.85, 0.78, 0.72]);
    const mugH = () => clamp(api.W * 0.34, 130, 190) * 0.9;
    const mug = h('div', { style: { position: 'absolute', pointerEvents: 'none', zIndex: 3 } });
    const body = h('div', { style: {
      position: 'absolute', inset: 0, borderRadius: '10px 10px 34% 34% / 10px 10px 22% 22%',
      background: 'radial-gradient(circle at 30% 30%, #ff6b6b, #c0202c 70%)', boxShadow: 'inset -10px -8px 0 rgba(0,0,0,.15), inset 8px 0 0 rgba(255,255,255,.15), 0 10px 14px rgba(0,0,0,.35)',
      overflow: 'hidden',
    } });
    body.append(h('div', { style: { position: 'absolute', left: 0, right: 0, top: '42%', height: '22%', background: 'repeating-linear-gradient(90deg, #fff 0 10px, transparent 10px 20px)', opacity: 0.9, clipPath: 'polygon(0 50%, 5% 0, 10% 50%, 15% 0, 20% 50%, 25% 0, 30% 50%, 35% 0, 40% 50%, 45% 0, 50% 50%, 55% 0, 60% 50%, 65% 0, 70% 50%, 75% 0, 80% 50%, 85% 0, 90% 50%, 95% 0, 100% 50%, 100% 100%, 0 100%)' } }));
    body.append(h('div', { style: { position: 'absolute', left: 0, right: 0, top: '62%', display: 'flex', justifyContent: 'center', gap: '4px' } },
      ...[0, 1, 2].map(() => h('img', { src: artURL('snowflake'), alt: '', draggable: 'false', style: { width: '24px', height: '24px' } }))));
    const handle = h('div', { style: { position: 'absolute', right: '-22%', top: '18%', width: '34%', height: '50%', border: '12px solid #c0202c', borderLeft: 'none', borderRadius: '0 50% 50% 0', boxShadow: '4px 4px 0 rgba(0,0,0,.15)' } });
    const cocoa = h('div', { style: { position: 'absolute', left: '3%', right: '3%', top: '-7%', height: '16%', borderRadius: '50%', background: 'radial-gradient(ellipse at 50% 40%, #8a5532, #5a3018)', boxShadow: 'inset 0 4px 6px rgba(0,0,0,.4), 0 0 0 5px #e04652' } });
    mug.append(handle, body, cocoa);
    api.stage.append(mug);

    const steam = [];
    for (let i = 0; i < 3; i++) {
      const s = h('div', { style: { position: 'absolute', width: '16px', height: '60px', borderRadius: '50%', borderLeft: '5px solid rgba(255,255,255,.35)', pointerEvents: 'none', zIndex: 2, filter: 'blur(1px)' } });
      api.stage.append(s);
      steam.push({ el: s, ph: i * 2.1 });
    }

    // The little snow cloud that drops the marshmallows.
    const cloud = api.sprite({ html: artHTML('cloud', 104), size: 96, z: 6 });
    let held = null;     // marshmallow waiting under the cloud
    let reloadAt = 0;
    const falling = [];
    const tower = [];    // landed marshmallows, bottom first: { s, off }
    const bouncing = [];
    let melting = false;
    let mugX = 0, mugV = 0, phase = 0, wobble = 0;
    let caught = 0;

    // A cheer from a relative puts their face on a big pink marshmallow: the
    // next one under the cloud. It's worth 3 extra points and sits on the tower.
    const faceQueue = [];
    const familyMallow = m => {
      faceQueue.push(m);
      api.sfx.bell();
      if (held && !held.data.member) { held.remove(); held = newMallow(); held.scale = 0.3; }
    };
    api.family?.onCheer(familyMallow);
    // a relative's turn: the next marshmallow is theirs, with their face, for you to drop
    api.family?.onTurn(familyMallow);
    // a relative playing along: a little puff of cocoa steam where they tapped
    api.family?.onTap((m, x, y) => api.sparkle(x, y, 7, [m.color, '#fff3e0', '#c68b59']));

    function newMallow() {
      if (faceQueue.length) {
        const m = faceQueue.shift();
        const s = api.sprite({ html: MALLOW_HTML('#ff9ec4'), size: MALLOW_W, z: 5 });
        const face = api.family.avatar(m, 34);
        Object.assign(face.style, { position: 'absolute', left: (MALLOW_W - 34) / 2 + 'px', top: (MALLOW_W - 34) / 2 - 4 + 'px' });
        s.el.append(face);
        s.el.style.filter = 'drop-shadow(0 0 10px rgba(255, 150, 200, .9))';
        s.data = { member: m };
        return s;
      }
      const star = caught > 0 && Math.random() < 0.15;
      const s = api.sprite(star
        ? { emoji: '⭐', size: 50, z: 5 }
        : { html: MALLOW_HTML(TINTS[Math.floor(Math.random() * TINTS.length)]), size: MALLOW_W, z: 5 });
      s.data = { star };
      if (star) s.el.style.filter = 'drop-shadow(0 0 10px rgba(255,215,80,.9))';
      return s;
    }

    function rimY() { return tableY() - mugH() + mugH() * 0.04; }
    function stackTop() { return rimY() - tower.length * (MALLOW_H - 6) + 10; }

    function layout() {
      const w = mugW(), hh = mugH();
      Object.assign(mug.style, { width: w + 'px', height: hh + 'px', top: tableY() - hh + 'px' });
      plate.x = api.W - 40; plate.y = tableY() + 30;
    }
    layout();
    addEventListener('resize', layout);
    api.onEnd(() => removeEventListener('resize', layout));

    function drop() {
      if (!held) { api.sfx.tap(); return; }
      const s = held;
      held = null;
      s.data.vy = 60;
      s.data.vx = 0;
      s.data.pull = 0;
      falling.push(s);
      api.sfx.whoosh();
      reloadAt = api.time + 0.6;
      cloud.scale = 1.15;
    }

    // Tap anywhere to drop.
    api.onTap(() => { drop(); return true; });

    function land(s) {
      const center = mugX;
      const topOff = tower.length ? tower[tower.length - 1].off : 0;
      const off = clamp(s.x - center, topOff - MALLOW_W * 0.45, topOff + MALLOW_W * 0.45);
      const perfect = Math.abs(s.x - s.data.pull - (center + topOff)) < 16;
      caught++;
      api.goalStep();
      api.sfx.chime();
      api.ripple(s.x, s.y + 10);
      // only a perfect centre drop keeps the combo going
      if (perfect) { api.sfx.note(4 + Math.min(5, chg.combo)); api.sparkle(s.x, s.y, 8, ['#ffd84d', '#ffffff']); }
      else chg.miss();
      if (s.data.star) {
        api.sfx.bonus();
        if (perfect) chg.hit(3, s.x, s.y - 30, '#ffd84d'); else api.addPoints(3, s.x, s.y - 30, '#ffd84d');
        api.sparkle(s.x, s.y, 16, ['#ffd84d', '#ffffff']);
        s.remove();
        wobble = Math.max(wobble, 0.4);
        return;
      }
      if (s.data.member) { api.sfx.bonus(); api.float(s.x, s.y - 60, '💖'); }
      const base = (perfect ? 2 : 1) + (s.data.member ? 3 : 0);
      if (perfect) chg.hit(base, s.x, s.y - 30, '#ffd84d');
      else api.addPoints(base, s.x, s.y - 30, s.data.member ? '#ffd84d' : undefined);
      s.scale = 1;
      s.data.squash = 1;
      tower.push({ s, off: clamp(off, -mugW() * 0.35, mugW() * 0.35) });
      wobble = Math.max(wobble, 0.5);
      if (tower.length >= meltAt() && !melting) melt();
    }

    function melt() {
      melting = true;
      api.after(350, () => {
        api.sfx.bonus();
        api.addPoints(tower.length * chg.level, mugX, stackTop() - 30, '#ffd84d');
        api.float(mugX, stackTop() - 70, '💖');
        // marshmallows sink into the cocoa one after another, top first
        const sinking = tower.splice(0).reverse();
        sinking.forEach((m, i) => api.after(i * 110, () => {
          api.sfx.note(i);
          api.sparkle(mugX + m.off, rimY(), 5, ['#ffffff', '#f6d7b0']);
          m.s.remove();
        }));
        api.after(sinking.length * 110 + 50, () => {
          melting = false;
          for (let k = 0; k < 6; k++) puff(mugX + rand(-30, 30), rimY() - rand(0, 30));
        });
      });
    }

    const puffs = [];
    function puff(x, y) {
      const p = api.sprite({ html: '<div style="width:100%;height:100%;border-radius:50%;background:radial-gradient(circle, rgba(255,255,255,.7), transparent 70%)"></div>', size: 50, x, y, z: 4 });
      p.data = { life: 1 };
      puffs.push(p);
    }

    function miss(s) {
      api.sfx.soft();
      chg.miss();
      api.ripple(s.x, tableY() + 16);
      s.data.vy = -160; s.data.vx = s.x < mugX ? -60 : 60; s.data.life = 1;
      bouncing.push(s);
    }

    function mugRate() { return api.goalDone ? chg.pick([1.0, 1.3, 1.6, 1.9, 2.2]) : 0.7; }
    function mugPos(ph) {
      const amp = api.W * (api.goalDone ? chg.pick([0.2, 0.25, 0.3, 0.33, 0.35]) : 0.1);
      const wig = api.goalDone ? chg.pick([0, 0.12, 0.2, 0.26, 0.3]) : 0;
      return api.W / 2 + Math.sin(ph) * amp + Math.sin(ph * 2.3) * amp * wig;
    }

    // the skilled bot (tests): drop when the marshmallow will land dead centre
    api.bot = () => {
      if (!held || melting) return null;
      const y0 = held.y, yEnd = stackTop() - MALLOW_H / 2;
      const dist = Math.max(0, yEnd - y0);
      const tf = (-60 + Math.sqrt(3600 + 2 * 900 * dist)) / 900;
      const topOff = tower.length ? tower[tower.length - 1].off : 0;
      const at = mugPos(phase + mugRate() * (tf + 0.05)) + topOff;
      return Math.abs(at - held.x) < (api.goalDone ? 8 : 30) ? { x: api.W / 2, y: api.H / 2, wait: 120 } : null;
    };

    // first marshmallow waits under the cloud with the hint hand on it
    held = newMallow();
    mugX = api.W / 2;

    api.loop(dt => {
      const t = api.time;
      // the mug glides back and forth: gentle until the present opens, then quicker and wider each star
      phase += dt * mugRate();
      const target = mugPos(phase);
      mugV = clamp((target - mugX) / Math.max(dt, 0.001), -600, 600);
      mugX = target;
      const w = mugW();
      mug.style.left = mugX - w / 2 + 'px';
      mug.style.transform = `rotate(${clamp(mugV / 3000, -0.06, 0.06)}rad)`;
      steam.forEach((st, i) => {
        const k = (t * 0.6 + st.ph / 6) % 1;
        Object.assign(st.el.style, { left: mugX - 25 + i * 22 + Math.sin(t * 2 + st.ph) * 6 + 'px', top: stackTop() - 70 - k * 50 + 'px', opacity: (1 - k) * 0.8 });
      });

      // the cloud drifts gently and leads the mug a little
      cloud.x = api.W / 2 + Math.sin(t * 0.5) * api.W * 0.12;
      cloud.y = api.H * 0.14 + Math.sin(t * 1.3) * 6;
      cloud.scale += (1 - cloud.scale) * Math.min(1, dt * 6);
      if (!held && t >= reloadAt) { held = newMallow(); held.scale = 0.2; }
      if (held) {
        held.x = cloud.x; held.y = cloud.y + 40;
        held.scale += (1 - held.scale) * Math.min(1, dt * 10);
        held.rot = Math.sin(t * 3) * 0.1;
      }

      // falling marshmallows, with a soft magic pull toward the cocoa near the end
      for (let i = falling.length - 1; i >= 0; i--) {
        const s = falling[i];
        s.data.vy += 900 * dt;
        const top = tower.length ? mugX + tower[tower.length - 1].off : mugX;
        const near = Math.abs(s.x - top) < w * 0.75;
        // a gentle magic pull toward the cocoa before the present opens, fading away after
        const pullK = chg.pick([1, 0.35, 0.15, 0, 0]) * (api.goalDone ? 0.6 : 1);
        if (near && pullK && s.y > stackTop() - 160) { const d = (top - s.x) * Math.min(1, dt * 4 * pullK); s.x += d; s.data.pull += d; }
        s.y += s.data.vy * dt;
        s.rot += dt * 2;
        const catchW = Math.max(w * (api.goalDone ? 0.42 : 0.55), 44);
        if (s.y >= stackTop() - MALLOW_H / 2 && Math.abs(s.x - top) < catchW) {
          falling.splice(i, 1);
          s.rot = 0;
          land(s);
        } else if (s.y >= tableY() + 10) {
          falling.splice(i, 1);
          miss(s);
        }
      }

      // the tower rides along with the mug and wobbles
      wobble = Math.max(0, wobble - dt * 0.8);
      tower.forEach((m, i) => {
        const sway = Math.sin(t * 9) * wobble * i * 3 - mugV * 0.004 * i;
        m.s.x = mugX + m.off + sway;
        m.s.y = rimY() - i * (MALLOW_H - 6) + 2;
        m.s.rot = sway * 0.01;
        if (m.s.data.squash > 0) { m.s.data.squash -= dt * 4; m.s.scale = 1 + Math.sin(m.s.data.squash * Math.PI) * 0.15; }
      });

      for (let i = bouncing.length - 1; i >= 0; i--) {
        const s = bouncing[i];
        s.data.vy += 900 * dt;
        s.x += s.data.vx * dt;
        s.y = Math.min(tableY() + 16, s.y + s.data.vy * dt);
        if (s.y >= tableY() + 16) s.data.vy = -Math.abs(s.data.vy) * 0.4;
        s.data.life -= dt * 0.8;
        s.opacity = Math.max(0, s.data.life);
        if (s.data.life <= 0) { bouncing.splice(i, 1); s.remove(); }
      }
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        p.data.life -= dt;
        p.y -= dt * 60;
        p.scale = 1 + (1 - p.data.life) * 1.5;
        p.opacity = Math.max(0, p.data.life);
        if (p.data.life <= 0) { puffs.splice(i, 1); p.remove(); }
      }
    });

    // place everything before the countdown
    cloud.x = api.W / 2; cloud.y = api.H * 0.14;
    held.x = cloud.x; held.y = cloud.y + 40;
    mug.style.left = mugX - mugW() / 2 + 'px';
    api.hint(held);
  },
};
