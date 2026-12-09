// Our journey: a little animated film at the end of the trail (tap the big
// tree once door 24 is open). It plays by itself like a cartoon: letterbox
// bars, subtitles, the camera drifting, and Pip, Moss and Spark acting out
// every scene and joking about the family's photos. Swiping left or right
// skips between scenes; a tap pauses.
//
// The story ("Spark's album of little lights", written with Fable): a star
// can't glow alone, she glows from the smiles she collects. All December Pip
// saved the family's photos as little lights and Moss carried them in his
// sack (he thought they were cookies). Tonight they empty the sack:
//   act 1  snowy forest     the sack opens, the family
//   act 2  northern lights  each day's crowned photo and everyone else's
//   act 3  by the fire      more photos, then the mountain of every present
//                           with the family's numbers, the champions
//   act 4  midnight         all the photos become stars, Spark climbs the tree
// Each act has its own scenery and carol. The lines are in journey-lines.js.
//
// Battery: only transform and opacity animate (and a short iris wipe between
// acts); hidden acts' loops are paused; the film's clock is one 100 ms timer.
//
//   playJourney(data)
//     data.members  [{ m, presents, points, me, won: [24 x bool] }]
//     data.days     [{ day, date, photos: [{ p, m, love, win }] }]
//     data.print(p, { thumb, cap, cls })   an Instax print with the photo
//     data.onMemories, data.onCollage      the all-photos show and the collage

import { h, celebrate, shuffle } from './fx.js';
import { sfx, unlock, startMusic, level } from './audio.js';
import { t, lang } from './i18n.js';
import { icon, bigTree, village } from './decor.js';
import { artURL } from './art.js';
import { avatar, displayName } from './character.js';
import { LINES } from './journey-lines.js';

const ACTS = {
  forest: { music: 'deck' },
  aurora: { music: 'silent' },
  fire: { music: 'jollyold' },
  midnight: { music: 'holynight' },
};
const CAST = ['pip', 'moss', 'spark'];
const REVEALS = ['zoom', 'ticket', 'gift', 'frost', 'face'];
const GIFT_ART = ['gift', 'giftBlue', 'giftGreen', 'giftPurple', 'gift', 'giftBlue', 'prizeGold'];

const nameOf = m => (m ? displayName(m) : '');
const names = ms => ms.map(nameOf).join(' & ');
const fill = (s, v = {}) => s.replace(/\{(\w+)\}/g, (_, k) => (v[k] ?? ''));
/** a beat: who says what, and how they act it */
const beat = ([who, act, line], v) => ({ who, act, text: fill(line, v) });
/** how long a beat stays: long enough to read it out loud to a small child */
const beatMs = b => Math.max(2400, Math.min(5200, 1500 + b.text.length * 62));

// ---------------------------------------------------------------- the script

