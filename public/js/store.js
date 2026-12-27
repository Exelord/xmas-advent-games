// Local persistence, players, scores and the calendar clock.
//
// Rules:
//  - Door N opens on December N at 18:00 CET (17:00 UTC), the same moment for
//    the whole family wherever they live.
//  - Reaching a game's goal opens its present only while its door is the
//    newest one: from 18:00 CET on its day until the next door opens.
//  - Points count whenever the door is open (also later); the best round is
//    kept (not the sum). The server checks both.
//  - The doors are a road: a door can be played only once every earlier door
//    is passed (goal reached, on time or later). See blockedBy().

import { isPreview, previewDate } from './preview.js';
import * as profiles from './profiles.js';

// Each family has its own profile slot (see profiles.js); preview mode has its own.
const key = () => isPreview() ? 'xmas-advent:dev:v1' : profiles.storeSlotKey();
export const DAYS = 24;

function blank() {
  return { version: 3, player: null, scores: {}, settings: { sound: 2 } };
}

let state = load();

function load() {
  try {
    const raw = localStorage.getItem(key());
    if (raw) {
      const s = JSON.parse(raw);
      if (s && s.version === 3) return { ...blank(), ...s };
    }
  } catch { /* private mode or corrupt: start fresh */ }
  return blank();
}

function save() {
  try { localStorage.setItem(key(), JSON.stringify(state)); } catch { /* storage full or blocked */ }
}

/** Load the profile of the current slot (after switching family). */
export function reloadSlot() { state = load(); }

/** The whole saved profile, to hand to another slot. */
export function snapshot() { return JSON.parse(JSON.stringify(state)); }

/** Forget my presents and scores on this device (start over). */
export function clearScores() {
  state.scores = {};
  save();
}

export function resetAll() {
  state = blank();
  save();
}

// ---------------- clock ----------------

export function now() {
  return previewDate() || new Date();
}

/** The December this calendar is about. It never moves on by itself: once open,
 *  the doors, results and photos stay for good, in any later month or year.
 *  (The same year as SEASON in src/worker.js.) */
export const SEASON = 2026;
export function seasonYear() { return SEASON; }

const OPEN_UTC_HOUR = 17;          // 18:00 CET (December has no summer time)
const DAY_MS = 86400000;
// a round started just before the next door opened still counts for its own door
const ROUND_GRACE_MS = 2 * 60 * 1000;

/** When door `day` opens: December `day`, 18:00 CET. */
export function releaseDate(day) {
  return new Date(Date.UTC(SEASON, 11, day, OPEN_UTC_HOUR));
}

export function isUnlocked(day, d = now()) {
  return d >= releaseDate(day, d);
}

/** True while door `day` is the newest one (its 24 hours, from 18:00 CET). */
// when this profile's family was started: doors that opened before it
// count fully whenever they are played (catching up late in December)
let familyStart = 0;
export function setFamilyStart(ms) { familyStart = Number(ms) || 0; }

/** A round of `day` played now earns the present and counts for family goals. */
export function isOnTime(day, d = now()) {
  return isScoringDay(day, d) || (isUnlocked(day) && releaseDate(day, d).getTime() < familyStart);
}

export function isScoringDay(day, d = now()) {
  const r = releaseDate(day, d).getTime();
  return d.getTime() >= r && d.getTime() < r + DAY_MS;
}

/** The newest open door (1..24) whose 24 hours are running, or null. */
export function todayDoor(d = now()) {
  for (let day = DAYS; day >= 1; day--) if (isScoringDay(day, d)) return day;
  return null;
}

/** The next door to open and when, or null after door 24. */
export function nextDoor(d = now()) {
  for (let day = 1; day <= DAYS; day++) {
    const at = releaseDate(day, d);
    if (d < at) return { day, at };
  }
  return null;
}

/** Sleeps until door 1 (0 once it is open). */
export function sleepsUntilStart(d = now()) {
  const start = releaseDate(1, d);
  if (d >= start) return 0;
  const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const today = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.max(1, Math.round((startDay - today) / DAY_MS));
}

export function seasonOver(d = now()) {
  return d.getTime() >= releaseDate(DAYS, d).getTime() + DAY_MS;
}

// ---------------- player ----------------
// One player per device. A character is { id, name, face, hat, color }.

export function player() { return state.player; }

export function savePlayer(ch) {
  const id = state.player?.id || Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  state.player = { pin: state.player?.pin, ...ch, id, name: (ch.name || '').trim().slice(0, 16) };
  save();
  return state.player;
}

/**
 * Become an existing family member on this device ("that's me"), and take
 * back the presents and best scores the server kept for them.
 * `days` is the family data's scores[playerId]: { day: { b: best, d: done } }.
 */
