// Talking to the family server: REST for families/scores, a WebSocket for the
// live room. Everything degrades gracefully: if the server can't be reached
// the calendar still works on this device alone.

import * as store from './store.js';
import { lang } from './i18n.js';
import { isPreview } from './preview.js';
import * as profiles from './profiles.js';

// this family profile's code and device key live in its slot (see profiles.js)
const LS = () => profiles.famSlotKey();
const listeners = new Map();

let fam = loadFam();          // { code, token, name, created }
let family = null;            // last GET /api/families/:code
let online = [];              // [{ id, state, day, score }]
let ws = null;
let wsRetry = 0;
let wsTimer = null;
let myStatus = { state: 'calendar', day: null, score: 0 };
let jars = {};                // { [day]: goal steps the whole family made on that door }
let lastRefresh = 0;          // when the family was last fetched (ms)
let statusDirty = false;      // score/goal changes not sent because nobody else was online
let lastScoreSent = 0;
let jarPending = { day: null, n: 0 };
let jarTimer = null;
let golds = {};               // { [day]: player ids who won it gold (all together) }
let goAt = {};                // { [day]: Date.now() when the lobby's round starts together }

function loadFam() {
  let f = {};
  try { f = JSON.parse(localStorage.getItem(LS())) || {}; } catch { /* ignore */ }
  store.setFamilyStart(f.created);
  return f;
}
function saveFam() {
  try { localStorage.setItem(LS(), JSON.stringify(fam)); } catch { /* ignore */ }
}

function token() {
  if (!fam.token) {
    const b = crypto.getRandomValues(new Uint8Array(24));
    fam.token = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
    saveFam();
  }
  return fam.token;
}

export function on(type, fn) {
  if (!listeners.has(type)) listeners.set(type, new Set());
  listeners.get(type).add(fn);
  return () => listeners.get(type).delete(fn);
}
function emit(type, data) {
  for (const fn of listeners.get(type) || []) {
    try { fn(data); } catch (e) { console.error(e); }
  }
}

/** My id and device key as headers: the server only shows family-only things
 *  (my hugs, the family's photos) to the device that really is me. */
export function authHeaders() {
  return { 'x-token': token(), 'x-player': store.player()?.id || '' };
}

async function api(path, opts = {}) {
  const res = await fetch('/api' + path, {
    ...opts,
    // every call carries this device's key; the server checks what it may do
    headers: { 'content-type': 'application/json', 'x-token': token(), 'x-player': opts.player ?? store.player()?.id ?? '' },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || res.statusText), { status: res.status });
  return data;
}

const tz = () => -new Date().getTimezoneOffset();

// ---------------------------------------------------------------- family

export function familyCode() { return fam.code || null; }
export function familyData() { return family; }
export function onlineList() { return online; }
export function isOnline(id) { return online.some(o => o.id === id); }
export function statusOf(id) { return online.find(o => o.id === id) || null; }

export function inviteLink(code = fam.code) {
  const u = new URL(location.href);
  u.search = '';
  u.hash = '';
  u.searchParams.set('family', code);
  u.searchParams.set('lang', lang()); // the link preview speaks the inviter's language
  return u.toString();
}

/** Family code from the page URL (?family=ABC123), if any. */
export function codeFromUrl() {
  const c = new URLSearchParams(location.search).get('family');
  return c ? c.toUpperCase().replace(/[^A-Z0-9]/g, '') : null;
}

export async function peekFamily(code) {
  return api('/families/' + encodeURIComponent(code));
}

/** Create a family on the server (no members yet). Join it with joinFamily(code). */
export async function newFamily(name) {
  return api('/families', { method: 'POST', body: { name } });
}

export async function createFamily(name) {
  const f = await newFamily(name);
  await joinFamily(f.code);
  return f;
}

export async function joinFamily(code) {
  fam.code = code;
  try {
    await syncPlayer();
  } catch (e) {
    if (profiles.slot() === 'new') fam.code = null;
    throw e;
  }
  keepProfile(code);
  await refresh();
  connect();
}

/** A new profile was accepted by family `code`: it becomes that family's saved, active profile. */
function keepProfile(code) {
  if (profiles.slot() === 'new') profiles.commitNew(code, store.snapshot(), fam);
  saveFam();
}

function dropConnection() {
  if (ws) { ws.onclose = null; ws.close(); }
  ws = null;
  clearTimeout(wsTimer);
  family = null;
  online = [];
}

