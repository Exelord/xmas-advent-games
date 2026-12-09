// Our journey: the grand finale storybook at the end of the trail (tap the big
// tree once door 24 is open). You swipe through it page by page, like a
// picture book: nothing moves on until you do. On every page Pip, Moss and
// Spark pop up, say a line in a cartoon speech bubble (the words jump in
// letter by letter) and laugh about the family's photos. Poke a friend and
// they answer back; tap a photo and it wiggles; tap a hidden winner to
// reveal it yourself. Each page looks different: six kinds of photo layouts,
// five reveals, three close-ups, five page transitions.
//
// The story ("Spark's album of little lights", written with Fable): a star
// can't glow alone, she glows from the smiles she collects. All December Pip
// saved the family's photos as little lights and Moss carried them in his
// sack (he thought they were cookies). Tonight the three of them step into a
// big storybook, one classic Christmas tale per chapter (all public domain,
// drawn in our own style), each with its own scenery, decorations and carol:
//   1 The Night Before Christmas  rooftops, the moon, a sleigh crossing it
//   2 The Snow Queen              an ice palace under the northern lights
//   3 The Nutcracker              a theatre stage, curtains and dancing toys
//   4 A Christmas Carol           a lamp-lit Victorian street, friendly ghost lights
//   5 The North Pole              Santa's workshop: every present and the champions
//   6 Silent Night                every photo becomes a star; Spark tops the tree
// The days' photos are spread over chapters 1 to 4. The lines are in
// journey-lines.js (LINES and MORE).
//
// Text animation: GSAP + SplitText (vendored in js/vendor, loaded only when
// the book opens; free under GSAP's standard license). Without them the
// words just fade in.
//
// Battery: transforms and opacity only; the hidden chapters' loops are
// paused; one 100 ms clock runs the speech; nothing runs once closed.
//
//   playJourney(data)
//     data.members  [{ m, presents, points, me, won: [24 x bool] }]
//     data.days     [{ day, date, photos: [{ p, m, love, win }] }]
//     data.print(p, { thumb, cap, cls })   an Instax print with the photo
//     data.onMemories, data.onCollage      the all-photos show and the collage

import { h, celebrate, shuffle, sparkle } from './fx.js';
import { sfx, unlock, startMusic, level } from './audio.js';
import { t, lang } from './i18n.js';
import { icon, bigTree, village } from './decor.js';
import { artURL } from './art.js';
import { avatar, displayName } from './character.js';
import { LINES, MORE } from './journey-lines.js';

const ACTS = {
  eve: { music: 'housetop', art: 'sleigh' },
  ice: { music: 'greensleeves', art: 'snowflake' },
  nut: { music: 'dingdong', art: 'drum' },
  carol: { music: 'godrest', art: 'lantern' },
  north: { music: 'jollyold', art: 'gift' },
  midnight: { music: 'holynight', art: 'star' },
};
const STORY = ['eve', 'ice', 'nut', 'carol'];
const CAST = ['pip', 'moss', 'spark'];
const REVEALS = ['zoom', 'ticket', 'gift', 'frost', 'face'];
const LAYOUTS = ['string', 'fan', 'pile', 'globe', 'comic', 'gallery'];
const SPOTS = ['held', 'tv', 'spotlight'];
const TRANS = ['slide', 'zoom', 'flip', 'swirl', 'drop'];
const BANGS = ['WOW!', 'BAM!', 'ZING!', 'POP!', 'YAY!', 'BOOM!'];
const GIFT_ART = ['gift', 'giftBlue', 'giftGreen', 'giftPurple', 'gift', 'giftBlue', 'prizeGold'];
const PER_PAGE = 8;

const nameOf = m => (m ? displayName(m) : '');
const names = ms => ms.map(nameOf).join(' & ');
const fill = (s, v = {}) => s.replace(/\{(\w+)\}/g, (_, k) => (v[k] ?? ''));
/** a beat: who says what, and how they act it */
const beat = ([who, act, line], v) => ({ who, act, text: fill(line, v) });
/** how long a beat stays before the next one: long enough to read it out loud to a small child */
const beatMs = b => Math.max(2300, Math.min(5000, 1400 + b.text.length * 60));
const words = () => ({ ...(LINES.en), ...(MORE.en), ...(LINES[lang()] || {}), ...(MORE[lang()] || {}) });

// ---------------------------------------------------------------- GSAP (text animation)

let gsapP = null;
const addScript = src => new Promise((ok, no) => {
  const s = document.createElement('script');
  s.src = src; s.async = true; s.onload = ok; s.onerror = no;
  document.head.append(s);
});
/** GSAP and SplitText, loaded once when the book first opens (null if they can't load). */
export function loadGsap() {
  if (window.gsap && window.SplitText) return Promise.resolve(window.gsap);
  gsapP ||= addScript(new URL('./vendor/gsap.min.js', import.meta.url).href)
    .then(() => addScript(new URL('./vendor/SplitText.min.js', import.meta.url).href))
    .then(() => { window.gsap.registerPlugin(window.SplitText); return window.gsap; })
    .catch(() => { gsapP = null; return null; });
  return gsapP;
}
/** Make the letters of `el` jump in, in one of a few styles. */
export function letters(el, style = 'pop', delay = 0) {
  const G = window.gsap, ST = window.SplitText;
  if (!G || !ST || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: delay * 1000, fill: 'backwards' });
    return;
  }
  const sp = new ST(el, { type: 'words,chars', wordsClass: 'jy-w', charsClass: 'jy-ch' });
  const c = sp.chars;
  if (style === 'pop') G.from(c, { duration: .45, delay, opacity: 0, scale: 0, y: 12, rotation: () => G.utils.random(-25, 25), ease: 'back.out(3)', stagger: .018 });
  else if (style === 'flip') G.from(c, { duration: .8, delay, opacity: 0, rotationX: -100, y: 30, transformOrigin: '50% 100% -20', ease: 'back.out(2)', stagger: .035 });
  else if (style === 'fly') G.from(c, { duration: 1.1, delay, opacity: 0, x: () => G.utils.random(-260, 260), y: () => G.utils.random(-300, 300), rotation: () => G.utils.random(-180, 180), scale: 3, ease: 'expo.out', stagger: .03 });
  else if (style === 'wave') {
    G.from(c, { duration: .7, delay, opacity: 0, y: -80, scale: .3, ease: 'bounce.out', stagger: .05 });
    G.to(c, { y: -10, duration: .5, delay: delay + 1.4, ease: 'sine.inOut', stagger: { each: .06, repeat: 5, yoyo: true } });
  } else if (style === 'slam') G.from(c, { duration: .5, delay, opacity: 0, scale: 4, ease: 'power4.in', stagger: .04 });
}

// ---------------------------------------------------------------- the script

