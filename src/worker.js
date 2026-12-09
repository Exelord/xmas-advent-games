// Cloudflare Worker: serves the site (static assets) and the family API.
//
//   POST /api/families                 create a family            -> { code, name }
//   GET  /api/families/:code?player=   family, members, scores, hugs for me (X-Token header);
//                                      without a member's token only the names and faces
//   PUT  /api/players/:id              create/update my character (token protects it);
//                                      a newcomer waits until someone lets them in
//   POST /api/players/:id/approve      let a newcomer in (yes) or turn them away (any member)
//   POST /api/players/:id/claim        "that's me": continue as this family member on a new device
//   POST /api/players/:id/leave        leave the family: delete my profile and progress (PIN needed if set)
//   POST /api/rounds                   a round starts                 -> { round }
//   POST /api/scores                   submit a finished round (with its round)
//   GET  /api/ticket?seed=&lang=       the golden ticket's holes for the doors open so far
//   POST /api/preview                  test mode: unlock future doors with the passphrase
//   POST /api/hugs                     leave a hug for someone (works when they are offline)
//   GET  /api/live/:code               WebSocket into the family's live room (Durable Object)
//   GET  /api/photos                   this season's family photos (list, no pictures)
//   PUT  /api/photos/:day              my photo for a door (small JPEG + thumbnail, made on the phone)
//   GET  /api/photos/:day/:player      one photo (?s=th for the thumbnail)
//   POST /api/photos/:day/:player/react  add a reaction to a photo (one per tap)
//   POST /api/photos/:day/vote         my vote on a door's photos (the next day)
//
// Photos are for the family only: every photo call needs the player's id and
// device token (x-player / x-token headers), and only reaches that player's
// own family. They are kept in the family's room (Durable Object storage),
// never at a public address.
//
//
// A door's present (and family goals) only count while it is the newest door:
// from 18:00 CET on its day until the next door opens. Points count any time
// after the door opens. The server checks this, not just the browser.
//
// The doors are a road, not a teleport: door N can only be played once every
// earlier door is passed (its goal reached, on time with a present or later
// without one). A round for a door further along is refused.
//
// Security notes (see docs/SECURITY.md):
//   - a door's game and story chapter are only served once the door opens
//     (or in test mode, with the passphrase); the ticket's word never reaches
//     the browser, only the holes of doors that already opened
//   - a score needs a round that the server saw start at least ROUND_MIN_MS ago
//   - every write is checked: ids, faces, colours, emoji, family membership
//   - rate limits per IP (Workers rate limiting) and per player (PIN guesses)

import { DurableObject } from 'cloudflare:workers';
import { ASSET_VERSION } from './asset-version.js';

const DAYS = 24;
const MAX_POINTS = 9999; // rising challenge levels (challenge.js) let sharp players go well past 1000
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const FACE_MAX = 16, NAME_MAX = 16;
const FAMILY_MAX = 40;          // members in one family
const BODY_MAX = 8 * 1024;      // bytes in a request body
const ID_RE = /^[A-Za-z0-9_-]{4,40}$/;
const TOKEN_RE = /^[A-Za-z0-9_-]{20,128}$/;
const HAT_RE = /^[a-z]{1,12}$/;
const COLOR_RE = /^#[0-9a-fA-F]{6}$/;
// a reaction is one emoji (with its joiners and skin tones), nothing else
const EMOJI_RE = /^(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}|\u200d|\ufe0f|\u20e3){1,12}$/u;
const cleanEmoji = (e, def) => { const s = String(e ?? ''); return s.length <= 16 && EMOJI_RE.test(s) ? s : def; };
const cleanId = v => { const s = String(v ?? ''); return ID_RE.test(s) ? s : null; };

// Which file is the game of each door. The browser only ever asks for
// js/games/day-N.js; the worker serves this file once door N has opened.
const GAME_FILES = {
  1: 'snow-globe.js', 2: 'bauble-pop.js', 3: 'light-tree.js', 4: 'snowman.js',
  5: 'feed-reindeer.js', 6: 'present-peek.js', 7: 'cookie-decorator.js', 8: 'jingle-band.js',
  9: 'elf-peekaboo.js', 10: 'gingerbread-house.js', 11: 'star-map.js', 12: 'bird-feeder.js',
  13: 'aurora-painter.js', 14: 'snowflake-catch.js', 15: 'sleigh-hop.js', 16: 'penguin-slide.js',
  17: 'matching-mittens.js', 18: 'cocoa-tower.js', 19: 'ornament-sort.js', 20: 'snowball-toss.js',
  21: 'ice-skater.js', 22: 'toy-workshop.js', 23: 'chimney-drop.js', 24: 'christmas-eve-flight.js',
};
// sha256 of the test-mode passphrase (same as public/js/preview.js)
const PREVIEW_HASH = 'dfc0ed529bd982043d5225b994196d989d5ddaa1b86fdbc0ecec10c6692a7847';
// a door's files are served this much before it opens, so a phone whose clock
// runs a little fast still finds its game at 18:00
const EARLY_MS = 2 * 60 * 1000;
// a round lasts 45 s (plus a countdown and pauses); a score needs a round that started this long ago
const ROUND_MIN_MS = 30 * 1000;
const ROUND_MAX_MS = 3 * 60 * 60 * 1000;

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});
const bad = (msg, status = 400) => json({ error: msg }, status);

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function newCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return [...bytes].map(b => CODE_CHARS[b % CODE_CHARS.length]).join('');
}

function cleanCode(c) {
  return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
}

function cleanText(s, max) {
  // no control characters, no markup, no right-to-left tricks
  return String(s ?? '').replace(/[\u0000-\u001f\u007f<>"`\\\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, max);
}

/** Read a small JSON body (null when missing, broken or too big). */
async function readJson(req) {
  const len = Number(req.headers.get('content-length') || 0);
  if (len > BODY_MAX) return null;
  const text = await req.text().catch(() => '');
  if (!text || text.length > BODY_MAX) return null;
  try { const v = JSON.parse(text); return v && typeof v === 'object' && !Array.isArray(v) ? v : null; } catch { return null; }
}

// Door N opens on December N at 18:00 CET (17:00 UTC) for everyone, and its
// rounds count for 24 hours, until the next door opens.
const DAY_MS = 86400000;
// A round started just before the next door opened (45 s plus the countdown)
// still finishes inside its door's window.
const ROUND_GRACE_MS = 2 * 60 * 1000;
const doorOpens = (season, day) => Date.UTC(season, 11, day, 17);

function seasonOf(d) {
  return d.getUTCMonth() <= 1 ? d.getUTCFullYear() - 1 : d.getUTCFullYear();
}

/** Has door `day` opened (for files: a couple of minutes early)? */
function doorOpen(day, now = Date.now(), early = 0) {
  return now >= doorOpens(seasonOf(new Date(now)), day) - early;
}

/** Test mode: the passphrase, kept in an http-only cookie by POST /api/preview. */
async function previewOk(req) {
  const m = (req.headers.get('Cookie') || '').match(/(?:^|;\s*)xp=([^;]{1,200})/);
  if (!m) return false;
  let pass = '';
  try { pass = decodeURIComponent(m[1]); } catch { return false; }
  return (await sha256(pass.trim())) === PREVIEW_HASH;
}

/** Local development (wrangler dev): every door is open. */
const isLocal = url => url.hostname === 'localhost' || url.hostname === '127.0.0.1';

/** Per-IP rate limit (Workers rate limiting binding); true when over the limit. */
async function limited(env, binding, req, what) {
  const rl = env[binding];
  if (!rl?.limit) return false;
  const ip = req.headers.get('CF-Connecting-IP') || 'unknown';
  try { return !(await rl.limit({ key: what + ':' + ip })).success; } catch { return false; }
}

/** Does this token belong to the player? (their first device, or one added by a claim) */
async function ownsPlayer(env, p, token) {
  const hash = await sha256(token);
  if (p.token_hash === hash) return true;
  const t = await env.DB.prepare('SELECT 1 FROM player_tokens WHERE token_hash = ? AND player_id = ?').bind(hash, p.id).first();
  return !!t;
}

/** The player, if this token is theirs. Comes with fam_created (when their
 *  family started) so callers don't need a second query for it. */
async function authPlayer(env, id, token, { pending = false } = {}) {
  id = cleanId(id);
  if (!id || !TOKEN_RE.test(String(token || ''))) return null;
  const p = await env.DB.prepare('SELECT p.*, f.created AS fam_created FROM players p LEFT JOIN families f ON f.code = p.family WHERE p.id = ?').bind(id).first();
  // a newcomer nobody has let in yet can only look at the door (and leave)
  if (!p || (!p.approved && !pending)) return null;
  return (await ownsPlayer(env, p, token)) ? p : null;
}

// Each player's 4-digit PIN, needed to continue as them on a new device.
const PIN_RE = /^\d{4}$/;
const pinHash = (id, pin) => sha256('pin:' + id + ':' + pin);
const TRIES = 5, TRY_WINDOW = 15 * 60000;
// and at most this many wrong PINs a day, so guessing all 10 000 takes years
const DAY_TRIES = 15;

/** Too many wrong PINs lately? */
async function pinLocked(env, playerId) {
  const now = Date.now();
  const r = await env.DB.prepare('SELECT SUM(at > ?) AS recent, COUNT(*) AS day FROM claim_tries WHERE player_id = ? AND at > ?')
    .bind(now - TRY_WINDOW, playerId, now - DAY_MS).first();
  return (r?.recent || 0) >= TRIES || (r?.day || 0) >= DAY_TRIES;
}
async function wrongPin(env, playerId) {
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO claim_tries (player_id, at) VALUES (?, ?)').bind(playerId, now),
    env.DB.prepare('DELETE FROM claim_tries WHERE at < ?').bind(now - DAY_MS),
  ]);
}