/** Families this device has a profile in: [{ code, player, presents, active }] */
export function myFamilies() {
  return profiles.codes().map(c => ({ ...profiles.summary(c), active: c === profiles.active() && !profiles.isPending() }));
}

/** Switch to my profile in another family on this device. */
export async function switchTo(code) {
  dropConnection();
  profiles.setActive(code);
  store.reloadSlot();
  fam = loadFam();
  emit('family', null);
  await refresh();
  connect();
}

/** Start a separate, new profile for another family (nothing moves over). */
export function beginNewProfile() {
  dropConnection();
  profiles.beginNew();
  store.reloadSlot();
  fam = loadFam();
}

/** Back out of a new profile: return to the active family. */
export function cancelNewProfile() {
  if (!profiles.isPending()) return;
  profiles.cancelNew();
  store.reloadSlot();
  fam = loadFam();
  refresh();
  connect();
}

/**
 * "That's me": continue as an existing member of family `code` on this device
 * (a new phone, or storage that was wiped). Brings back their character,
 * presents and best scores.
 */
export async function claimPlayer(code, memberId, pin) {
  await api('/players/' + encodeURIComponent(memberId) + '/claim', { method: 'POST', body: { token: token(), family: code, pin } });
  fam.code = code;
  const f = await api(`/families/${code}?season=${store.seasonYear()}`, { player: memberId });
  const m = f.members.find(x => x.id === memberId);
  store.adoptPlayer({ ...m, pin }, f.scores[memberId] || {});
  fam.created = f.family?.created || 0;
  store.setFamilyStart(fam.created);
  keepProfile(code);
  family = f;
  emit('family', family);
  connect();
  return m;
}

/** Leave this family: my profile and its progress are deleted on the server
 *  (PIN if I set one) and forgotten on this device. Joining again starts fresh. */
export async function leaveForGood(pin) {
  const p = store.player();
  if (p && fam.code) {
    await api('/players/' + encodeURIComponent(p.id) + '/leave', { method: 'POST', body: { token: token(), pin } });
  }
  logout();
}

/** Log out of this family's profile: this device forgets it (the player,
 *  scores and key). It stays on the server; come back with the family code
 *  and PIN. Another family profile on this device, if any, becomes active. */
export function logout() {
  dropConnection();
  const code = fam.code;
  if (code && profiles.has(code)) profiles.remove(code);
  else try { localStorage.removeItem(LS()); } catch { /* ignore */ }
  store.reloadSlot();
  fam = loadFam();
}

/** The family is gone from the server: forget its profile here. */
export function leaveFamily() {
  logout();
  emit('family', null);
}

/** Send my character to the server (create or update). */
export async function syncPlayer() {
  const p = store.player();
  if (!p || !fam.code) return;
  const r = await api('/players/' + encodeURIComponent(p.id), {
    method: 'PUT',
    body: { token: token(), family: fam.code, pin: p.pin, character: { name: p.name, face: p.face, hat: p.hat, color: p.color } },
  });
  // a newcomer waits at the door until someone in the family lets them in
  if (r && r.approved === false && !fam.waiting) { fam.waiting = true; saveFam(); }
}

/** Headers that say who this device is (for calls made outside this file). */

export async function refresh() {
  if (!fam.code) return null;
  try {
    lastRefresh = Date.now();
    family = await api(`/families/${fam.code}?season=${store.seasonYear()}`);
    // a newcomer waits until someone in the family lets them in
    if (family.me === 'pending') {
      family = null;
      const fresh = !fam.waiting;
      if (fresh) { fam.waiting = true; saveFam(); }
      waitForDoor();
      if (fresh) emit('family', null);
      return null;
    }
    if (family.me !== 'member') {
      family = null;
      // they said no (or it was never a member here): this profile goes
      if (fam.waiting) { leaveFamily(); emit('turnedAway'); }
      return null;
    }
    if (fam.waiting) { fam.waiting = false; saveFam(); connect(); emit('admitted'); }
    if (family.family?.name !== fam.name || family.family?.created !== fam.created) {
      fam.name = family.family?.name || '';
      fam.created = family.family?.created || 0;
      saveFam();
    }
    store.setFamilyStart(fam.created);
    // presents I won on my other devices count here too
    const me = store.player()?.id;
    if (me && !isPreview()) store.syncDays(family.scores?.[me]);
    emit('family', family);
    return family;
  } catch (e) {
    if (e.status === 404) leaveFamily();
    return null;
  }
}

