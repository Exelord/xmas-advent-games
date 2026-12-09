// The family photo album: real photos, for the family only.
//
// After winning a door's present each player takes a photo on that day's
// theme (retakes welcome). The others' photos on a door hang turned around
// (their backs) for whoever has no photo there, even after the day; each
// day's winning photo, and from the last door everything, is for everyone. The photo is made small on the phone (518 x 698
// JPEG plus a thumbnail) and only then sent; the server strips anything but
// the picture and keeps it in the family's own room.
//
// The next day everyone votes on yesterday's photos (when there are 2 or
// more, never for themselves) with a funny question; the winner gets an
// extra present. Each day's best photo is pegged on a line at the top of the
// trail once its vote is over. Each door's story page has its own string of that day's
// photos (tap one to swipe through them, with reactions). On Christmas Eve the big tree offers all the
// memories, one by one or as a collage (a few photos on each slide), and a
// picture of them all to keep. Days without photos are simply left out.
//
// Every photo is shown as an Instax mini print in a Christmas frame.
//
//   loadPhotos()            fetch the list (on boot, and when someone adds one)
//   photosOf(day)           [{ day, id, at, r }] in family order
//   winnersLine()           the line of each day's best photo, on the trail
//   beforePlay(day, go)     the vote on yesterday's photos, before a game
//   canAddPhoto(day)        I won today's present and my photo isn't there yet
//   dayLine(day)            the door's own string of photos (and my "+"), on its story page
//   askPhoto(day, opts)     the camera card
//   playSlideshow(days, o)  the slideshow (one day or many; o.collage)
//   memoriesBlock()         Christmas Eve: all the memories + collage
//   makeCollage(days)       one picture of them all, to keep

import { h, celebrate } from './fx.js';
import { sfx, unlock } from './audio.js';
import { avatar, displayName } from './character.js';
import { t, lang, photoDay } from './i18n.js';
import * as net from './net.js';
import * as store from './store.js';
import { artURL } from './art.js';
import { loadGsap, letters } from './journey.js';

const DAYS = 24;
// Photos are stored no bigger than they are ever shown, cut to the print's own
// picture window (46 x 62, so no stored pixel is cropped away on screen):
// - the photo: the biggest view is the slideshow print, a 259 x 349 px window
//   (330 px stage, print at 92 %), kept sharp on a 2x phone screen: 518 x 698;
// - the thumbnail: the prints on the bulb lines, a 53 x 71 px window, sharp
//   even on a 3x screen: 159 x 213.
const PHOTO_W = 518, PHOTO_H = 698, THUMB_W = 159, THUMB_H = 213;
const PHOTO_MAX = 150 * 1024, THUMB_MAX = 22 * 1024;
const SLIDE_MS = 3600;

let list = [];              // [{ day, id, at, r }]
let backs = [];             // [{ day, id, at }]: others' photos on a door where mine isn't (seen from the back)
let votes = {};             // { [day]: { mine, n, tally?, wins? } } (tally and wins once the vote is over)
let reactions = ['❤️', '😄', '👏', '🥰', '🤗', '⭐'];
let loaded = false;
let loading = null;
const listeners = new Set();
const urls = new Map();     // 'day:id:at:t|f' -> blob: URL

export function onPhotos(fn) { listeners.add(fn); return () => listeners.delete(fn); }
const changed = () => { for (const fn of listeners) { try { fn(); } catch (e) { console.error(e); } } };

export function photosReady() { return loaded; }

/** Fetch this season's photo list (not the pictures). */
export function loadPhotos() {
  if (!net.photosEnabled()) { list = []; loaded = true; return Promise.resolve(list); }
  loading ||= net.listPhotos().then(res => {
    loading = null;
    if (!res) return list;
    const before = loaded ? sig() : null;   // the first load always tells ("new photos" needs a start)
    list = (res.photos || []).filter(p => net.member(p.id) || p.id === store.player()?.id);
    backs = (res.backs || []).filter(p => net.member(p.id));
    votes = res.votes || {};
    if (Array.isArray(res.reactions)) reactions = res.reactions;
    loaded = true;
    shareBonus();
    if (sig() !== before) changed();
    endTimer();
    return list;
  });
  return loading;
}
// when a vote's 24 hours run out, fetch its winners (an early end, when all
// have voted, arrives live with the last vote)
let endT = 0;
function endTimer() {
  clearTimeout(endT);
  const now = store.now().getTime();
  const ends = Array.from({ length: DAYS }, (_, i) => opens(i + 1) + 2 * DAY_MS).filter(t => t > now);
  if (ends.length) endT = setTimeout(loadPhotos, Math.min(Math.min(...ends) - now + 3000, 2 ** 31 - 1));
}
const sig = () => backs.map(p => p.day + ':' + p.id + ':' + p.at).join() + '|' + list.map(p => `${p.day}:${p.id}:${p.at}:${Object.entries(p.r || {}).map(([e, ids]) => e + ids.length).join()}`).sort().join('|')
  + JSON.stringify(Object.entries(votes).map(([d, v]) => [d, v.mine, v.wins]));

// ---------------------------------------------------------------- the daily theme and vote
// Door N's photo is taken in its own 24 hours, before its game, on that day's
// theme. In the next door's 24 hours everyone votes on those photos with that
// day's question (only when there are 2 or more). Then the winner (or the
// winners, on a tie) gets an extra present and hangs on the line of best photos.

const DAY_MS = 86400000, GRACE = 2 * 60 * 1000;
const opens = day => store.releaseDate(day).getTime();
export const photoTime = (day, now = store.now().getTime()) => now >= opens(day) && now < opens(day) + DAY_MS + GRACE;
const voteTime = (day, now = store.now().getTime()) => now >= opens(day) + DAY_MS + GRACE && now < opens(day) + 2 * DAY_MS;

/** Who won door `day`'s vote ([] while it runs or if nobody voted). The vote
 *  ends after its 24 hours, or sooner once everyone who may vote has voted:
 *  the server says when (it only gives the winners then). */
export function winnersOf(day) { return votes[day]?.wins || []; }

/** Extra presents: one for every vote won. Shared with the family totals. */
function shareBonus() {
  const bonus = {};
  for (let d = 1; d <= DAYS; d++) for (const id of winnersOf(d)) bonus[id] = (bonus[id] || 0) + 1;
  net.setBonus(bonus);
  store.setBonus(bonus[store.player()?.id] || 0);
}

/** The door whose photos I still have to vote on right now, or 0. */
export function pendingVote() {
  if (!net.photosEnabled() || !loaded) return 0;
  const me = store.player()?.id;
  for (let d = 1; d <= DAYS; d++) {
    if (!voteTime(d) || votes[d]?.mine || votes[d]?.wins) continue;
    const ps = photosOf(d);
    if (ps.length >= 2 && ps.some(p => p.id !== me)) return d;
  }
  return 0;
}

/** Before a game: the vote on yesterday's photos (if there is one). It can't
 *  be skipped; closing the card goes back to the trail without playing.
 *  (My own photo comes after the game, once I have won the present.) */
