// Our journey: the big show at the end of the trail (from door 24 on).
//
// The story behind it ("Spark's album of little lights"): a star can't glow on
// her own, she glows from the smiles she collects. At every door Pip saved the
// family's photos as little lights and Moss carried them in his sack (he
// thought they were cookies). Tonight the three friends empty the sack:
//   act 1  snowy forest at night   the sack opens: the family, the presents
//   act 2  northern lights         every crowned photo paints the sky
//   act 3  cosy fireside           warming up, the champions and the podium
//   act 4  midnight at the tree    all the photos become stars, Spark climbs on top
// Each act has its own scenery and carol. Swiping left and right (or the
// arrows) is all it takes: nothing has to be done to go on. Some slides hide
// something (a golden ticket, a present, frost, a face) that opens by itself
// after a moment, or sooner with a tap. One short line per slide.
//
// Battery: only transforms and opacity animate, and only on the slide on
// screen; the scenery loops are few and slow, and stop with the show.
//
//   playJourney(data)
//     data.members  [{ m, presents, points, me }]   everyone in the family
//     data.days     [{ day, date, question, photos: [{ p, m, love, win }] }]
//     data.print(p, { thumb, cap })   an Instax print element with the photo
//     data.onMemories, data.onCollage  the old all-photos show and the collage

import { h, celebrate, shuffle } from './fx.js';
import { sfx, unlock, startMusic, level } from './audio.js';
import { t } from './i18n.js';
import { icon, bigTree, village } from './decor.js';
import { artURL } from './art.js';
import { avatar, displayName } from './character.js';

const ACTS = {
  forest: { music: 'deck' },
  aurora: { music: 'silent' },
  fire: { music: 'jollyold' },
  midnight: { music: 'holynight' },
};
const WHO = { pip: 'pip', moss: 'moss', spark: 'spark' };
// how each hidden winner opens, and who says what once it has
const REVEALS = [
  { kind: 'zoom', who: 'pip', line: 'jyWinZoom' },
  { kind: 'ticket', who: 'pip', line: 'jyWinTicket' },
  { kind: 'gift', who: 'moss', line: 'jyWinGift' },
  { kind: 'frost', who: 'spark', line: 'jyWinHide' },
  { kind: 'face', who: 'spark', line: 'jyWinShine' },
  { kind: 'zoom', who: 'moss', line: 'jyWinMoss' },
];
const MORE = [['pip', 1], ['moss', 2], ['spark', 3], ['pip', 4], ['moss', 5], ['spark', 6], ['pip', 7], ['moss', 8]];
const AUTO_OPEN = 2600;   // a hidden thing opens by itself after this long

const nameOf = m => (m ? displayName(m) : '');
const names = ms => ms.map(nameOf).join(' & ');