// ---------------------------------------------------------------- letting newcomers in

/** Am I waiting for someone in the family to let me in? */
export function isWaiting() { return !!(fam.code && fam.waiting); }

/** Newcomers waiting at the family's door (any member can let them in). */
export function pendingMembers() { return family?.pending || []; }

/** Let a newcomer in (yes) or turn them away. */
export async function answerNewcomer(id, yes) {
  await api('/players/' + encodeURIComponent(id) + '/approve', { method: 'POST', body: { playerId: store.player().id, token: token(), yes } });
  await refresh();
}

// while waiting, ask every few seconds whether someone let me in
let doorTimer = null;
function waitForDoor() {
  if (doorTimer) return;
  doorTimer = setTimeout(() => { doorTimer = null; if (fam.waiting && !document.hidden) refresh(); else if (fam.waiting) waitForDoor(); }, 5000);
}

export function member(id) {
  return family?.members.find(m => m.id === id) || null;
}

export function others() {
  const me = store.player()?.id;
  return (family?.members || []).filter(m => m.id !== me);
}

/** { presents, points } for a family member (counted rounds only). */
// extra presents (a won photo vote), per member; set by photos.js
let bonus = {};
export function setBonus(map) { bonus = map || {}; }

export function memberTotal(id) {
  let presents = bonus[id] || 0, points = 0;
  for (const r of Object.values(family?.scores?.[id] || {})) { presents += r.d; points += r.b; }
  return { presents, points };
}

/** How far along the road a member is: the doors passed one after another
 *  from door 1 (a present won, or the goal reached later without one). */
export function memberPassed(id) {
  const days = family?.scores?.[id] || {};
  let n = 0;
  while (n < 24 && (days[n + 1]?.p || days[n + 1]?.d)) n++;
  return n;
}

/** A member's counted record for a day: { b: best points, d: 1 if present opened } or null. */
export function dayOf(id, day) {
  return family?.scores?.[id]?.[day] || null;
}

/** Who in the family opened the present on `day`. */
export function openedDay(day) {
  return (family?.members || []).filter(m => family.scores?.[m.id]?.[day]?.d);
}

/** Who in the family played `day` on its day (opened or not). */
export function playedDay(day) {
  return (family?.members || []).filter(m => family.scores?.[m.id]?.[day]);
}

// ---------------------------------------------------------------- scores & hugs

/** A round starts: the server notes the time (a score needs a round it saw
 *  start). Tried a few times in the background; submitScore waits for it. */
let roundP = null;
export function startRound(day) {
  roundP = null;
  if (!fam.code || isPreview() || fam.waiting) return;
  roundP = (async () => {
    for (let i = 0; i < 4; i++) {
      try { return { day, id: (await api('/rounds', { method: 'POST', body: { playerId: store.player().id, token: token(), day } })).round }; }
      catch (e) { if (e.status && e.status < 500 && e.status !== 429) return null; await new Promise(r => setTimeout(r, 2000 * (i + 1))); }
    }
    return null;
  })();
}

/** The round in play, once the server has noted it: { day, id } (for the checkpoint). */
export function roundNow() { return roundP; }
/** Carry on a round the server already saw begin (the page reloaded mid-round). */
export function continueRound(day, id) {
  roundP = id ? Promise.resolve({ day, id }) : null;
  if (!roundP) startRound(day);
}

export async function submitScore(day, points, done) {
  if (!fam.code || isPreview()) return null;
  try {
    const round = await roundP;
    roundP = null;
    if (!round || round.day !== day) return null;
    const r = await api('/scores', { method: 'POST', body: { playerId: store.player().id, token: token(), day, points, done, round: round.id, tz: tz() } });
    if (r.counted && family) {
      const me = store.player().id;
      (family.scores[me] ||= {})[day] = { b: r.best, d: r.done ? 1 : 0, p: r.passed || r.done ? 1 : 0 };
      emit('family', family);
    }
    return r;
  } catch { return null; }
}

/** Cheer someone: live if they are online, otherwise saved as a hug for later. */
export function cheer(to, emoji) {
  if (to && !isOnline(to) && fam.code) {
    api('/hugs', { method: 'POST', body: { playerId: store.player().id, token: token(), to, emoji } }).catch(() => {});
    return 'saved';
  }
  send({ type: 'cheer', to, emoji });
  return 'live';
}