export async function beforePlay(day, go) {
  if (!net.photosEnabled()) { go(); return; }
  if (!loaded) await Promise.race([loadPhotos(), new Promise(r => setTimeout(r, 2500))]);
  const v = pendingVote();
  if (v) { askVote(v, () => beforePlay(day, go)); return; }
  // every photo still owed comes first too, oldest first: no game until
  // each door I passed has my photo (M: a photo for every door)
  const o = owedPhoto();
  if (o) { askPhoto(o, { hello: t('photoStill'), onDone: () => { if (!owedPhoto()) go(); } }); return; }
  go();
}

// no camera on this device (or no permission): owed photos stop being asked
// for until the next visit, and games aren't held back by them
let noCamera = false;

/** The door whose photo I still owe (its present won, my photo not there),
 *  oldest first, or 0. A door passed late owes one too. */
export function owedPhoto() {
  if (noCamera) return 0;
  for (let d = 1; d <= DAYS; d++) if (store.isUnlocked(d) && canAddPhoto(d)) return d;
  return 0;
}

/** I won this door's present and my photo isn't there yet: the line shows
 *  a "+" for it, and the result card asks for it. Every door passed needs
 *  one, also long after its own day (then it can't be retaken later). */
export function canAddPhoto(day) {
  if (!net.photosEnabled() || !loaded || myPhoto(day)) return false;
  return !!(store.dayRecord(day).done || net.dayOf(store.player()?.id, day)?.d);
}

// someone in the family added, retook or took down a photo, or reacted to one
let reloadT = 0;
net.on('photos', () => { clearTimeout(reloadT); reloadT = setTimeout(loadPhotos, 400); });
// the photos I may see change when I win a door's present: reload then
let wonSig = '';
net.on('family', () => {
  const me = store.player()?.id;
  const sig = Array.from({ length: DAYS }, (_, i) => net.dayOf(me, i + 1)?.d ? 1 : 0).join('');
  if (!loaded || sig !== wonSig) { wonSig = sig; loadPhotos(); }
});

const order = id => {
  const ms = net.familyData()?.members || [];
  const i = ms.findIndex(m => m.id === id);
  return i < 0 ? 999 : i;
};

/** The photos on one door, in the family's join order. */
export function photosOf(day) {
  return list.filter(p => p.day === day).sort((a, b) => order(a.id) - order(b.id));
}
/** Everyone else's photos I know of (seen or still turned around), for "new photos" news. */
export function othersPhotos() {
  const me = store.player()?.id;
  return [...list, ...backs].filter(p => p.id !== me);
}
export function myPhoto(day) {
  const me = store.player()?.id;
  return list.find(p => p.day === day && p.id === me) || null;
}
const memberOf = id => net.member(id) || (id === store.player()?.id ? store.player() : null);

// ---------------------------------------------------------------- the frames

// Every photo is shown as an Instax mini print (a 54 x 86 card around a
// 46 x 62 picture, the wide strip at the bottom for a name or a date), in a
// Christmas frame with a sticker from the shared drawings. The frames take
// turns, the same one for the same photo everywhere.
const LOOKS = [
  { k: 'snow', st: 'holly' },
  { k: 'red', st: 'bell' },
  { k: 'candy', st: 'snowflake' },
  { k: 'green', st: 'candyCane' },
  { k: 'night', st: 'star' },
  { k: 'gold', st: 'bow' },
];
const lookOf = p => LOOKS[(p.day * 5 + Math.max(0, order(p.id))) % LOOKS.length];

/** An Instax print around `img`: { p (picks the frame), cap (the strip's words), cls } */
function instax(img, p, { cap = null, cls = '' } = {}) {
  const L = lookOf(p);
  return h('span', { class: `ix ix-${L.k} ${cls}` },
    h('span', { class: 'ix-pic' }, img),
    h('span', { class: 'ix-cap' }, cap),
    h('img', { class: 'ix-st', src: artURL(L.st), alt: '', 'aria-hidden': 'true', draggable: 'false', decoding: 'async' }));
}

/** A blob: URL for a photo (thumb or full), fetched once and kept. */
async function photoURL(p, thumb) {
  const key = `${p.day}:${p.id}:${p.at}:${thumb ? 't' : 'f'}`;
  let u = urls.get(key);
  if (u) return u;
  const blob = await net.photoBlob(p.day, p.id, p.at, thumb);
  u = URL.createObjectURL(blob);
  urls.set(key, u);
  return u;
}

/** Fill an <img> with a photo once it is needed (the box keeps its size meanwhile). */
function fillImg(img, p, thumb) {
  photoURL(p, thumb).then(u => { img.src = u; }, () => img.classList.add('failed'));
}

/** The date of a door, in the page's language: "5 December", "5 grudnia" (short: "5 Dec"). */
export function dateOf(day, month = 'long') {
  try {
    return new Intl.DateTimeFormat(lang(), { day: 'numeric', month, timeZone: 'UTC' }).format(Date.UTC(store.seasonYear(), 11, day, 12));
  } catch { return String(day); }
}

// ---------------------------------------------------------------- the line of best photos

let lineIO = null;
function whenSeen(el, fn) {
  if (!('IntersectionObserver' in window)) { fn(); return; }
  lineIO ||= new IntersectionObserver(es => {
    for (const e of es) if (e.isIntersecting) { lineIO.unobserve(e.target); e.target._seen?.(); }
  }, { rootMargin: '0px 300px' });
  el._seen = fn;
  lineIO.observe(el);
}

/** A clothesline across the top of the trail with each day's winning photo
 *  pegged on it (once that day's vote is over), newest first; it scrolls
 *  sideways. Tap one to browse all the winners from there, like a daily show (no auto-play). Null while there is none. */
export function winnersLine() {
  if (!net.photosEnabled()) return null;
  const pegs = [];
  for (let d = DAYS; d >= 1; d--) for (const id of winnersOf(d)) {
    const p = list.find(x => x.day === d && x.id === id);
    if (p) pegs.push(p);
  }
  if (!pegs.length) return null;
  return lightsLine(pegs, { label: t('winsTitle'), crown: () => true, tap: p => playSlideshow(pegs.map(x => x.day), { start: p.id, startDay: p.day, pics: pegs, manual: true }) });
}

/** A door's own string of lights, on its story page: the family's photos of
 *  that day that I may see (all of them once mine hangs there), scrolling
 *  sideways, and a "+" print first while I have won today's present but my
 *  photo is still missing. Null when there is nothing to hang. */