// Faces are unique within a family. A face is a kind emoji plus a look code
// ('🐱', '🧑2513104'): animals, snowman and gingerbread are unique by kind,
// people and elves by kind + skin + hair + hair colour. (Same rule as
// faceKey in public/js/character.js.)
const KINDS = ['🧑', '🧝', '⛄', '🍪', '🦌', '🐧', '🐻‍❄️', '🦊', '🐰', '🐱', '🐶', '🦉', '🐭', '🐼', '🐯', '🐨', '🐷', '🐵', '🐸'];
function faceKey(face) {
  const s = String(face || '');
  const m = s.match(/^(.*?)([0-9a-z]*)$/u);
  let kind = m ? m[1] : s;
  const code = m ? m[2] : '';
  if (!KINDS.includes(kind)) kind = KINDS.includes(s) ? s : '🧑';
  if (kind !== '🧑' && kind !== '🧝') return kind;
  const d = (i, def, max) => { const v = parseInt(code[i], 36); return Number.isFinite(v) && v < max ? v : def; };
  return kind + d(0, 1, 6) + d(1, 0, 8) + d(2, 1, 8);
}

/** A face as the page makes it: a kind emoji plus a short look code. */
function validFace(face) {
  const m = String(face || '').match(/^(.*?)([0-9a-z]{0,10})$/u);
  return !!m && KINDS.includes(m[1]);
}

// ---------------------------------------------------------------- the golden ticket's word
// The word lives only here. The page gets the dots (holes) of the doors that
// have opened, so nobody can read the word before Christmas Eve.
const TICKET_WORDS = { en: 'BELIEVE', pl: 'WIERZĘ', ro: 'CREDE', sv: 'TRO', es: 'CREE' };
const TK_ZONE = { x: 58, y: 106, w: 394, h: 114 };
const TK_LAST_SHARE = 0.2; // the last door uncovers a fifth of the word
// 5 x 7 dot letters (Ę has its little tail below)
const GLYPHS = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11100', '10010', '10001', '10001', '10001', '10010', '11100'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  Ę: ['11111', '10000', '10000', '11110', '10000', '10000', '11111', '00010', '00011'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
};
function seeded(str) {
  let s = 2166136261;
  for (const c of String(str)) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return () => {
    s = Math.imul(s ^ (s >>> 15), 2246822507);
    s = Math.imul(s ^ (s >>> 13), 3266489909);
    s ^= s >>> 16;
    return (s >>> 0) / 4294967296;
  };
}
/** Every dot of the word, laid out on the ticket, each with the door that punches it. */
function wordHoles(word, seed) {
  const letters = [...word].map(ch => GLYPHS[ch] || GLYPHS.O);
  const cols = letters.length * 6 - 1;
  const baseRows = 7;
  const rows = Math.max(...letters.map(g => g.length));
  const pitch = Math.min(TK_ZONE.w / cols, TK_ZONE.h / (baseRows + 1.2), 17);
  const x0 = TK_ZONE.x + (TK_ZONE.w - (cols - 1) * pitch) / 2;
  const y0 = TK_ZONE.y + (TK_ZONE.h - (baseRows - 1) * pitch) / 2 - (rows > baseRows ? pitch * 0.45 : 0);
  const holes = [];
  letters.forEach((g, li) => g.forEach((row, ri) => [...row].forEach((bit, ci) => {
    if (bit === '1') holes.push({ x: x0 + (li * 6 + ci) * pitch, y: y0 + ri * pitch });
  })));
  const rnd = seeded(seed + ':' + word);
  for (let i = holes.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [holes[i], holes[j]] = [holes[j], holes[i]];
  }
  const last = Math.max(1, Math.round(holes.length * TK_LAST_SHARE));
  const early = holes.length - last;
  const weights = Array.from({ length: DAYS - 1 }, () => 0.4 + rnd() * 1.6);
  const sum = weights.reduce((a, b) => a + b, 0);
  let given = 0, acc = 0;
  const counts = weights.map(w => {
    acc += w;
    const upto = Math.round((acc / sum) * early);
    const n = upto - given;
    given = upto;
    return n;
  });
  counts.push(last);
  let k = 0;
  counts.forEach((n, d) => { for (let i = 0; i < n; i++) holes[k++].day = d + 1; });
  return { holes, r: pitch * 0.34, pitch };
}

function publicPlayer(p) {
  return { id: p.id, name: p.name, face: p.face, hat: p.hat, color: p.color };
}

function room(env, code) {
  return env.ROOMS.get(env.ROOMS.idFromName(code));
}

async function tellRoom(env, code, msg) {
  try {
    await room(env, code).fetch(msg.type === 'scored' ? 'https://room/scored' : 'https://room/broadcast', { method: 'POST', body: JSON.stringify(msg) });
  } catch { /* live room is best effort */ }
}