/** The slides of the show, in order, from the family's data. */
function plan(data) {
  const S = [];
  const members = data.members.filter(x => x.m);
  const total = members.reduce((a, x) => a + x.presents, 0);
  const me = members.find(x => x.me);
  const days = data.days.filter(d => d.photos.length);
  // the photo days split over the first three acts
  const third = Math.ceil(days.length / 3);
  const part = k => days.slice(k * third, (k + 1) * third);
  let r = 0, more = 0;
  const dayFor = d => {
    const wins = d.photos.filter(x => x.win);
    const rest = d.photos.filter(x => !x.win);
    if (wins.length) {
      const rv = REVEALS[r++ % REVEALS.length];
      S.push({ type: 'win', act: null, day: d, wins, rv, who: rv.who, line: () => d.question });
    }
    // the others, at most two slides a day (up to 6 prints on one)
    const n = rest.length <= 6 ? 1 : 2;
    const size = Math.ceil(rest.length / n);
    for (let k = 0; k < n && rest.length; k++) {
      const [who, i] = MORE[more++ % MORE.length];
      S.push({ type: 'more', day: d, ps: rest.slice(k * size, (k + 1) * size), who, line: () => t('jyMore' + i) });
    }
  };

  S.push({ type: 'intro', act: 'forest', who: 'pip', line: () => t('jyIntro') });
  if (members.length) S.push({ type: 'family', who: 'spark', line: () => t('jyFamily') });
  if (total) S.push({ type: 'presents', who: 'moss', line: () => t('jyPresents', { n: total }), n: total });
  if (me?.presents) S.push({ type: 'you', who: 'pip', line: () => t('jyYou', { n: me.presents }), x: me });
  part(0).forEach(dayFor);

  if (part(1).length) {
    S.push({ type: 'act', act: 'aurora', who: 'spark', line: () => t('jyAct2') });
    part(1).forEach(dayFor);
  }

  // act 3 by the fire: the champions (only what there is to show)
  const fire = [];
  const best = Math.max(0, ...members.map(x => x.presents));
  const champs = members.filter(x => x.presents === best && best > 0);
  if (champs.length) fire.push({ type: 'champ', who: 'moss', champs, line: s => s.open ? t('jyChamp', { name: names(champs.map(x => x.m)), n: best }) : t('jyChampQ') });
  const podium = [...members].filter(x => x.points > 0).sort((a, b) => b.points - a.points).slice(0, 3);
  if (podium.length) fire.push({ type: 'podium', who: 'pip', podium, line: () => t('jyPodium') });
  const loved = days.flatMap(d => d.photos).filter(x => x.love > 0).sort((a, b) => b.love - a.love)[0];
  if (loved) fire.push({ type: 'loved', who: 'spark', x: loved, line: () => t('jyLoved') });
  if (fire.length || part(2).length) S.push({ type: 'act', act: 'fire', who: 'moss', line: () => t('jyAct3') }, ...fire);
  part(2).forEach(dayFor);

  S.push({ type: 'act', act: 'midnight', who: 'pip', line: () => t('jyAct4') });
  const all = days.flatMap(d => d.photos);
  if (all.length) S.push({ type: 'galaxy', who: 'spark', all, line: () => t('jyGalaxy') });
  S.push({ type: 'end', who: 'spark', line: s => s.cookie ? t('jyCookie') : t('jyEnd') });
  // every slide knows its act (the last one named before it)
  let act = 'forest';
  for (const s of S) { if (s.act) act = s.act; else s.act = act; }
  // the winner's line once it is open
  for (const s of S) if (s.type === 'win') s.line = () => s.open ? t(s.rv.line, { name: names(s.wins.map(x => x.m)) }) : s.day.question;
  return S;
}

// ---------------------------------------------------------------- the show