export function dayLine(day) {
  if (!net.photosEnabled()) return null;
  // the day's winner (once its vote is over) hangs first, with its crown
  const wins = winnersOf(day);
  const ps = photosOf(day).sort((a, b) => wins.includes(b.id) - wins.includes(a.id));
  const turned = backs.filter(p => p.day === day).sort((a, b) => order(a.id) - order(b.id));
  const add = canAddPhoto(day);
  if (!ps.length && !turned.length && !add) return null;
  const line = lightsLine(ps, { label: dateOf(day), cls: 'day-line', cap: p => { const m = memberOf(p.id); return m ? displayName(m) : ''; }, crown: p => winnersOf(day).includes(p.id),
    tap: p => playSlideshow([day], { start: p.id }) });
  if (add) line.firstChild.prepend(h('button', {
    class: 'pl-photo wl-photo wl-add', 'aria-label': t('photoAdd'),
    onclick: e => { e.stopPropagation(); unlock(); sfx.tap(); askPhoto(day); },
  }, h('i', { class: 'pl-peg', 'aria-hidden': 'true' }),
    h('span', { class: 'ix ix-snow' }, h('span', { class: 'ix-pic wl-add-pic' }, h('span', { class: 'emoji' }, '📷'), h('b', {}, '+')),
      h('span', { class: 'ix-cap' }, t('photoAddShort')))));
  // the others' prints, turned around: theirs show once mine hangs here too
  const strip = line.firstChild;
  turned.forEach((p, i) => {
    const m = memberOf(p.id);
    const back = h('button', {
      class: 'pl-photo wl-photo wl-back', 'aria-label': t('photoBack2', { name: m ? displayName(m) : '' }),
      onclick: e => { e.stopPropagation(); unlock(); sfx.tap(); if (canAddPhoto(day)) askPhoto(day); else back.classList.remove('wiggle'), void back.offsetWidth, back.classList.add('wiggle'); },
    }, h('i', { class: 'pl-peg', 'aria-hidden': 'true' }),
      h('span', { class: 'ix ix-backside' }, h('span', { class: 'ix-pic' }, h('img', { class: 'ix-back-st', src: artURL('snowflake'), alt: '', draggable: 'false' })),
        h('span', { class: 'ix-cap' }, m ? displayName(m) : '')));
    back.style.setProperty('--tilt', ((i % 2 ? -1 : 1) * (2 + i % 3)) + 'deg');
    strip.append(back);
  });
  // and, in fine print under it, the day's photo theme
  // and once the vote is over, who won it and in what
  const names = wins.map(id => memberOf(id)).filter(Boolean).map(m => displayName(m)).join(', ');
  return h('div', { class: 'day-photos' }, line, h('p', { class: 'day-photos-q' }, photoDay(day).theme),
    names ? h('p', { class: 'day-photos-won' }, h('span', { class: 'emoji' }, '👑'), ' ', t('wonFor', { q: photoDay(day).question }), ' ', h('b', {}, names)) : null);
}

/** Prints pegged on a string of Christmas lights, scrolling sideways. */
function lightsLine(ps, { label = '', crown, tap, cls = '', cap = p => dateOf(p.day, 'short') }) {
  const strip = h('div', { class: 'wl-strip' });
  ps.forEach((p, i) => {
    const m = memberOf(p.id);
    const img = h('img', { class: 'ix-img', alt: m ? displayName(m) : '', draggable: 'false', decoding: 'async' });
    const pic = h('button', {
      class: 'pl-photo wl-photo',
      'aria-label': t('showPlay', { n: p.day }) + (m ? ': ' + displayName(m) : ''),
      onclick: () => { unlock(); sfx.tap(); tap(p); },
    }, h('i', { class: 'pl-peg', 'aria-hidden': 'true' }),
      instax(img, p, { cap: cap(p) }),
      crown(p) ? h('span', { class: 'wl-crown emoji', 'aria-hidden': 'true' }, '👑') : null);
    // (a CSS variable can't go through h()'s style object)
    pic.style.setProperty('--tilt', ((i % 2 ? 1 : -1) * (2 + (p.day + i) % 3)) + 'deg');
    strip.append(pic);
    whenSeen(pic, () => fillImg(img, p, true));
  });
  return h('div', { class: 'winners-line ' + cls, 'aria-label': label }, strip);
}

/** One person's photos for their profile card, all of them, newest first, on
 *  the same string of lights. Tap one to see it big and react to it.
 *  Null while they have none. */
export function photosStrip(id) {
  if (!net.photosEnabled()) return null;
  const ps = list.filter(p => p.id === id).sort((a, b) => b.day - a.day);
  if (!ps.length) return null;
  return lightsLine(ps, { cls: 'pf-line', crown: p => winnersOf(p.day).includes(p.id),
    tap: p => playSlideshow([p.day], { start: p.id, single: true }) });
}

// ---------------------------------------------------------------- the vote

/** Vote on door `day`'s photos with that day's question: tap a photo (not
 *  my own, which is not shown), then Vote. No skipping; closing goes back to the trail. */
export function askVote(day, onDone) {
  if (document.querySelector('.vote-overlay')) return;
  const me = store.player()?.id;
  // my own photo is not even shown: only the others are to choose from
  const ps = photosOf(day).filter(p => p.id !== me);
  let pick = null;
  const voteBtn = h('button', { class: 'big-btn pulse', disabled: true, onclick: () => send() }, h('span', { class: 'emoji' }, '✅'), h('span', { class: 'btn-word' }, t('voteGo')));
  const note = h('p', { class: 'cam-note' });
  const grid = h('div', { class: 'vote-grid' + (ps.length > 4 ? ' many' : '') });
  for (const p of ps) {
    const m = memberOf(p.id);
    const img = h('img', { class: 'ix-img', alt: m ? displayName(m) : '', draggable: 'false', decoding: 'async' });
    const b = h('button', { class: 'vote-photo', 'aria-pressed': 'false',
      onclick: () => {
        sfx.tap();
        pick = p.id;
        for (const x of grid.children) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }
        voteBtn.disabled = false;
      } },
      instax(img, p, { cap: m ? displayName(m) : '' }),
      h('span', { class: 'vote-tick emoji', 'aria-hidden': 'true' }, '✅'));
    grid.append(b);
    // two across, the prints are bigger than a thumbnail: the photo itself
    // (fetched once, the slideshow shows the same one later)
    fillImg(img, p, ps.length > 4);
  }
  // the trail redraws once the card is gone (it never redraws under a card)
  const close = () => { overlay.remove(); changed(); };
  async function send() {
    if (!pick) return;
    voteBtn.disabled = true;
    try {
      await net.votePhoto(day, pick);
      (votes[day] ||= {}).mine = pick;
      sfx.bonus?.();
      celebrate('confetti', 1200);
      note.textContent = t('voteThanks');
      setTimeout(() => { close(); onDone?.(); }, 1600);
    } catch {
      voteBtn.disabled = false;
      note.textContent = t('photoFailed');
    }
  }
  const overlay = h('div', { class: 'overlay vote-overlay' },
    h('div', { class: 'card vote-card' },
      h('h2', {}, photoDay(day).question),
      h('p', { class: 'cam-sub' }, t('voteSub', { date: dateOf(day) })),
      grid, note, h('div', { class: 'cam-gap' }),
      h('div', { class: 'btn-row' },
        h('button', { class: 'big-btn red', 'aria-label': t('photoBack'), onclick: () => { sfx.tap(); close(); } }, h('span', { class: 'btn-word' }, t('photoBack'))),
        voteBtn)));
  document.body.append(overlay);
}