/** The book's pages, in order, from the family's data. */
function script(data) {
  const L = words();
  const S = [];
  const members = data.members.filter(x => x.m);
  const days = data.days.filter(d => d.photos.length);
  const q = Math.ceil(days.length / STORY.length) || 1;
  const part = k => days.slice(k * q, (k + 1) * q);
  let w = 0, o = 0, sp = 0, gag = 0, spark = 0, rv = 0, lay = 0, cap = 0;
  const mossGag = () => beat(L.mossGag[gag++ % L.mossGag.length]);
  const sparkGag = () => (spark < L.sparkGag.length ? beat(L.sparkGag[spark++]) : null);
  const capOf = () => L.caps[(cap++ * 5) % L.caps.length];

  const dayScenes = (d, k) => {
    const wins = d.photos.filter(x => x.win).map(x => ({ ...x, cap: capOf() }));
    const rest = d.photos.filter(x => !x.win).map(x => ({ ...x, cap: capOf() }));
    if (wins.length) {
      const v = L.win[w++ % L.win.length];
      const name = names(wins.map(x => x.m));
      S.push({ type: 'win', day: d, wins, reveal: REVEALS[rv++ % REVEALS.length],
        beats: [beat(v[0]), beat(v[1], { name }), beat(v[2], { name })] });
    }
    if (rest.length) {
      // at most two pages of everyone else's photos a day
      const pages = rest.length > PER_PAGE ? [rest.slice(0, PER_PAGE), rest.slice(PER_PAGE)] : [rest];
      pages.forEach((ps, n) => {
        const v = L.others[o++ % L.others.length];
        const beats = [beat(v[0]), beat(v[1])];
        if (k === 0 && n === 0 && spark < 3) { const g = sparkGag(); if (g) beats.push(g); } else if (o % 3 === 0) beats.push(mossGag());
        // a big second page always lands as a pile on the table
        const layout = ps.length > PER_PAGE ? 'pile' : LAYOUTS[lay++ % LAYOUTS.length];
        S.push({ type: 'others', layout, day: d, ps, beats });
      });
      // every other day one of them is held up close too
      if (rest.length >= 3 && o % 2 === 0) {
        const x = rest[(d.day * 7) % rest.length];
        const v2 = L.spot[sp % L.spot.length];
        S.push({ type: 'spot', look: SPOTS[sp++ % SPOTS.length], day: d, x, beats: [beat(v2[0], { name: nameOf(x.m) }), beat(v2[1], { name: nameOf(x.m) })] });
      }
    }
  };

  let ch = 0;
  const chapter = a => S.push({ type: 'chapter', act: a, n: ++ch, title: L.ch[a], label: fill(L.chapter, { n: ch }), lead: 1500, beats: L.chLines[a].map(b => beat(b)) });

  S.push({ type: 'open', act: 'eve', lead: 1600, beats: L.open.map(b => beat(b)) });
  if (members.length) S.push({ type: 'family', beats: [beat(L.family[0])] });
  STORY.forEach((a, k) => {
    const ds = part(k);
    if (!ds.length && k > 0) return;
    chapter(a);
    ds.forEach(dayScenes);
  });
  const loved = days.flatMap(d => d.photos).filter(x => x.love > 0).sort((a, b) => b.love - a.love)[0];
  if (loved) S.push({ type: 'loved', x: { ...loved, cap: capOf() }, beats: [beat(L.loved[0])] });

  // the North Pole: the mountain of every present, the family's numbers, the champions
  chapter('north');
  const st = stats(data);
  const G = L.gifts;
  const gb = [beat(G.all, { n: st.presents })];
  const cards = [{ icon: 'gift', n: st.presents }];
  if (st.points) { gb.push(beat(G.points, { n: st.points })); cards.push({ icon: 'star', n: st.points }); }
  if (st.photos) { gb.push(beat(G.photos, { n: st.photos })); cards.push({ icon: 'camera', n: st.photos }); }
  if (st.streak.n > 1) { gb.push(beat(G.streak, { n: st.streak.n, name: nameOf(st.streak.m) })); cards.push({ face: st.streak.m, n: st.streak.n }); }
  if (st.familyDays) { gb.push(beat(G.family, { n: st.familyDays })); cards.push({ icon: 'house', n: st.familyDays }); }
  if (st.hearts) { gb.push(beat(G.hearts, { n: st.hearts })); cards.push({ icon: 'heart', n: st.hearts }); }
  if (st.presents) S.push({ type: 'gifts', n: st.presents, cards, lead: 1600, beats: gb });

  const best = Math.max(0, ...members.map(x => x.presents));
  const champs = members.filter(x => x.presents === best && best > 0);
  if (champs.length) S.push({ type: 'champ', champs, beats: L.champ.map(b => beat(b, { name: names(champs.map(x => x.m)), n: best })) });
  const podium = [...members].filter(x => x.points > 0).sort((a, b) => b.points - a.points).slice(0, 3);
  if (podium.length > 1) S.push({ type: 'podium', podium, beats: L.podium.map(b => beat(b)) });
  const me = members.find(x => x.me);
  if (me?.presents) S.push({ type: 'you', x: me, beats: L.you.map(b => beat(b, { n: me.presents })) });

  chapter('midnight');
  const all = days.flatMap(d => d.photos);
  if (all.length) S.push({ type: 'galaxy', all, lead: 1200, beats: [beat(L.galaxy[0])] });
  S.push({ type: 'end', lead: 1400, merry: L.merry, beats: L.finale.map(b => beat(b)) });

  let act = 'eve';
  for (const s of S) { if (s.act) act = s.act; else s.act = act; }
  cast(S);
  // each page leaves in its own way
  S.forEach((s, k) => { s.trans = TRANS[k % TRANS.length]; });
  return S;
}

/** Who speaks on each page (M: it's a story, not a narration). Most pages are
 *  quiet pictures you swipe past; now and then one friend pops in with a
 *  line, sometimes two talk to each other, and all three only at the very
 *  beginning and the very end. Every crowned photo gets its line. Each beat
 *  keeps its place (k) so the page's effects still fire on the right line. */
