// Local persistence, players, scores and the calendar clock.
//
// Rules:
//  - Door N opens on December N (player's local date).
//  - A round "counts" only when it is played on its own day. The best counted
//    round of that day is kept (not the sum).
//  - Replays on later days are "just for fun": we remember the best fun score
//    but it never adds to the total.

import { isPreview, previewDate } from './preview.js';

const KEY = isPreview() ? 'xmas-advent:dev:v1' : 'xmas-advent:v1';
export const DAYS = 24;

function blank() {
  return { version: 3, player: null, scores: {}, settings: { sound: 2 } };
}

let state = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && s.version === 3) return { ...blank(), ...s };
    }
  } catch { /* private mode or corrupt: start fresh */ }
  return blank();
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or blocked */ }
}

export function resetAll() {
  state = blank();
  save();
}

// ---------------- clock ----------------

export function now() {
  return previewDate() || new Date();
}

/** The December this calendar is about. Jan/Feb still look back at last season. */
export function seasonYear(d = now()) {
  return d.getMonth() <= 1 ? d.getFullYear() - 1 : d.getFullYear();
}

export function releaseDate(day, d = now()) {
  return new Date(seasonYear(d), 11, day);
}

export function isUnlocked(day, d = now()) {
  // Before December 1st every door is open, so the family can try the games
  // out. Those rounds never count (isScoringDay is false, and the server checks
  // the date too). From December 1st doors open one per day.
  if (d < releaseDate(1, d)) return true;
  return d >= releaseDate(day, d);
}

export function isScoringDay(day, d = now()) {
  const r = releaseDate(day, d);
  return d.getFullYear() === r.getFullYear() && d.getMonth() === 11 && d.getDate() === day;
}

/** Today's door number (1..24) or null. */
export function todayDoor(d = now()) {
  if (d.getMonth() !== 11 || d.getDate() > DAYS) return null;
  if (d.getFullYear() !== seasonYear(d)) return null;
  return d.getDate();
}

/** Sleeps until December 1st (0 once December has started). */
export function sleepsUntilStart(d = now()) {
  const start = releaseDate(1, d);
  if (d >= start) return 0;
  const today = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((start - today) / 86400000);
}

export function seasonOver(d = now()) {
  return d >= new Date(seasonYear(d), 11, DAYS + 1);
}

// ---------------- player ----------------
// One player per device. A character is { id, name, face, hat, color }.

export function player() { return state.player; }

export function savePlayer(ch) {
  const id = state.player?.id || Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  state.player = { ...ch, id, name: (ch.name || '').trim().slice(0, 16) };
  save();
  return state.player;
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
  const counted = isScoringDay(day);
  let newBest = false, opened = false;
  if (counted) {
    if (done && !r.done) { r.done = true; opened = true; }
    if (r.best === null || points > r.best) { r.best = points; newBest = true; }
  } else {
    if (done) r.funDone = true;
    if (r.fun === null || points > r.fun) { r.fun = points; newBest = true; }
  }
  save();
  return { counted, opened, newBest, best: r.best, done: r.done };
}

/** Presents opened (goals reached on their own day). */
export function presents() {
  return Object.values(state.scores).filter(r => r.done).length;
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