// ---------------------------------------------------------------- the camera

/** Make a small JPEG (as base64) from a picture: cropped to w:h, at most w x h. */
function shrink(src, w, h0, max, mirror) {
  const sw = src.videoWidth || src.naturalWidth || src.width, sh = src.videoHeight || src.naturalHeight || src.height;
  // cover-crop to the print's shape
  const want = w / h0;
  let cw = sw, ch = sh;
  if (sw / sh > want) cw = sh * want; else ch = sw / want;
  const scale = Math.min(1, w / cw);
  const c = document.createElement('canvas');
  c.width = Math.round(cw * scale); c.height = Math.round(ch * scale);
  const g = c.getContext('2d');
  if (mirror) { g.translate(c.width, 0); g.scale(-1, 1); }
  g.drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, c.width, c.height);
  // as small as it gets while still looking nice: lower the quality until it fits
  for (const q of [0.72, 0.62, 0.52, 0.42, 0.32]) {
    const url = c.toDataURL('image/jpeg', q);
    const b64 = url.slice(url.indexOf(',') + 1);
    if (b64.length * 0.75 <= max) return { b64, url };
  }
  return null;
}

let openCam = null;

/** The camera card: look, 4-3-2-1, snap, then "take another" or save.
 *  opts.onDone() after saving (or closing), opts.hello: a line above the camera. */
export function askPhoto(day, { onDone, onSaved, hello } = {}) {
  if (!net.photosEnabled() || openCam) return;
  let stream = null, shot = null, busy = false;
  const video = h('video', { class: 'cam-video', playsinline: true, 'webkit-playsinline': true, muted: true, autoplay: true });
  video.muted = true;
  // the live picture is painted on a canvas from the video: iPhones sometimes
  // show a playing camera <video> inside a card as a black box
  const live = h('canvas', { class: 'cam-live', width: 368, height: 496 });
  const still = h('img', { class: 'cam-still', alt: '', draggable: 'false' });
  const flash = h('div', { class: 'cam-flash' });
  // the 4-second countdown before the shutter: a big gold number in a ring
  // that empties each second (only on the screen, never in the photo)
  const ring = svgRing();
  const num = h('b', { class: 'cam-num' });
  const count = h('div', { class: 'cam-count', 'aria-live': 'assertive', onclick: e => { e.stopPropagation(); sfx.soft(); cancelCount(); showLive(); } }, ring, num);
  const note = h('p', { class: 'cam-note' });
  // the shutter sits on the picture itself, like a phone's camera
  const shutter = h('div', { class: 'cam-shutter' });
  const view = h('div', { class: 'cam-view' }, video, live, still, h('div', { class: 'cam-frame', 'aria-hidden': 'true' }), flash, count, shutter);
  const snapBtn = h('button', { class: 'cam-snap', 'aria-label': t('photoSnap'), onclick: e => { e.stopPropagation(); countdown(); } }, h('span', { class: 'emoji' }, '📷'));
  const againBtn = h('button', { class: 'big-btn blue', onclick: () => retake() }, h('span', { class: 'emoji' }, '🔁'), h('span', { class: 'btn-word' }, t('photoAgain')));
  const saveBtn = h('button', { class: 'big-btn pulse', onclick: () => save() }, h('span', { class: 'emoji' }, '✅'), h('span', { class: 'btn-word' }, t('photoSave')));
  const controls = h('div', { class: 'btn-row cam-controls' });
  // no skipping: the photo is owed once the present is won, so the card has
  // no close button. Only a live camera photo counts (M: no uploads), so a
  // device without a camera may put it off: it is asked again next visit
  const laterBtn = h('button', { class: 'big-btn blue', onclick: () => { sfx.tap(); close(); } }, h('span', { class: 'btn-word' }, t('notNow')));

  const theme = photoDay(day).theme;
  const card = h('div', { class: 'card cam-card' },
    // no title: the day's theme is the headline (funny, scary, Santa...)
    // an older door's photo, owed late, says which day it is for
    h('p', { class: 'cam-theme' }, h('small', {}, photoTime(day) ? t('photoTheme') : dateOf(day)), h('b', {}, theme)),
    h('p', { class: 'cam-sub' }, hello || t('photoAsk', { date: dateOf(day) })),
    view, note, controls,
    h('p', { class: 'cam-private' }, h('span', { class: 'emoji' }, '🔒'), ' ', t('photoPrivate')));
  const overlay = h('div', { class: 'overlay cam-overlay' }, card);
  openCam = overlay;
  document.body.append(overlay);

  let raf = 0;
  const lg = live.getContext('2d');
  function paint() {
    raf = 0;
    if (!stream || !overlay.isConnected) return;
    const vw = video.videoWidth, vh = video.videoHeight;
    if (vw && vh && video.readyState >= 2) {
      // cover-crop to the print's shape (46:62, as saved), mirrored like a mirror
      const r = Math.max(368 / vw, 496 / vh), sw = 368 / r, sh = 496 / r;
      lg.setTransform(-1, 0, 0, 1, 368, 0);
      lg.drawImage(video, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, 368, 496);
      view.classList.add('painting');
    }
    if (!view.classList.contains('taken')) raf = requestAnimationFrame(paint);
  }
  const play = () => video.play().catch(() => {});
  function stop() {
    cancelAnimationFrame(raf); raf = 0;
    if (stream) for (const tr of stream.getTracks()) tr.stop();
    stream = null;
  }
  // my photo may come from another device meanwhile: then the card goes
  const gone = setInterval(() => { if (!busy && !shot && myPhoto(day)) close(); }, 30000);
  function close(saved = false) {
    clearInterval(gone);
    cancelCount();
    stop();
    overlay.remove();
    openCam = null;
    changed();
    onDone?.();
    if (saved) onSaved?.();
  }
  function showLive() {
    shot = null;
    view.classList.remove('taken');
    shutter.replaceChildren(stream ? snapBtn : '');
    controls.replaceChildren(stream ? '' : laterBtn);
    if (stream && !raf) raf = requestAnimationFrame(paint);
  }
  function showShot(s) {
    cancelCount();
    shot = s;
    still.src = s.url;
    view.classList.add('taken');
    shutter.replaceChildren();
    controls.replaceChildren(againBtn, saveBtn);
  }
  async function start() {
    note.textContent = '';
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('no camera');
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 1280 } }, audio: false });
      if (!overlay.isConnected) { stop(); return; }
      video.srcObject = stream;
      video.addEventListener('loadedmetadata', play, { once: true });
      await play();
      view.classList.add('live');
    } catch {
      stream = null;
      noCamera = true;
      view.classList.add('nocam');
      note.textContent = t('photoNoCamera');
    }
    showLive();
  }
  // the shutter counts 4, 3, 2, 1, then takes the photo (time to smile)
  let countTimer = 0;
  function cancelCount() {
    clearTimeout(countTimer); countTimer = 0;
    view.classList.remove('counting');
  }
  function countdown() {
    if (!stream || busy || countTimer) return;
    unlock();
    // a tap is what some phones wait for before the camera picture plays
    play();
    shutter.replaceChildren();
    view.classList.add('counting');
    let n = COUNT_FROM;
    const step = () => {
      if (!overlay.isConnected) return;
      if (!n) { countTimer = 0; view.classList.remove('counting'); snap(); return; }
      num.textContent = n;
      for (const el of [num, ring]) { el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); }
      sfx.count();
      n--;
      countTimer = setTimeout(step, 1000);
    };
    step();
  }
  function snap() {
    if (!stream || busy) return;
    unlock();
    // a tap is what some phones wait for before the camera picture plays
    play();
    if (!video.videoWidth || video.readyState < 2) { video.addEventListener('playing', snap, { once: true }); return; }
    flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
    sfx.pop?.();
    const s = shrink(video, PHOTO_W, PHOTO_H, PHOTO_MAX, true);
    const th = s && shrink(video, THUMB_W, THUMB_H, THUMB_MAX, true);
    if (s && th) showShot({ ...s, th: th.b64 });
  }
  function retake() {
    sfx.tap();
    showLive();
  }
  async function save() {
    if (!shot || busy) return;
    busy = true;
    saveBtn.disabled = againBtn.disabled = true;
    note.textContent = t('photoSaving');
    try {
      await net.uploadPhoto(day, shot.b64, shot.th);
      await loadPhotos();
      sfx.bonus?.();
      celebrate('confetti', 1400);
      note.textContent = t('photoSaved');
      setTimeout(() => close(true), 900);
    } catch {
      busy = false;
      saveBtn.disabled = againBtn.disabled = false;
      note.textContent = t('photoFailed');
    }
  }
  start();
}