// ---------------------------------------------------------------- family photos
// Only for the family: every call carries my id and device key. Pictures are
// fetched with them too and shown from blob: addresses, never a public link.

export function photosEnabled() { return !!fam.code && !!store.player() && !isPreview(); }

/** This season's photos: [{ day, id, at, r: { emoji: [ids] } }], or null. */
export async function listPhotos() {
  if (!photosEnabled()) return null;
  try { return await api('/photos'); } catch { return null; }
}

/** One photo as a Blob (thumb: the little one). The address names the photo's
 *  time, so the browser keeps it and a retake is fetched fresh. */
export async function photoBlob(day, id, at, thumb = false) {
  const res = await fetch(`/api/photos/${day}/${encodeURIComponent(id)}?v=${at}${thumb ? '&s=th' : ''}`, { headers: authHeaders() });
  if (!res.ok) throw new Error('photo ' + res.status);
  return res.blob();
}

/** Hang my photo on a door (img, th: base64 JPEGs, already small). */
export function uploadPhoto(day, img, th) {
  return api('/photos/' + day, { method: 'PUT', body: { img, th } });
}

export function votePhoto(day, owner) {
  return api(`/photos/${day}/vote`, { method: 'POST', body: { for: owner } });
}

export function reactPhoto(day, owner, e) {
  return api(`/photos/${day}/${encodeURIComponent(owner)}/react`, { method: 'POST', body: { e } });
}

// ---------------------------------------------------------------- live room

function send(msg) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg));
}

/** Is anyone else from the family on the site right now? */
function othersOnline() {
  const me = store.player()?.id;
  return online.some(o => o.id !== me);
}

/** extra: { goal, t, watch, ready } (goal steps so far, seconds into the round, who I'm watching,
 *  ready in a game lobby)
 *  A change of state, door or goal step goes out at once. Score-only updates
 *  go out at most once a second, and not at all while nobody else is online
 *  to see them (they are sent as soon as someone arrives). */
export function setStatus(state, day = null, score = 0, extra = {}) {
  const next = { state, day, score, goal: extra.goal || 0, t: extra.t || 0, watch: extra.watch || null, ready: !!extra.ready, watcher: !!extra.watcher, push: !!extra.push };
  if (Object.keys(next).every(k => myStatus[k] === next[k])) return;
  const big = ['state', 'day', 'goal', 'watch', 'ready', 'watcher', 'push'].some(k => myStatus[k] !== next[k]);
  myStatus = next;
  const now = Date.now();
  if (!big && (!othersOnline() || now - lastScoreSent < 1000)) { statusDirty = true; return; }
  sendStatus();
}

function sendStatus() {
  statusDirty = false;
  lastScoreSent = Date.now();
  send({ type: 'status', ...myStatus });
}

// ---------------------------------------------------------------- playing together

/** Mirror one of my taps (x, y as 0..1 of the stage) to relatives watching or
 *  playing the same door. Nobody there to see it: nothing is sent. */
export function sendTap(day, x, y, hit = true) {
  if (myStatus.state !== 'playing') return;
  const me = store.player()?.id;
  const someone = online.some(o => o.id !== me && ((o.state === 'playing' && o.day === day) || (o.state === 'watching' && o.watch === me)));
  if (someone) send({ type: 'live', day, k: 'tap', x, y, hit: hit ? 1 : 0 });
}

/** Put one of my goal steps into the family jar for `day`. Steps go out in
 *  small bundles (one message a second at most); the jar shows them at once. */
export function addToJar(day) {
  if (!fam.code || isPreview() || !ws || ws.readyState !== 1) return false;
  if (jarPending.day !== day) flushJar();
  jarPending.day = day;
  jarPending.n++;
  jars[day] = (jars[day] || 0) + 1;   // shown right away; the room's count replaces it
  if (!jarTimer) jarTimer = setTimeout(flushJar, 1000);
  return true;
}

function flushJar() {
  clearTimeout(jarTimer);
  jarTimer = null;
  if (jarPending.n) send({ type: 'jar', day: jarPending.day, n: jarPending.n });
  jarPending = { day: null, n: 0 };
}

/** Goal steps the whole family put in the jar for `day` (null when not in a live family). */
export function jarOf(day) {
  return fam.code && ws && ws.readyState === 1 ? (jars[day] || 0) : null;
}

