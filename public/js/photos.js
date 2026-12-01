// The family photo album: real photos, for the family only.
//
// After winning a door's present (or any time from the round's card) each
// player takes a photo for that door: a 3-2-1 countdown, a look, "take
// another" as often as they like, then save. The photo is made small on the
// phone (at most 720 px, compressed JPEG, plus a tiny thumbnail) and only
// then sent; the server strips anything but the picture and keeps it in the
// family's own room.
//
// On the trail every open door has a little clothesline with the family's
// photos pegged on it, and a button by the door plays that day's slideshow:
// one photo after another, with reactions and "play again". On Christmas
// Eve the big tree at the end gets "play all our memories" and a collage of
// every photo, to keep.
//
//   loadPhotos()            fetch the list (on boot, and when someone adds one)
//   photosOf(day)           [{ day, id, at, r }] in family order
//   winnersLine()           the line of each day's best photo, on the trail
//   beforePlay(day, go)     the vote and the day's photo, before a game
//   slideshowButton(day)    the button by the door (null without photos)
//   askPhoto(day, opts)     the camera card
//   playSlideshow(days)     the slideshow (one day, or all of them)
//   memoriesBlock()         Christmas Eve: play everything + collage

import { h, celebrate } from './fx.js';
import { sfx, unlock } from './audio.js';
import { avatar, displayName } from './character.js';
import { t, lang, photoDay } from './i18n.js';
import * as net from './net.js';
import * as store from './store.js';

const DAYS = 24;
// photos are small: the long side at most this many pixels, 3:4 portrait
const PHOTO_W = 540, PHOTO_H = 720, THUMB_W = 150, THUMB_H = 200;
const PHOTO_MAX = 150 * 1024, THUMB_MAX = 22 * 1024;
const SLIDE_MS = 3600;

let list = [];              // [{ day, id, at, r }]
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
    const before = sig();
    list = (res.photos || []).filter(p => net.member(p.id) || p.id === store.player()?.id);
    votes = res.votes || {};
    if (Array.isArray(res.reactions)) reactions = res.reactions;
    loaded = true;
    shareBonus();
    if (sig() !== before) changed();
    return list;
  });
  return loading;
}
const sig = () => list.map(p => `${p.day}:${p.id}:${p.at}:${Object.entries(p.r || {}).map(([e, ids]) => e + ids.length).join()}`).sort().join('|')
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
const voteOver = (day, now = store.now().getTime()) => now >= opens(day) + 2 * DAY_MS;

/** Who won door `day`'s vote ([] while it runs or if nobody voted). */
export function winnersOf(day) { return voteOver(day) ? (votes[day]?.wins || []) : []; }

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
    if (!voteTime(d) || votes[d]?.mine) continue;
    const ps = photosOf(d);
    if (ps.length >= 2 && ps.some(p => p.id !== me)) return d;
  }
  return 0;
}

/** Before a game: the vote on yesterday's photos (if there is one), then my
 *  photo for this door (while it is the door's own day). Neither can be
 *  skipped; closing the card goes back to the trail without playing. */
export async function beforePlay(day, go) {
  if (!net.photosEnabled()) { go(); return; }
  if (!loaded) await Promise.race([loadPhotos(), new Promise(r => setTimeout(r, 2500))]);
  const v = pendingVote();
  if (v) { askVote(v, () => beforePlay(day, go)); return; }
  if (photoTime(day) && !myPhoto(day)) { askPhoto(day, { required: true, onSaved: go }); return; }
  go();
}

// someone in the family added, retook or took down a photo, or reacted to one
let reloadT = 0;
net.on('photos', () => { clearTimeout(reloadT); reloadT = setTimeout(loadPhotos, 400); });
net.on('family', () => { if (!loaded) loadPhotos(); });

const order = id => {
  const ms = net.familyData()?.members || [];
  const i = ms.findIndex(m => m.id === id);
  return i < 0 ? 999 : i;
};

/** The photos on one door, in the family's join order. */
export function photosOf(day) {
  return list.filter(p => p.day === day).sort((a, b) => order(a.id) - order(b.id));
}
export function myPhoto(day) {
  const me = store.player()?.id;
  return list.find(p => p.day === day && p.id === me) || null;
}
const memberOf = id => net.member(id) || (id === store.player()?.id ? store.player() : null);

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
 *  sideways. Tap one to play that day's photos. Null while there is none. */