const COUNT_FROM = 4;

/** The countdown ring: a gold circle that runs out once a second. */
function svgRing() {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('class', 'cam-ring');
  svg.setAttribute('aria-hidden', 'true');
  for (const cls of ['cam-ring-bg', 'cam-ring-fg']) {
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', '50'); c.setAttribute('cy', '50'); c.setAttribute('r', '44');
    c.setAttribute('pathLength', '100');
    c.setAttribute('class', cls);
    svg.append(c);
  }
  return svg;
}

// ---------------------------------------------------------------- the slideshow

const COLLAGE_MS = 5200;
// how each photo arrives in the daily show (a different way each time)
const ENTRANCES = ['develop', 'drop', 'spin', 'sled', 'gift', 'swing'];

/** A day's photos in groups for the collage: at most 4 on a slide, as even
 *  as can be (11 photos: 4, 4, 3). */
function groups(ps) {
  const n = Math.ceil(ps.length / 4), out = [];
  let k = 0;
  for (let g = 0; g < n; g++) {
    const size = Math.floor(ps.length / n) + (g < ps.length % n ? 1 : 0);
    out.push(ps.slice(k, k += size));
  }
  return out;
}

/** Play the photos of `days` (days without photos are skipped).
 *  One by one: opts.start begins at that player's photo; reactions below.
 *  opts.collage: a few photos together on each slide (2 to 4 slides a day). */