/** Did member `id` win door `day` gold (together with everyone they played with)? */
export function isGold(id, day) {
  return !!golds[day]?.includes(id);
}

/** Everyone online waiting in the lobby of door `day` (me included). */
export function lobbyOf(day) {
  return online.filter(o => o.state === 'lobby' && o.day === day);
}

/** When the lobby of door `day` starts its round together (a Date.now() time),
 *  or null while not everyone there is ready. */
export function lobbyGo(day) {
  return goAt[day] ?? null;
}

/** Who is watching `id` play right now. */
export function watchersOf(id) {
  return online.filter(o => o.state === 'watching' && o.watch === id).map(o => o.id);
}

export function connect() {
  if (!fam.code || !store.player() || isPreview() || document.hidden || fam.waiting) return;
  if (ws && (ws.readyState === 0 || ws.readyState === 1)) return;
  clearTimeout(wsTimer);
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const url = `${proto}//${location.host}/api/live/${fam.code}?player=${encodeURIComponent(store.player().id)}&token=${token()}`;
  try { ws = new WebSocket(url); } catch { return; }
  ws.onopen = () => {
    wsRetry = 0;
    send({ type: 'status', ...myStatus });
    emit('connection', true);
  };
  ws.onmessage = ev => {
    let msg;
    try { msg = JSON.parse(ev.data); } catch { return; }
    if (msg.type === 'presence') {
      online = msg.online;
      // the room says how long until each ready lobby starts; keep the first
      // time we heard it, so later presence updates don't make it jump
      const go = msg.go || {};
      const now = Date.now();
      const next = {};
      for (const [d, ms] of Object.entries(go)) next[d] = goAt[d] ?? now + Number(ms || 0);
      goAt = next;
      if (statusDirty && othersOnline()) sendStatus();   // someone arrived: show them my round
      if (online.some(o => !member(o.id))) refresh();
      emit('presence', online);
    } else if (msg.type === 'members') {
      refresh();
    } else if (msg.type === 'scored') {
      if (msg.counted && family) { (family.scores[msg.from] ||= {})[msg.day] = { b: msg.best, d: msg.isDone ? 1 : 0, p: msg.passed || msg.isDone ? 1 : 0 }; emit('family', family); }
      emit('scored', msg);
    } else if (msg.type === 'photos') {
      emit('photos', msg);
    } else if (msg.type === 'cheer') {
      emit('cheer', msg);
    } else if (msg.type === 'live') {
      emit('live', msg);
    } else if (msg.type === 'golds' || msg.type === 'gold') {
      // gold presents: everyone in a round played together won it
      const all = msg.type === 'gold' ? { [msg.day]: msg.ids } : (msg.golds || {});
      const me = store.player()?.id;
      for (const [d, ids] of Object.entries(all)) {
        golds[d] = ids;
        if (ids.includes(me)) store.markGold(Number(d));
      }
      emit('gold', msg);
    } else if (msg.type === 'jars') {
      jars = { ...(msg.jars || {}) };
      if (jarPending.n) jars[jarPending.day] = (jars[jarPending.day] || 0) + jarPending.n;   // my steps still on their way
      emit('jars', jars);
    }
  };
  ws.onclose = () => {
    emit('connection', false);
    online = [];
    goAt = {};
    emit('presence', online);
    if (!fam.code) return;
    wsRetry = Math.min(wsRetry + 1, 6);
    wsTimer = setTimeout(connect, 1000 * 2 ** wsRetry);
  };
}

// keep the connection warm on mobile networks (and tell the room we're still here)
setInterval(() => { if (!document.hidden) send({ type: 'ping' }); }, 25000);

// "Online" means looking at the site right now: a hidden tab, a locked phone or a
// closed page hangs up, and showing the page again reconnects at once.
function hangUp() {
  flushJar();
  clearTimeout(wsTimer);
  if (ws) { ws.onclose = null; try { ws.close(1000, 'away'); } catch { /* closing */ } }
  ws = null;
  wsRetry = 0;
  online = [];
  goAt = {};
  emit('connection', false);
  emit('presence', online);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hangUp();
  else { connect(); if (Date.now() - lastRefresh > 30000) refresh(); }
});
addEventListener('pagehide', hangUp);
addEventListener('pageshow', e => { if (e.persisted && !document.hidden) connect(); });
