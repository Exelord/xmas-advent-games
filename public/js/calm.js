// Calm: when nobody has touched the page for a while, the site settles down to
// save the phone's battery. The snow keeps falling (slower frames), the faces
// still blink and move now and then, but endless decorations (bobbing signs,
// hopping presents, waving friends) hold still. Any touch, key or scroll wakes
// everything at once. <html class="calm"> marks it for CSS. The game itself
// (.stage) and the lobby countdown never pause; one-shot moves (a hug floating
// in, a card popping up) always play.

const AFTER = 30000;
let calm = false, last = performance.now(), timer = 0;
const subs = new Set();

let held = [];
function hold() {
  if (!document.getAnimations) return;
  for (const a of document.getAnimations()) {
    const el = a.effect?.target;
    if (!el || a.playState !== 'running' || a.effect.getTiming().iterations !== Infinity) continue;
    if (el.closest?.('.stage, .lobby-countdown, #boot')) continue;
    a.pause(); held.push(a);
  }
}
function release() {
  for (const a of held) if (a.playState === 'paused' && a.effect?.target?.isConnected) a.play();
  held = [];
}
function set(on) {
  if (on === calm) return;
  calm = on;
  document.documentElement.classList.toggle('calm', on);
  on ? hold() : release();
  // the page may redraw while resting (a relative comes online): settle the new loops too
  clearInterval(set.t);
  if (on) set.t = setInterval(hold, 10000);
  for (const fn of subs) fn(on);
}
function poke() {
  last = performance.now();
  if (calm) set(false);
  if (!timer) timer = setTimeout(check, AFTER);
}
function check() {
  timer = 0;
  const left = AFTER - (performance.now() - last);
  if (left <= 0) set(true); else timer = setTimeout(check, left);
}

// A card open over the page (html.covered) or a full-screen show (html.show-on):
// style.css holds the page's loops under it, life.js rests the faces under it,
// fx.js holds the snow under a show. Nobody sees them there, but every move
// would still redraw the screen.
function cover() {
  const kids = document.body?.children || [];
  let card = false, show = false;
  for (const el of kids) {
    if (el.classList.contains('overlay')) { card = true; if (el.classList.contains('ss-fancy')) show = true; }
    else if (el.classList.contains('jy')) card = show = true;
  }
  const c = document.documentElement.classList;
  if (c.contains('covered') !== card) c.toggle('covered', card);
  if (c.contains('show-on') !== show) c.toggle('show-on', show);
}
/** true while a card or show covers the page */
export const isCovered = () => document.documentElement.classList.contains('covered');
/** true while a full-screen show hides the page */
export const isShowOn = () => document.documentElement.classList.contains('show-on');

if (typeof document !== 'undefined') {
  const watchBody = () => { cover(); new MutationObserver(cover).observe(document.body, { childList: true }); };
  document.body ? watchBody() : addEventListener('DOMContentLoaded', watchBody);
  for (const ev of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll']) addEventListener(ev, poke, { passive: true, capture: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) poke(); });
  poke();
}

/** true while the page is resting */
export const isCalm = () => calm;
/** call fn(calm) whenever the page settles or wakes */
export function onCalm(fn) { subs.add(fn); return () => subs.delete(fn); }