export function playSlideshow(days, { start = null, title = null, collage = false, single = false, party = false, pics = null, manual = false, startDay = 0 } = {}) {
  days = days.filter(d => photosOf(d).length);
  const slides = [];
  // pics: just these photos, in this order (the best-photo line: every winner, newest first)
  if (pics) for (const p of pics) slides.push({ kind: 'photo', day: p.day, p });
  else for (const d of days) {
    const ps = photosOf(d);
    if (collage) {
      const gs = groups(ps);
      gs.forEach((g, k) => slides.push({ kind: 'grid', day: d, ps: g, part: k + 1, parts: gs.length }));
      continue;
    }
    // in the long one (all days), each day starts with its date
    if (days.length > 1) slides.push({ kind: 'date', day: d });
    // single: just that one photo, big, to look at and react to (from a profile)
    for (const p of ps) if (!single || p.id === start) slides.push({ kind: 'photo', day: d, p });
  }
  if (!slides.length) return;
  let i = Math.max(0, start ? slides.findIndex(s => s.p?.id === start && (!startDay || s.day === startDay)) : 0);
  let timer = 0, ended = false;
  // the daily show (and all memories) gets the party: lights, snow, a new entrance for every photo
  // (party: one photo that stays, but with the show's lights and entrance, as on the best-photo line)
  const fancy = !collage && (!single || party);
  if (fancy) loadGsap();

  const stage = h('div', { class: 'ss-stage' });
  // a dot per slide; for a long show a thin progress bar instead
  const many = slides.length > 24;
  // one photo: it stays until closed, no dots and no "again"
  const next = () => { if (!single && !hold) go(i + 1); };
  const dots = many ? h('div', { class: 'ss-progress' }, h('i')) : h('div', { class: 'ss-dots' }, ...slides.map(() => h('i')));
  const bar = h('div', { class: 'ss-react' });
  const heading = h('h2', {}, title || dateOf(days[0]));
  // under the date, on the day's winning photo: what it won
  const wonLine = h('p', { class: 'ss-won' });
  const head = h('div', { class: 'ss-head' },
    h('div', { class: 'ss-titles' }, heading, wonLine),
    h('button', { class: 'round-btn ss-close', 'aria-label': t('close'), onclick: () => close() }, h('span', { class: 'emoji' }, '✖️')));
  const endRow = h('div', { class: 'ss-end' });
  // arrows on both sides show there is more to swipe to
  const step = d => e => { e.stopPropagation(); unlock(); sfx.tap(); hold = true; go(i + d); };
  const prevBtn = h('button', { class: 'ss-arrow prev', 'aria-label': '‹', onclick: step(-1) }, '‹');
  const nextBtn = h('button', { class: 'ss-arrow next', 'aria-label': '›', onclick: step(1) }, '›');
  const overlay = h('div', { class: 'overlay ss-overlay' + (collage ? ' ss-collage' : '') + (fancy ? ' ss-fancy' : '') },
    fancy ? partyBg() : null,
    h('div', { class: 'ss-box' }, head, h('div', { class: 'ss-wrap' }, stage, single ? null : prevBtn, single ? null : nextBtn),
      collage ? null : bar, single ? null : dots, endRow));
  document.body.append(overlay);
  // swipe the photo left or right (it follows the finger); a tap on the
  // left or right of it goes back or on. Once someone swipes, the show waits for them.
  let hold = manual, sx = 0, sy = 0, dx = 0, swiping = false, swiped = false;
  stage.addEventListener('pointerdown', e => { if (single) return; sx = e.clientX; sy = e.clientY; dx = 0; swiping = true; swiped = false; });
  stage.addEventListener('pointermove', e => {
    if (!swiping) return;
    dx = e.clientX - sx;
    if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - sy)) {
      swiped = true;
      const sl = stage.firstChild;
      if (sl) { sl.style.animation = 'none'; sl.style.transform = `translateX(${dx}px) rotate(${dx / 40}deg)`; }
    }
  });
  const endSwipe = () => {
    if (!swiping) return;
    swiping = false;
    if (!swiped) return;
    const sl = stage.firstChild;
    const k = i + (dx < 0 ? 1 : -1);
    if (Math.abs(dx) > 50 && k >= 0 && k < slides.length) { hold = true; unlock(); sfx.tap(); go(k); return; }
    // too short, or past the first or the last photo: it springs back (and past
    // the last one the end buttons show)
    if (sl) { sl.style.transition = 'transform .25s ease-out'; sl.style.transform = ''; }
    if (Math.abs(dx) > 50 && k >= slides.length && !single) finish();
  };
  stage.addEventListener('pointerup', endSwipe);
  stage.addEventListener('pointercancel', endSwipe);
  stage.addEventListener('click', e => {
    if (single || swiped) return;
    const r = stage.getBoundingClientRect();
    hold = true;
    go(e.clientX < r.left + r.width / 3 ? i - 1 : i + 1);
  });
  const keys = e => { if (e.key === 'ArrowRight') go(i + 1); else if (e.key === 'ArrowLeft') go(i - 1); else if (e.key === 'Escape') close(); };
  addEventListener('keydown', keys);
  const offPh = onPhotos(() => paintReactions());

  function close() {
    clearTimeout(timer);
    removeEventListener('keydown', keys);
    offPh();
    overlay.remove();
  }
  function current() {
    const s = slides[i];
    return s?.p ? list.find(p => p.day === s.p.day && p.id === s.p.id) || s.p : null;
  }
  function paintReactions() {
    if (collage) return;
    const p = current();
    bar.replaceChildren();
    if (!p) return;
    const me = store.player()?.id;
    for (const e of reactions) {
      const ids = p.r?.[e] || [];
      const on = ids.includes(me);
      const b = h('button', { class: 'ss-r' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', 'aria-label': e,
        onclick: ev => { ev.stopPropagation(); react(p, e, b); } },
        h('span', { class: 'emoji' }, e), ids.length ? h('b', {}, String(ids.length)) : null);
      bar.append(b);
    }
  }
  let paintT = 0;
  async function react(p, e, btn) {
    unlock();
    sfx.pop?.();
    // fly the reaction up over the photo right away; the server keeps count
    const fly = h('span', { class: 'ss-fly emoji' }, e);
    fly.style.left = (20 + Math.random() * 60) + '%';
    stage.append(fly);
    setTimeout(() => fly.remove(), 1600);
    // every tap adds one more: the count goes up right away, the server keeps it
    btn.classList.add('on');
    const n = btn.querySelector('b') || btn.appendChild(h('b', {}, '0'));
    n.textContent = String(Number(n.textContent) + 1);
    btn.animate([{ transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 250, easing: 'ease-out' });
    // stay on this photo a little longer while people react
    clearTimeout(timer); timer = setTimeout(next, SLIDE_MS);
    try {
      const res = await net.reactPhoto(p.day, p.id, e);
      const live = list.find(x => x.day === p.day && x.id === p.id);
      if (live && res?.r) { live.r = res.r; clearTimeout(paintT); paintT = setTimeout(paintReactions, 600); }
    } catch { /* the count catches up on the next load */ }
  }
  // the name on the print, with a little face (and the crown of the day's best)
  const caption = (p, size) => {
    const m = memberOf(p.id);
    return [m ? avatar(m, size) : null, m ? h('span', { class: 'ix-name' }, displayName(m)) : null,
      winnersOf(p.day).includes(p.id) ? h('span', { class: 'emoji ix-crown', title: t('winBonus') }, '👑') : null];
  };
  function show() {
    clearTimeout(timer);
    ended = false;
    overlay.classList.remove('ended');
    endRow.replaceChildren();
    const s = slides[i];
    prevBtn.classList.toggle('off', i === 0);
    nextBtn.classList.toggle('off', i >= slides.length - 1);
    if (many) dots.firstChild.style.width = ((i + 1) / slides.length * 100) + '%';
    else [...dots.children].forEach((d, k) => { d.classList.toggle('on', k === i); d.classList.toggle('past', k < i); });
    overlay.classList.toggle('held', hold);
    if (fancy) overlay.style.setProperty('--hue', String([350, 215, 150, 275, 195, 35][s.day % 6]));
    if (!title || days.length > 1) heading.textContent = dateOf(s.day);
    if (s.kind === 'date') {
      const dn = h('span', {}, dateOf(s.day));
      stage.replaceChildren(h('div', { class: 'ss-slide ss-date' }, h('span', { class: 'ss-date-n' }, String(s.day)), dn));
      if (fancy) letters(dn, 'flip', .2);
      wonLine.replaceChildren(photoDay(s.day).question);
      bar.replaceChildren();
      timer = setTimeout(next, 1800);
      return;
    }
    if (s.kind === 'grid') {
      // a few prints at once, each a little turned, dropping in one after another
      const grid = h('div', { class: `ss-slide ss-grid n${s.ps.length}` });
      s.ps.forEach((p, k) => {
        const m = memberOf(p.id);
        const img = h('img', { class: 'ix-img', alt: m ? displayName(m) : '', draggable: 'false' });
        const tilt = ((k + s.day) % 2 ? 1 : -1) * (2 + (k * 3 + s.day) % 3);
        grid.append(instax(img, p, { cap: caption(p, 22), cls: 'ss-gix' }));
        grid.lastChild.style.cssText = `--tilt:${tilt}deg;animation-delay:${k * 140}ms`;
        fillImg(img, p, false);
      });
      if (s.parts > 1) grid.append(h('span', { class: 'ss-part' }, `${s.part} / ${s.parts}`));
      wonLine.replaceChildren(photoDay(s.day).question);
      stage.replaceChildren(grid);
      // the next slide's photos are fetched while this one shows
      for (const p of slides[i + 1]?.ps || []) photoURL(p, false).catch(() => {});
      timer = setTimeout(next, COLLAGE_MS);
      return;
    }
    const m = memberOf(s.p.id);
    const img = h('img', { class: 'ix-img ss-img', alt: m ? displayName(m) : '', draggable: 'false' });
    // the day's vote question always shows; on the day's winner, as what it won
    wonLine.replaceChildren(...(winnersOf(s.p.day).includes(s.p.id)
      ? [h('span', { class: 'emoji' }, '👑'), ' ', t('wonFor', { q: photoDay(s.p.day).question })] : [photoDay(s.p.day).question]));
    const pr = instax(img, s.p, { cap: caption(s.p, 40), cls: 'ss-ix' });
    const slide = h('div', { class: 'ss-slide' + (i % 2 ? ' kb2' : '') }, pr);
    const won = winnersOf(s.p.day).includes(s.p.id);
    if (fancy) {
      // each photo arrives its own way: developing like a fresh Instax, dropping on a
      // string, spinning in, sliding on a sled, bursting out of a present, swinging in
      const ent = ENTRANCES[(i + s.day) % ENTRANCES.length];
      slide.classList.add('ent-' + ent);
      if (ent === 'develop') pr.querySelector('.ix-pic').append(h('i', { class: 'ss-dev' }));
      if (ent === 'gift') slide.append(h('img', { class: 'ss-giftpop', src: artURL('gift'), alt: '' }));
      if (ent === 'sled') slide.append(h('img', { class: 'ss-sled', src: artURL('sleigh'), alt: '' }));
      if (ent === 'drop' || ent === 'swing') slide.append(h('i', { class: 'ss-cord' }));
      if (won) {
        slide.classList.add('is-win');
        slide.prepend(h('i', { class: 'ss-rays' }));
        setTimeout(() => { if (slide.isConnected) { celebrate('confetti', 1600); sfx.bonus?.(); } }, 700);
      }
      const nm = pr.querySelector('.ix-name');
      if (nm) letters(nm, 'pop', .6);
      if (wonLine.firstChild) letters(wonLine, 'pop', .3);
    }
    stage.replaceChildren(slide);
    fillImg(img, s.p, false);
    paintReactions();
    // the next photo is fetched while this one shows
    const nx = slides[i + 1];
    if (nx?.p) photoURL(nx.p, false).catch(() => {});
    timer = setTimeout(next, SLIDE_MS);
  }
  function go(k) {
    if (k < 0) k = 0;
    if (k >= slides.length) { finish(); return; }
    i = k;
    show();
  }
  function finish() {
    if (ended) return;
    ended = true;
    clearTimeout(timer);
    overlay.classList.add('ended');
    sfx.bonus?.();
    const stop = fn => e => { e.stopPropagation(); sfx.tap(); fn(); };
    endRow.replaceChildren(...[
      h('button', { class: 'big-btn blue', onclick: stop(() => { hold = manual; go(0); }) }, h('span', { class: 'emoji' }, '🔁'), h('span', { class: 'btn-word' }, t('showReplay'))),
      // the long show offers the collage; the collage offers its picture to keep
      days.length > 1 && !collage && !pics ? h('button', { class: 'big-btn', onclick: stop(() => { close(); playSlideshow(days, { title, collage: true }); }) }, h('span', { class: 'emoji' }, '🖼️'), h('span', { class: 'btn-word' }, t('collageMake'))) : null,
      collage ? h('button', { class: 'big-btn', onclick: stop(() => makeCollage(days)) }, h('span', { class: 'emoji' }, '📥'), h('span', { class: 'btn-word' }, t('collageSave'))) : null,
      h('button', { class: 'big-btn red', 'aria-label': t('close'), onclick: stop(close) }, h('span', { class: 'emoji' }, '👍'))].filter(Boolean));
  }
  show();
}

