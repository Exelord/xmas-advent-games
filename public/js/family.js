// The family as a game sees it: api.family. Built by the app for a round of
// `day`. Games can put relatives' faces into the scene, react to live cheers,
// and see who else is playing the same door right now.
//
// When the player has no family yet (or plays in the game lab), the members are
// the friendly crowd characters (npc: true), so games always have faces to use.

import * as net from './net.js';
import * as store from './store.js';
import { avatar } from './character.js';
import { getCrowd } from './social.js';

export function createFamily(day, { live = true, crowd = null } = {}) {
  const cheerFns = new Set();
  const presenceFns = new Set();
  const offs = [];
  const npcs = getCrowd(5);
  const useNet = live && net.others().length > 0;

  function describe(m) {
    if (m.npc) return { ...m, online: true, playingNow: false, score: 0, opened: false };
    const st = net.statusOf(m.id);
    return {
      id: m.id, name: m.name, face: m.face, hat: m.hat, color: m.color, npc: false,
      online: !!st,
      playingNow: !!(st && st.state === 'playing' && st.day === day),
      score: st && st.day === day ? st.score : 0,
      opened: !!net.dayOf(m.id, day)?.d,
    };
  }

  const family = {
    /** true when these are real relatives (not stand-in characters) */
    get real() { return useNet; },
    /** my own character */
    get me() { return store.player(); },
    /** everyone else: { id, name, face, hat, color, npc, online, playingNow, score, opened } */
    get members() { return (useNet ? net.others() : npcs).map(describe); },
    /** relatives playing this same door right now, with their live score */
    get playingNow() { return family.members.filter(m => m.playingNow); },
    /** how many relatives already opened today's present on this door */
    get openedCount() { return family.members.filter(m => m.opened).length; },
    /** a round face for a member (or me), `size` px across: a DOM element to put in your scene */
    avatar: (m, size = 64) => avatar(m, size),
    /** fn(member, emoji) when a relative sends a cheer during the round */
    onCheer(fn) { cheerFns.add(fn); },
    /** fn(members) when someone comes online, starts playing or scores */
    onPresence(fn) { presenceFns.add(fn); },
    // ---- used by the app / game lab, not by games
    _cheer(memberId, emoji) {
      const m = family.members.find(x => x.id === memberId);
      if (m) cheerFns.forEach(fn => fn(m, emoji));
    },
    _destroy() { offs.forEach(f => f()); cheerFns.clear(); presenceFns.clear(); },
  };

  if (useNet) offs.push(net.on('presence', () => { const ms = family.members; presenceFns.forEach(fn => fn(ms)); }));
  return family;
}