/** The film's scenes, in order, from the family's data. */
function script(data) {
  const L = LINES[lang()] || LINES.en;
  const S = [];
  const members = data.members.filter(x => x.m);
  const days = data.days.filter(d => d.photos.length);
  const third = Math.ceil(days.length / 3);
  const part = k => days.slice(k * third, (k + 1) * third);
  let w = 0, o = 0, sp = 0, gag = 0, spark = 0, rv = 0;
  const mossGag = () => beat(L.mossGag[gag++ % L.mossGag.length]);
  const sparkGag = () => (spark < L.sparkGag.length ? beat(L.sparkGag[spark++]) : null);

  const dayScenes = (d, k) => {
    const wins = d.photos.filter(x => x.win);
    const rest = d.photos.filter(x => !x.win);
    if (wins.length) {
      const v = L.win[w++ % L.win.length];
      const name = names(wins.map(x => x.m));
      S.push({ type: 'win', day: d, wins, reveal: REVEALS[rv++ % REVEALS.length],
        beats: [beat(v[0]), beat(v[1], { name }), beat(v[2], { name })] });
    }
    if (rest.length) {
      const v = L.others[o++ % L.others.length];
      const beats = [beat(v[0]), beat(v[1])];
      // a running gag every few days, Spark's at the start of each act
      if (k === 0 && spark < 3) { const g = sparkGag(); if (g) beats.push(g); } else if (o % 3 === 0) beats.push(mossGag());
      S.push({ type: 'string', day: d, ps: rest, beats });
      // every other day one of them is held up close too
      if (rest.length >= 3 && o % 2 === 0) {
        const x = rest[(d.day * 7) % rest.length];
        const v2 = L.spot[sp++ % L.spot.length];
        S.push({ type: 'spot', day: d, x, beats: [beat(v2[0], { name: nameOf(x.m) }), beat(v2[1], { name: nameOf(x.m) })] });
      }
    }
  };

  S.push({ type: 'open', act: 'forest', lead: 1400, beats: L.open.map(b => beat(b)) });
  if (members.length) S.push({ type: 'family', beats: [beat(L.family[0])] });
  part(0).forEach(dayScenes);

  if (part(1).length) {
    S.push({ type: 'act', act: 'aurora', lead: 1600, beats: L.act2.map(b => beat(b)) });
    part(1).forEach(dayScenes);
  }

  S.push({ type: 'act', act: 'fire', lead: 1600, beats: L.act3.map(b => beat(b)) });
  part(2).forEach(dayScenes);
  // the mountain of every present, and the family's numbers
  const st = stats(data);
  const G = L.gifts;
  const gb = [beat(G.all, { n: st.presents })];
  const cards = [{ icon: 'gift', n: st.presents }];
  if (st.points) { gb.push(beat(G.points, { n: st.points })); cards.push({ icon: 'star', n: st.points }); }
  if (st.photos) { gb.push(beat(G.photos, { n: st.photos })); cards.push({ icon: 'camera', n: st.photos }); }
  if (st.streak.n > 1) { gb.push(beat(G.streak, { n: st.streak.n, name: nameOf(st.streak.m) })); cards.push({ face: st.streak.m, n: st.streak.n }); }
  if (st.familyDays) { gb.push(beat(G.family, { n: st.familyDays })); cards.push({ icon: 'house', n: st.familyDays }); }
  if (st.hearts) { gb.push(beat(G.hearts, { n: st.hearts })); cards.push({ icon: 'heart', n: st.hearts }); }
  if (st.presents) S.push({ type: 'gifts', n: st.presents, cards, lead: 1800, beats: gb });

  const best = Math.max(0, ...members.map(x => x.presents));
  const champs = members.filter(x => x.presents === best && best > 0);
  if (champs.length) S.push({ type: 'champ', champs, beats: L.champ.map(b => beat(b, { name: names(champs.map(x => x.m)), n: best })) });
  const podium = [...members].filter(x => x.points > 0).sort((a, b) => b.points - a.points).slice(0, 3);
  if (podium.length > 1) S.push({ type: 'podium', podium, beats: L.podium.map(b => beat(b)) });
  const me = members.find(x => x.me);
  if (me?.presents) S.push({ type: 'you', x: me, beats: L.you.map(b => beat(b, { n: me.presents })) });
  const loved = days.flatMap(d => d.photos).filter(x => x.love > 0).sort((a, b) => b.love - a.love)[0];
  if (loved) S.push({ type: 'loved', x: loved, beats: [beat(L.loved[0])] });

  S.push({ type: 'act', act: 'midnight', lead: 1600, beats: L.act4.map(b => beat(b)) });
  const all = days.flatMap(d => d.photos);
  if (all.length) S.push({ type: 'galaxy', all, lead: 1200, beats: [beat(L.galaxy[0])] });
  S.push({ type: 'end', lead: 1600, beats: L.finale.map(b => beat(b)) });

  let act = 'forest';
  for (const s of S) { if (s.act) act = s.act; else s.act = act; }
  return S;
}