/** The party behind the daily show: a garland of lights, soft glowing lights
 *  drifting, snow; tinted by the day (--hue). Only transform and opacity move. */
function partyBg() {
  const bulbs = h('div', { class: 'ss-garland' }, ...Array.from({ length: 9 }, (_, k) => h('img', { src: artURL('bulb'), alt: '', style: { '--r': (k % 2 ? 16 : -14) + 'deg', '--d': (k * .23) + 's' } })));
  const bokeh = h('div', { class: 'ss-bokeh' }, ...Array.from({ length: 10 }, (_, k) => h('i', { style: { left: ((k * 37) % 100) + '%', top: ((k * 53) % 90) + '%', '--s': (30 + (k * 17) % 60) + 'px', '--d': (k * .7) + 's' } })));
  const stars = h('div', { class: 'ss-stars' }, ...['star', 'snowflake', 'star', 'sparkle', 'snowflake', 'star'].map((n, k) => h('img', { src: artURL(n), alt: '', style: { left: (6 + k * 17) + '%', '--d': (k * 1.1) + 's' } })));
  return h('div', { class: 'ss-bg', 'aria-hidden': 'true' }, bokeh, h('div', { class: 'ss-snow' }), stars, bulbs);
}

// ---------------------------------------------------------------- Christmas Eve: all the memories

/** Under the big tree once door 24 is open (a tap on the tree plays our
 *  journey, see journey.js): every photo one by one, and the collage (days
 *  nobody took a photo are left out). */
export function memoriesBlock() {
  if (!net.photosEnabled() || !store.isUnlocked(DAYS)) return null;
  const days = [];
  for (let d = 1; d <= DAYS; d++) if (photosOf(d).length) days.push(d);
  if (!days.length) return null;
  return h('div', { class: 'memories' },
    days.length ? h('button', { class: 'big-btn memories-play', onclick: () => { unlock(); sfx.tap(); playMemories(); } },
      h('span', { class: 'emoji' }, '🎞️'), h('span', { class: 'btn-word' }, t('memoriesPlay'))) : null,
    days.length ? h('button', { class: 'big-btn blue memories-collage', onclick: () => { unlock(); sfx.tap(); playCollage(); } },
      h('span', { class: 'emoji' }, '🖼️'), h('span', { class: 'btn-word' }, t('collageMake'))) : null);
}

const photoDays = () => Array.from({ length: DAYS }, (_, k) => k + 1).filter(d => photosOf(d).length);
/** Every photo of December, one by one. */
export function playMemories() { playSlideshow(photoDays(), { title: t('memoriesTitle') }); }
/** Every photo of December, a few on each slide. */
export function playCollage() { playSlideshow(photoDays(), { title: t('memoriesTitle'), collage: true }); }

/** The photos for the journey at the end: every day with photos, each photo
 *  with its owner, its reactions counted and whether it won the day's vote. */
export function journeyDays() {
  if (!net.photosEnabled()) return [];
  const out = [];
  for (let d = 1; d <= DAYS; d++) {
    const ps = photosOf(d);
    if (!ps.length) continue;
    const wins = winnersOf(d);
    out.push({ day: d, date: dateOf(d), question: photoDay(d).question,
      photos: ps.map(p => ({ p, m: memberOf(p.id), win: wins.includes(p.id), love: Object.values(p.r || {}).reduce((a, ids) => a + ids.length, 0) })) });
  }
  return out;
}
/** An Instax print of a photo for the journey (thumb: the small picture). */
export function journeyPrint(p, { thumb = false, cap = null, cls = '' } = {}) {
  const img = h('img', { class: 'ix-img', alt: '', draggable: 'false' });
  fillImg(img, p, thumb);
  return instax(img, p, { cap, cls });
}

const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