async function handleApi(req, env, url) {
  const parts = url.pathname.split('/').filter(Boolean); // ['api', ...]
  const method = req.method;

  // ---- families
  if (parts[1] === 'families' && parts.length === 2 && method === 'POST') {
    if (await limited(env, 'STRICT_LIMIT', req, 'family')) return bad('slow down', 429);
    const body = (await readJson(req)) || {};
    const name = cleanText(body.name, 30);
    for (let i = 0; i < 5; i++) {
      const code = newCode();
      const r = await env.DB.prepare('INSERT OR IGNORE INTO families (code, name, created) VALUES (?, ?, ?)').bind(code, name, Date.now()).run();
      if (r.meta.changes) {
        // a fresh family starts with an empty room (no jars left from an old family with this code)
        await room(env, code).fetch('https://room/reset', { method: 'POST' }).catch(() => {});
        return json({ code, name });
      }
    }
    return bad('could not create family', 500);
  }

  if (parts[1] === 'families' && parts.length === 3 && method === 'GET') {
    const code = cleanCode(parts[2]);
    const fam = await env.DB.prepare('SELECT code, name, created FROM families WHERE code = ?').bind(code).first();
    if (!fam) {
      // a wrong code: someone may be guessing codes, so wrong ones are limited per IP
      if (await limited(env, 'STRICT_LIMIT', req, 'guess')) return bad('slow down', 429);
      return bad('no such family', 404);
    }
    const s = Math.floor(Number(url.searchParams.get('season')));
    const season = s >= 2025 && s <= 2100 ? s : seasonOf(new Date());
    const meId = cleanId(req.headers.get('X-Player') || url.searchParams.get('player'));
    const p = meId ? await authPlayer(env, meId, req.headers.get('X-Token'), { pending: true }) : null;
    const mine = p && p.family === code;
    const all = await env.DB.prepare('SELECT id, name, face, hat, color, last_seen, created, pin_hash IS NOT NULL AS has_pin, approved FROM players WHERE family = ? ORDER BY created').bind(code).all();
    const members = all.results.filter(m => m.approved).map(({ approved, ...m }) => m);
    if (!mine || !p.approved) {
      // someone with the code who isn't in (yet): the faces to pick "that's me" from, nothing else
      return json({
        family: { code: fam.code, name: fam.name, created: fam.created }, season,
        members: members.map(m => ({ id: m.id, name: m.name, face: m.face, hat: m.hat, color: m.color, created: m.created, has_pin: m.has_pin })),
        scores: {}, hugs: [], pending: [], me: mine ? 'pending' : 'none',
      });
    }
    const [scores, hugs] = await env.DB.batch([
      env.DB.prepare('SELECT s.player_id, s.day, s.best, s.done, s.passed FROM scores s JOIN players p ON p.id = s.player_id WHERE p.family = ? AND s.season = ? AND p.approved = 1').bind(code, season),
      env.DB.prepare('SELECT from_id, emoji, created FROM hugs WHERE family = ? AND to_id = ? AND created > ? ORDER BY created DESC LIMIT 30').bind(code, p.id, Date.now() - 3 * 86400000),
    ]);
    const byPlayer = {};
    for (const s of scores.results) (byPlayer[s.player_id] ||= {})[s.day] = { b: s.best, d: s.done ? 1 : 0, p: s.passed || s.done ? 1 : 0 };
    // newcomers waiting at the door: any member can let them in
    const pending = all.results.filter(m => !m.approved).map(m => ({ id: m.id, name: m.name, face: m.face, hat: m.hat, color: m.color, created: m.created }));
    return json({ family: fam, season, members, scores: byPlayer, hugs: hugs.results, pending, me: 'member' });
  }

  // ---- players
  if (parts[1] === 'players' && parts.length === 3 && method === 'PUT') {
    const id = cleanId(parts[2]);
    const body = await readJson(req);
    if (!body || !id || !TOKEN_RE.test(String(body.token || ''))) return bad('missing fields');
    const family = cleanCode(body.family);
    const fam = await env.DB.prepare('SELECT code FROM families WHERE code = ?').bind(family).first();
    if (!fam) return bad('no such family', 404);
    const ch = body.character && typeof body.character === 'object' ? body.character : {};
    const face = cleanText(ch.face, FACE_MAX);
    const row = {
      name: cleanText(ch.name, NAME_MAX), face: validFace(face) ? face : '🦌',
      hat: HAT_RE.test(String(ch.hat || '')) ? ch.hat : 'none', color: COLOR_RE.test(String(ch.color || '')) ? ch.color : '#e63946',
    };
    const hash = await sha256(body.token);
    const pin = PIN_RE.test(String(body.pin || '')) ? await pinHash(id, body.pin) : null;
    const existing = await env.DB.prepare('SELECT id, token_hash, family, created, approved FROM players WHERE id = ?').bind(id).first();
    const now = Date.now();
    if (existing && !await ownsPlayer(env, existing, body.token)) return bad('not yours', 403);
    // profiles belong to one family; playing in another family makes a separate profile there
    if (existing && existing.family !== family) return bad('profiles stay in their family', 400);
    // the face must be free in this family; whoever joined first keeps it
    const arriving = !existing || existing.family !== family;
    const key = faceKey(row.face);
    const fam2 = await env.DB.prepare('SELECT id, name, face, created, approved FROM players WHERE family = ? AND id != ?').bind(family, id).all();
    const clash = fam2.results.find(m => faceKey(m.face) === key && (arriving || m.created < existing.created));
    if (clash) return json({ error: 'face taken', by: { id: clash.id, name: clash.name } }, 409);
    if (arriving && fam2.results.length >= FAMILY_MAX) return bad('family is full', 409);
    // a newcomer waits until someone in the family lets them in; the very first one starts the family
    const waiting = fam2.results.filter(m => !m.approved).length;
    if (arriving && waiting >= 5) return bad('too many waiting', 429);
    const approved = existing ? existing.approved : (fam2.results.some(m => m.approved) ? 0 : 1);
    if (existing) {
      await env.DB.prepare('UPDATE players SET family = ?, name = ?, face = ?, hat = ?, color = ?, last_seen = ? WHERE id = ?')
        .bind(family, row.name, row.face, row.hat, row.color, now, id).run();
      if (pin) await env.DB.prepare('UPDATE players SET pin_hash = ? WHERE id = ?').bind(pin, id).run();
      if (existing.family !== family) await tellRoom(env, existing.family, { type: 'members' });
    } else {
      await env.DB.prepare('INSERT INTO players (id, family, token_hash, name, face, hat, color, created, last_seen, pin_hash, approved) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(id, family, hash, row.name, row.face, row.hat, row.color, now, now, pin, approved).run();
    }
    await tellRoom(env, family, { type: 'members' });
    return json({ ok: true, approved: !!approved, player: { id, ...row } });
  }

  // Let a newcomer in, or turn them away (their profile is removed; they can
  // ask again). Anyone already in the family can answer.
  if (parts[1] === 'players' && parts.length === 4 && parts[3] === 'approve' && method === 'POST') {
    const body = await readJson(req);
    if (!body) return bad('missing body');
    const p = await authPlayer(env, body.playerId, body.token);
    if (!p || !p.approved) return bad('not yours', 403);
    const id = cleanId(parts[2]);
    const n = id && await env.DB.prepare('SELECT id FROM players WHERE id = ? AND family = ? AND approved = 0').bind(id, p.family).first();
    if (!n) return bad('nobody waiting', 404);
    if (body.yes === true) {
      await env.DB.prepare('UPDATE players SET approved = 1 WHERE id = ?').bind(id).run();
    } else {
      await env.DB.batch([
        env.DB.prepare('DELETE FROM player_tokens WHERE player_id = ?').bind(id),
        env.DB.prepare('DELETE FROM claim_tries WHERE player_id = ?').bind(id),
        env.DB.prepare('DELETE FROM players WHERE id = ? AND approved = 0').bind(id),
      ]);
    }
    await tellRoom(env, p.family, { type: 'members' });
    return json({ ok: true });
  }

  // "That's me": someone who joins with the family code on a new device (or
  // after their storage was wiped) picks their own face from the member list
  // and enters their PIN. The new device gets its own token,
  // so the old device keeps working too.
  if (parts[1] === 'players' && parts.length === 4 && parts[3] === 'claim' && method === 'POST') {
    if (await limited(env, 'STRICT_LIMIT', req, 'claim')) return bad('too many tries', 429);
    const id = cleanId(parts[2]);
    const body = await readJson(req);
    if (!body || !id || !TOKEN_RE.test(String(body.token || ''))) return bad('missing fields');
    const family = cleanCode(body.family);
    const p = await env.DB.prepare('SELECT * FROM players WHERE id = ?').bind(id).first();
    if (!p || p.family !== family) return bad('not in this family', 404);
    if (!p.pin_hash) return bad('no pin', 409);
    if (await pinLocked(env, p.id)) return bad('too many tries', 429);
    if (!PIN_RE.test(String(body.pin || '')) || await pinHash(p.id, body.pin) !== p.pin_hash) {
      await wrongPin(env, p.id);
      return bad('wrong pin', 403);
    }
    const hash = await sha256(body.token);
    if (hash !== p.token_hash) {
      await env.DB.prepare('INSERT OR IGNORE INTO player_tokens (token_hash, player_id, created) VALUES (?, ?, ?)').bind(hash, p.id, Date.now()).run();
    }
    await env.DB.prepare('UPDATE players SET last_seen = ? WHERE id = ?').bind(Date.now(), p.id).run();
    return json({ ok: true, player: publicPlayer(p) });
  }

  // Leave the family: the player removes their own profile and everything in
  // it (presents, scores, device keys). Their face is free again; joining
  // later starts fresh. Needs this device's token, and the PIN when one is
  // set (same 5-try lock as claims).
  if (parts[1] === 'players' && parts.length === 4 && parts[3] === 'leave' && method === 'POST') {
    const body = await readJson(req);
    if (!body) return bad('missing body');
    const p = await authPlayer(env, parts[2], body.token, { pending: true });
    if (!p) return bad('not yours', 403);
    if (p.pin_hash) {
      if (await pinLocked(env, p.id)) return bad('too many tries', 429);
      if (!PIN_RE.test(String(body.pin || '')) || await pinHash(p.id, body.pin) !== p.pin_hash) {
        await wrongPin(env, p.id);
        return bad('wrong pin', 403);
      }
    }
    await env.DB.batch([
      env.DB.prepare('DELETE FROM scores WHERE player_id = ?').bind(p.id),
      env.DB.prepare('DELETE FROM player_tokens WHERE player_id = ?').bind(p.id),
      env.DB.prepare('DELETE FROM claim_tries WHERE player_id = ?').bind(p.id),
      env.DB.prepare('DELETE FROM hugs WHERE from_id = ? OR to_id = ?').bind(p.id, p.id),
      env.DB.prepare('DELETE FROM rounds WHERE player_id = ?').bind(p.id),
      env.DB.prepare('DELETE FROM players WHERE id = ?').bind(p.id),
    ]);
    // their photos and reactions go with them
    try { await room(env, p.family).forgetPlayer(p.id); } catch (e) { console.error(e); }
    await tellRoom(env, p.family, { type: 'members' });
    return json({ ok: true });
  }

  // ---- rounds: the server notes when a round starts, so a score can't be sent
  // without really playing (a round is 45 s; see ROUND_MIN_MS)
  if (parts[1] === 'rounds' && parts.length === 2 && method === 'POST') {
    const body = await readJson(req);
    if (!body) return bad('missing body');
    const p = await authPlayer(env, body.playerId, body.token);
    if (!p || !p.approved) return bad('unknown player', 403);
    const day = Math.floor(Number(body.day));
    if (!(day >= 1 && day <= DAYS)) return bad('bad day');
    if (!doorOpen(day)) return bad('door not open yet', 403);
    // the road: every earlier door passed first (test mode may skip ahead)
    if (day > 1 && !(await previewOk(req))) {
      const season = seasonOf(new Date());
      const got = await env.DB.prepare('SELECT day FROM scores WHERE player_id = ? AND season = ? AND day < ? AND (passed = 1 OR done = 1)').bind(p.id, season, day).all();
      const have = new Set(got.results.map(r => r.day));
      for (let d = 1; d < day; d++) if (!have.has(d)) return json({ error: 'pass earlier doors first', need: d }, 403);
    }
    const id = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
    const now = Date.now();
    await env.DB.batch([
      env.DB.prepare('DELETE FROM rounds WHERE player_id = ? AND started < ?').bind(p.id, now - ROUND_MAX_MS),
      env.DB.prepare('INSERT INTO rounds (id, player_id, day, started) VALUES (?, ?, ?, ?)').bind(id, p.id, day, now),
    ]);
    return json({ round: id });
  }

  // ---- scores
  if (parts[1] === 'scores' && method === 'POST') {
    const body = await readJson(req);
    if (!body) return bad('missing body');
    const p = await authPlayer(env, body.playerId, body.token);
    if (!p || !p.approved) return bad('unknown player', 403);
    const day = Math.floor(Number(body.day));
    const points = Math.max(0, Math.min(MAX_POINTS, Math.floor(Number(body.points) || 0)));
    if (!(day >= 1 && day <= DAYS)) return bad('bad day');
    const nowUtc = Date.now();
    // the round this score is from: started by this player, for this door,
    // long enough ago to have been played, and used only once
    const roundId = String(body.round || '');
    if (!/^[0-9a-f]{32}$/.test(roundId)) return bad('no round', 409);
    const round = await env.DB.prepare('DELETE FROM rounds WHERE id = ? AND player_id = ? AND day = ? RETURNING started').bind(roundId, p.id, day).first();
    if (!round) return bad('no round', 409);
    const took = nowUtc - round.started;
    if (took < ROUND_MIN_MS || took > ROUND_MAX_MS) return bad('round too short', 409);
    const season = seasonOf(new Date(nowUtc));
    const opens = doorOpens(season, day);
    // points count whenever the door is open; the present (and family goals)
    // only during the door's own 24 hours, before the next door opens.
    // Catching up: doors that opened before the family was started count
    // fully whenever they are played.
    const counted = nowUtc >= opens;
    const onTime = counted && (nowUtc < opens + DAY_MS + ROUND_GRACE_MS || opens < (p.fam_created || 0));
    const done = body.done && onTime ? 1 : 0;
    let best = null, isDone = false, isPassed = false;
    // one round trip: save the round (and read back the best) plus "last seen"
    const seen = env.DB.prepare('UPDATE players SET last_seen = ? WHERE id = ?').bind(nowUtc, p.id);
    if (counted) {
      const [saved] = await env.DB.batch([
        env.DB.prepare(`INSERT INTO scores (player_id, season, day, best, done, passed, plays, updated) VALUES (?, ?, ?, ?, ?, ?, 1, ?)
          ON CONFLICT (player_id, season, day) DO UPDATE SET best = MAX(best, excluded.best), done = MAX(done, excluded.done), passed = MAX(passed, excluded.passed), plays = plays + 1, updated = excluded.updated
          RETURNING best, done, passed`).bind(p.id, season, day, points, done, body.done || done ? 1 : 0, nowUtc),
        seen,
      ]);
      const row = saved.results?.[0];
      best = row?.best ?? points;
      isDone = !!row?.done;
      isPassed = !!(row?.passed || row?.done);
    } else {
      await seen.run();
    }
    // won: this round won the present on time (the room's gold presents go by this, not by what a page says)
    await tellRoom(env, p.family, { type: 'scored', from: p.id, day, points, done: !!body.done, counted, onTime, best, isDone, passed: isPassed, won: !!done });
    return json({ counted, onTime, best, done: isDone, passed: isPassed, season });
  }

  // ---- hugs (kept for when the other person comes online)
  if (parts[1] === 'hugs' && method === 'POST') {
    const body = await readJson(req);
    if (!body) return bad('missing body');
    const p = await authPlayer(env, body.playerId, body.token);
    if (!p || !p.approved) return bad('unknown player', 403);
    const emoji = cleanEmoji(body.emoji, '🤗');
    const to = cleanId(body.to);
    if (!to) return bad('who to?');
    const now = Date.now();
    // only to someone in my own family, and at most 30 a minute (a toddler on the button)
    const r = await env.DB.prepare(`INSERT INTO hugs (family, from_id, to_id, emoji, created)
      SELECT ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM players WHERE id = ? AND family = ?)
        AND (SELECT COUNT(*) FROM hugs WHERE family = ? AND from_id = ? AND created > ?) < 30`)
      .bind(p.family, p.id, to, emoji, now, to, p.family, p.family, p.id, now - 60000).run();
    return r.meta.changes ? json({ ok: true }) : bad('not sent', 429);
  }

  // ---- the golden ticket: its word stays here; the page gets the holes of
  // the doors that have opened (all of them in test mode)
  if (parts[1] === 'ticket' && parts.length === 2 && method === 'GET') {
    // a family member's own ticket or a relative's (same family); test mode needs the passphrase
    const all = isLocal(url) || await previewOk(req);
    let seed = 'me';
    if (!all) {
      const p = await authPlayer(env, req.headers.get('X-Player'), req.headers.get('X-Token'));
      if (!p || !p.approved) return bad('unknown player', 403);
      seed = cleanId(url.searchParams.get('seed')) || p.id;
      if (seed !== p.id && !await env.DB.prepare('SELECT 1 FROM players WHERE id = ? AND family = ? AND approved = 1').bind(seed, p.family).first()) return bad('not in your family', 403);
    } else seed = cleanId(url.searchParams.get('seed')) || 'me';
    const word = TICKET_WORDS[url.searchParams.get('lang')] || TICKET_WORDS.en;
    const now = Date.now();
    const t = wordHoles(word, seed);
    const g = wordHoles(word, 'grid');
    const xs = g.holes.map(o => o.x), ys = g.holes.map(o => o.y);
    const round1 = v => Math.round(v * 100) / 100;
    return json({
      total: t.holes.length, r: round1(t.r), pitch: round1(t.pitch),
      grid: { minX: round1(Math.min(...xs)), maxX: round1(Math.max(...xs)), minY: round1(Math.min(...ys)), maxY: round1(Math.max(...ys)) },
      holes: t.holes.filter(o => all || doorOpen(o.day, now)).map(o => ({ x: round1(o.x), y: round1(o.y), day: o.day })),
    });
  }

  // ---- test mode: the passphrase opens every door (kept in an http-only cookie)
  if (parts[1] === 'preview' && parts.length === 2) {
    if (method === 'DELETE') return new Response(null, { status: 204, headers: { 'Set-Cookie': 'xp=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict' } });
    if (method !== 'POST') return bad('not found', 404);
    if (await limited(env, 'STRICT_LIMIT', req, 'preview')) return bad('slow down', 429);
    const body = await readJson(req);
    const pass = String(body?.pass || '').trim().slice(0, 100);
    if ((await sha256(pass)) !== PREVIEW_HASH) return bad('wrong passphrase', 403);
    return new Response('{"ok":true}', { headers: {
      'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store',
      'Set-Cookie': `xp=${encodeURIComponent(pass)}; Path=/; Max-Age=${30 * 86400}; HttpOnly; Secure; SameSite=Strict`,
    } });
  }

  // ---- photos (family only)
  if (parts[1] === 'photos') return photosApi(req, env, url, parts);

  // ---- live room
  if (parts[1] === 'live' && parts.length === 3) {
    if (req.headers.get('Upgrade') !== 'websocket') return bad('expected websocket', 426);
    const code = cleanCode(parts[2]);
    // only pages of this site may open the family's live room
    const origin = req.headers.get('Origin');
    if (origin && new URL(origin).host !== url.host) return bad('wrong origin', 403);
    const p = await authPlayer(env, url.searchParams.get('player'), url.searchParams.get('token'));
    if (!p || p.family !== code || !p.approved) return bad('not in this family', 403);
    const fwd = new URL('https://room/connect');
    fwd.searchParams.set('player', p.id);
    // when the family was started (doors before it count fully, see the jar)
    fwd.searchParams.set('start', String(p.fam_created || 0));
    return room(env, code).fetch(fwd, req);
  }

  return bad('not found', 404);
}

// ---------------------------------------------------------------- photos
// Each player can hang one photo on each open door, made on their phone:
// small (no bigger than it is shown: 518 x 698, compressed) plus a little thumbnail. Only the
// family sees them. The server checks it really is a small JPEG and cuts out
// anything but the picture (EXIF: where and when it was taken, the camera).

const PHOTO_MAX = 160 * 1024, THUMB_MAX = 24 * 1024;

// A door's photos are taken in its own 24 hours (like its present). In the
// next door's 24 hours the family votes on them, with that day's question;
// after that the winner is known and gets an extra present.
const photoOpen = (season, day, now) => now >= doorOpens(season, day) && now < doorOpens(season, day) + DAY_MS + ROUND_GRACE_MS;
const voteOpen = (season, day, now) => now >= doorOpens(season, day) + DAY_MS + ROUND_GRACE_MS && now < doorOpens(season, day) + 2 * DAY_MS;
const voteDone = (season, day, now) => now >= doorOpens(season, day) + 2 * DAY_MS;
// the vote also ends early, once everyone who may vote (all with a photo on
// that door, when there are 2 or more) has voted
const allVoted = (owners, ballots) => owners.length >= 2 && owners.every(id => ballots[id] && ballots[id] !== id && owners.includes(ballots[id]));
export const REACTIONS = ['❤️', '😄', '👏', '🥰', '🤗', '⭐'];

function fromB64(s, max) {
  s = String(s || '');
  if (!s || s.length > Math.ceil(max / 3) * 4 + 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(s)) return null;
  try {
    const bin = atob(s);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch { return null; }
}

/** A clean JPEG: the same picture with every APPn (except JFIF) and comment
 *  segment removed, or null if it isn't a well-formed JPEG. */
export function cleanJpeg(b) {
  if (!b || b.length < 4 || b[0] !== 0xFF || b[1] !== 0xD8) return null;
  const parts = [b.subarray(0, 2)];
  let i = 2;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xFF) return null;
    const m = b[i + 1];
    if (m === 0xFF) { i++; continue; }                 // fill byte
    if (m === 0xD9) { parts.push(b.subarray(i, i + 2)); i += 2; break; }
    const len = (b[i + 2] << 8) | b[i + 3];
    if (len < 2 || i + 2 + len > b.length) return null;
    if (m === 0xDA) { parts.push(b.subarray(i)); i = b.length; break; } // the picture itself, to the end
    const drop = (m >= 0xE1 && m <= 0xEF) || m === 0xFE;
    if (!drop) parts.push(b.subarray(i, i + 2 + len));
    i += 2 + len;
  }
  if (i < b.length && parts.length < 2) return null;
  const n = parts.reduce((a, p) => a + p.length, 0);
  const out = new Uint8Array(n);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

/** A JSON body no bigger than `max` bytes, or null. */
async function readBody(req, max) {
  if (Number(req.headers.get('content-length') || 0) > max) return null;
  const text = await req.text().catch(() => '');
  if (!text || text.length > max) return null;
  try { const v = JSON.parse(text); return v && typeof v === 'object' ? v : null; } catch { return null; }
}

async function photosApi(req, env, url, parts) {
  const method = req.method;
  const p = await authPlayer(env, cleanText(req.headers.get('x-player'), 40), req.headers.get('x-token'));
  if (!p) return bad('not in this family', 403);
  const r = room(env, p.family);
  const season = seasonOf(new Date());
  const [, , dayS, who, act] = parts;

  if (!dayS && method === 'GET') return json({ season, ...(await r.listPhotos(season, p.id)), reactions: REACTIONS });

  const day = Math.floor(Number(dayS));
  if (!(day >= 1 && day <= DAYS)) return bad('bad day');
  // a door's photos exist once it is open
  if (Date.now() < doorOpens(season, day)) return bad('not open yet', 403);

  const now = Date.now();
  // the vote on a door's photos: in the next door's 24 hours, one vote each, never for myself
  if (who === 'vote' && !act && method === 'POST') {
    if (!voteOpen(season, day, now)) return bad('no vote now', 403);
    const body = await readBody(req, 1024);
    const owner = cleanText(body?.for, 40);
    if (!owner || owner === p.id) return bad('pick someone else');
    const ok = await r.votePhoto(season, day, p.id, owner);
    if (ok === 'over') return bad('the vote is over', 403);
    if (!ok) return bad('no such photo', 404);
    return json({ ok: true });
  }
  // a door's photo is taken (and retaken) in its 24 hours; a door passed
  // late still owes one, added once after that and never retaken (M)
  if (!who && method === 'PUT' && now < doorOpens(season, day)) return bad('not open yet', 403);

  if (!who && method === 'PUT') {
    // a photo is the reward for today's present: only after winning it in the game
    const won = await env.DB.prepare('SELECT done FROM scores WHERE player_id = ? AND season = ? AND day = ?').bind(p.id, season, day).first();
    if (!won?.done) return bad('win the present first', 403);
    const body = await readBody(req, 320 * 1024);
    if (!body) return bad('too big', 413);
    const img = cleanJpeg(fromB64(body.img, PHOTO_MAX));
    const th = cleanJpeg(fromB64(body.th, THUMB_MAX));
    if (!img || !th || img.length > PHOTO_MAX || th.length > THUMB_MAX) return bad('not a small photo');
    const res = await r.putPhoto(season, day, p.id, img.buffer.slice(img.byteOffset, img.byteOffset + img.length), th.buffer.slice(th.byteOffset, th.byteOffset + th.length), !photoOpen(season, day, now));
    if (res === -1) return bad('photo time is over', 403);
    if (!res) return bad('slow down', 429);
    return json({ ok: true, at: res });
  }
  const pid = cleanText(who, 40);
  if (pid && !act && method === 'GET') {
    // the others' photos on a door show only to those whose photo hangs there
    // too (a door's winners and, from the last door, all are for everyone)
    if (!(await r.canSeePhoto(season, day, p.id, pid))) return bad('add yours first', 403);
    const thumb = url.searchParams.get('s') === 'th';
    const buf = await r.getPhoto(season, day, pid, thumb);
    if (!buf) return bad('no photo', 404);
    return new Response(buf, { headers: {
      'content-type': 'image/jpeg',
      // a photo never changes under its address (a retake gets a new ?v=), so
      // this browser keeps it for good; private: never a shared or CDN cache,
      // and kept per signed-in person (Vary), so another profile on the same
      // device can't read it from the cache
      'cache-control': 'private, max-age=31536000, immutable',
      'vary': 'x-player, x-token',
      'x-content-type-options': 'nosniff',
    } });
  }
  if (pid && act === 'react' && method === 'POST') {
    const body = await readBody(req, 1024);
    const e = String(body?.e || '');
    if (!REACTIONS.includes(e)) return bad('bad reaction');
    if (!(await r.canSeePhoto(season, day, p.id, pid))) return bad('add yours first', 403);
    const out = await r.reactPhoto(season, day, pid, p.id, e);
    if (!out) return bad('no photo', 404);
    return json({ ok: true, r: out });
  }
  return bad('not found', 404);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) {
      if (await limited(env, 'API_LIMIT', req, 'api')) return secure(bad('slow down', 429));
      // every call carries this device's token (the live room has it in its URL,
      // as browsers can't add headers to a WebSocket); what it may do is checked per call
      const open = url.pathname === '/api/preview' || url.pathname.startsWith('/api/live/');
      if (!open && !TOKEN_RE.test(req.headers.get('X-Token') || '')) return secure(bad('no token', 401));
      let res;
      try {
        res = await handleApi(req, env, url);
      } catch (e) {
        console.error(e);
        res = bad('server error', 500);
      }
      return res.status === 101 ? res : secure(res);
    }
    if (url.pathname === '/' || url.pathname === '/index.html') return secure(await localizedPage(req, env, url));
    if (url.pathname.startsWith('/v/')) return secure(await versionedAsset(req, env, url));
    const gated = await doorAsset(req, env, url, url.pathname);
    if (gated) return secure(gated);
    return secure(await env.ASSETS.fetch(req));
  },
};