export function playJourney(data) {
  const slides = plan(data);
  let i = 0, cur = null, timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

  // scenery: one layer per act, faded in turn
  const scenes = Object.fromEntries(Object.keys(ACTS).map(k => [k, scenery(k)]));
  const sky = h('div', { class: 'jy-sky' }, ...Object.values(scenes));
  const stage = h('div', { class: 'jy-stage' });
  // the friends' walk along the top: a lantern lights for every slide passed
  const walk = h('i', { class: 'jy-walkers' }, icon('pip'), icon('moss'), icon('spark'));
  const track = h('div', { class: 'jy-track' }, h('b', {}), walk);
  const host = h('div', { class: 'jy-host' });
  const bubble = h('div', { class: 'jy-bubble' });
  const prevBtn = h('button', { class: 'jy-arrow prev', 'aria-label': '‹', onclick: e => { e.stopPropagation(); step(-1); } }, '‹');
  const nextBtn = h('button', { class: 'jy-arrow next', 'aria-label': '›', onclick: e => { e.stopPropagation(); step(1); } }, '›');
  const closeBtn = h('button', { class: 'round-btn jy-close', 'aria-label': t('close'), onclick: e => { e.stopPropagation(); close(); } }, h('span', { class: 'emoji' }, '✖️'));
  const overlay = h('div', { class: 'jy', role: 'dialog', 'aria-label': t('jyTitle') },
    sky, track, closeBtn, stage, prevBtn, nextBtn,
    h('div', { class: 'jy-talk' }, host, bubble));
  document.body.append(overlay);
  document.documentElement.classList.add('jy-on');

  // ---- swiping: the slide follows the finger; far enough and it turns the page
  let sx = 0, sy = 0, dx = 0, down = false, dragging = false, dragged = false;
  overlay.addEventListener('pointerdown', e => {
    if (e.target.closest('button, .jy-end')) return;
    down = true; dragging = false; dragged = false; sx = e.clientX; sy = e.clientY; dx = 0;
  });
  overlay.addEventListener('pointermove', e => {
    if (!down) return;
    dx = e.clientX - sx;
    if (!dragging && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(e.clientY - sy)) dragging = true;
    if (dragging && cur) cur.style.transform = `translateX(${dx}px) rotate(${dx / 60}deg)`;
  });
  const up = () => {
    if (!down) return;
    down = false;
    if (!dragging) return;
    dragged = true;
    setTimeout(() => { dragged = false; }, 0);
    const k = i + (dx < 0 ? 1 : -1);
    if (Math.abs(dx) > 60 && k >= 0 && k < slides.length) { go(k, dx < 0 ? 1 : -1); return; }
    if (cur) { cur.style.transition = 'transform .3s ease-out'; cur.style.transform = ''; setTimeout(() => cur && (cur.style.transition = ''), 320); }
  };
  overlay.addEventListener('pointerup', up);
  overlay.addEventListener('pointercancel', up);
  // a swipe is not a tap on what it started on
  overlay.addEventListener('click', e => { if (dragged) { e.stopPropagation(); e.preventDefault(); } }, true);
  const keys = e => { if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'Escape') close(); };
  addEventListener('keydown', keys);

  function step(d) { const k = i + d; if (k >= 0 && k < slides.length) { unlock(); go(k, d); } }

  let act = null;
  function setAct(a) {
    if (a === act) return;
    act = a;
    for (const [k, el] of Object.entries(scenes)) el.classList.toggle('on', k === a);
    overlay.dataset.act = a;
    if (level() >= 2) startMusic(ACTS[a].music);
  }

  let speaker = null;
  function say(s) {
    if (s.who !== speaker) {
      speaker = s.who;
      host.replaceChildren(icon(WHO[s.who], 'jy-friend ' + s.who));
    } else host.firstChild?.classList.remove('hop'), void host.offsetWidth, host.firstChild?.classList.add('hop');
    bubble.textContent = s.line(s);
    bubble.classList.remove('pop'); void bubble.offsetWidth; bubble.classList.add('pop');
  }

  function go(k, dir = 1) {
    clearTimers();
    const old = cur;
    i = k;
    const s = slides[i];
    setAct(s.act);
    cur = h('div', { class: `jy-slide jy-s-${s.type}` });
    stage.append(cur);
    build(s, cur);
    say(s);
    sfx.whoosh?.();
    // the old slide leaves the way the finger pushed it; the new one comes in from the other side
    if (old) {
      const from = old.style.transform;
      old.style.transition = '';
      old.animate([{ transform: from || 'none', opacity: 1 }, { transform: `translateX(${-dir * 70}%) rotate(${-dir * 6}deg) scale(.85)`, opacity: 0 }], { duration: 450, easing: 'cubic-bezier(.4,0,.2,1)' }).onfinish = () => old.remove();
      cur.animate([{ transform: `translateX(${dir * 60}%) scale(.9)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
    prevBtn.classList.toggle('off', i === 0);
    nextBtn.classList.toggle('off', i === slides.length - 1);
    const f = slides.length > 1 ? i / (slides.length - 1) : 1;
    track.firstChild.style.transform = `scaleX(${f})`;
    walk.style.left = `calc(${f * 100}% - ${f * 54}px)`;
    overlay.classList.toggle('first', i === 0);
  }

  // ---- the slides

  function build(s, el) {
    const B = BUILD[s.type];
    if (B) B(s, el);
  }
  const face = (m, size, cls = '') => { const a = avatar(m, size); return h('div', { class: 'jy-face ' + cls }, a); };
  const printOf = (x, opts = {}) => data.print(x.p, { cap: [x.m ? avatar(x.m, opts.thumb ? 18 : 30) : null, x.m ? h('span', { class: 'ix-name' }, nameOf(x.m)) : null], ...opts });
  const dateChip = d => h('div', { class: 'jy-date' }, h('b', {}, String(d.day)), d.date);
  // a thing that opens with a tap, or by itself after a moment
  function opener(s, el, open) {
    const doOpen = () => {
      if (s.open) return;
      s.open = true;
      el.classList.add('open');
      open?.();
      say(s);
    };
    if (s.open) { el.classList.add('open', 'was'); return doOpen; }
    el.addEventListener('click', e => { e.stopPropagation(); unlock(); doOpen(); });
    later(doOpen, AUTO_OPEN);
    return doOpen;
  }

  const BUILD = {
    intro(s, el) {
      // the 24 doors of December on a winding road, lighting up one after another
      const road = h('div', { class: 'jy-road' });
      const at = d => { const r = Math.floor((d - 1) / 6), c = (d - 1) % 6; return [10 + (r % 2 ? 5 - c : c) * 16, 12 + r * 25.3]; };
      const pts = Array.from({ length: 24 }, (_, k) => at(k + 1));
      road.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M${pts.map(([x, y], k) => {
        // round the turns at the ends of each row
        if (k && k % 6 === 0) { const [px, py] = pts[k - 1]; const side = px > 50 ? 1 : -1; return `C${px + side * 9} ${py} ${x + side * 9} ${y} ${x} ${y}`; }
        return (k ? 'L' : '') + x + ' ' + y;
      }).join(' ')}" fill="none" stroke="rgba(235,243,255,.32)" stroke-width="7" stroke-linecap="round" vector-effect="non-scaling-stroke" style="stroke-width:14px"/></svg>`;
      pts.forEach(([x, y], k) => {
        const d = k + 1;
        const door = h('span', { class: 'jy-door' + (d === 24 ? ' last' : '') }, String(d));
        door.style.cssText = `left:${x}%;top:${y}%;animation-delay:${300 + d * 80}ms`;
        road.append(door);
      });
      el.append(h('h1', { class: 'jy-title' }, t('jyTitle')), road,
        h('div', { class: 'jy-sack' }, icon('moss', 'jy-big-friend'), h('img', { class: 'jy-sack-gift', src: artURL('gift'), alt: '' })));
      later(() => sfx.bell?.(), 400);
    },
    family(s, el) {
      // every face pops into a ring around Spark
      const ms = data.members.filter(x => x.m);
      const ring = h('div', { class: 'jy-ring' }, icon('spark', 'jy-ring-star'));
      ms.forEach((x, k) => {
        const a = (k / ms.length) * Math.PI * 2 - Math.PI / 2;
        const r = ms.length > 8 ? 42 : 38;
        const f = face(x.m, 72, x.me ? 'me' : '');
        f.style.cssText = `left:${50 + Math.cos(a) * r}%;top:${50 + Math.sin(a) * r}%;animation-delay:${150 + k * 110}ms`;
        f.append(h('span', { class: 'jy-name' }, nameOf(x.m)));
        ring.append(f);
      });
      el.append(ring);
    },
    presents(s, el) {
      // presents tumble onto a pile under a little tree, the number counting up
      const pile = h('div', { class: 'jy-pile' }, h('div', { class: 'jy-pile-tree' }, bigTree(true, { gifts: Math.min(s.n, 30) })));
      const n = h('div', { class: 'jy-count' }, '0');
      el.append(pile, n);
      countUp(n, s.n, 1400);
    },
    you(s, el) {
      const f = face(s.x.m, 150, 'me jy-hero');
      el.append(h('div', { class: 'jy-burst' }), f, h('div', { class: 'jy-count small' }, h('img', { src: artURL('gift'), alt: '' }), String(s.x.presents)));
      later(() => celebrate('confetti', 1200), 500);
    },
    act(s, el) {
      // the three friends fly across on the sleigh into the new scenery
      el.append(h('div', { class: 'jy-sleigh' }, h('img', { src: artURL('sleigh'), alt: '' }), icon('pip'), icon('moss'), icon('spark')),
        // and land together to look around
        h('div', { class: 'jy-landed' }, icon('pip'), icon('moss', 'big'), icon('spark')));
      sfx.sleigh?.();
    },
    win(s, el) {
      el.append(dateChip(s.day));
      const box = h('div', { class: `jy-win rv-${s.rv.kind}` + (s.wins.length > 1 ? ' many' : '') });
      for (const x of s.wins) {
        const pr = printOf(x, { cls: 'jy-print' });
        pr.append(h('span', { class: 'jy-crown emoji' }, '👑'));
        box.append(h('div', { class: 'jy-win-one' }, pr));
      }
      // what hides it, by kind
      const k = s.rv.kind;
      if (k === 'ticket') box.append(h('div', { class: 'jy-ticket' }, h('img', { src: artURL('star'), alt: '' }), h('b', {}, String(s.day.day))));
      if (k === 'gift') box.append(h('div', { class: 'jy-giftbox' }, h('img', { src: artURL('gift'), alt: '' })));
      if (k === 'frost') box.append(h('div', { class: 'jy-frost l' }), h('div', { class: 'jy-frost r' }), h('img', { class: 'jy-frost-flake', src: artURL('snowflake'), alt: '' }));
      if (k === 'face') box.append(h('div', { class: 'jy-faces' }, ...s.wins.map(x => face(x.m, 120))));
      if (k === 'zoom') box.append(h('img', { class: 'jy-zoom-star', src: artURL('star'), alt: '' }));
      box.append(h('span', { class: 'jy-tap' }, h('span', { class: 'emoji' }, '👆'), t('jyTap')), h('div', { class: 'jy-rays' }));
      el.append(box);
      opener(s, box, () => { sfx.bonus?.(); celebrate('confetti', 1300); });
    },
    more(s, el) {
      el.append(dateChip(s.day));
      // the prints pour out of Moss's sack and land scattered, a little turned
      const spots = SPOTS[Math.min(s.ps.length, 6)] || SPOTS[6];
      const box = h('div', { class: 'jy-more n' + s.ps.length });
      s.ps.forEach((x, k) => {
        const [u, v, r] = spots[k];
        const pr = printOf(x, { thumb: false, cls: 'jy-mini' });
        pr.style.cssText = `left:${u}%;top:${v}%;--r:${r}deg;animation-delay:${120 + k * 130}ms`;
        // tap one to see it big; tap again to put it back
        pr.addEventListener('click', e => { e.stopPropagation(); bigOne(box, pr); });
        box.append(pr);
      });
      el.append(box);
    },
    champ(s, el) {
      // a golden ticket turns over: the best reindeer of all
      const card = h('div', { class: 'jy-champ' },
        h('div', { class: 'jy-champ-front' }, h('img', { src: artURL('reindeer'), alt: '' }), h('b', {}, '?')),
        h('div', { class: 'jy-champ-back' }, ...s.champs.map(x => face(x.m, s.champs.length > 1 ? 84 : 130)),
          h('span', { class: 'jy-crown emoji' }, '👑'),
          h('div', { class: 'jy-count small' }, h('img', { src: artURL('gift'), alt: '' }), String(s.champs[0].presents))));
      el.append(h('div', { class: 'jy-rays' }), card, h('span', { class: 'jy-tap' }, h('span', { class: 'emoji' }, '👆'), t('jyTap')));
      opener(s, el, () => { sfx.win?.(); celebrate('fireworks', 2200); });
    },
    podium(s, el) {
      // 2nd, 1st, 3rd: the steps rise, then the faces hop on
      const order = [s.podium[1], s.podium[0], s.podium[2]];
      const row = h('div', { class: 'jy-podium' });
      order.forEach((x, k) => {
        if (!x) { row.append(h('div', { class: 'jy-step empty' })); return; }
        const place = x === s.podium[0] ? 1 : x === s.podium[1] ? 2 : 3;
        row.append(h('div', { class: `jy-step p${place}`, style: { animationDelay: (place === 1 ? 900 : place === 2 ? 500 : 200) + 'ms' } },
          face(x.m, place === 1 ? 92 : 70), h('span', { class: 'jy-name' }, nameOf(x.m)),
          h('div', { class: 'jy-block' }, h('b', {}, String(place)), h('small', {}, String(x.points)))));
      });
      el.append(row);
      later(() => sfx.drum?.(), 200);
    },
    loved(s, el) {
      el.append(h('div', { class: 'jy-rays' }));
      const pr = printOf(s.x, { cls: 'jy-print jy-loved-print' });
      el.append(pr);
      // hearts float up past it
      for (let k = 0; k < 7; k++) {
        const ht = h('img', { class: 'jy-heart', src: artURL('heart'), alt: '' });
        ht.style.cssText = `left:${10 + k * 13}%;animation-delay:${400 + k * 260}ms`;
        el.append(ht);
      }
    },
    galaxy(s, el) {
      // every photo of December as a star on a slowly turning spiral: the camera flies in from far away
      const all = shuffle([...s.all]).slice(0, 36);
      const g = h('div', { class: 'jy-galaxy' });
      const spin = h('div', { class: 'jy-spin' });
      all.forEach((x, k) => {
        const a = k * 2.4;                       // golden angle: no lines, no gaps
        const r = 11 + Math.sqrt(k / all.length) * 39;
        const pr = printOf(x, { thumb: true, cls: 'jy-star', cap: null });
        pr.style.cssText = `left:${50 + Math.cos(a) * r}%;top:${50 + Math.sin(a) * r}%;--d:${k * 40}ms`;
        spin.append(pr);
      });
      g.append(spin, icon('spark', 'jy-core'));
      el.append(g);
    },
    end(s, el) {
      // the big tree, everyone's face on it as baubles, Spark at the very top
      const ms = data.members.filter(x => x.m);
      const tree = h('div', { class: 'jy-tree' }, bigTree(true, { bare: true }), icon('spark', 'jy-top'));
      // rows of baubles that widen down the tree: 1, 2, 3, ... faces
      const rowOf = k => Math.floor((Math.sqrt(8 * k + 1) - 1) / 2);
      const rows = ms.length ? rowOf(ms.length - 1) + 1 : 1;
      const size = Math.min(15, 64 / Math.max(2, rows + 1));
      ms.forEach((x, k) => {
        const row = rowOf(k), first = row * (row + 1) / 2, n = Math.min(row + 1, ms.length - first);
        const u = 50 + ((k - first) - (n - 1) / 2) * size * 1.15;
        const v = 24 + (rows > 1 ? row * (50 / (rows - 1)) : 20);
        const f = face(x.m, 46, 'bauble');
        f.style.cssText = `left:${u}%;top:${v}%;width:${size}%;animation-delay:${300 + k * 90}ms`;
        tree.append(f);
      });
      // Moss rummages in the sack: one real cookie at the very bottom
      const cookie = h('button', { class: 'jy-cookie', 'aria-label': t('jyCookie'), onclick: e => { e.stopPropagation(); s.cookie = true; cookie.classList.add('found'); sfx.munch?.(); say(s); } },
        icon('moss'), h('img', { src: artURL('cookie'), alt: '' }));
      const end = h('div', { class: 'jy-end' },
        h('button', { class: 'big-btn blue', onclick: e => { e.stopPropagation(); sfx.tap(); slides.forEach(x => { x.open = false; x.cookie = false; }); go(0, -1); } }, h('span', { class: 'emoji' }, '🔁'), h('span', { class: 'btn-word' }, t('showReplay'))),
        data.onMemories ? h('button', { class: 'big-btn', onclick: e => { e.stopPropagation(); close(); data.onMemories(); } }, h('span', { class: 'emoji' }, '🎞️'), h('span', { class: 'btn-word' }, t('memoriesPlay'))) : null,
        data.onCollage ? h('button', { class: 'big-btn', onclick: e => { e.stopPropagation(); close(); data.onCollage(); } }, h('span', { class: 'emoji' }, '🖼️'), h('span', { class: 'btn-word' }, t('collageMake'))) : null);
      el.append(tree, cookie, end);
      later(() => { sfx.win?.(); celebrate('fireworks', 4000); }, 900);
    },
  };

  function countUp(el, n, ms) {
    const t0 = performance.now();
    const tick = now => {
      if (!el.isConnected) return;
      const f = Math.min(1, (now - t0 - 300) / ms);
      el.textContent = String(Math.round(Math.max(0, f) * n));
      if (f < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  // one print big in the middle (and back)
  function bigOne(box, pr) {
    const was = box.querySelector('.jy-mini.big');
    if (was) { was.classList.remove('big'); was.style.removeProperty('--tx'); was.style.removeProperty('--ty'); if (was === pr) return; }
    const b = box.getBoundingClientRect(), r = pr.getBoundingClientRect();
    pr.style.setProperty('--tx', (b.left + b.width / 2 - (r.left + r.width / 2)) + 'px');
    pr.style.setProperty('--ty', (b.top + b.height / 2 - (r.top + r.height / 2)) + 'px');
    pr.style.setProperty('--k', String(Math.min(2.4, (b.height * .8) / r.height)));
    pr.classList.add('big');
    sfx.pop?.();
  }

  function close() {
    clearTimers();
    removeEventListener('keydown', keys);
    document.documentElement.classList.remove('jy-on');
    overlay.remove();
    // back to the trail's own music
    if (level() >= 2) startMusic();
    data.onClose?.();
  }

  go(0);
}

// where the prints land on a "more" slide: [left %, top %, turn]
const SPOTS = {
  1: [[50, 50, -3]],
  2: [[30, 48, -6], [70, 52, 5]],
  3: [[25, 38, -7], [72, 36, 6], [48, 70, -2]],
  4: [[28, 30, -6], [72, 30, 5], [30, 72, 4], [70, 72, -5]],
  5: [[24, 28, -7], [74, 27, 6], [50, 50, -2], [26, 74, 5], [74, 74, -4]],
  6: [[22, 28, -7], [50, 24, 3], [78, 30, 7], [22, 72, 5], [50, 76, -4], [78, 70, -6]],
};

/** The scenery of an act: a few still layers and one or two slow loops. */
function scenery(kind) {
  const el = h('div', { class: 'jy-scene jy-scene-' + kind });
  if (kind === 'forest') {
    el.append(h('img', { class: 'jy-moon', src: artURL('moon'), alt: '' }), h('div', { class: 'jy-pines' }), h('div', { class: 'jy-snowfall' }));
  } else if (kind === 'aurora') {
    el.append(h('div', { class: 'jy-stars' }), h('div', { class: 'jy-aurora a1' }), h('div', { class: 'jy-aurora a2' }), h('div', { class: 'jy-hills' }));
  } else if (kind === 'fire') {
    const garland = h('div', { class: 'jy-garland' });
    for (let k = 0; k < 9; k++) garland.append(h('img', { src: artURL('bulb'), alt: '', style: { '--r': (k % 2 ? 14 : -12) + 'deg' } }));
    // a frosty window with snow falling outside, the fire's glow on the wall
    const win = h('div', { class: 'jy-window' }, h('div', { class: 'jy-snowfall' }));
    el.append(h('div', { class: 'jy-glow' }), win, garland, h('img', { class: 'jy-sock', src: artURL('sock'), alt: '' }), h('img', { class: 'jy-sock two', src: artURL('sock'), alt: '' }), h('img', { class: 'jy-mug', src: artURL('candle'), alt: '' }));
  } else {
    // the village under the moon, where the trail began
    const town = h('div', { class: 'jy-town' }, village());
    el.append(h('div', { class: 'jy-stars dense' }), town, h('div', { class: 'jy-snowfall slow' }));
  }
  return el;
}