// the frames on the picture to keep (the same as on screen)
const LOOK_PAINT = {
  snow: { bg: '#fbf6ea', dot: 'rgba(140, 170, 220, .5)', ink: '#3b2a4d' },
  red: { bg: '#c8323f', dot: 'rgba(255, 255, 255, .55)', ink: '#fff6e0' },
  candy: { bg: '#fbf6ea', stripe: '#d7263d', ink: '#3b2a4d' },
  green: { bg: '#1f6b45', dot: 'rgba(255, 214, 120, .6)', ink: '#ffe9a8' },
  night: { bg: '#1d2e63', dot: 'rgba(255, 255, 255, .6)', ink: '#ffe9a8' },
  gold: { bg: '#f4cf6b', dot: 'rgba(255, 255, 255, .6)', ink: '#5a3b12' },
};

/** All the photos of `days` on one picture to keep: a night-blue page with
 *  Instax prints in rows, each with its date and name, the title on top.
 *  Small enough for any phone (thumbnails when there are many). */
export async function makeCollage(days = null) {
  days ||= Array.from({ length: DAYS }, (_, k) => k + 1);
  const all = [];
  for (const d of days) all.push(...photosOf(d));
  if (!all.length) return;
  const wait = h('div', { class: 'overlay' }, h('div', { class: 'card' }, h('h2', {}, t('collageMake')), h('p', {}, t('photoSaving'))));
  document.body.append(wait);
  try {
    const n = all.length, thumbs = n > 40;
    const cols = n <= 4 ? 2 : n <= 12 ? 3 : n <= 30 ? 5 : n <= 80 ? 8 : 12;
    const rows = Math.ceil(n / cols);
    const cw = n > 80 ? 150 : thumbs ? 170 : 240, chh = Math.round(cw * 86 / 54), gap = Math.round(cw / 9), pad = 60, top = 150;
    const W = pad * 2 + cols * cw + (cols - 1) * gap, H = top + rows * (chh + gap) + pad;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0c1433'); bg.addColorStop(1, '#1d2e63');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    // a few far stars and snow
    g.fillStyle = 'rgba(255,255,255,.55)';
    for (let k = 0; k < W * H / 9000; k++) { g.beginPath(); g.arc((k * 7919) % W, (k * 104729) % H, 1 + (k % 3) * .6, 0, 7); g.fill(); }
    await document.fonts?.ready;
    g.fillStyle = '#ffe9a8';
    g.textAlign = 'center';
    g.font = '650 64px Fraunces, Georgia, serif';
    g.fillText(t('collageTitle', { year: store.seasonYear() }), W / 2, 100);
    const stickers = {};
    for (const L of LOOKS) stickers[L.st] = await loadImg(artURL(L.st)).catch(() => null);
    // one photo at a time, so a phone never holds them all at once
    for (let k = 0; k < n; k++) {
      const p = all[k];
      const im = await photoURL(p, thumbs).then(loadImg).catch(() => null);
      const L = lookOf(p), P = LOOK_PAINT[L.k];
      const x = pad + (k % cols) * (cw + gap), y = top + Math.floor(k / cols) * (chh + gap);
      g.save();
      g.translate(x + cw / 2, y + chh / 2);
      g.rotate(((k % 2 ? 1 : -1) * (1 + (k * 7) % 3)) * Math.PI / 180);
      g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 16; g.shadowOffsetY = 6;
      g.fillStyle = P.bg;
      g.fillRect(-cw / 2, -chh / 2, cw, chh);
      g.shadowColor = 'transparent';
      if (P.stripe) {
        g.save();
        g.beginPath(); g.rect(-cw / 2, -chh / 2, cw, chh); g.clip();
        g.strokeStyle = P.stripe; g.lineWidth = cw / 22;
        for (let q = -chh; q < chh + cw; q += cw / 11) { g.beginPath(); g.moveTo(-cw / 2 + q, -chh / 2); g.lineTo(-cw / 2 + q - chh, chh / 2); g.stroke(); }
        g.restore();
      } else {
        g.fillStyle = P.dot;
        for (let q = 0; q < 40; q++) { g.beginPath(); g.arc(-cw / 2 + (q * 37 % 100) / 100 * cw, -chh / 2 + (q * 61 % 100) / 100 * chh, cw / 120 + (q % 3) * cw / 240, 0, 7); g.fill(); }
      }
      const side = cw * 4 / 54, iw = cw - 2 * side, ih = iw * 62 / 46, iy = -chh / 2 + cw * 6 / 54;
      g.fillStyle = '#20304f';
      g.fillRect(-iw / 2, iy, iw, ih);
      if (im) {
        // cover the box with the photo
        const r = Math.max(iw / im.width, ih / im.height), sw = iw / r, sh = ih / r;
        g.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, -iw / 2, iy, iw, ih);
      }
      // the strip at the bottom: a cream label on the striped frame, then date and name
      const sy = iy + ih, sh2 = chh / 2 - sy;
      if (P.stripe) { g.fillStyle = '#fbf6ea'; g.fillRect(-iw / 2, sy + sh2 * .12, iw, sh2 * .76); }
      const m = memberOf(p.id);
      g.fillStyle = P.ink;
      g.font = `600 ${Math.round(cw / 10)}px Fraunces, Georgia, serif`;
      g.fillText(dateOf(p.day), 0, sy + sh2 * .45);
      g.font = `700 ${Math.round(cw / 14)}px Nunito, sans-serif`;
      if (m) g.fillText(displayName(m), 0, sy + sh2 * .78);
      const sticker = stickers[L.st];
      if (sticker) { const ss = cw * .3; g.drawImage(sticker, cw / 2 - ss * .8, chh / 2 - ss * .9, ss, ss); }
      g.restore();
    }
    const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.86));
    wait.remove();
    if (blob) keepCollage(blob);
  } catch (e) {
    console.error(e);
    wait.remove();
  }
}

function keepCollage(blob) {
  const url = URL.createObjectURL(blob);
  const name = `advent-${store.seasonYear()}.jpg`;
  const close = () => { overlay.remove(); URL.revokeObjectURL(url); };
  const file = typeof File === 'function' ? new File([blob], name, { type: 'image/jpeg' }) : null;
  const canShare = file && navigator.canShare?.({ files: [file] });
  const overlay = h('div', { class: 'overlay', onpointerdown: e => { if (e.target === overlay) close(); } },
    h('div', { class: 'card collage-card' },
      h('h2', {}, t('memoriesTitle')),
      h('div', { class: 'collage-pic' }, h('img', { src: url, alt: t('memoriesTitle') })),
      h('div', { class: 'btn-row' },
        canShare ? h('button', { class: 'big-btn blue', onclick: () => navigator.share({ files: [file], title: t('memoriesTitle') }).catch(() => {}) }, h('span', { class: 'emoji' }, '📤'), h('span', { class: 'btn-word' }, t('collageShare'))) : null,
        h('a', { class: 'big-btn', href: url, download: name }, h('span', { class: 'emoji' }, '📥'), h('span', { class: 'btn-word' }, t('collageSave'))),
        h('button', { class: 'big-btn red', 'aria-label': t('close'), onclick: close }, h('span', { class: 'emoji' }, '👍')))));
  document.body.append(overlay);
  celebrate('confetti', 1600);
}