export function adoptPlayer(ch, days = {}) {
  state.player = { id: ch.id, name: ch.name || '', face: ch.face, hat: ch.hat, color: ch.color, pin: ch.pin };
  mergeDays(days);
  save();
  return state.player;
}

function mergeDays(days) {
  let changed = false;
  for (const [day, s] of Object.entries(days || {})) {
    const r = (state.scores[day] ||= { done: false, best: null, funDone: false, fun: null, plays: 0 });
    // presents won on another device have already been unwrapped there
    if (s.d && !r.done) { r.done = true; r.unwrapped = true; changed = true; }
    if ((s.p || s.d) && !r.passed) { r.passed = true; changed = true; }
    if (r.best === null || s.b > r.best) { r.best = s.b; changed = true; }
  }
  return changed;
}

/**
 * Take in what the server kept for me (the family data's scores[myId]):
 * presents and best scores won on my other devices show here too.
 */
export function syncDays(days) {
  if (mergeDays(days)) save();
}

/** Remember my 4-digit PIN on this device (so I can look it up here). */
export function setPin(pin) {
  if (!state.player) return;
  state.player.pin = pin;
  save();
}

// ---------------- scores ----------------

export function dayRecord(day) {
  return state.scores[day] || { done: false, best: null, funDone: false, fun: null, plays: 0 };
}

/**
 * Record a finished round. `done` = the game's goal was reached.
 * On the game's own day it counts: the present opens and the best score is kept.
 * Later it is just for fun.
 * Returns { counted, opened (present newly opened), newBest, best, done }.
 */
export function recordRound(day, points, done) {
  const r = (state.scores[day] ||= { done: false, best: null, funDone: false, fun: null, plays: 0 });
  r.plays++;
  // points count once the door is open; the present only in its own 24 hours
  // (or any time for doors that opened before the family was started)
  const onTime = isOnTime(day) || isOnTime(day, new Date(now().getTime() - ROUND_GRACE_MS));
  const counted = isUnlocked(day);
  let newBest = false, opened = false;
  if (counted) {
    if (onTime && done && !r.done) { r.done = true; opened = true; }
    // reaching the goal passes the door, also late (no present then): the road goes on
    if (done) r.passed = true;
    if (!onTime && done) r.funDone = true;
    if (r.best === null || points > r.best) { r.best = points; newBest = true; }
  } else {
    if (done) r.funDone = true;
    if (r.fun === null || points > r.fun) { r.fun = points; newBest = true; }
  }
  save();
  return { counted, onTime, opened, newBest, best: r.best, done: r.done };
}

/** Door `day` is passed: its goal reached (a present won, or later without one). */
export function isPassed(day) {
  const r = state.scores[day];
  return !!(r && (r.done || r.passed));
}

/** Doors passed one after another from door 1 (where my pawn stands). */
export function passedRun() {
  let n = 0;
  while (n < DAYS && isPassed(n + 1)) n++;
  return n;
}

/**
 * The doors are a road, not a teleport: an open door can be played only once
 * every earlier door is passed. Returns the first door still to pass before
 * `day`, or 0 when `day` can be played. (Test mode walks anywhere.)
 */
export function blockedBy(day) {
  if (isPreview()) return 0;
  for (let d = 1; d < day; d++) if (!isPassed(d)) return d;
  return 0;
}

/** Everyone I played door `day` with (and I) won it: the present is a gold one.
 *  It counts the same as any present, it only looks golden. */
export function markGold(day) {
  // the room only gives gold for won presents, so it is won here too (another device may have won it)
  const r = (state.scores[day] ||= { done: false, best: null, funDone: false, fun: null, plays: 0 });
  if (r.gold) return false;
  if (!r.done) { r.done = true; r.unwrapped = true; }
  r.passed = true;
  r.gold = true;
  save();
  return true;
}

/** The won present of `day` has been unwrapped: from now on its door shows it open. */
export function markUnwrapped(day) {
  const r = state.scores[day];
  if (!r || !r.done || r.unwrapped) return false;
  r.unwrapped = true;
  save();
  return true;
}

/** Presents opened (goals reached on their own day). */
// extra presents won in the family photo votes (photos.js keeps it up to date)
let bonusPresents = 0;
export function setBonus(n) { bonusPresents = Number(n) || 0; }

export function presents() {
  return Object.values(state.scores).filter(r => r.done).length + bonusPresents;
}

/** Points from counted rounds (the tiebreaker). */
export function total() {
  let t = 0;
  for (const k in state.scores) if (state.scores[k].best) t += state.scores[k].best;
  return t;
}

// ---------------- settings ----------------

export function getSetting(k) { return state.settings[k]; }
export function setSetting(k, v) { state.settings[k] = v; save(); }