// ---------------------------------------------------------------- security headers

// Everything the site loads comes from itself, plus Google Fonts. (The same
// policy is in public/_headers for files served without the worker.)
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob:",
  // mediastream: the live camera picture (Safari checks a camera stream against media-src)
  "media-src 'self' data: blob: mediastream:",
  "connect-src 'self' wss:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

function secure(res) {
  const out = new Response(res.body, res);
  const hd = out.headers;
  hd.set('Content-Security-Policy', CSP);
  hd.set('X-Content-Type-Options', 'nosniff');
  hd.set('X-Frame-Options', 'DENY');
  hd.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  hd.set('Strict-Transport-Security', 'max-age=31536000');
  hd.set('Cross-Origin-Opener-Policy', 'same-origin');
  hd.set('Permissions-Policy', 'camera=(self), microphone=(), geolocation=(), payment=(), usb=()');
  return out;
}

// ---------------------------------------------------------------- doors' own files
// js/games/day-N.js is door N's game and js/story/N.js its story chapter.
// Both are served only once the door has opened (in test mode and on a
// developer's own computer, always). The games' real file names are never
// served directly, so nobody can peek at a game by guessing its name.

const GAME_NAMES = new Set(Object.values(GAME_FILES));

async function doorAsset(req, env, url, path) {
  let day = 0, file = null;
  let m = path.match(/^\/js\/games\/day-(\d{1,2})\.js$/);
  if (m) { day = Number(m[1]); file = GAME_FILES[day] && '/js/games/' + GAME_FILES[day]; }
  else if ((m = path.match(/^\/js\/story\/(\d{1,2})\.js$/))) { day = Number(m[1]); file = path; }
  else if ((m = path.match(/^\/js\/games\/([^/]+)$/)) && GAME_NAMES.has(m[1])) return notYet();
  else return null;
  if (!(day >= 1 && day <= DAYS) || !file) return notYet();
  const open = doorOpen(day, Date.now(), EARLY_MS);
  if (!open && !isLocal(url) && !(await previewOk(req))) return notYet();
  const res = await env.ASSETS.fetch(new Request(new URL(file, url), { method: 'GET', headers: { Accept: req.headers.get('Accept') || '*/*' } }));
  if (!res.ok) return res;
  const out = new Response(res.body, res);
  // a door seen early (test mode) must not stay in a shared cache
  out.headers.set('Cache-Control', open ? 'no-cache' : 'private, no-store');
  out.headers.delete('ETag');
  return out;
}