/** The family's numbers for the mountain of presents. */
function stats(data) {
  const ms = data.members.filter(x => x.m);
  const presents = ms.reduce((a, x) => a + x.presents, 0);
  const points = ms.reduce((a, x) => a + x.points, 0);
  const all = data.days.flatMap(d => d.photos);
  const hearts = all.reduce((a, x) => a + (x.love || 0), 0);
  // the longest run of doors won one after another, and whose
  let streak = { n: 0, m: null };
  for (const x of ms) {
    let run = 0;
    for (let d = 0; d < 24; d++) {
      run = x.won?.[d] ? run + 1 : 0;
      if (run > streak.n) streak = { n: run, m: x.m };
    }
  }
  // the days every one of us won that door's present
  let familyDays = 0;
  if (ms.length > 1) for (let d = 0; d < 24; d++) if (ms.every(x => x.won?.[d])) familyDays++;
  return { presents, points, photos: all.length, hearts, streak, familyDays };
}

// ---------------------------------------------------------------- the film

export function playJourney(data) {
  const scenes = script(data);
  let i = -1, paused = false, ended = false;

  // the scenery of the four acts, one layer each, faded in turn
  const sceneries = Object.fromEntries(Object.keys(ACTS).map(k => [k, scenery(k)]));
  const sky = h('div', { class: 'jy-sky' }, ...Object.values(sceneries));
  const cam = h('div', { class: 'jy-cam' });
  const stage = h('div', { class: 'jy-stage' }, cam);
  // the three friends act on a little stage of snow at the bottom
  const actors = Object.fromEntries(CAST.map(k => [k, h('div', { class: 'jy-actor is-' + k }, h('div', { class: 'jy-body' }, icon(k, 'jy-who')))]));
  const cast = h('div', { class: 'jy-cast' }, ...Object.values(actors));
  const sub = h('div', { class: 'jy-sub' });
  const progress = h('i', { class: 'jy-progress' });
  const pauseMark = h('div', { class: 'jy-paused', 'aria-hidden': 'true' }, h('i'), h('i'));
  const closeBtn = h('button', { class: 'jy-close', 'aria-label': t('close'), onclick: e => { e.stopPropagation(); close(); } }, h('span', { class: 'emoji' }, '✖️'));
  const prevBtn = h('button', { class: 'jy-arrow prev', 'aria-label': '‹', onclick: e => { e.stopPropagation(); go(i - 1, -1); } }, '‹');
  const nextBtn = h('button', { class: 'jy-arrow next', 'aria-label': '›', onclick: e => { e.stopPropagation(); go(i + 1, 1); } }, '›');
  const iris = h('div', { class: 'jy-iris' });
  const overlay = h('div', { class: 'jy', role: 'dialog', 'aria-label': t('jyTitle') },
    sky, stage, cast, iris, pauseMark, prevBtn, nextBtn,
    h('div', { class: 'jy-bar top' }, progress, closeBtn),
    h('div', { class: 'jy-bar bottom' }, sub));
  document.body.append(overlay);
  document.documentElement.classList.add('jy-on');
  requestAnimationFrame(() => overlay.classList.add('rolling'));

  // ---- the clock: one timer; beats and cues fire when the scene's time reaches them
  let clock = 0, cues = [], timer = 0, last = 0;
  const tick = () => {
    const now = performance.now();
    if (!paused) clock += now - last;
    last = now;
    while (cues.length && cues[0].at <= clock) cues.shift().fn();
  };
  const at = (ms, fn) => { cues.push({ at: ms, fn }); cues.sort((a, b) => a.at - b.at); };
  timer = setInterval(tick, 100);

  // ---- swipe to skip, tap to pause
  let sx = 0, sy = 0, down = false, moved = false;
  overlay.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; down = true; moved = false; sx = e.clientX; sy = e.clientY; });
  overlay.addEventListener('pointermove', e => { if (down && Math.abs(e.clientX - sx) > 12) moved = true; });
  overlay.addEventListener('pointerup', e => {
    if (!down) return;
    down = false;
    const dx = e.clientX - sx;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - sy)) { unlock(); go(i + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); return; }
    if (!moved && !ended) setPaused(!paused);
  });
  overlay.addEventListener('pointercancel', () => { down = false; });
  const keys = e => {
    if (e.key === 'ArrowRight') go(i + 1, 1); else if (e.key === 'ArrowLeft') go(i - 1, -1);
    else if (e.key === ' ') setPaused(!paused); else if (e.key === 'Escape') close();
  };
  addEventListener('keydown', keys);

  function setPaused(p) {
    paused = p;
    overlay.classList.toggle('paused', p);
  }

  let act = null, mountT = 0;
  function setAct(a, wipe) {
    if (a === act) return;
    act = a;
    const swap = () => {
      for (const [k, el] of Object.entries(sceneries)) el.classList.toggle('on', k === a);
      overlay.dataset.act = a;
    };
    // between acts the picture closes to a circle and opens on the new scenery, like an old cartoon
    if (wipe) { iris.classList.remove('wipe'); void iris.offsetWidth; iris.classList.add('wipe'); setTimeout(swap, 450); } else swap();
    if (level() >= 2) startMusic(ACTS[a].music);
  }

  /** a friend says their line and acts it out */
  function speak(b) {
    for (const [k, el] of Object.entries(actors)) {
      el.classList.toggle('talking', k === b.who);
      if (k !== b.who) continue;
      const body = el.firstChild;
      body.className = 'jy-body';
      void body.offsetWidth;
      body.classList.add('a-' + b.act);
    }
    sub.replaceChildren(h('span', { class: 'jy-sub-who' }, icon(b.who)), h('span', { class: 'jy-sub-line' }, b.text));
    sub.classList.remove('in'); void sub.offsetWidth; sub.classList.add('in');
  }

  function go(k, dir = 1) {
    if (k < 0 || k >= scenes.length) return;
    unlock();
    const s = scenes[k];
    const wipe = i >= 0 && s.act !== act;
    i = k;
    ended = false;
    setPaused(false);
    overlay.classList.remove('the-end');
    actors.moss.querySelector('.jy-cookie')?.remove();
    cues = []; clock = 0; last = performance.now();
    setAct(s.act, wipe);
    // the new scene slides in (after the iris has closed, on an act change)
    const olds = [...cam.children];
    const el = h('div', { class: `jy-scene-in jy-s-${s.type}` });
    clearTimeout(mountT);
    if (wipe) {
      // the scene changes behind the closed iris
      mountT = setTimeout(() => { olds.forEach(o => o.remove()); cam.append(el); }, 450);
    } else {
      for (const o of olds) {
        o.classList.add('leaving');
        o.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-dir * 30}%)` }], { duration: 400, easing: 'ease-in', fill: 'forwards' }).onfinish = () => o.remove();
      }
      cam.append(el);
      if (olds.length) el.animate([{ opacity: 0, transform: `translateX(${dir * 30}%)` }, { opacity: 1, transform: 'none' }], { duration: 500, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
    // where the friends stand in this scene
    const pos = CAST_AT[s.type] || CAST_AT.default;
    CAST.forEach(c => {
      actors[c].classList.toggle('off', pos[c] == null);
      if (pos[c] != null) actors[c].style.setProperty('--x', pos[c] + '%');
      actors[c].classList.remove('talking');
    });
    sub.classList.remove('in');
    // the scene's beats, one after another
    const cue = (BUILD[s.type] || (() => ({})))(s, el) || {};
    let tAt = s.lead ?? 900;
    s.beats.forEach((b, n) => {
      at(tAt, () => { speak(b); cue[n]?.(); });
      tAt += beatMs(b);
    });
    const dur = tAt + 600;
    cue.dur?.(dur);
    progress.style.transform = `scaleX(${(i + 1) / scenes.length})`;
    prevBtn.classList.toggle('off', i === 0);
    nextBtn.classList.toggle('off', i === scenes.length - 1);
    if (i < scenes.length - 1) at(dur, () => go(i + 1, 1));
    else at(dur, theEnd);
  }

  function theEnd() {
    ended = true;
    overlay.classList.add('the-end');
    for (const el of Object.values(actors)) el.classList.remove('talking');
  }

  // ---- the scenes

  const face = (m, size, cls = '') => h('div', { class: 'jy-face ' + cls }, avatar(m, size));
  const printOf = (x, opts = {}) => data.print(x.p, { cap: [x.m ? avatar(x.m, opts.thumb ? 18 : 30) : null, x.m ? h('span', { class: 'ix-name' }, nameOf(x.m)) : null], ...opts });
  const dateChip = d => h('div', { class: 'jy-date' }, h('b', {}, String(d.day)), d.date);
  const jumpAll = () => CAST.forEach(c => { const b = actors[c].firstChild; b.className = 'jy-body'; void b.offsetWidth; b.classList.add('a-jump'); });

  const BUILD = {
    open(s, el) {
      // the 24 doors on the winding road light up one by one; the friends walk in
      const road = h('div', { class: 'jy-road' });
      const pt = d => { const r = Math.floor((d - 1) / 6), c = (d - 1) % 6; return [10 + (r % 2 ? 5 - c : c) * 16, 12 + r * 25.3]; };
      const pts = Array.from({ length: 24 }, (_, k) => pt(k + 1));
      road.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M${pts.map(([x, y], k) => {
        if (k && k % 6 === 0) { const [px, py] = pts[k - 1]; const side = px > 50 ? 1 : -1; return `C${px + side * 9} ${py} ${x + side * 9} ${y} ${x} ${y}`; }
        return (k ? 'L' : '') + x + ' ' + y;
      }).join(' ')}" fill="none" stroke="rgba(235,243,255,.32)" vector-effect="non-scaling-stroke" style="stroke-width:14px;stroke-linecap:round"/></svg>`;
      pts.forEach(([x, y], k) => {
        const door = h('span', { class: 'jy-door' + (k === 23 ? ' last' : '') }, String(k + 1));
        door.style.cssText = `left:${x}%;top:${y}%;animation-delay:${600 + k * 90}ms`;
        road.append(door);
      });
      const sack = h('img', { class: 'jy-sack', src: artURL('gift'), alt: '' });
      el.append(h('h1', { class: 'jy-title' }, t('jyTitle')), road, sack);
      overlay.classList.add('walk-in');
      setTimeout(() => overlay.classList.remove('walk-in'), 2200);
      return { 1: () => sack.classList.add('open') };
    },
    family(s, el) {
      const ms = data.members.filter(x => x.m);
      const ring = h('div', { class: 'jy-ring' }, icon('spark', 'jy-ring-star'));
      ms.forEach((x, k) => {
        const a = (k / ms.length) * Math.PI * 2 - Math.PI / 2;
        const f = face(x.m, 70, x.me ? 'me' : '');
        f.style.cssText = `left:${50 + Math.cos(a) * 40}%;top:${50 + Math.sin(a) * 40}%;animation-delay:${200 + k * 140}ms`;
        f.append(h('span', { class: 'jy-name' }, nameOf(x.m)));
        ring.append(f);
      });
      el.append(ring);
    },
    act(s, el) {
      el.append(h('div', { class: 'jy-sleigh' }, h('img', { src: artURL('sleigh'), alt: '' }), icon('pip'), icon('moss'), icon('spark')));
      later(() => sfx.sleigh?.(), 500);
    },
    win(s, el) {
      el.append(dateChip(s.day));
      const box = h('div', { class: `jy-win rv-${s.reveal}` + (s.wins.length > 1 ? ' many' : '') });
      for (const x of s.wins) {
        const pr = printOf(x, { cls: 'jy-print' });
        pr.append(h('span', { class: 'jy-crown emoji' }, '👑'));
        box.append(h('div', { class: 'jy-win-one' }, pr));
      }
      const k = s.reveal;
      if (k === 'ticket') box.append(h('div', { class: 'jy-ticket' }, h('img', { src: artURL('star'), alt: '' }), h('b', {}, String(s.day.day))));
      if (k === 'gift') box.append(h('div', { class: 'jy-giftbox' }, h('img', { src: artURL('gift'), alt: '' })));
      if (k === 'frost') box.append(h('div', { class: 'jy-frost l' }), h('div', { class: 'jy-frost r' }), h('img', { class: 'jy-frost-flake', src: artURL('snowflake'), alt: '' }));
      if (k === 'face') box.append(h('div', { class: 'jy-faces' }, ...s.wins.map(x => face(x.m, 120))));
      if (k === 'zoom') box.append(h('img', { class: 'jy-zoom-star', src: artURL('star'), alt: '' }));
      box.append(h('div', { class: 'jy-rays' }));
      el.append(box);
      later(() => sfx.drum?.(), 400);
      // the second line names the winner: that's when it opens
      return { 1: () => { box.classList.add('open'); sfx.bonus?.(); celebrate('confetti', 1400); jumpAll(); } };
    },
    string(s, el) {
      // everyone else's photos hang on a string of lights; the camera glides along it
      el.append(dateChip(s.day));
      const line = h('div', { class: 'jy-string' });
      s.ps.forEach((x, k) => {
        const pr = printOf(x, { cls: 'jy-hung' });
        line.append(h('div', { class: 'jy-peg', style: { '--r': (((k * 7 + s.day.day) % 9) - 4) + 'deg', animationDelay: (200 + k * 160) + 'ms' } },
          h('img', { class: 'jy-bulb', src: artURL('bulb'), alt: '', style: { '--b': ((k * 53) % 70 - 35) + 'deg' } }), pr));
      });
      el.append(h('div', { class: 'jy-string-wrap' }, line));
      return {
        dur: d => requestAnimationFrame(() => {
          const over = line.scrollWidth - el.clientWidth + 40;
          if (over > 0) line.animate([{ transform: 'translateX(20px)' }, { transform: `translateX(${-over}px)` }], { duration: Math.max(1000, d - 1600), delay: 900, easing: 'ease-in-out', fill: 'forwards' });
        }),
      };
    },
    spot(s, el) {
      // one photo held up close, the camera pushing in
      el.append(dateChip(s.day));
      const pr = printOf(s.x, { cls: 'jy-print jy-held' });
      el.append(pr);
      return { dur: d => pr.animate([{ transform: 'scale(1) rotate(-3deg)' }, { transform: 'scale(1.08) rotate(1deg)' }], { duration: d, delay: 900, fill: 'forwards', easing: 'ease-out' }) };
    },
    gifts(s, el) {
      // every present of the family tumbles down into one big mountain; the numbers pop up above it
      const shown = Math.min(s.n, 260);
      const mtn = h('div', { class: 'jy-mountain' });
      // a triangle of rows from the bottom up: base row b wide, then b-1, ...
      const base = Math.ceil((Math.sqrt(8 * shown + 1) - 1) / 2);
      const size = Math.min(20, 100 / (base * .9));   // % of the mountain's width
      let k = 0;
      for (let r = 0; k < shown; r++) {
        const nRow = Math.min(Math.max(1, base - r), shown - k);
        for (let c = 0; c < nRow; c++) {
          const x = 50 + (c - (nRow - 1) / 2) * size * .9 + ((r * 13 + c * 7) % 5 - 2) * .3;
          const g = h('img', { class: 'jy-g', src: artURL(GIFT_ART[(k * 5 + r) % GIFT_ART.length]), alt: '' });
          // the box is 1.6 times wider than tall: a row climbs half a present
          g.style.cssText = `left:${x}%;bottom:${r * size * .8}%;width:${size}%;--r:${((k * 37) % 30) - 15}deg;animation-delay:${Math.round(150 + k * (2400 / shown))}ms`;
          mtn.append(g); k++;
        }
      }
      const board = h('div', { class: 'jy-board' });
      el.append(board, mtn);
      later(() => sfx.drum?.(), 300);
      const cue = {};
      s.cards.forEach((c, n) => {
        cue[n] = () => {
          const num = h('b', {}, '0');
          board.append(h('div', { class: 'jy-stat' + (n === 0 ? ' big' : '') },
            c.face ? face(c.face, 40) : h('img', { src: artURL(c.icon), alt: '' }), num));
          countUp(num, c.n, 1100);
          sfx.pop?.();
          if (n === 0) celebrate('confetti', 1600);
        };
      });
      return cue;
    },
    champ(s, el) {
      const card = h('div', { class: 'jy-champ' },
        h('div', { class: 'jy-champ-front' }, h('img', { src: artURL('prizeGold'), alt: '' }), h('b', {}, '?')),
        h('div', { class: 'jy-champ-back' }, ...s.champs.map(x => face(x.m, s.champs.length > 1 ? 84 : 130)),
          h('span', { class: 'jy-crown emoji' }, '👑'),
          h('div', { class: 'jy-count small' }, h('img', { src: artURL('gift'), alt: '' }), String(s.champs[0].presents))));
      el.append(h('div', { class: 'jy-rays' }), card);
      return { 1: () => { el.classList.add('open'); sfx.win?.(); celebrate('fireworks', 2200); jumpAll(); } };
    },
    podium(s, el) {
      const order = [s.podium[1], s.podium[0], s.podium[2]];
      const row = h('div', { class: 'jy-podium' });
      order.forEach(x => {
        if (!x) { row.append(h('div', { class: 'jy-step empty' })); return; }
        const place = x === s.podium[0] ? 1 : x === s.podium[1] ? 2 : 3;
        row.append(h('div', { class: `jy-step p${place}`, style: { animationDelay: (place === 1 ? 1300 : place === 2 ? 800 : 300) + 'ms' } },
          face(x.m, place === 1 ? 92 : 70), h('span', { class: 'jy-name' }, nameOf(x.m)),
          h('div', { class: 'jy-block' }, h('b', {}, String(place)), h('small', {}, String(x.points)))));
      });
      el.append(row);
    },
    you(s, el) {
      el.append(h('div', { class: 'jy-burst' }), face(s.x.m, 150, 'me jy-hero'), h('div', { class: 'jy-count small' }, h('img', { src: artURL('gift'), alt: '' }), String(s.x.presents)));
      return { 0: () => celebrate('confetti', 1200) };
    },
    loved(s, el) {
      el.append(h('div', { class: 'jy-burst' }), printOf(s.x, { cls: 'jy-print jy-loved-print' }));
      for (let k = 0; k < 7; k++) {
        const ht = h('img', { class: 'jy-heart', src: artURL('heart'), alt: '' });
        ht.style.cssText = `left:${10 + k * 13}%;animation-delay:${600 + k * 300}ms`;
        el.append(ht);
      }
    },
    galaxy(s, el) {
      const all = shuffle([...s.all]).slice(0, 36);
      const g = h('div', { class: 'jy-galaxy' });
      const spin = h('div', { class: 'jy-spin' });
      all.forEach((x, k) => {
        const a = k * 2.4, r = 11 + Math.sqrt(k / all.length) * 39;
        const pr = printOf(x, { thumb: true, cls: 'jy-star', cap: null });
        pr.style.cssText = `left:${50 + Math.cos(a) * r}%;top:${50 + Math.sin(a) * r}%;--d:${k * 40}ms`;
        spin.append(pr);
      });
      g.append(spin, icon('spark', 'jy-core'));
      el.append(g);
    },
    end(s, el) {
      const ms = data.members.filter(x => x.m);
      const tree = h('div', { class: 'jy-tree' }, bigTree(true, { bare: true }), icon('spark', 'jy-top'));
      const rowOf = k => Math.floor((Math.sqrt(8 * k + 1) - 1) / 2);
      const rows = ms.length ? rowOf(ms.length - 1) + 1 : 1;
      const size = Math.min(15, 64 / Math.max(2, rows + 1));
      ms.forEach((x, k) => {
        const row = rowOf(k), first = row * (row + 1) / 2, n = Math.min(row + 1, ms.length - first);
        const f = face(x.m, 46, 'bauble');
        f.style.cssText = `left:${50 + ((k - first) - (n - 1) / 2) * size * 1.15}%;top:${24 + (rows > 1 ? row * (50 / (rows - 1)) : 20)}%;width:${size}%;animation-delay:${400 + k * 120}ms`;
        tree.append(f);
      });
      const cookie = h('img', { class: 'jy-cookie', src: artURL('cookie'), alt: '' });
      const endRow = h('div', { class: 'jy-end' },
        h('button', { class: 'big-btn blue', onclick: e => { e.stopPropagation(); sfx.tap(); go(0, -1); } }, h('span', { class: 'emoji' }, '🔁'), h('span', { class: 'btn-word' }, t('showReplay'))),
        data.onMemories ? h('button', { class: 'big-btn', onclick: e => { e.stopPropagation(); close(); data.onMemories(); } }, h('span', { class: 'emoji' }, '🎞️'), h('span', { class: 'btn-word' }, t('memoriesPlay'))) : null,
        data.onCollage ? h('button', { class: 'big-btn', onclick: e => { e.stopPropagation(); close(); data.onCollage(); } }, h('span', { class: 'emoji' }, '🖼️'), h('span', { class: 'btn-word' }, t('collageMake'))) : null);
      el.append(tree, endRow);
      actors.moss.append(cookie);
      return {
        1: () => { tree.classList.add('lit'); sfx.win?.(); celebrate('fireworks', 5000); },
        2: () => jumpAll(),
        3: () => { cookie.classList.add('found'); sfx.munch?.(); },
      };
    },
  };

  function later(fn, ms) { at(ms, fn); }
  function countUp(el, n, ms) {
    const t0 = performance.now();
    const step = now => {
      if (!el.isConnected) return;
      const f = Math.min(1, (now - t0) / ms);
      el.textContent = String(Math.round((1 - (1 - f) ** 3) * n));
      if (f < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function close() {
    clearInterval(timer);
    clearTimeout(mountT);
    removeEventListener('keydown', keys);
    document.documentElement.classList.remove('jy-on');
    overlay.remove();
    if (level() >= 2) startMusic();
  }

  go(0);
}

// where the three friends stand in each kind of scene (% across; null = off stage)
const CAST_AT = {
  default: { pip: 17, moss: 50, spark: 83 },
  win: { pip: 16, moss: 82, spark: 50 },
  spot: { pip: 17, moss: 82, spark: 50 },
  gifts: { pip: 16, moss: 82, spark: 50 },
  end: { pip: 18, moss: 80, spark: null },
};

/** The scenery of an act: a few still layers and one or two slow loops. */
function scenery(kind) {
  const el = h('div', { class: 'jy-scene jy-scene-' + kind });
  if (kind === 'forest') {
    el.append(h('img', { class: 'jy-moon', src: artURL('moon'), alt: '' }), h('div', { class: 'jy-pines' }), h('div', { class: 'jy-snowfall' }));
  } else if (kind === 'aurora') {
    el.append(h('div', { class: 'jy-stars' }), h('div', { class: 'jy-aurora a1' }), h('div', { class: 'jy-aurora a2' }), h('div', { class: 'jy-hills' }));
  } else if (kind === 'fire') {
    const garland = h('div', { class: 'jy-garland' });
    for (let k = 0; k < 9; k++) garland.append(h('img', { src: artURL('bulb'), alt: '', style: { '--r': (k % 2 ? 14 : -12) + 'deg' } }));
    const win = h('div', { class: 'jy-window' }, h('div', { class: 'jy-snowfall' }));
    el.append(h('div', { class: 'jy-glow' }), win, garland, h('img', { class: 'jy-sock', src: artURL('sock'), alt: '' }), h('img', { class: 'jy-sock two', src: artURL('sock'), alt: '' }));
  } else {
    // the village under the moon, where the trail began
    el.append(h('div', { class: 'jy-stars dense' }), h('div', { class: 'jy-town' }, village()), h('div', { class: 'jy-snowfall slow' }));
  }
  return el;
}
