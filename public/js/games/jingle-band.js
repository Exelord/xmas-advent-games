// Day 8: Jingle Band. A rhythm game: the family band plays Jingle Bells on a
// little stage. A golden ring shrinks onto the instrument that plays next and
// it lights up ON the beat (the tick keeps time). Tap it right on the beat and
// you play the next note of Jingle Bells; any tap on the lit instrument still
// plays the tune and counts for the goal, but only taps on the beat build the
// combo. Little hands: a tap anywhere plays the nearest instrument.
// Rising challenge (after the present): the tempo climbs (84 -> 132 bpm),
// the on-beat window tightens, a trumpet and then a glass bauble join the
// band, and off-beat "and" notes (syncopation) and double beats appear.
// Letting a lit note pass, or tapping the wrong instrument, ends the combo.
import { pick } from '../fx.js';
import * as sc from '../scenes.js';
import { carolNotes, playBell } from '../audio.js';
import { artURL } from '../art.js';
import { challenge } from '../challenge.js';

const INSTR = [
  { art: 'bell', play: s => s.bell(), color: '#ffd23f' },
  { art: 'drum', play: s => s.drum(), color: '#ff4d6d' },
  { art: 'sleigh', play: s => s.sleigh(), color: '#4dd2ff' },
  { art: 'trumpet', play: s => s.note(7), color: '#7bed9f' },
  { art: 'ornament', play: s => s.chime(), color: '#d9a0ff' },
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
    const ch = challenge(api, { per: 8, onLevel: lv => {
      if (lv === 2) addPad();
      if (lv === 4) addPad();
    } });

    const pads = [];
    function addPad() {
      const i = pads.length;
      const ins = INSTR[i];
      const s = api.sprite({
        html: `<div style="width:100%;height:100%;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.12);transition:background .1s"><img src="${artURL(ins.art)}" alt="" draggable="false" style="width:72%;height:72%;display:block"></div><div class="jb-ring" style="position:absolute;inset:-4%;border-radius:50%;border:6px solid #ffd84d;opacity:0;pointer-events:none"></div>`,
        size: 130, z: 3, tap: () => hit(i),
      });
      s.el.style.overflow = 'visible';
      s.data = { ins, i, lit: false };
      s.data.disc = s.el.firstChild;
      s.data.ring = s.el.querySelector('.jb-ring');
      pads.push(s);
      // the family is the band: a relative's face plays each instrument
      api.family?.wear(s, undefined, { size: 44, dx: 46, dy: 46 });
      if (i >= 3) { s.scale = 0; api.sfx.bonus(); }
      layout();
      return s;
    }

    function layout() {
      const n = pads.length;
      const portrait = api.H > api.W * 1.1;
      if (portrait) {
        const rows = n === 3 ? [[-1], [0], [1]] : n === 4 ? [[-1, 1], [-1, 1]] : [[-1, 1], [0], [-1, 1]];
        const size = Math.min(api.H / (rows.length + 1.3), api.W * (n === 3 ? 0.5 : 0.42));
        let k = 0;
        rows.forEach((row, r) => row.forEach(col => {
          const p = pads[k++];
          if (!p) return;
          setSize(p, size);
          const zig = n === 3 ? api.W * 0.2 : api.W * 0.24;
          p.x = api.W / 2 + col * zig;
          p.y = api.H * (0.2 + r * (0.6 / Math.max(1, rows.length - 1)));
        }));
      } else {
        const size = Math.min(api.W / (n + 1), api.H * 0.45);
        pads.forEach((p, i) => { setSize(p, size); p.x = api.W / 2 + (i - (n - 1) / 2) * size * 1.25; p.y = api.H * 0.52; });
      }
    }
    function setSize(p, size) {
      p.size = size; p.r = size / 2;
      p.el.style.width = p.el.style.height = size + 'px';
    }
    for (let i = 0; i < 3; i++) addPad();
    addEventListener('resize', layout);
    api.onEnd(() => removeEventListener('resize', layout));

    const tune = carolNotes('jingle');
    let noteIdx = 0;
    const bpm = () => ch.pick([84, 96, 108, 120, 132]);
    const beatLen = () => 60 / bpm();
    const win = () => ch.pick([0.22, 0.17, 0.13, 0.1, 0.085]); // seconds either side of the beat

    // notes: { pad, t (the beat moment), scored, duet }
    const notes = [];
    let duet = null; // a relative's turn: the next note is a duet with them
    let lastPad = 1;
    function addNote(t, avoid = -1) {
      let n = pick(pads.map((_, j) => j));
      if ((n === lastPad && Math.random() < 0.6) || n === avoid) n = (n + 1 + Math.floor(Math.random() * (pads.length - 1))) % pads.length;
      if (n === avoid) n = (n + 1) % pads.length;
      lastPad = n;
      const note = { pad: n, t, scored: false, duet: null };
      if (duet) {
        note.duet = duet;
        api.family.wear(pads[n], duet, { size: 44, dx: 46, dy: 46 });
        duet = null;
      }
      notes.push(note);
      return note;
    }

    let nextBeat = 1.6;
    let beatNo = 0;
    function scheduleBeat() {
      const len = beatLen();
      const main = addNote(nextBeat);
      // higher levels: an off-beat "and" note, or a quick double on the same beat pair
      if (api.goalDone && ch.level >= 3) {
        const r = Math.random();
        if (r < ch.pick([0, 0, 0.3, 0.4, 0.5])) addNote(nextBeat + len / 2, main.pad);
      }
      beatNo++;
      nextBeat += len;
    }

    function findNote(i) {
      const now = api.time, len = beatLen();
      let best = null, bd = Infinity;
      for (const n of notes) {
        if (n.scored || n.pad !== i) continue;
        const d = now - n.t;
        if (d < -len * 0.55 || d > len * 0.95) continue;
        if (Math.abs(d) < bd) { bd = Math.abs(d); best = n; }
      }
      return best;
    }

    function hit(i) {
      const p = pads[i];
      p.data.ins.play(api.sfx);
      p.scale = 0.85;
      const n = findNote(i);
      if (!n) { api.ripple(p.x, p.y); if (api.goalDone) ch.miss(); return; }
      n.scored = true;
      // every good tap plays the next note of Jingle Bells: you are the band
      playBell(tune[noteIdx++ % tune.length]);
      const onBeat = Math.abs(api.time - n.t) <= win();
      if (n.duet) {
        // a duet with a relative: two notes and a bonus
        api.after(beatLen() * 400, () => playBell(tune[noteIdx++ % tune.length]));
        ch.hit(3, p.x, p.y - p.r, '#ffd84d');
      } else if (onBeat) {
        ch.hit(1, p.x, p.y - p.r);
        api.float(p.x + p.r * 0.6, p.y - p.r * 0.8, '🎵');
      } else {
        // the right instrument but off the beat: it still counts, the combo starts again
        ch.miss();
        api.addPoints(1, p.x, p.y - p.r);
      }
      api.goalStep();
      api.sparkle(p.x, p.y, onBeat ? 12 : 6, [p.data.ins.color, '#fff']);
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

    // the first note waits on the drum under the hint hand
    api.hint(pads[1]);
    let hinted = true;
    let tickAt = nextBeat;

    // the skilled bot taps the next note right on the beat
    api.bot = () => {
      const now = api.time;
      const n = notes.filter(q => !q.scored && q.t - now < 0.03 && now - q.t < 0.2).sort((a, b) => a.t - b.t)[0];
      return n ? { x: pads[n.pad].x, y: pads[n.pad].y, wait: 10 } : null;
    };

    api.loop(dt => {
      const now = api.time;
      const len = beatLen();
      // schedule one beat ahead, so the ring can shrink onto it
      while (now >= nextBeat - len) scheduleBeat();
      if (now >= tickAt) { api.sfx.tick(); tickAt += len; if (tickAt < now) tickAt = now + len; }
      if (hinted && now > 4) { api.hideHint(); hinted = false; }

      // notes that slipped by unplayed
      for (let k = notes.length - 1; k >= 0; k--) {
        const n = notes[k];
        if (n.scored && now > n.t + 0.4) { notes.splice(k, 1); continue; }
        if (!n.scored && now > n.t + len * 0.95) {
          notes.splice(k, 1);
          if (api.goalDone) ch.miss();
        }
      }

      for (const p of pads) {
        p.scale += (1 - p.scale) * Math.min(1, dt * 10);
        const i = p.data.i;
        let lit = null, ring = null;
        for (const n of notes) {
          if (n.pad !== i || n.scored) continue;
          if (now >= n.t - 0.06) { if (!lit || n.t > lit.t) lit = n; } else if (!ring || n.t < ring.t) ring = n;
        }
        const on = !!lit;
        if (on !== p.data.lit) {
          p.data.lit = on;
          p.data.disc.style.background = on ? p.data.ins.color : 'rgba(255,255,255,.12)';
          p.data.disc.style.boxShadow = on ? `0 0 40px 14px ${p.data.ins.color}` : 'none';
          p.data.disc.style.outline = on && lit.duet ? '6px solid #ffd84d' : 'none';
          if (on) p.scale = Math.max(p.scale, 1.14);
        }
        // the ring shrinks onto the pad as its beat comes near
        if (ring) {
          const k = Math.max(0, Math.min(1, (ring.t - now) / len));
          p.data.ring.style.opacity = String(0.95 - k * 0.6);
          p.data.ring.style.transform = `scale(${1 + k * 0.9})`;
        } else if (p.data.ring.style.opacity !== '0') p.data.ring.style.opacity = '0';
      }
    });
  },
};