const notYet = () => new Response('not found', { status: 404, headers: { 'cache-control': 'no-store', 'content-type': 'text/plain' } });

// ---------------------------------------------------------------- link previews
// A shared link shows a preview (title, text, picture). The page itself has an
// English/Polish preview; when the link says ?lang=xx (invite and share links
// do) or the visitor's browser asks for one of our languages, the preview is
// rewritten in that language.

const PREVIEW = {
  en: { title: '24 Days to Christmas', text: "Let's play together this Advent, even from far away. 24 quick family games, a new door every evening at 18:00." },
  pl: { title: '24 dni do Świąt', text: 'Zagrajmy razem w tym Adwencie, nawet z daleka. 24 szybkie rodzinne gry, nowe drzwiczki co wieczór o 18:00.' },
  ro: { title: '24 de zile până la Crăciun', text: 'Hai să ne jucăm împreună în acest Advent, chiar și de departe. 24 de jocuri scurte pentru familie, o ușiță nouă în fiecare seară la 18:00.' },
  sv: { title: '24 dagar till jul', text: 'Vi spelar tillsammans i advent, även på långt avstånd. 24 snabba familjespel, en ny lucka varje kväll kl. 18.00.' },
  es: { title: '24 días para Navidad', text: 'Juguemos juntos este Adviento, aunque estemos lejos. 24 juegos rápidos en familia, una puertita nueva cada tarde a las 18:00.' },
};