export function winnersLine() {
  if (!net.photosEnabled()) return null;
  const pegs = [];
  for (let d = DAYS; d >= 1; d--) for (const id of winnersOf(d)) {
    const p = list.find(x => x.day === d && x.id === id);
    if (p) pegs.push(p);
  }
  if (!pegs.length) return null;
  const strip = h('div', { class: 'wl-strip' });
  pegs.forEach((p, i) => {
    const m = memberOf(p.id);
    const img = h('img', { class: 'pl-img', alt: m ? displayName(m) : '', draggable: 'false', decoding: 'async' });
    const pic = h('button', {
      class: 'pl-photo wl-photo', style: { '--tilt': ((i % 2 ? 1 : -1) * (2 + (p.day + i) % 3)) + 'deg' },
      'aria-label': t('showPlay', { n: p.day }) + (m ? ': ' + displayName(m) : ''),
      onclick: () => { unlock(); sfx.tap(); playSlideshow([p.day], { start: p.id }); },
    }, h('i', { class: 'pl-peg', 'aria-hidden': 'true' }),
      h('span', { class: 'pl-frame' }, img, h('span', { class: 'wl-date' }, dateOf(p.day, 'short'))),
      h('span', { class: 'wl-crown emoji', 'aria-hidden': 'true' }, '👑'));
    strip.append(pic);
    whenSeen(pic, () => fillImg(img, p, true));
  });
  return h('div', { class: 'winners-line', 'aria-label': t('winsTitle') }, h('i', { class: 'pl-string', 'aria-hidden': 'true' }), strip);
}

// ---------------------------------------------------------------- the vote

/** Vote on door `day`'s photos with that day's question: tap a photo (not
 *  my own), then Vote. No skipping; closing goes back to the trail. */
export function askVote(day, onDone) {
  if (document.querySelector('.vote-overlay')) return;
  const me = store.player()?.id;
  const ps = photosOf(day);
  let pick = null;
  const voteBtn = h('button', { class: 'big-btn pulse', disabled: true, onclick: () => send() }, h('span', { class: 'emoji' }, '✅'), h('span', { class: 'btn-word' }, t('voteGo')));
  const note = h('p', { class: 'cam-note' });
  const grid = h('div', { class: 'vote-grid' + (ps.length > 4 ? ' many' : '') });
  for (const p of ps) {
    const m = memberOf(p.id);
    const mine = p.id === me;
    const img = h('img', { class: 'vote-img', alt: m ? displayName(m) : '', draggable: 'false', decoding: 'async' });
    const b = h('button', { class: 'vote-photo' + (mine ? ' mine' : ''), disabled: mine, 'aria-pressed': 'false',
      onclick: () => {
        sfx.tap();
        pick = p.id;
        for (const x of grid.children) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }
        voteBtn.disabled = false;
      } },
      h('span', { class: 'pl-frame' }, img, h('span', { class: 'vote-name' }, mine ? t('voteYou') : (m ? displayName(m) : ''))),
      h('span', { class: 'vote-tick emoji', 'aria-hidden': 'true' }, '✅'));
    grid.append(b);
    fillImg(img, p, true);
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
      grid, note,
      h('div', { class: 'btn-row' },
        h('button', { class: 'big-btn red', 'aria-label': t('photoBack'), onclick: () => { sfx.tap(); close(); } }, h('span', { class: 'btn-word' }, t('photoBack'))),
        voteBtn)));
  document.body.append(overlay);
}

/** The little "play the photos" button by a door, or null when there are none yet. */
export function slideshowButton(day) {
  if (!photosOf(day).length) return null;
  return h('button', { class: 'show-btn', 'aria-label': t('showPlay', { n: day }), onclick: e => { e.stopPropagation(); unlock(); sfx.tap(); playSlideshow([day]); } },
    h('span', { class: 'emoji' }, '🎞️'));
}

// ---------------------------------------------------------------- the camera

