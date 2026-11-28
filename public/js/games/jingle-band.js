// Day 8: Jingle Band. On every beat one instrument lights up. Tap the lit one
// to score; any tap still plays its sound.
import { pick } from '../fx.js';
import * as sc from '../scenes.js';
import { carolNotes, playBell } from '../audio.js';
import { artFor, artURL } from '../art.js';

const INSTR = [
  { emoji: '🔔', play: s => s.bell(), color: '#ffd23f' },
  { emoji: '🥁', play: s => s.drum(), color: '#ff4d6d' },
  { emoji: '🛷', play: s => s.sleigh(), color: '#4dd2ff' },
];

export default {
  title: 'Jingle Band',
  icon: '🥁',
  stars: [15, 40, 65],
  goal: { n: 15, icon: '🎵' },
  background: 'radial-gradient(ellipse at 50% 100%, #6d2a6e, #2a1240 70%)',
  setup(api) {
    sc.spotlights(api.stage);
    sc.garland(api.stage);
    const pads = INSTR.map((ins, i) => {
      const s = api.sprite({
        html: `<div style="width:100%;height:100%;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.12);transition:box-shadow .1s, background .1s"><img src="${artURL(artFor(ins.emoji))}" alt="" draggable="false" style="width:72%;height:72%;display:block"></div>`,
        size: 130, z: 3, tap: () => hit(i),
      });
      s.data = { ins, i };
      return s;
    });
    // the family is the band: a relative's face plays each instrument
    for (const p of pads) api.family?.wear(p, undefined, { size: 44, dx: 46, dy: 46 });

    function layout() {
      const portrait = api.H > api.W * 1.1;
      const size = portrait ? Math.min(api.H / 4.2, api.W * 0.5) : Math.min(api.W / 4, api.H * 0.45);
      pads.forEach((p, i) => {
        p.size = size; p.r = size / 2;
        p.el.style.width = p.el.style.height = size + 'px';
        p.el.style.fontSize = size * 0.55 + 'px';
        if (portrait) { p.x = api.W / 2 + (i === 1 ? 0 : (i === 0 ? -1 : 1) * api.W * 0.2); p.y = api.H * (0.2 + i * 0.3); }
        else { p.x = api.W / 2 + (i - 1) * size * 1.3; p.y = api.H * 0.52; }
      });
    }
    layout();
    addEventListener('resize', layout);
    api.onEnd(() => removeEventListener('resize', layout));

    const tune = carolNotes('jingle');
    let noteIdx = 0;
    let lit = -1;
    let scored = false;
    let nextBeat = 1.0;
    let beatLen = 0.75;

    let duet = null; // a relative's turn: the next lit beat is a duet with them
    function light(i) {
      lit = i;
      scored = false;
      if (duet) {
        api.family.wear(pads[i], duet, { size: 44, dx: 46, dy: 46 });
        pads[i].data.duet = true;
        pads[i].el.firstChild.style.outline = '6px solid #ffd84d';
        duet = null;
      }
      for (const p of pads) if (p.data.duet && p !== pads[i]) { p.data.duet = false; p.el.firstChild.style.outline = 'none'; }
      pads.forEach((p, j) => {
        const d = p.el.firstChild;
        d.style.background = j === i ? p.data.ins.color : 'rgba(255,255,255,.12)';
        d.style.boxShadow = j === i ? `0 0 40px 14px ${p.data.ins.color}` : 'none';
      });
      if (pads[i]) api.hint(pads[i]);
    }

    function hit(i) {
      const p = pads[i];
      p.data.ins.play(api.sfx);
      p.scale = 0.85;
      if (i === lit && !scored) {
        scored = true;
        // every good tap plays the next note of Jingle Bells: you are the band
        playBell(tune[noteIdx++ % tune.length]);
        if (p.data.duet) {
          // a duet with a relative: two notes and a bonus
          p.data.duet = false;
          p.el.firstChild.style.outline = 'none';
          api.after(beatLen * 400, () => playBell(tune[noteIdx++ % tune.length]));
          api.addPoints(3, p.x, p.y - p.r, '#ffd84d');
        } else api.addPoints(1, p.x, p.y - p.r);
        api.goalStep();
        api.sparkle(p.x, p.y, 10);
      } else api.ripple(p.x, p.y);
    }

    // little hands are not precise: a tap anywhere on the stage plays the nearest instrument
    api.onMiss((x, y) => {
      let best = 0;
      pads.forEach((p, j) => { if (Math.hypot(p.x - x, p.y - y) < Math.hypot(pads[best].x - x, pads[best].y - y)) best = j; });
      hit(best);
    });

    api.family?.onTurn(m => { duet = m; });
    api.family?.onCheer(m => { duet = m; });
    // a relative playing along: the pad they hit glows in their colour
    api.family?.onTap((m, x, y) => {
      let best = pads[0];
      for (const p of pads) if (Math.hypot(p.x - x, p.y - y) < Math.hypot(best.x - x, best.y - y)) best = p;
      api.sparkle(best.x, best.y, 8, [m.color, '#fff']);
      best.scale = Math.max(best.scale, 1.08);
    });

    // show which pad lights first while waiting for the countdown
    light(1);
    let firstHint = true;

    api.loop(dt => {
      for (const p of pads) p.scale += (1 - p.scale) * Math.min(1, dt * 10);
      if (api.time >= nextBeat) {
        beatLen = 60 / (80 + api.progress * 45);
        nextBeat += beatLen;
        api.sfx.tick();
        let n = pick([0, 1, 2]);
        if (n === lit && Math.random() < 0.6) n = (n + 1) % 3;
        if (!firstHint) api.hideHint();
        firstHint = false;
        light(n);
        if (api.time > 3) api.hideHint();
      }
      // gentle pulse on the lit pad, in time with the beat
      if (lit >= 0) {
        const phase = 1 - (nextBeat - api.time) / beatLen;
        pads[lit].scale = Math.max(pads[lit].scale, 1.12 - phase * 0.12);
      }
    });
  },
};