function previewLang(req, url) {
  const q = (url.searchParams.get('lang') || '').toLowerCase();
  if (PREVIEW[q]) return q;
  for (const part of (req.headers.get('Accept-Language') || '').split(',')) {
    const base = part.trim().split(/[-;]/)[0].toLowerCase();
    if (PREVIEW[base]) return base;
  }
  return null;
}

async function localizedPage(req, env, url) {
  // the page itself is never cached for long (no-cache, see public/_headers);
  // its css and js load from fingerprinted URLs that are (see versionedAsset)
  const res = await env.ASSETS.fetch(req);
  if (!res.ok || !(res.headers.get('content-type') || '').includes('text/html')) return res;
  const l = previewLang(req, url);
  const fp = attr => ({ element: el => { const v = el.getAttribute(attr); if (/^(css|js)\//.test(v)) el.setAttribute(attr, `/v/${ASSET_VERSION}/${v}`); } });
  let rw = new HTMLRewriter().on('link[rel="stylesheet"]', fp('href')).on('script[src]', fp('src'));
  if (l) {
    const p = PREVIEW[l];
    const set = v => ({ element: el => el.setAttribute('content', v) });
    rw = rw.on('meta[property="og:title"]', set(p.title))
      .on('meta[property="og:description"]', set(p.text))
      .on('meta[name="description"]', set(p.text));
  }
  const out = rw.transform(res);
  const headers = new Headers(out.headers);
  // the body changes with the build, so the etag of the plain file no longer fits it
  headers.delete('ETag');
  headers.append('Vary', 'Accept-Language');
  return new Response(out.body, { status: out.status, headers });
}

/** /v/<hash>/js/app.js: the file js/app.js, kept by the browser for a year.
 *  Module imports are relative, so the whole module tree loads under the
 *  same /v/<hash>/ and a new deploy (new hash) fetches it all fresh. */
async function versionedAsset(req, env, url) {
  const m = url.pathname.match(/^\/v\/([0-9a-f]+)(\/.*)$/);
  if (!m) return new Response('not found', { status: 404 });
  const inner = new URL(m[2] + url.search, url);
  const gated = await doorAsset(req, env, inner, inner.pathname);
  if (gated) {
    if (!gated.ok) return gated;
    const headers = new Headers(gated.headers);
    if (headers.get('Cache-Control') === 'no-cache') headers.set('Cache-Control', m[1] === ASSET_VERSION ? 'public, max-age=31536000, immutable' : 'no-cache');
    return new Response(gated.body, { status: gated.status, headers });
  }
  const plain = new Request(inner, { method: req.method, headers: req.headers });
  plain.headers.delete('If-None-Match');
  plain.headers.delete('If-Modified-Since');
  const res = await env.ASSETS.fetch(plain);
  if (!res.ok) return res;
  const headers = new Headers(res.headers);
  // an old page asking for an old hash gets today's file: fine to use, not to keep
  headers.set('Cache-Control', m[1] === ASSET_VERSION ? 'public, max-age=31536000, immutable' : 'no-cache');
  return new Response(res.body, { status: res.status, headers });
}

// ---------------------------------------------------------------- live room

/**
 * One room per family. Everyone online in the family is connected here.
 * Messages from clients:
 *   { type: 'status', state: 'calendar' | 'playing' | 'result' | 'watching', day, score, goal, t, watch }
 *       goal = goal steps so far, t = seconds into the round, watch = id of the player being watched
 *   { type: 'cheer', to, emoji }
 *   { type: 'live', day, k: 'tap', x, y }   a tap in a running round (x, y as 0..1 of the stage)
 *   { type: 'jar', day, n }                n goal steps (default 1) into the family jar of `day`
 *   {"type":"ping"}                        answered with {"type":"pong"} by the runtime itself
 *                                          (auto-response: the room stays asleep, nothing is billed)
 * Messages to clients:
 *   { type: 'presence', online: [{ id, state, day, score, goal, t, watch }] }
 *   { type: 'live', from, day, k, x, y }   relayed to everyone else, so they can mirror it
 *   { type: 'jars', season, jars: { [day]: n } }  the family jar for each day (on connect and on change)
 *   { type: 'cheer', from, to, emoji }
 *   { type: 'scored', from, day, points, done, counted, onTime, best, isDone }
 *     counted: the points count (door open); onTime: within the door's 24 hours,
 *     so presents and family goals count; isDone: the present is opened
 *   { type: 'members' }     (someone joined or changed their character)
 */
// a socket that sent nothing (not even its 25 s ping) for this long is gone
const STALE_MS = 70 * 1000;
// jar steps are saved to storage at most this often (broadcast right away)
const JAR_SAVE_MS = 3000;
// the game lobby: once everyone waiting for the same door taps Ready, the round starts this long after
const LOBBY_COUNT_MS = 10 * 1000;
const PING = '{"type":"ping"}', PONG = '{"type":"pong"}';

export class FamilyRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.lastSent = new Map();
    this.lastLive = new Map();
    this.buckets = new WeakMap(); // socket -> { at, n }: messages in the last 2 s
    this.jars = null; // { season, jars: { day: n } }, loaded lazily from storage
    this.jarTimer = null;
    this.goAt = {};    // day -> when the lobby's round starts (everyone there is ready)
    this.groups = {};  // day -> { ids, at, won: [] }: who started the newest round of that door together
    this.golds = null; // { season, golds: { day: [ids] } }: gold presents (everyone in a round together won)
    // Pings are answered by the runtime without waking this object, so an open
    // tab costs nothing between real messages. Their time still counts as
    // "seen" (see lastSeen).
    try { ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PONG)); } catch { /* older runtime: webSocketMessage answers */ }
  }

  /** Last time this socket said anything: a real message or an auto-answered ping. */
  lastSeen(ws, a) {
    let t = a.seen || a.since || 0;
    try {
      const auto = this.ctx.getWebSocketAutoResponseTimestamp(ws);
      if (auto && +auto > t) t = +auto;
    } catch { /* not available */ }
    return t;
  }

  /** Save the jar soon (a burst of goal steps becomes one storage write). */
  saveJarSoon() {
    if (this.jarTimer) return;
    this.jarTimer = setTimeout(() => this.saveJarNow(), JAR_SAVE_MS);
  }

  async saveJarNow() {
    clearTimeout(this.jarTimer);
    this.jarTimer = null;
    if (this.jarDirty && this.jars) {
      this.jarDirty = false;
      await this.ctx.storage.put('jars:' + this.jars.season, this.jars.jars);
    }
  }

  async loadJars() {
    const season = seasonOf(new Date());
    if (!this.jars || this.jars.season !== season) {
      this.jars = { season, jars: (await this.ctx.storage.get('jars:' + season)) || {} };
    }
    return this.jars;
  }

  async loadGolds() {
    const season = seasonOf(new Date());
    if (!this.golds || this.golds.season !== season) {
      this.golds = { season, golds: (await this.ctx.storage.get('golds:' + season)) || {} };
    }
    return this.golds;
  }

  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === '/reset') {
      clearTimeout(this.jarTimer);
      this.jarTimer = null;
      this.jarDirty = false;
      await this.ctx.storage.deleteAll();
      this.jars = null;
      this.golds = null;
      this.groups = {};
      this.famStart = undefined;
      return new Response('ok');
    }
    if (url.pathname === '/broadcast') {
      this.broadcast(await req.text());
      return new Response('ok');
    }
    if (url.pathname === '/scored') {
      // a round the server saved: if it won the present on time and was a
      // round started together from the lobby, it counts toward gold
      const text = await req.text();
      this.broadcast(text);
      try { const m = JSON.parse(text); if (m.won) await this.wonTogether(m.from, m.day); } catch { /* ignore */ }
      return new Response('ok');
    }
    if (url.pathname === '/connect') {
      // a family of 40 with a few tabs each is far below this; it only stops floods
      const all = this.ctx.getWebSockets();
      const player = url.searchParams.get('player');
      if (all.length >= 120 || this.ctx.getWebSockets(player).length >= 8) return new Response('too many', { status: 429 });
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      const start = Number(url.searchParams.get('start')) || 0;
      if (start && start !== this.famStart) { this.famStart = start; await this.ctx.storage.put('famStart', start); }
      this.ctx.acceptWebSocket(server, [player]);
      server.serializeAttachment({ id: player, state: 'calendar', day: null, score: 0, goal: 0, t: 0, watch: null, ready: false, since: Date.now(), seen: Date.now() });
      this.sendPresence();
      await this.keepSweeping();
      try { server.send(JSON.stringify({ type: 'jars', ...(await this.loadJars()) })); } catch { /* closing */ }
      try { server.send(JSON.stringify({ type: 'golds', ...(await this.loadGolds()) })); } catch { /* closing */ }
      return new Response(null, { status: 101, webSocket: client });
    }
    return new Response('not found', { status: 404 });
  }

  /** Is this socket still really there? The page pings every 25 s while it is
   *  visible and hangs up when hidden, so silence means the phone went to sleep,
   *  lost signal or the tab was killed without saying goodbye. */
  alive(ws, a, now = Date.now()) {
    return ws.readyState === WebSocket.OPEN && now - this.lastSeen(ws, a) < STALE_MS;
  }

  /** Hang up sockets that went quiet; true if anyone was dropped. */
  sweep() {
    const now = Date.now();
    let dropped = false;
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment();
      if (a && this.alive(ws, a, now)) continue;
      try { ws.close(4000, 'stale'); } catch { /* already closed */ }
      dropped = true;
    }
    return dropped;
  }

  /** Wake up exactly when the quietest socket would go stale, not on a fixed
   *  beat: with everyone pinging, that is about once a minute, and never
   *  when nobody is connected. */
  async keepSweeping() {
    if (!this.ctx.getWebSockets().length) return;
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + STALE_MS + 1000);
  }

  async alarm() {
    if (this.sweep()) this.sendPresence();
    let next = Infinity;
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment();
      if (a && ws.readyState === WebSocket.OPEN) next = Math.min(next, this.lastSeen(ws, a) + STALE_MS);
    }
    if (next < Infinity) await this.ctx.storage.setAlarm(Math.max(next, Date.now()) + 1000);
  }

  online() {
    const seen = new Map();
    const now = Date.now();
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment();
      if (!a || !this.alive(ws, a, now)) continue;
      const prev = seen.get(a.id);
      // a player with several tabs: show the most "active" one
      if (!prev || (a.state === 'playing' && prev.state !== 'playing')) seen.set(a.id, a);
    }
    return [...seen.values()].map(({ id, state, day, score, goal = 0, t = 0, watch = null, ready = false, watcher = false, push = false }) => ({ id, state, day, score, goal, t, watch, ready, watcher, push }));
  }

  /** Game lobbies: everyone waiting for the same door. When two or more are
   *  there and all of them tapped Ready, the round starts LOBBY_COUNT_MS later
   *  for all of them at once. Returns { day: ms left }. */
  lobbies(online) {
    const byDay = {};
    // players only: someone in the lobby just to watch never holds up the start
    for (const o of online) if (o.state === 'lobby' && o.day && !o.watcher) (byDay[o.day] ||= []).push(o);
    const now = Date.now();
    const go = {};
    for (const day of Object.keys(this.goAt)) if (!byDay[day]) delete this.goAt[day];
    for (const [day, list] of Object.entries(byDay)) {
      const ready = list.filter(o => o.ready);
      // the countdown starts when everyone is ready, or when the ready ones
      // chose to start without someone who never tapped Ready (push)
      const starts = ready.length >= 2 && (ready.length === list.length || ready.some(o => o.push));
      // once it runs, someone arriving (not ready) never stops it: they can tap
      // Ready to join in time, or they end up watching. It stops only when
      // fewer than two ready players are left.
      const keeps = this.goAt[day] && ready.length >= 2;
      if (starts || keeps) {
        if (!this.goAt[day]) this.goAt[day] = now + LOBBY_COUNT_MS;
        // the round these players start together: if all of them win it, all get a gold present
        const ids = ready.map(o => o.id);
        const g = this.groups[day];
        // (who is in it can change until the start; after that players leave the lobby one by one)
        if (!g || g.at !== this.goAt[day] || (now < this.goAt[day] && g.ids.join() !== ids.join())) {
          this.groups[day] = { ids, at: this.goAt[day], won: [] };
          this.ctx.storage.put('group:' + day, this.groups[day]).catch(() => {});
        }
        go[day] = Math.max(0, this.goAt[day] - now);
      } else delete this.goAt[day];
    }
    return go;
  }

  sendPresence() {
    const online = this.online();
    this.broadcast(JSON.stringify({ type: 'presence', online, go: this.lobbies(online) }));
  }

  broadcast(text, exceptWs = null) {
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === exceptWs) continue;
      try { ws.send(text); } catch { /* closing */ }
    }
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 500) return;
    // a flood from one tab (a stuck loop or someone poking) is dropped: at most 40 messages in 2 s
    const now0 = Date.now();
    const b = this.buckets.get(ws) || { at: now0, n: 0 };
    if (now0 - b.at > 2000) { b.at = now0; b.n = 0; }
    b.n++;
    this.buckets.set(ws, b);
    if (b.n > 40) return;
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    if (!msg || typeof msg !== 'object') return;
    const a = ws.deserializeAttachment();
    if (!a) return;
    const wasStale = !this.alive(ws, a);
    a.seen = Date.now();
    if (msg.type === 'ping') {   // only when auto-response is unavailable
      ws.serializeAttachment(a);
      ws.send('{"type":"pong"}');
      if (wasStale) this.sendPresence();
      return;
    }
    if (msg.type !== 'status') ws.serializeAttachment(a);
    if (msg.type === 'status') {
      a.state = ['calendar', 'lobby', 'playing', 'result', 'watching'].includes(msg.state) ? msg.state : 'calendar';
      a.day = Number.isInteger(msg.day) && msg.day >= 1 && msg.day <= DAYS ? msg.day : null;
      a.score = Math.max(0, Math.min(MAX_POINTS, Number(msg.score) || 0));
      a.goal = Math.max(0, Math.min(99, Math.floor(Number(msg.goal) || 0)));
      a.t = Math.max(0, Math.min(600, Math.round(Number(msg.t) || 0)));
      a.watch = a.state === 'watching' ? cleanId(msg.watch) : null;
      a.ready = a.state === 'lobby' && msg.ready === true;
      a.watcher = a.state === 'lobby' && msg.watcher === true;
      a.push = a.ready && msg.push === true;
      ws.serializeAttachment(a);
      this.sendPresence();
      return;
    }
    if (msg.type === 'cheer') {
      // a little rate limit so a toddler mashing the button can't flood everyone
      const now = Date.now();
      const last = this.lastSent.get(a.id) || 0;
      if (now - last < 250) return;
      this.lastSent.set(a.id, now);
      const emoji = cleanEmoji(msg.emoji, '👏');
      const to = cleanId(msg.to);
      this.broadcast(JSON.stringify({ type: 'cheer', from: a.id, to, emoji }));
      return;
    }
    if (msg.type === 'live') {
      // mirrored taps: at most ~8 a second per player, only while playing
      const now = Date.now();
      if (a.state !== 'playing' || now - (this.lastLive.get(a.id) || 0) < 120) return;
      this.lastLive.set(a.id, now);
      const day = a.day;
      const x = Math.max(0, Math.min(1, Number(msg.x) || 0)), y = Math.max(0, Math.min(1, Number(msg.y) || 0));
      this.broadcast(JSON.stringify({ type: 'live', from: a.id, day, k: 'tap', x: Math.round(x * 1000) / 1000, y: Math.round(y * 1000) / 1000, hit: msg.hit === 0 ? 0 : 1 }), ws);
      return;
    }
    if (msg.type === 'jar') {
      const day = Math.floor(Number(msg.day));
      if (!(day >= 1 && day <= DAYS) || a.state !== 'playing' || a.day !== day) return;
      const now = Date.now();
      // only the newest door counts toward the family goal, the same window as presents
      // (doors that opened before the family was started count whenever played)
      const opens = doorOpens(seasonOf(new Date(now)), day);
      this.famStart ??= (await this.ctx.storage.get('famStart')) || 0;
      if (now < opens || (now >= opens + DAY_MS + ROUND_GRACE_MS && opens >= this.famStart)) return;
      // the page sends its steps in small bundles; at most ~5 steps a second count
      const key = a.id + ':jar';
      const last = this.lastSent.get(key) || 0;
      const n = Math.min(Math.max(1, Math.floor(Number(msg.n) || 1)), 20, Math.max(1, Math.floor((now - last) / 200)));
      if (now - last < 200) return;
      this.lastSent.set(key, now);
      const j = await this.loadJars();
      j.jars[day] = Math.min(100000, (j.jars[day] || 0) + n);
      this.jarDirty = true;
      this.saveJarSoon();
      this.broadcast(JSON.stringify({ type: 'jars', ...j }));
    }
  }

  // ---------------------------------------------------------------- photos (RPC from the Worker)
  // Kept in this family's own storage:
  //   pm:<season>:<day>:<player>  { at, r: { emoji: [player ids] } }
  //   ph:...  the photo, pt:...  its thumbnail (ArrayBuffers)

  /** The season's photos, plus the votes: my own vote on each door, and once
   *  a door's vote is over, the count and the winners (ties all win). */
  async listPhotos(season, me) {
    const metas = await this.ctx.storage.list({ prefix: `pm:${season}:` });
    const photos = [];
    for (const [k, v] of metas) {
      const [, , day, id] = k.split(':');
      photos.push({ day: Number(day), id, at: v.at, r: v.r || {} });
    }
    const votes = {};
    const now = Date.now();
    for (const [k, v] of await this.ctx.storage.list({ prefix: `pv:${season}:` })) {
      const day = Number(k.split(':')[2]);
      const ballots = Object.entries(v).filter(([voter, owner]) => photos.some(x => x.day === day && x.id === owner) && voter !== owner);
      const out = { mine: v[me] || null, n: ballots.length };
      const owners = photos.filter(x => x.day === day).map(x => x.id);
      if (voteDone(season, day, now) || allVoted(owners, v)) {
        const tally = {};
        for (const [, owner] of ballots) tally[owner] = (tally[owner] || 0) + 1;
        const top = Math.max(0, ...Object.values(tally));
        out.tally = tally;
        out.wins = top > 0 ? Object.keys(tally).filter(id => tally[id] === top) : [];
      }
      votes[day] = out;
    }
    // the others' photos on a door are seen only by those whose own photo hangs
    // there too (the rest get backs only: who, not the picture), each door's
    // winners once its vote is over, and everything once the last door opens
    const mineOn = new Set(photos.filter(x => x.id === me).map(x => x.day));
    const all = now >= doorOpens(season, DAYS);
    const open = x => all || x.id === me || mineOn.has(x.day) || !!votes[x.day]?.wins?.includes(x.id);
    return { photos: photos.filter(open), backs: photos.filter(x => !open(x)).map(x => ({ day: x.day, id: x.id, at: x.at })), votes };
  }

  /** May `me` see `owner`'s photo on a door: my own, any on a door where mine
   *  hangs too, a door's winner once its vote is over, and all once the last door opens. */
  async canSeePhoto(season, day, me, owner) {
    if (me === owner || Date.now() >= doorOpens(season, DAYS)) return true;
    if (await this.ctx.storage.get(`pm:${season}:${day}:${me}`)) return true;
    const { votes } = await this.listPhotos(season, me);
    return !!votes[day]?.wins?.includes(owner);
  }

  /** My vote on a door's photos (I can change it until the vote ends). Only
   *  the ones with a photo there see the others, so only they vote. */
  async votePhoto(season, day, voter, owner) {
    const photos = await this.ctx.storage.list({ prefix: `pm:${season}:${day}:` });
    if (photos.size < 2 || !photos.has(`pm:${season}:${day}:${owner}`) || !photos.has(`pm:${season}:${day}:${voter}`)) return false;
    const key = `pv:${season}:${day}`;
    const v = (await this.ctx.storage.get(key)) || {};
    // once everyone has voted the result is out: no more changes
    const owners = [...photos.keys()].map(k => k.split(':')[3]);
    if (allVoted(owners, v)) return 'over';
    v[voter] = owner;
    await this.ctx.storage.put(key, v);
    this.broadcast(JSON.stringify({ type: 'photos', day, from: voter, vote: true }));
    return true;
  }

  async putPhoto(season, day, id, img, th, late = false) {
    // after its day, only a missing photo can be added (no retakes)
    if (late && (await this.ctx.storage.get(`pm:${season}:${day}:${id}`))) return -1;
    // at most 30 photos an hour per player (retakes included)
    const now = Date.now();
    this.photoHits ||= new Map();
    const hits = (this.photoHits.get(id) || []).filter(t => now - t < 3600000);
    if (hits.length >= 30) return 0;
    hits.push(now);
    this.photoHits.set(id, hits);
    const key = `${season}:${day}:${id}`;
    // a new photo (a retake) starts without the old one's reactions
    await this.ctx.storage.put({ ['ph:' + key]: img, ['pt:' + key]: th, ['pm:' + key]: { at: now, r: {} } });
    this.broadcast(JSON.stringify({ type: 'photos', day, from: id }));
    return now;
  }

  async getPhoto(season, day, id, thumb) {
    return (await this.ctx.storage.get((thumb ? 'pt:' : 'ph:') + `${season}:${day}:${id}`)) || null;
  }

  /** Every tap adds one more reaction (M: "allow to add many, not toggle"): the
   *  list keeps one entry per tap. At most 50 of one emoji per person on a photo.
   *  Returns the photo's reactions. */
  async reactPhoto(season, day, owner, from, e) {
    const key = `pm:${season}:${day}:${owner}`;
    const m = await this.ctx.storage.get(key);
    if (!m) return null;
    const list = (m.r ||= {})[e] ||= [];
    if (list.filter(x => x === from).length < 50) {
      list.push(from);
      await this.ctx.storage.put(key, m);
      this.broadcast(JSON.stringify({ type: 'photos', day, from, react: e, on: true, owner }));
    }
    return m.r;
  }

  /** Someone left the family: their photos and their reactions go too. */
  async forgetPlayer(id) {
    const metas = await this.ctx.storage.list({ prefix: 'pm:' });
    const gone = [];
    for (const [k, v] of metas) {
      const rest = k.slice(3);
      if (rest.endsWith(':' + id)) { gone.push('pm:' + rest, 'ph:' + rest, 'pt:' + rest); continue; }
      let changed = false;
      for (const e of Object.keys(v.r || {})) {
        const left = v.r[e].filter(x => x !== id);
        if (left.length !== v.r[e].length) { changed = true; if (left.length) v.r[e] = left; else delete v.r[e]; }
      }
      if (changed) await this.ctx.storage.put(k, v);
    }
    for (let i = 0; i < gone.length; i += 120) await this.ctx.storage.delete(gone.slice(i, i + 120));
    // their votes, and votes for them
    for (const [k, v] of await this.ctx.storage.list({ prefix: 'pv:' })) {
      const left = Object.fromEntries(Object.entries(v).filter(([voter, owner]) => voter !== id && owner !== id));
      if (Object.keys(left).length !== Object.keys(v).length) await this.ctx.storage.put(k, left);
    }
    if (gone.length) this.broadcast(JSON.stringify({ type: 'photos', day: 0, from: id }));
  }

  /** Player `id` won door `day` in a round the server saved (see /scored).
   *  If it was a round started together from the lobby and everyone in it
   *  has now won, they all get a gold present. */
  async wonTogether(id, day) {
    if (!(day >= 1 && day <= DAYS)) return;
    const now = Date.now();
    const g = this.groups[day] ||= await this.ctx.storage.get('group:' + day);
    // only the members of that round, and only soon after it started (a round is under a minute)
    if (!g || !g.ids.includes(id) || now - g.at > 5 * 60000 || now < g.at) return;
    if (!g.won.includes(id)) g.won.push(id);
    await this.ctx.storage.put('group:' + day, g);
    if (g.ids.every(i => g.won.includes(i))) {
      const gs = await this.loadGolds();
      gs.golds[day] = [...new Set([...(gs.golds[day] || []), ...g.ids])];
      await this.ctx.storage.put('golds:' + gs.season, gs.golds);
      this.broadcast(JSON.stringify({ type: 'gold', day, ids: g.ids }));
    }
  }

  async webSocketClose(ws) {
    try { ws.close(); } catch { /* already closed */ }
    this.sendPresence();
    await this.saveJarNow();
  }

  async webSocketError(ws) {
    try { ws.close(); } catch { /* already closed */ }
    this.sendPresence();
    await this.saveJarNow();
  }
}
