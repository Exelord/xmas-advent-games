// Developer preview: lets the calendar owner pretend it is another date to
// test future doors. Open the site with ?preview and enter the passphrase.
// Preview mode uses its own storage, so test rounds never touch real scores.
//
// This is a static site, so this gate only keeps casual players out; it is not
// security. Only a hash of the passphrase lives in the code.

const HASH = 'dfc0ed529bd982043d5225b994196d989d5ddaa1b86fdbc0ecec10c6692a7847';
const FLAG = 'xmas-advent:preview';
const DATE = 'xmas-advent:preview-date';

function ss() {
  try { return window.sessionStorage; } catch { return null; }
}

export function isPreview() {
  return ss()?.getItem(FLAG) === HASH;
}

export function previewDate() {
  if (!isPreview()) return null;
  const v = ss()?.getItem(DATE);
  if (!v) return null;
  const [y, m, d] = v.split('-').map(Number);
  const real = new Date();
  // keep the real time of day so "today" logic behaves naturally
  return new Date(y, m - 1, d, real.getHours(), real.getMinutes(), real.getSeconds());
}

export function setPreviewDate(iso) {
  if (iso) ss()?.setItem(DATE, iso); else ss()?.removeItem(DATE);
}

export function previewRequested() {
  return new URLSearchParams(location.search).has('preview');
}

export async function unlockPreview(pass) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(pass.trim()));
  const hex = [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  if (hex !== HASH) return false;
  ss()?.setItem(FLAG, HASH);
  return true;
}

export function exitPreview() {
  ss()?.removeItem(FLAG);
  ss()?.removeItem(DATE);
}