function cast(S) {
  let w = 0, o = 0, c = 0, solo = 0;
  const pick = (s, ks) => { s.beats = ks.map(k => s.beats[k] && { ...s.beats[k], k }).filter(Boolean); };
  for (const s of S) {
    s.beats.forEach((b, k) => { b.k = k; });
    const t = s.type;
    if (t === 'open' || t === 'end') continue;
    if (t === 'win') pick(s, [[1], [1, 2], [1], [0, 1]][w++ % 4]);
    else if (t === 'others') {
      // two quiet pages, then one friend has something to say (often Moss's joke)
      const n = o++ % 3;
      pick(s, n === 2 ? [s.beats.length > 2 ? 2 : 1] : []);
    } else if (t === 'chapter') pick(s, [c++ % 2]);
    else if (t === 'champ') pick(s, [0, 1]);
    else if (t === 'podium') pick(s, [1]);
    else pick(s, [0]);
    // a lone speaker stands on one side, then the other
    if (new Set(s.beats.map(b => b.who)).size === 1) s.side = solo++ % 2;
  }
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

// ---------------------------------------------------------------- the book

let open = null;

export async function playJourney(data) {
  if (open) return;
  open = true;
  await loadGsap();
  try { run(data); } catch (e) { open = null; throw e; }
}

function run(data) {
  const L = words();
  const G = window.gsap || null;
  const scenes = script(data);
  let i = -1, done = false;

  // each chapter's scenery: a back part (behind everything) and a fore part (in front of the friends' feet)
  const sceneries = Object.fromEntries(Object.keys(ACTS).map(k => [k, scenery(k)]));
  const sky = h('div', { class: 'jy-sky' }, ...Object.values(sceneries).map(s => s.back));
  const fore = h('div', { class: 'jy-fore' }, ...Object.values(sceneries).map(s => s.fore));
  const cam = h('div', { class: 'jy-cam' });
  const stage = h('div', { class: 'jy-stage' }, cam);
  const actors = Object.fromEntries(CAST.map(k => [k, h('div', { class: 'jy-actor is-' + k, 'data-who': k }, h('div', { class: 'jy-body' }, icon(k, 'jy-who')))]));
  const cast = h('div', { class: 'jy-cast' }, ...Object.values(actors));
  let bubbleIn = h('div', { class: 'jy-bubble-in' });
  const tail = h('i', { class: 'jy-tail' });
  const bubble = h('div', { class: 'jy-bubble' }, bubbleIn, tail);
  const progress = h('i', { class: 'jy-progress' });
  const chip = h('div', { class: 'jy-chip' });
  const closeBtn = h('button', { class: 'jy-close', 'aria-label': t('close'), onclick: e => { e.stopPropagation(); close(); } }, h('span', { class: 'emoji' }, '✖️'));
  const prevBtn = h('button', { class: 'jy-arrow prev', 'aria-label': '‹', onclick: e => { e.stopPropagation(); go(i - 1, -1); } }, '‹');
  const nextBtn = h('button', { class: 'jy-arrow next', 'aria-label': '›', onclick: e => { e.stopPropagation(); go(i + 1, 1); } }, '›');
  const hint = h('div', { class: 'jy-hint', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'));
  const page = h('div', { class: 'jy-page' });
  const overlay = h('div', { class: 'jy', role: 'dialog', 'aria-label': t('jyTitle') },
    sky, stage, cast, fore, bubble, hint, page, prevBtn, nextBtn,
    h('div', { class: 'jy-top' }, chip, progress, closeBtn));
  document.body.append(overlay);
  document.documentElement.classList.add('jy-on');

  // ---- the clock: one timer; the speech and cues fire when the page's time reaches them
  let clock = 0, cues = [], last = performance.now();
  const tick = () => {
    const now = performance.now();
    clock += now - last;
    last = now;
    while (cues.length && cues[0].at <= clock) cues.shift().fn();
  };
  const at = (ms, fn, isBeat = false) => { cues.push({ at: ms, fn, isBeat }); cues.sort((a, b) => a.at - b.at); };
  const timer = setInterval(tick, 100);
  /** jump straight to the line with place k (if it's still to come) */
  const skipTo = k => {
    const n = scenes[i].beats.findIndex(b => b.k === k);
    const left = cues.filter(c => c.isBeat);
    const target = left[left.length - (scenes[i].beats.length - n)];
    if (n < 0 || !target) return;
    clock = Math.max(clock, target.at);
    tick();
  };
  /** jump to the next line now (a tap while they're talking) */
  const skipToBeat = () => {
    const nb = cues.find(c => c.isBeat);
    if (!nb) return false;
    clock = Math.max(clock, nb.at);
    tick();
    return true;
  };

  // ---- the book follows your finger: swipe to turn the page (the layers glide at different depths)
  let sx = 0, sy = 0, down = false, dragging = false, dx = 0;
  const layers = () => [...sky.querySelectorAll('.jy-scene.on [data-k]'), ...fore.querySelectorAll('.jy-scene.on [data-k]')];
  const drag = x => {
    for (const l of layers()) l.style.transform = x ? `translateX(${x * +l.dataset.k}px)` : '';
    cam.style.transform = x ? `translateX(${x * .9}px) rotate(${x * .012}deg)` : '';
    cast.style.transform = x ? `translateX(${x * .35}px)` : '';
  };
  const settle = () => {
    overlay.classList.add('settle');
    drag(0);
    setTimeout(() => overlay.classList.remove('settle'), 420);
  };
  // at the first and last page the book resists
  const edge = x => ((i === 0 && x > 0) || (i === scenes.length - 1 && x < 0) ? x * .25 : x);
  overlay.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    down = true; dragging = false; dx = 0; sx = e.clientX; sy = e.clientY;
  });
  overlay.addEventListener('pointermove', e => {
    if (!down) return;
    dx = e.clientX - sx;
    if (!dragging && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(e.clientY - sy)) dragging = true;
    if (dragging) drag(edge(dx));
  });
  overlay.addEventListener('pointerup', e => {
    if (!down) return;
    down = false;
    if (dragging) {
      dragging = false;
      const k = i + (dx < 0 ? 1 : -1);
      if (Math.abs(dx) > 60 && k >= 0 && k < scenes.length) { unlock(); go(k, dx < 0 ? 1 : -1); } else settle();
      return;
    }
    unlock();
    tap(e);
  });
  overlay.addEventListener('pointercancel', () => { down = false; if (dragging) { dragging = false; settle(); } });
  const keys = e => {
    if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); go(i + 1, 1); } else if (e.key === 'ArrowLeft') go(i - 1, -1);
    else if (e.key === 'Escape') close();
  };
  addEventListener('keydown', keys);

  /** a tap: poke a friend, wiggle a photo, open a hidden winner, or move the story on */
  function tap(e) {
    if (e.target.closest('button')) return;
    const a = e.target.closest('.jy-actor');
    if (a) { poke(a.dataset.who, e); return; }
    const cover = e.target.closest('.jy-cover');
    if (cover && cover.revealNow) { cover.revealNow(); return; }
    const pr = e.target.closest('.jy-cam .ix');
    if (pr) { photoTap(pr, e); return; }
    const globe = e.target.closest('.jy-globe');
    if (globe) { shakeGlobe(globe); return; }
    if (!done) { skipToBeat(); return; }
    if (i < scenes.length - 1) go(i + 1, 1);
  }

  // ---- the chapters
  let act = null, mountT = 0;
  function setAct(a, turn, dir) {
    if (a === act) return;
    act = a;
    const swap = () => {
      for (const [k, s] of Object.entries(sceneries)) { s.back.classList.toggle('on', k === a); s.fore.classList.toggle('on', k === a); }
      overlay.dataset.act = a;
    };
    // between chapters a big page of the book turns over the whole screen
    if (turn) {
      page.getAnimations().forEach(x => x.cancel());
      page.style.transformOrigin = dir > 0 ? '0 50%' : '100% 50%';
      page.animate([
        { transform: `perspective(1400px) rotateY(${dir > 0 ? 100 : -100}deg)`, opacity: 1 },
        { transform: 'perspective(1400px) rotateY(0deg)', opacity: 1, offset: .45 },
        { transform: 'perspective(1400px) rotateY(0deg)', opacity: 1, offset: .55 },
        { transform: `perspective(1400px) rotateY(${dir > 0 ? -100 : 100}deg)`, opacity: 1 },
      ], { duration: 1000, easing: 'ease-in-out' });
      sfx.whoosh?.();
      setTimeout(swap, 450);
    } else swap();
    if (level() >= 2) startMusic(ACTS[a].music);
  }

  // ---- the friends
  let pos = {};
  const pokes = { pip: 0, moss: 0, spark: 0 };
  let sayT = 0;
  function act1(k, name) {
    const body = actors[k].firstChild;
    body.className = 'jy-body';
    void body.offsetWidth;
    body.classList.add('a-' + name);
  }
  /** a friend says something in a speech bubble and acts it out */
  function say(who, text, action = 'talk', ms = 2400) {
    if (pos[who] == null) who = CAST.find(c => pos[c] != null) || who;
    for (const [k, el] of Object.entries(actors)) el.classList.toggle('talking', k === who);
    act1(who, action);
    clearTimeout(sayT);
    sayT = setTimeout(() => actors[who].classList.remove('talking'), Math.max(900, ms - 700));
    // a fresh element each time: SplitText would restore an element it split before
    const fresh = h('div', { class: 'jy-bubble-in' }, text);
    bubbleIn.replaceWith(fresh);
    bubbleIn = fresh;
    bubble.dataset.who = who;
    // over the speaker's head, kept on the screen, the tail pointing at them
    const W = overlay.clientWidth;
    const ax = W * (pos[who] ?? 50) / 100;
    bubble.style.left = '0px';
    const bw = bubble.offsetWidth;
    const left = Math.max(8, Math.min(W - bw - 8, ax - bw / 2));
    bubble.style.left = left + 'px';
    tail.style.left = Math.max(18, Math.min(bw - 18, ax - left)) + 'px';
    bubble.style.transformOrigin = `${ax - left}px 100%`;
    bubble.classList.add('in');
    bubble.getAnimations().forEach(x => x.cancel());
    bubble.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.06)', opacity: 1, offset: .7 }, { transform: 'scale(1)', opacity: 1 }], { duration: 380, easing: 'ease-out' });
    letters(bubbleIn, 'pop', .08);
  }
  /** a friend laughs: a little shake and "ha ha" floating up */
  function laugh(k, delay = 0) {
    if (pos[k] == null) return;
    setTimeout(() => {
      if (!overlay.isConnected || pos[k] == null) return;
      act1(k, 'laugh');
      const a = actors[k];
      for (let n = 0; n < 2; n++) {
        const ha = h('span', { class: 'jy-ha' }, L.laugh);
        ha.style.left = (30 + n * 40) + '%';
        a.append(ha);
        ha.animate([{ transform: 'translate(-50%, 0) scale(.4) rotate(0deg)', opacity: 0 }, { transform: `translate(-50%, -30px) scale(1) rotate(${n ? 12 : -12}deg)`, opacity: 1, offset: .3 }, { transform: `translate(-50%, -80px) scale(1.1) rotate(${n ? 20 : -20}deg)`, opacity: 0 }],
          { duration: 1400, delay: n * 250, easing: 'ease-out', fill: 'both' }).onfinish = () => ha.remove();
      }
    }, delay);
  }
  function poke(k, e) {
    (sfx.giggle || sfx.pop)?.();
    const line = L.poke[k][pokes[k]++ % L.poke[k].length];
    say(k, line, 'jump', 2400);
    sparkle(overlay, e.clientX, e.clientY, 10);
    CAST.filter(c => c !== k).forEach((c, n) => laugh(c, 450 + n * 200));
  }
  function photoTap(pr, e) {
    sfx.pop?.();
    pr.getAnimations().filter(x => x.id === 'wiggle').forEach(x => x.cancel());
    const an = pr.animate([{ rotate: '0deg', scale: '1' }, { rotate: '-9deg', scale: '1.12' }, { rotate: '7deg', scale: '1.1' }, { rotate: '-4deg', scale: '1.05' }, { rotate: '0deg', scale: '1' }], { duration: 700, easing: 'ease-out' });
    an.id = 'wiggle';
    sparkle(overlay, e.clientX, e.clientY, 12);
    const tag = pr.querySelector('.jy-tag');
    if (tag && !tag.classList.contains('on') && !pr.closest('.jy-win:not(.open)')) { tag.classList.add('on'); letters(tag, 'pop'); }
    const who = CAST.filter(c => pos[c] != null);
    if (who.length) laugh(who[Math.floor(Math.random() * who.length)], 100);
  }

  // ---- turning to a page
  function go(k, dir = 1) {
    if (k < 0 || k >= scenes.length || k === i) return;
    unlock();
    const s = scenes[k];
    const turn = i >= 0 && s.act !== act;
    i = k;
    done = false;
    overlay.classList.remove('the-end', 'done');
    actors.moss.querySelector('.jy-cookie')?.remove();
    cues = []; clock = 0; last = performance.now();
    clearTimeout(sayT);
    bubble.classList.remove('in');
    drag(0);
    setAct(s.act, turn, dir);
    chip.replaceChildren(h('img', { src: artURL(ACTS[s.act].art), alt: '' }), h('span', {}, L.ch[s.act]));
    // the new page comes in (behind the turning page on a chapter change)
    const olds = [...cam.children];
    const el = h('div', { class: `jy-scene-in jy-s-${s.type}` + (s.layout ? ' jy-l-' + s.layout : '') + (s.look ? ' jy-look-' + s.look : '') });
    clearTimeout(mountT);
    if (turn) {
      mountT = setTimeout(() => { olds.forEach(o => o.remove()); cam.append(el); }, 450);
    } else {
      const [out, inn] = TRANSITIONS[s.trans](dir);
      for (const o of olds) {
        if (o.classList.contains('leaving')) { o.remove(); continue; }
        o.classList.add('leaving');
        o.animate(out, { duration: 420, easing: 'ease-in', fill: 'forwards' }).onfinish = () => o.remove();
      }
      cam.append(el);
      if (olds.length) el.animate(inn, { duration: 560, easing: 'cubic-bezier(.2,.8,.2,1)' });
      // the scenery glides by at its own depths, like the camera moved
      for (const l of layers()) l.animate([{ transform: `translateX(${dir * 140 * +l.dataset.k}px)` }, { transform: 'translateX(0)' }], { duration: 800, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
    // only the friends who speak on this page come on stage, just before their line
    const speakers = [...new Set(s.beats.map(b => b.who))];
    const next = {};
    if (speakers.length === 3) Object.assign(next, CAST_AT[s.type] || CAST_AT.default);
    else if (speakers.length === 2) { next[speakers[0]] = 17; next[speakers[1]] = 83; }
    else if (speakers.length === 1) next[speakers[0]] = s.side ? 80 : 20;
    const lead = s.beats.length ? (s.lead ?? 900) : 0;
    CAST.forEach((c, n) => {
      actors[c].classList.remove('talking');
      if (next[c] == null) { actors[c].classList.add('off'); return; }
      const stay = pos[c] != null && !actors[c].classList.contains('off');
      actors[c].style.setProperty('--x', next[c] + '%');
      if (stay) return;
      actors[c].classList.add('off');
      at(Math.max(0, lead - 650) + n * 90, () => { actors[c].classList.remove('off'); act1(c, 'hop'); }, false);
    });
    pos = next;
    // the page's lines, one after another; effects that have no line of their own follow on
    const cue = (BUILD[s.type] || (() => ({})))(s, el) || {};
    let tAt = lead;
    const used = new Set();
    s.beats.forEach(b => {
      used.add(b.k);
      at(tAt, () => { say(b.who, b.text, b.act, beatMs(b)); cue[b.k]?.(); }, true);
      tAt += beatMs(b);
    });
    let tCue = s.beats.length ? tAt - 900 : (s.lead ?? 900);
    Object.keys(cue).filter(k => /^\d+$/.test(k) && !used.has(+k)).sort((a, b) => a - b).forEach(k => {
      at(tCue, cue[k]);
      tCue += 1000;
    });
    at(Math.max(tAt - 600, tCue - 400, 600), () => finish(s));
    progress.style.transform = `scaleX(${(i + 1) / scenes.length})`;
    prevBtn.classList.toggle('off', i === 0);
    nextBtn.classList.toggle('off', i === scenes.length - 1);
  }

  /** the lines are said: the friends crack up, and the book waits for your swipe */
  function finish(s) {
    done = true;
    overlay.classList.add('done');
    const lastWho = s.beats[s.beats.length - 1]?.who;
    const here = CAST.filter(c => pos[c] != null);
    if (s.type !== 'chapter' && s.type !== 'end') {
      // the others crack up at the joke; a friend alone laughs at their own
      if (here.length > 1) here.filter(c => c !== lastWho).forEach((c, n) => laugh(c, n * 220));
      else if (here.length === 1 && (s.type === 'win' || s.type === 'others')) laugh(here[0], 300);
    }
    if (i === scenes.length - 1) { overlay.classList.add('the-end'); for (const el of Object.values(actors)) el.classList.remove('talking'); }
  }

  // ---- the pages

  const face = (m, size, cls = '') => h('div', { class: 'jy-face ' + cls }, avatar(m, size));
  /** an Instax print with its owner's face and name, and a funny caption stuck on top */
  const printOf = (x, opts = {}, tagOn = true) => {
    const pr = data.print(x.p, { cap: [x.m ? avatar(x.m, opts.thumb ? 18 : 30) : null, x.m ? h('span', { class: 'ix-name' }, nameOf(x.m)) : null], ...opts });
    if (x.cap) pr.append(h('span', { class: 'jy-tag' + (tagOn ? ' on' : '') }, x.cap));
    return pr;
  };
  const dateChip = d => h('div', { class: 'jy-date' }, h('b', {}, String(d.day)), d.date);
  const jumpAll = () => CAST.forEach((c, n) => setTimeout(() => pos[c] != null && act1(c, 'jump'), n * 90));
  const bang = (el, n) => {
    const b = h('div', { class: 'jy-bang' }, h('span', {}, BANGS[n % BANGS.length]));
    el.append(b);
    return b;
  };

  const BUILD = {
    open(s, el) {
      // the storybook's cover; it swings open on the second line onto the road of 24 doors
      const road = h('div', { class: 'jy-road' });
      const pt = d => { const r = Math.floor((d - 1) / 6), c = (d - 1) % 6; return [10 + (r % 2 ? 5 - c : c) * 16, 12 + r * 25.3]; };
      const pts = Array.from({ length: 24 }, (_, k) => pt(k + 1));
      road.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M${pts.map(([x, y], k) => {
        if (k && k % 6 === 0) { const [px, py] = pts[k - 1]; const side = px > 50 ? 1 : -1; return `C${px + side * 9} ${py} ${x + side * 9} ${y} ${x} ${y}`; }
        return (k ? 'L' : '') + x + ' ' + y;
      }).join(' ')}" fill="none" stroke="rgba(120,80,40,.3)" vector-effect="non-scaling-stroke" style="stroke-width:12px;stroke-linecap:round"/></svg>`;
      pts.forEach(([x, y], k) => {
        const door = h('span', { class: 'jy-door' + (k === 23 ? ' last' : '') }, String(k + 1));
        door.style.cssText = `left:${x}%;top:${y}%;--d:${k * 70}ms`;
        road.append(door);
      });
      const title = h('h1', { class: 'jy-title' }, t('jyTitle'));
      const cover = h('div', { class: 'jy-cover-book' },
        h('div', { class: 'jy-cover-front' }, h('img', { class: 'jy-cover-star', src: artURL('star'), alt: '' }), title, h('img', { class: 'jy-cover-gift', src: artURL('gift'), alt: '' })),
        h('div', { class: 'jy-cover-inside' }));
      const book = h('div', { class: 'jy-book' }, h('div', { class: 'jy-book-page' }, road), cover);
      el.append(book);
      letters(title, 'fly', .2);
      overlay.classList.add('walk-in');
      setTimeout(() => overlay.classList.remove('walk-in'), 2200);
      return { 1: () => { book.classList.add('open'); sfx.whoosh?.(); setTimeout(() => sfx.bell?.(), 700); } };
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
      ring.querySelectorAll('.jy-face').forEach((f, k) => f.firstChild.animate([{ transform: 'none' }, { transform: 'translateY(-10px) rotate(-6deg)' }, { transform: 'none' }], { duration: 700, delay: 1400 + k * 120, iterations: 3 }));
    },
    chapter(s, el) {
      // the storybook lies open on the chapter's first page; its title jumps up letter by letter
      const title = h('h2', { class: 'jy-ch-title' }, s.title);
      const book = h('div', { class: 'jy-open-book' },
        h('div', { class: 'jy-leaf l' }, h('img', { class: 'jy-ch-art', src: artURL(ACTS[s.act].art), alt: '' })),
        h('div', { class: 'jy-leaf r' }, h('div', { class: 'jy-ch-n' }, s.label), title),
        h('div', { class: 'jy-leaf turn' }));
      el.append(book);
      letters(title, 'flip', .9);
      later(() => sfx.bell?.(), 700);
    },
    win(s, el) {
      el.append(dateChip(s.day));
      const box = h('div', { class: `jy-win rv-${s.reveal}` + (s.wins.length > 1 ? ' many' : '') });
      for (const x of s.wins) {
        const pr = printOf(x, { cls: 'jy-print' }, false);
        pr.append(h('span', { class: 'jy-crown emoji' }, '👑'));
        box.append(h('div', { class: 'jy-win-one' }, pr));
      }
      const k = s.reveal;
      const cover = h('div', { class: 'jy-cover' });
      if (k === 'ticket') cover.append(h('div', { class: 'jy-ticket' }, h('img', { src: artURL('star'), alt: '' }), h('b', {}, String(s.day.day))));
      if (k === 'gift') cover.append(h('div', { class: 'jy-giftbox' }, h('img', { src: artURL('gift'), alt: '' })));
      if (k === 'frost') cover.append(h('div', { class: 'jy-frost l' }), h('div', { class: 'jy-frost r' }), h('img', { class: 'jy-frost-flake', src: artURL('snowflake'), alt: '' }));
      if (k === 'face') cover.append(h('div', { class: 'jy-faces' }, ...s.wins.map(x => face(x.m, 120))));
      if (k === 'zoom') cover.append(h('img', { class: 'jy-zoom-star', src: artURL('star'), alt: '' }));
      cover.append(h('i', { class: 'jy-tap' }));
      box.append(cover, h('div', { class: 'jy-rays' }));
      el.append(box);
      later(() => sfx.drum?.(), 400);
      // the second line names the winner: that's when it opens (or sooner, if you tap it)
      let opened = false;
      const reveal = () => {
        if (opened) return;
        opened = true;
        cover.revealNow = null;
        box.classList.add('open');
        sfx.bonus?.();
        celebrate('confetti', 1400);
        jumpAll();
        bang(box, s.day.day);
        setTimeout(() => box.querySelectorAll('.jy-tag').forEach(tg => { tg.classList.add('on'); letters(tg, 'pop'); }), 900);
      };
      cover.revealNow = () => {
        // a tap opens it straight away, and the line naming the winner comes with it
        reveal();
        if (s.beats.some(b => b.k === 1) && cues.some(c => c.isBeat)) skipTo(1);
      };
      return { 1: reveal };
    },
    others(s, el) {
      el.append(dateChip(s.day));
      return (OTHERS[s.layout] || OTHERS.string)(s, el);
    },
    spot(s, el) {
      el.append(dateChip(s.day));
      const pr = printOf(s.x, { cls: 'jy-print jy-held' });
      if (s.look === 'tv') {
        el.append(h('div', { class: 'jy-tv' }, h('i', { class: 'jy-ant' }), h('div', { class: 'jy-screen' }, pr, h('i', { class: 'jy-scan' })), h('div', { class: 'jy-knobs' }, h('i'), h('i'))));
      } else if (s.look === 'spotlight') {
        el.append(h('div', { class: 'jy-dark' }), h('div', { class: 'jy-cone' }), pr);
        later(() => sfx.drum?.(), 300);
      } else {
        el.append(pr);
        pr.animate([{ transform: 'scale(1) rotate(-3deg)' }, { transform: 'scale(1.08) rotate(1deg)' }], { duration: 8000, delay: 1000, fill: 'both', easing: 'ease-in-out' });
      }
    },
    gifts(s, el) {
      // every present of the family tumbles down into one big mountain; the numbers pop up above it
      const shown = Math.min(s.n, 260);
      const mtn = h('div', { class: 'jy-mountain' });
      const base = Math.ceil((Math.sqrt(8 * shown + 1) - 1) / 2);
      const size = Math.min(20, 100 / (base * .9));
      let k = 0;
      for (let r = 0; k < shown; r++) {
        const nRow = Math.min(Math.max(1, base - r), shown - k);
        for (let c = 0; c < nRow; c++) {
          const x = 50 + (c - (nRow - 1) / 2) * size * .9 + ((r * 13 + c * 7) % 5 - 2) * .3;
          const g = h('img', { class: 'jy-g', src: artURL(GIFT_ART[(k * 5 + r) % GIFT_ART.length]), alt: '' });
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
          if (n === 0) { celebrate('confetti', 1600); jumpAll(); }
        };
      });
      return cue;
    },
    champ(s, el) {
      const card = h('div', { class: 'jy-champ jy-cover' },
        h('div', { class: 'jy-champ-front' }, h('img', { src: artURL('prizeGold'), alt: '' }), h('b', {}, '?')),
        h('div', { class: 'jy-champ-back' }, ...s.champs.map(x => face(x.m, s.champs.length > 1 ? 84 : 130)),
          h('span', { class: 'jy-crown emoji' }, '👑'),
          h('div', { class: 'jy-count small' }, h('img', { src: artURL('gift'), alt: '' }), String(s.champs[0].presents))));
      el.append(h('div', { class: 'jy-rays' }), card);
      let opened = false;
      const reveal = () => {
        if (opened) return;
        opened = true; card.revealNow = null;
        el.classList.add('open'); sfx.win?.(); celebrate('fireworks', 2200); jumpAll(); bang(el, 5);
      };
      card.revealNow = () => { reveal(); if (cues.some(c => c.isBeat)) skipTo(1); };
      return { 1: reveal };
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
      later(() => { sfx.win?.(); celebrate('confetti', 1200); }, 1500);
    },
    you(s, el) {
      el.append(h('div', { class: 'jy-burst' }), face(s.x.m, 150, 'me jy-hero'), h('div', { class: 'jy-count small' }, h('img', { src: artURL('gift'), alt: '' }), String(s.x.presents)));
      return { 0: () => celebrate('confetti', 1200) };
    },
    loved(s, el) {
      // the friendly ghost light of Christmas past holds up the most hugged photo
      el.append(h('div', { class: 'jy-ghost' }), printOf(s.x, { cls: 'jy-print jy-loved-print' }));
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
      const merry = h('h1', { class: 'jy-merry' }, s.merry);
      const cookie = h('img', { class: 'jy-cookie', src: artURL('cookie'), alt: '' });
      const endRow = h('div', { class: 'jy-end' },
        h('button', { class: 'big-btn blue', onclick: e => { e.stopPropagation(); sfx.tap(); go(0, -1); } }, h('span', { class: 'emoji' }, '🔁'), h('span', { class: 'btn-word' }, t('showReplay'))),
        data.onMemories ? h('button', { class: 'big-btn', onclick: e => { e.stopPropagation(); close(); data.onMemories(); } }, h('span', { class: 'emoji' }, '🎞️'), h('span', { class: 'btn-word' }, t('memoriesPlay'))) : null,
        data.onCollage ? h('button', { class: 'big-btn', onclick: e => { e.stopPropagation(); close(); data.onCollage(); } }, h('span', { class: 'emoji' }, '🖼️'), h('span', { class: 'btn-word' }, t('collageMake'))) : null);
      el.append(merry, tree, endRow);
      actors.moss.append(cookie);
      return {
        1: () => { tree.classList.add('lit'); sfx.win?.(); celebrate('fireworks', 5000); merry.classList.add('on'); letters(merry, 'wave'); },
        2: () => { jumpAll(); setTimeout(jumpAll, 800); },
        3: () => { cookie.classList.add('found'); sfx.munch?.(); },
      };
    },
  };

  // ---- six ways to show everyone else's photos of a day
  const OTHERS = {
    string(s, el) {
      // on a string of lights; the camera glides along it and back
      const line = h('div', { class: 'jy-string' });
      s.ps.forEach((x, k) => {
        const pr = printOf(x, { cls: 'jy-hung' }, k < 6);
        line.append(h('div', { class: 'jy-peg', style: { '--r': (((k * 7 + s.day.day) % 9) - 4) + 'deg', animationDelay: (200 + k * 160) + 'ms' } },
          h('img', { class: 'jy-bulb', src: artURL('bulb'), alt: '', style: { '--b': ((k * 53) % 70 - 35) + 'deg' } }), pr));
      });
      el.append(h('div', { class: 'jy-string-wrap' }, line));
      requestAnimationFrame(() => {
        const over = line.scrollWidth - el.clientWidth + 40;
        if (over > 0) line.animate([{ transform: 'translateX(20px)' }, { transform: `translateX(${-over}px)` }], { duration: 2500 + s.ps.length * 700, delay: 1200, easing: 'ease-in-out', fill: 'both', direction: 'alternate', iterations: 2 });
      });
    },
    fan(s, el) {
      // dealt into a fan like a winning hand of cards
      const n = s.ps.length;
      const fan = h('div', { class: 'jy-fan' });
      const spread = Math.min(11, 44 / Math.max(1, n - 1));
      s.ps.forEach((x, k) => {
        const pr = printOf(x, { cls: 'jy-card' }, k === n - 1 || k % 3 === 0);
        const r = (k - (n - 1) / 2) * spread;
        const c = h('div', { class: 'jy-fan-c' + (n > 4 ? ' small' : ''), style: { zIndex: k } }, pr);
        c.style.transform = `translateX(-50%) rotate(${r}deg)`;
        fan.append(c);
        c.animate([{ transform: 'translateX(-50%) translateY(70vh) rotate(0deg)' }, { transform: `translateX(-50%) rotate(${r}deg)` }], { duration: 700, delay: 300 + k * 140, easing: 'cubic-bezier(.3,1.3,.5,1)', fill: 'backwards' });
        later(() => sfx.tap?.(), 300 + k * 140);
      });
      el.append(fan);
    },
    pile(s, el) {
      // tossed onto the table one by one, landing every which way
      const pile = h('div', { class: 'jy-pile' });
      const n = s.ps.length;
      const cols = Math.ceil(Math.sqrt(n * 1.4));
      const rows = Math.ceil(n / cols);
      s.ps.forEach((x, k) => {
        const pr = printOf(x, { cls: 'jy-tossed', thumb: n > 10 }, k < 5);
        const cx = ((k % cols) + .5) / cols * 100 + ((k * 31) % 11 - 5), cy = (Math.floor(k / cols) + .5) / rows * 100 + ((k * 17) % 9 - 4);
        const r = ((k * 47) % 40) - 20;
        const c = h('div', { class: 'jy-toss', style: { left: cx + '%', top: cy + '%', width: Math.min(34, 120 / cols) + '%' } }, pr);
        c.style.transform = `translate(-50%,-50%) rotate(${r}deg)`;
        pile.append(c);
        c.animate([{ transform: `translate(-50%,-50%) translate(${(k % 2 ? 1 : -1) * 60}vw, -40vh) rotate(${r * 6}deg) scale(1.8)` }, { transform: `translate(-50%,-50%) rotate(${r}deg) scale(1)` }], { duration: 650, delay: 250 + k * 170, easing: 'cubic-bezier(.4,1.4,.6,1)', fill: 'backwards' });
        later(() => sfx.tap?.(), 850 + k * 170);
      });
      el.append(pile);
    },
    globe(s, el) {
      // inside a snow globe; tap it to shake the snow
      const n = s.ps.length;
      const inside = h('div', { class: 'jy-globe-in' });
      s.ps.forEach((x, k) => {
        const a = (k / n) * Math.PI * 2 - Math.PI / 2, r = n > 1 ? 26 : 0;
        const pr = printOf(x, { cls: 'jy-float', thumb: true }, false);
        inside.append(h('div', { class: 'jy-orb', style: { left: 50 + Math.cos(a) * r + '%', top: 48 + Math.sin(a) * r + '%', '--d': (k * .4) + 's', width: n > 4 ? '22%' : n > 1 ? '30%' : '44%' } }, pr));
      });
      inside.append(h('div', { class: 'jy-globe-snow' }));
      const globe = h('div', { class: 'jy-globe' }, inside, h('i', { class: 'jy-glass' }), h('div', { class: 'jy-globe-base' }));
      el.append(globe);
      later(() => shakeGlobe(globe), 900);
    },
    comic(s, el) {
      // comic-book panels slam in, with a BAM! or two
      const n = s.ps.length;
      const grid = h('div', { class: 'jy-comic', style: { '--cols': n <= 2 ? n : n <= 4 ? 2 : 3 } });
      s.ps.forEach((x, k) => {
        const p = h('div', { class: 'jy-panel' }, printOf(x, { cls: 'jy-in-panel', thumb: n > 6 }, k < 4));
        grid.append(p);
        p.animate([{ transform: `scale(2.4) rotate(${k % 2 ? 12 : -12}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, delay: 250 + k * 200, easing: 'cubic-bezier(.6,0,.4,1.3)', fill: 'backwards' });
      });
      el.append(grid);
      later(() => { bang(el, s.day.day + 1).classList.add('one'); sfx.stamp?.(); }, 400 + n * 200);
      if (n > 2) later(() => { bang(el, s.day.day + 3).classList.add('two'); sfx.stamp?.(); }, 1100 + n * 200);
    },
    gallery(s, el) {
      // gilded frames in a gallery, each with its own little lamp
      const n = s.ps.length;
      const wall = h('div', { class: 'jy-gallery', style: { '--cols': n <= 3 ? n : n <= 6 ? 3 : 4 } });
      s.ps.forEach((x, k) => {
        const f = h('div', { class: 'jy-frame' }, h('i', { class: 'jy-lamp' }), printOf(x, { cls: 'jy-framed', thumb: n > 6 }, k < 4));
        wall.append(f);
        f.animate([{ transform: 'rotate(-25deg) translateY(-30px)', opacity: 0 }, { transform: 'rotate(8deg)', opacity: 1, offset: .5 }, { transform: 'rotate(-3deg)', offset: .75 }, { transform: 'none', opacity: 1 }], { duration: 1100, delay: 250 + k * 180, easing: 'ease-out', fill: 'backwards' });
      });
      el.append(wall);
    },
  };

  function shakeGlobe(globe) {
    sfx.bell?.();
    globe.getAnimations().filter(x => x.id === 'shake').forEach(x => x.cancel());
    const an = globe.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-12deg)' }, { transform: 'rotate(10deg)' }, { transform: 'rotate(-6deg)' }, { transform: 'rotate(3deg)' }, { transform: 'rotate(0deg)' }], { duration: 900, easing: 'ease-out' });
    an.id = 'shake';
    const snow = globe.querySelector('.jy-globe-snow');
    snow.classList.remove('stir'); void snow.offsetWidth; snow.classList.add('stir');
  }

  function later(fn, ms) { at(ms, fn); }
  function countUp(el, n, ms) {
    if (G) {
      const o = { v: 0 };
      G.to(o, { v: n, duration: ms / 1000, ease: 'power3.out', onUpdate: () => { el.textContent = String(Math.round(o.v)); } });
      G.from(el, { scale: 2.2, duration: .6, ease: 'back.out(3)' });
      return;
    }
    el.textContent = String(n);
  }

  function close() {
    clearInterval(timer);
    clearTimeout(mountT);
    clearTimeout(sayT);
    removeEventListener('keydown', keys);
    if (G) G.globalTimeline.getChildren(true, true, false).forEach(tw => { const tg = tw.targets?.()[0]; if (!tg || !tg.isConnected || overlay.contains(tg)) tw.kill(); });
    document.documentElement.classList.remove('jy-on');
    overlay.remove();
    open = null;
    if (level() >= 2) startMusic();
  }

  go(0);
}

// how a page leaves ([out]) and the next one comes in ([in]); dir 1 = forward
const TRANSITIONS = {
  slide: d => [[{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-d * 40}%)` }], [{ opacity: 0, transform: `translateX(${d * 40}%)` }, { opacity: 1, transform: 'none' }]],
  zoom: d => [[{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: `scale(${d > 0 ? 1.8 : .4})` }], [{ opacity: 0, transform: `scale(${d > 0 ? .4 : 1.8})` }, { opacity: 1, transform: 'scale(1)' }]],
  flip: d => [[{ opacity: 1, transform: 'perspective(900px) rotateY(0deg)' }, { opacity: 0, transform: `perspective(900px) rotateY(${-d * 80}deg)` }], [{ opacity: 0, transform: `perspective(900px) rotateY(${d * 80}deg)` }, { opacity: 1, transform: 'perspective(900px) rotateY(0deg)' }]],
  swirl: d => [[{ opacity: 1, transform: 'rotate(0deg) scale(1)' }, { opacity: 0, transform: `rotate(${-d * 30}deg) scale(.4)` }], [{ opacity: 0, transform: `rotate(${d * 30}deg) scale(.4)` }, { opacity: 1, transform: 'rotate(0deg) scale(1)' }]],
  drop: d => [[{ opacity: 1, transform: 'translateY(0) rotate(0deg)' }, { opacity: 0, transform: 'translateY(60%) rotate(6deg)' }], [{ opacity: 0, transform: `translateY(-70%) rotate(${-d * 6}deg)` }, { opacity: 1, transform: 'translateY(0) rotate(0deg)' }]],
};

// where the three friends stand on each kind of page (% across; null = off stage)
const CAST_AT = {
  default: { pip: 15, moss: 50, spark: 85 },
  win: { pip: 14, moss: 84, spark: 50 },
  spot: { pip: 14, moss: 84, spark: 50 },
  gifts: { pip: 14, moss: 84, spark: 50 },
  chapter: { pip: 16, moss: 84, spark: 50 },
  end: { pip: 16, moss: 82, spark: null },
};

/** A chapter's scenery in layers at different depths (data-k: how far they move when you drag). */
function scenery(kind) {
  const L = (k, cls, ...kids) => h('div', { class: 'jy-L ' + cls, 'data-k': k }, ...kids);
  const img = (name, cls, style) => h('img', { class: cls, src: artURL(name), alt: '', style });
  const back = h('div', { class: 'jy-scene jy-scene-' + kind });
  const fore = h('div', { class: 'jy-scene jy-fore-' + kind });
  const bobs = (names, n, cls) => Array.from({ length: n }, (_, k) => img(names[k % names.length], cls, { left: (6 + k * (88 / Math.max(1, n - 1))) + '%', '--d': ((k * .37) % 2) + 's', '--l': (40 + (k * 29) % 70) + 'px' }));

  if (kind === 'eve') {
    // The Night Before Christmas: the moon, a sleigh crossing it, rooftops and chimneys, stockings
    back.append(
      L(.04, 'jy-stars'),
      L(.08, '', img('moon', 'jy-moon'), h('div', { class: 'jy-flyer' }, img('reindeer', ''), img('sleigh', ''))),
      L(.2, 'jy-roofs', village()),
      L(.4, 'jy-hang', ...bobs(['star', 'ornament', 'bell'], 6, 'jy-bob')));
    back.append(L(.8, 'jy-props', img('candyCane', 'jy-prop', { left: '1%' }), img('sock', 'jy-prop s', { right: '2%' })));
    fore.append(L(1, 'jy-drift', h('div', { class: 'jy-snowfall' })));
  } else if (kind === 'ice') {
    // The Snow Queen: northern lights over an ice palace, crystals turning in the air
    const palace = h('div', { class: 'jy-palace' }, ...[26, 40, 58, 40, 30].map((ht, k) => h('i', { style: { height: ht + '%', width: (k === 2 ? 18 : 12) + '%' } })));
    back.append(
      L(.04, 'jy-stars'),
      L(.1, '', h('div', { class: 'jy-aurora a1' }), h('div', { class: 'jy-aurora a2' })),
      L(.22, 'jy-palace-wrap', palace),
      L(.45, 'jy-hang', ...bobs(['snowflake'], 7, 'jy-flake')));
    back.append(L(.8, 'jy-props', img('penguin', 'jy-prop', { left: '1%' }), img('snowman', 'jy-prop b', { right: '0%' })));
    fore.append(L(1, 'jy-drift ice', h('div', { class: 'jy-snowfall' })));
  } else if (kind === 'nut') {
    // The Nutcracker: a theatre stage, red curtains, footlights, toys dancing
    back.append(
      L(.05, 'jy-theatre'),
      L(.15, '', h('div', { class: 'jy-beam b1' }), h('div', { class: 'jy-beam b2' })),
      L(.3, 'jy-dance', ...['teddy', 'doll', 'horse', 'drum', 'trumpet'].map((n, k) => img(n, 'jy-toy', { left: (8 + k * 19) + '%', '--d': (k * .3) + 's' }))),
      L(.5, 'jy-curtains', h('i', { class: 'l' }), h('i', { class: 'r' }), h('i', { class: 'top' })));
    back.append(L(.8, 'jy-props', img('lollipop', 'jy-prop', { left: '1%' }), img('candy', 'jy-prop c', { right: '2%' })));
    fore.append(L(1, 'jy-boards', h('div', { class: 'jy-footlights' })));
  } else if (kind === 'carol') {
    // A Christmas Carol: a lamp-lit street in old London, fog, friendly ghost lights
    back.append(
      L(.05, 'jy-dusk'),
      L(.15, 'jy-street', ...[0, 1, 2, 3, 4].map(k => h('i', { class: 'jy-house h' + k }))),
      L(.25, 'jy-fog'),
      L(.4, 'jy-ghosts', ...[0, 1, 2, 3].map(k => h('i', { class: 'jy-wisp', style: { left: (12 + k * 24) + '%', '--d': (k * 1.3) + 's' } }))));
    back.append(L(.8, 'jy-props', h('div', { class: 'jy-lamp-post l' }, img('lantern', '')), h('div', { class: 'jy-lamp-post r' }, img('lantern', ''))));
    fore.append(L(1, 'jy-cobbles', h('div', { class: 'jy-snowfall slow' })));
  } else if (kind === 'north') {
    // The North Pole: Santa's workshop, shelves of toys, the striped pole, busy elves
    back.append(
      L(.05, 'jy-workshop'),
      L(.15, 'jy-shelves', h('i', { class: 'jy-plank p1' }), h('i', { class: 'jy-plank p2' }), ...['train', 'robot', 'rocket', 'car', 'yoyo', 'kite', 'duck', 'teddy'].map((n, k) => img(n, 'jy-shelf-toy', { left: (6 + (k % 4) * 24) + '%', top: (k < 4 ? 12 : 34) + '%', '--d': (k * .45) + 's' }))),
      L(.3, 'jy-hang', ...bobs(['bulb'], 9, 'jy-gbulb')),
      L(.5, 'jy-elves', ...['elf1', 'elf2'].map((n, k) => img(n, 'jy-elf ' + (k ? 'r' : 'l'), { '--d': (k * .8) + 's' }))));
    back.append(L(.8, 'jy-props', img('giftGreen', 'jy-prop', { left: '1%' }), img('giftPurple', 'jy-prop g', { right: '2%' })));
    fore.append(L(1, 'jy-floor'));
  } else {
    // Silent Night: the village under the stars, shooting stars
    back.append(
      L(.04, 'jy-stars dense'),
      L(.1, '', img('shootingStar', 'jy-shoot s1'), img('shootingStar', 'jy-shoot s2')),
      L(.2, 'jy-town', village()),
      L(.4, 'jy-hang', ...bobs(['star', 'sparkle'], 5, 'jy-bob')));
    back.append(L(.8, 'jy-props', img('candle', 'jy-prop', { left: '1%' }), img('candle', 'jy-prop', { right: '1%' })));
    fore.append(L(1, 'jy-drift', h('div', { class: 'jy-snowfall slow' })));
  }
  return { back, fore };
}