/** Make a small JPEG (as base64) from a picture: cropped to 3:4, at most w x h. */
function shrink(src, w, h0, max, mirror) {
  const sw = src.videoWidth || src.naturalWidth || src.width, sh = src.videoHeight || src.naturalHeight || src.height;
  // cover-crop to 3:4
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

/** The camera card: look, 3-2-1, snap, then "take another" or save.
 *  opts.onDone() after saving (or closing), opts.hello: a line above the camera. */
export function askPhoto(day, { onDone, onSaved, hello, required = false } = {}) {
  if (!net.photosEnabled() || openCam) return;
  let stream = null, shot = null, busy = false, countT = 0;
  const video = h('video', { class: 'cam-video', playsinline: true, muted: true, autoplay: true });
  video.muted = true;
  const still = h('img', { class: 'cam-still', alt: '', draggable: 'false' });
  const count = h('div', { class: 'cam-count', 'aria-live': 'polite' });
  const flash = h('div', { class: 'cam-flash' });
  const note = h('p', { class: 'cam-note' });
  const view = h('div', { class: 'cam-view' }, video, still, h('div', { class: 'cam-frame', 'aria-hidden': 'true' }), count, flash);
  const file = h('input', { type: 'file', accept: 'image/*', capture: 'user', class: 'cam-file' });
  const pickBtn = h('button', { class: 'big-btn blue cam-pick', onclick: () => file.click() }, h('span', { class: 'emoji' }, '🖼️'), h('span', { class: 'btn-word' }, t('photoChoose')));
  const snapBtn = h('button', { class: 'cam-snap', 'aria-label': t('photoSnap'), onclick: () => countdown() }, h('span', { class: 'emoji' }, '📷'));
  const againBtn = h('button', { class: 'big-btn blue', onclick: () => retake() }, h('span', { class: 'emoji' }, '🔁'), h('span', { class: 'btn-word' }, t('photoAgain')));
  const saveBtn = h('button', { class: 'big-btn pulse', onclick: () => save() }, h('span', { class: 'emoji' }, '✅'), h('span', { class: 'btn-word' }, t('photoSave')));
  const controls = h('div', { class: 'btn-row cam-controls' });
  const mine = myPhoto(day);
  const removeBtn = mine ? h('button', { class: 'text-btn', onclick: async () => {
    if (busy) return;
    busy = true;
    try { await net.deletePhoto(day); await loadPhotos(); } catch { /* offline: stays */ }
    close();
  } }, t('photoRemove')) : null;

  const theme = photoDay(day).theme;
  const card = h('div', { class: 'card cam-card' },
    h('h2', {}, t('photoTitle')),
    // the day's theme, big: funny, scary, Santa...
    h('p', { class: 'cam-theme' }, h('small', {}, t('photoTheme')), h('b', {}, theme)),
    h('p', { class: 'cam-sub' }, hello || (required ? t('photoNeeded') : t('photoAsk', { date: dateOf(day) }))),
    view, note, controls,
    h('p', { class: 'cam-private' }, h('span', { class: 'emoji' }, '🔒'), ' ', t('photoPrivate')),
    h('div', { class: 'cam-gap', 'aria-hidden': 'true' }),
    required ? null : removeBtn,
    h('div', { class: 'btn-row' }, h('button', { class: 'big-btn red', onclick: () => close() }, h('span', { class: 'btn-word' }, t(required ? 'photoBack' : 'photoLater')))));
  const overlay = h('div', { class: 'overlay cam-overlay' }, card);
  openCam = overlay;
  document.body.append(overlay);

  function stop() {
    clearInterval(countT);
    if (stream) for (const tr of stream.getTracks()) tr.stop();
    stream = null;
  }
  function close(saved = false) {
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
    controls.replaceChildren(stream ? snapBtn : pickBtn);
  }
  function showShot(s) {
    shot = s;
    still.src = s.url;
    view.classList.add('taken');
    controls.replaceChildren(againBtn, saveBtn);
  }
  async function start() {
    note.textContent = '';
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('no camera');
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 1280 } }, audio: false });
      if (!overlay.isConnected) { stop(); return; }
      video.srcObject = stream;
      await video.play().catch(() => {});
      view.classList.add('live');
    } catch {
      stream = null;
      view.classList.add('nocam');
      note.textContent = t('photoNoCamera');
    }
    showLive();
  }
  function countdown() {
    if (!stream || countT || busy) return;
    unlock();
    let n = 3;
    count.textContent = n;
    count.classList.add('on');
    sfx.tap();
    countT = setInterval(() => {
      n--;
      if (n > 0) { count.textContent = n; sfx.tap(); return; }
      clearInterval(countT); countT = 0;
      count.classList.remove('on');
      count.textContent = '';
      flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
      sfx.pop?.();
      const s = shrink(video, PHOTO_W, PHOTO_H, PHOTO_MAX, true);
      const th = s && shrink(video, THUMB_W, THUMB_H, THUMB_MAX, true);
      if (s && th) showShot({ ...s, th: th.b64 });
    }, 800);
  }
  function retake() {
    sfx.tap();
    if (stream) showLive();
    else file.click();
  }
  file.addEventListener('change', () => {
    const f = file.files?.[0];
    file.value = '';
    if (!f || !/^image\//.test(f.type)) return;
    const img = new Image();
    const u = URL.createObjectURL(f);
    img.onload = () => {
      const s = shrink(img, PHOTO_W, PHOTO_H, PHOTO_MAX, false);
      const th = s && shrink(img, THUMB_W, THUMB_H, THUMB_MAX, false);
      URL.revokeObjectURL(u);
      if (s && th) showShot({ ...s, th: th.b64 });
    };
    img.onerror = () => URL.revokeObjectURL(u);
    img.src = u;
  });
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

// ---------------------------------------------------------------- the slideshow

/** Play the photos of `days` one after another. opts.start: begin at this player's photo. */
export function playSlideshow(days, { start = null, title = null } = {}) {
  const slides = [];
  for (const d of days) {
    const ps = photosOf(d);
    if (!ps.length) continue;
    // in the long one (all days), each day starts with its date
    if (days.length > 1) slides.push({ kind: 'date', day: d });
    for (const p of ps) slides.push({ kind: 'photo', day: d, p });
  }
  if (!slides.length) return;
  let i = Math.max(0, start ? slides.findIndex(s => s.p?.id === start) : 0);
  let timer = 0, ended = false;

  const stage = h('div', { class: 'ss-stage' });
  // a dot per photo; for the long show (all of December) a thin progress bar instead
  const many = slides.length > 24;
  const dots = many ? h('div', { class: 'ss-progress' }, h('i')) : h('div', { class: 'ss-dots' }, ...slides.map(() => h('i')));
  const bar = h('div', { class: 'ss-react' });
  const head = h('div', { class: 'ss-head' },
    h('h2', {}, title || dateOf(days[0])),
    h('button', { class: 'round-btn ss-close', 'aria-label': t('close'), onclick: () => close() }, h('span', { class: 'emoji' }, '✖️')));
  const endRow = h('div', { class: 'ss-end' });
  const overlay = h('div', { class: 'overlay ss-overlay' },
    h('div', { class: 'ss-box' }, head, stage, bar, dots, endRow));
  document.body.append(overlay);
  // tap the left or right of the photo to go back or on
  stage.addEventListener('click', e => {
    const r = stage.getBoundingClientRect();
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
  async function react(p, e, btn) {
    unlock();
    sfx.pop?.();
    // fly the reaction up over the photo right away; the server keeps count
    const fly = h('span', { class: 'ss-fly emoji' }, e);
    fly.style.left = (20 + Math.random() * 60) + '%';
    stage.append(fly);
    setTimeout(() => fly.remove(), 1600);
    btn.classList.toggle('on');
    // stay on this photo a little longer while people react
    clearTimeout(timer); timer = setTimeout(() => go(i + 1), SLIDE_MS);
    try {
      const res = await net.reactPhoto(p.day, p.id, e);
      const live = list.find(x => x.day === p.day && x.id === p.id);
      if (live && res?.r) { live.r = res.r; paintReactions(); }
    } catch { btn.classList.toggle('on'); }
  }
  function show() {
    clearTimeout(timer);
    ended = false;
    overlay.classList.remove('ended');
    endRow.replaceChildren();
    const s = slides[i];
    if (many) dots.firstChild.style.width = ((i + 1) / slides.length * 100) + '%';
    else [...dots.children].forEach((d, k) => d.classList.toggle('on', k === i));
    if (s.kind === 'date') {
      head.querySelector('h2').textContent = title || dateOf(s.day);
      stage.replaceChildren(h('div', { class: 'ss-slide ss-date' }, h('span', { class: 'ss-date-n' }, String(s.day)), h('span', {}, dateOf(s.day))));
      bar.replaceChildren();
      timer = setTimeout(() => go(i + 1), 1800);
      return;
    }
    const m = memberOf(s.p.id);
    const img = h('img', { class: 'ss-img', alt: m ? displayName(m) : '', draggable: 'false' });
    // the name is written on the polaroid, with a little face
    const frame = h('div', { class: 'ss-slide' + (i % 2 ? ' kb2' : '') }, h('div', { class: 'ss-polaroid' }, h('div', { class: 'ss-photo' }, img),
      h('div', { class: 'ss-caption' }, m ? avatar(m, 34) : null, m ? h('span', {}, displayName(m)) : null,
        winnersOf(s.day).includes(s.p.id) ? h('span', { class: 'emoji ss-crown', title: t('winBonus') }, '👑') : null)));
    stage.replaceChildren(frame);
    fillImg(img, s.p, false);
    if (days.length > 1) head.querySelector('h2').textContent = title || dateOf(s.day);
    paintReactions();
    // the next photo is fetched while this one shows
    const nx = slides[i + 1];
    if (nx?.p) photoURL(nx.p, false).catch(() => {});
    timer = setTimeout(() => go(i + 1), SLIDE_MS);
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
    endRow.replaceChildren(...[
      h('button', { class: 'big-btn blue', onclick: e => { e.stopPropagation(); sfx.tap(); go(0); } }, h('span', { class: 'emoji' }, '🔁'), h('span', { class: 'btn-word' }, t('showReplay'))),
      days.length > 1 ? h('button', { class: 'big-btn', onclick: e => { e.stopPropagation(); makeCollage(); } }, h('span', { class: 'emoji' }, '🖼️'), h('span', { class: 'btn-word' }, t('collageMake'))) : null,
      h('button', { class: 'big-btn red', 'aria-label': t('close'), onclick: e => { e.stopPropagation(); close(); } }, h('span', { class: 'emoji' }, '👍'))].filter(Boolean));
  }
  show();
}

// ---------------------------------------------------------------- Christmas Eve: all the memories

/** Under the big tree once door 24 is open: play every photo, and a collage. */
export function memoriesBlock() {
  if (!net.photosEnabled() || !store.isUnlocked(DAYS)) return null;
  const days = [];
  for (let d = 1; d <= DAYS; d++) if (photosOf(d).length) days.push(d);
  if (!days.length) return null;
  return h('div', { class: 'memories' },
    h('button', { class: 'big-btn memories-play', onclick: () => { unlock(); sfx.tap(); playSlideshow(days, { title: t('memoriesTitle') }); } },
      h('span', { class: 'emoji' }, '🎞️'), h('span', { class: 'btn-word' }, t('memoriesPlay'))),
    h('button', { class: 'big-btn blue memories-collage', onclick: () => { unlock(); sfx.tap(); makeCollage(); } },
      h('span', { class: 'emoji' }, '🖼️'), h('span', { class: 'btn-word' }, t('collageMake'))));
}

const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

/** Every photo of the season on one big picture: a night-blue page with
 *  polaroids in rows, each with its date, and the title on top. Shown in a
 *  card to keep (save or share). */
export async function makeCollage() {
  const all = [];
  for (let d = 1; d <= DAYS; d++) all.push(...photosOf(d));
  if (!all.length) return;
  const wait = h('div', { class: 'overlay' }, h('div', { class: 'card' }, h('h2', {}, t('collageMake')), h('p', {}, t('photoSaving'))));
  document.body.append(wait);
  try {
    const n = all.length;
    const cols = n <= 4 ? 2 : n <= 12 ? 3 : n <= 30 ? 4 : n <= 60 ? 6 : 8;
    const rows = Math.ceil(n / cols);
    const cw = 260, chh = 320, gap = 26, pad = 70, top = 170;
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
    g.fillText(t('collageTitle', { year: store.seasonYear() }), W / 2, 110);
    const imgs = await Promise.all(all.map(p => photoURL(p, false).then(loadImg).catch(() => null)));
    all.forEach((p, k) => {
      const x = pad + (k % cols) * (cw + gap), y = top + Math.floor(k / cols) * (chh + gap);
      g.save();
      g.translate(x + cw / 2, y + chh / 2);
      g.rotate(((k % 2 ? 1 : -1) * (1 + (k * 7) % 3)) * Math.PI / 180);
      g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 18; g.shadowOffsetY = 6;
      g.fillStyle = '#fbf6ea';
      g.fillRect(-cw / 2, -chh / 2, cw, chh);
      g.shadowColor = 'transparent';
      const iw = cw - 24, ih = iw * 4 / 3 > chh - 70 ? chh - 70 : iw * 4 / 3;
      const im = imgs[k];
      g.fillStyle = '#20304f';
      g.fillRect(-iw / 2, -chh / 2 + 12, iw, ih);
      if (im) {
        // cover the box with the photo
        const r = Math.max(iw / im.width, ih / im.height), sw = iw / r, sh = ih / r;
        g.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, -iw / 2, -chh / 2 + 12, iw, ih);
      }
      g.fillStyle = '#3b2a4d';
      g.font = '600 26px Fraunces, Georgia, serif';
      const m = memberOf(p.id);
      g.fillText(dateOf(p.day), 0, chh / 2 - 30);
      g.font = '700 18px Nunito, sans-serif';
      g.fillStyle = '#6b5a7d';
      if (m) g.fillText(displayName(m), 0, chh / 2 - 8);
      g.restore();
    });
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
