// One device can play in several families at once. Each family has its own,
// separate profile here (character, PIN, presents, scores and device key),
// kept in its own storage "slot" named by the family code. Nothing moves
// between families.
//
// While someone is starting or joining another family, the new profile lives
// in the "new" slot until the server confirms it; then it becomes that
// family's slot and the active one.

const REG = 'xmas-advent:profiles:v1';
const NEW = 'new';
const storeKey = s => 'xmas-advent:v1:' + s;
const famKey = s => 'xmas-advent:family:v1:' + s;

let reg = load();
let pending = false;

function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }
function write(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } }

function load() {
  const r = read(REG);
  if (r && Array.isArray(r.codes)) return r;
  // the one-profile layout from before: move it into its family's slot
  const fresh = { active: null, codes: [] };
  const oldState = read('xmas-advent:v1');
  const oldFam = read('xmas-advent:family:v1');
  if (oldFam?.code) {
    write(storeKey(oldFam.code), oldState);
    write(famKey(oldFam.code), oldFam);
    fresh.active = oldFam.code;
    fresh.codes = [oldFam.code];
  } else if (oldState?.player) {
    write(storeKey(NEW), oldState);
  }
  write('xmas-advent:v1', null);
  write('xmas-advent:family:v1', null);
  write(REG, fresh);
  return fresh;
}

function saveReg() { write(REG, reg); }

/** The storage slot in use: the active family's code, or "new". */
export function slot() { return pending || !reg.active ? NEW : reg.active; }
export function storeSlotKey() { return storeKey(slot()); }
export function famSlotKey() { return famKey(slot()); }

export function active() { return reg.active; }
export function codes() { return [...reg.codes]; }
export function has(code) { return reg.codes.includes(code); }
export function isPending() { return pending; }

/** Peek at a family's saved profile: { code, name, player, presents }. */
export function summary(code) {
  const s = read(storeKey(code));
  const presents = s ? Object.values(s.scores || {}).filter(r => r.done).length : 0;
  return { code, name: read(famKey(code))?.name || '', player: s?.player || null, presents };
}

/** Start a fresh profile in the "new" slot (for another family). */
export function beginNew() {
  pending = true;
  write(storeKey(NEW), null);
  write(famKey(NEW), null);
}

/** Back out of a new profile: return to the active family's slot. */
export function cancelNew() {
  pending = false;
}

/** The new profile was accepted by family `code`: give it that family's slot. */
export function commitNew(code, storeState, famState) {
  write(storeKey(code), storeState);
  write(famKey(code), famState);
  write(storeKey(NEW), null);
  write(famKey(NEW), null);
  if (!reg.codes.includes(code)) reg.codes.push(code);
  reg.active = code;
  pending = false;
  saveReg();
}

export function setActive(code) {
  if (!reg.codes.includes(code)) return;
  reg.active = code;
  pending = false;
  saveReg();
}

/** Forget a family's profile on this device. The next one (if any) becomes active. */
export function remove(code) {
  write(storeKey(code), null);
  write(famKey(code), null);
  reg.codes = reg.codes.filter(c => c !== code);
  if (reg.active === code) reg.active = reg.codes[0] || null;
  saveReg();
}
