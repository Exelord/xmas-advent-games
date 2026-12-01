// Backdrop pieces that give each game its own cosy, nostalgic setting.
// All drawn with CSS, appended behind the game sprites.
import { h, rand } from './fx.js';
import { artURL } from './art.js';

function layer(stage, style, ...children) {
  const el = h('div', { style: { position: 'absolute', pointerEvents: 'none', zIndex: 0, ...style } }, ...children);
  stage.append(el);
  return el;
}

export function sky(stage, top = '#0b1a3d', bottom = '#24407a') {
  stage.style.background = `linear-gradient(180deg, ${top}, ${bottom})`;
}

/**
 * A starry sky: every star is painted once into one still canvas that covers
 * only the sky, and just a handful of small stars twinkle on top. Animating
 * big full-screen layers is what makes phones hot, so nothing big moves here.
 */
export function stars(stage, n = 40, maxY = 60) {
  const pts = Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), s: rand(1, 3), a: rand(0.4, 1) }));
  const cv = h('canvas', { style: { position: 'absolute', left: 0, top: 0, width: '100%', height: maxY + '%', pointerEvents: 'none', zIndex: 0 } });
  stage.append(cv);
  for (let i = 0; i < Math.min(8, Math.ceil(n / 8)); i++) {
    const s = rand(3, 5);
    layer(stage, {
      left: rand(0, 100) + '%', top: rand(0, maxY) + '%', width: s * 3 + 'px', height: s * 3 + 'px', margin: -s * 1.5 + 'px',
      background: 'radial-gradient(circle, #fff 0 18%, rgba(255,255,255,.35) 30%, transparent 65%)',
      animation: `twinkle ${rand(2, 4.5)}s ease-in-out ${-rand(0, 4)}s infinite`,
    });
  }
  const draw = () => {
    const W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width === Math.round(W * dpr) && cv.height === Math.round(H * dpr)) return;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const p of pts) {
      const x = p.x * W, y = p.y * H, r = p.s / 2;
      const glow = g.createRadialGradient(x, y, 0, x, y, r * 4);
      glow.addColorStop(0, `rgba(255,255,255,${p.a * 0.5})`); glow.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = glow; g.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
      g.fillStyle = `rgba(255,255,255,${p.a})`; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
  };
  requestAnimationFrame(draw);
  if (window.ResizeObserver) new ResizeObserver(draw).observe(cv);
  return cv;
}

/** the moon: the same sleepy moon as on the trail (art.js), with a soft glow */
export function moon(stage, left = '78%', top = '10%', size = 70) {
  layer(stage, {
    left, top, width: size + 'px', height: size + 'px', borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(255, 240, 190, .32), rgba(255, 240, 190, 0) 70%)',
    boxShadow: '0 0 120px 40px rgba(255, 240, 190, .1)',
  }, h('img', { src: artURL('moon'), alt: '', draggable: 'false', style: { width: '100%', height: '100%', display: 'block' } }));
}

export function aurora(stage) {
  layer(stage, {
    left: '-10%', right: '-10%', top: '2%', height: '35%',
    background: 'radial-gradient(ellipse 40% 60% at 30% 50%, rgba(80, 255, 170, .22), transparent 70%), radial-gradient(ellipse 35% 50% at 70% 40%, rgba(150, 120, 255, .2), transparent 70%)',
    animation: 'aurora 12s ease-in-out infinite alternate',
  });
}

/** Distant village with warm lit windows along the bottom. */
export function village(stage, bottom = '18%') {
  const row = layer(stage, { left: 0, right: 0, bottom, height: '16%', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-around', opacity: 0.9 });
  for (let i = 0; i < 7; i++) {
    const w = rand(40, 70), hh = rand(36, 70);
    const house = h('div', { style: { position: 'relative', width: w + 'px', height: hh + 'px', background: '#1b2340', borderRadius: '3px' } });
    house.append(h('div', { style: { position: 'absolute', left: '-8%', right: '-8%', top: -w * 0.42 + 'px', height: w * 0.45 + 'px', background: '#e8f0ff', clipPath: 'polygon(50% 0, 100% 100%, 0 100%)' } }));
    for (let k = 0; k < 2; k++) {
      house.append(h('div', { style: { position: 'absolute', left: 18 + k * 40 + '%', top: '35%', width: '22%', height: '24%', background: '#ffc66b', boxShadow: '0 0 12px 3px rgba(255, 180, 80, .7)', borderRadius: '2px', animation: `flicker ${rand(2, 5)}s ease-in-out infinite` } }));
    }
    row.append(house);
  }
}

/** Snowy ground hill. */
export function snowGround(stage, height = '20%') {
  layer(stage, { left: '-5%', right: '-5%', bottom: 0, height, background: 'linear-gradient(180deg, #f4f8ff, #cddcf0)', borderRadius: '50% 50% 0 0 / 35% 35% 0 0', boxShadow: '0 -10px 40px rgba(200, 220, 255, .25)' });
}

/** Soft out-of-focus fairy lights. */
export function bokeh(stage, n = 18, colors = ['#ffb347', '#ff6b81', '#7bed9f', '#70a1ff', '#ffd86b']) {
  for (let i = 0; i < n; i++) {
    const s = rand(20, 70);
    const c = colors[i % colors.length];
    layer(stage, {
      left: rand(-5, 95) + '%', top: rand(-5, 95) + '%', width: s + 'px', height: s + 'px', borderRadius: '50%',
      background: `radial-gradient(circle, ${c}, transparent 70%)`, opacity: rand(0.15, 0.4),
      animation: `twinkle ${rand(3, 7)}s ease-in-out ${-rand(0, 6)}s infinite`,
    });
  }
}

/** A garland of glowing bulbs across the top. */
export function garland(stage) {
  const g = layer(stage, { left: 0, right: 0, top: 0, height: '60px' });
  g.append(h('div', { style: { position: 'absolute', left: 0, right: 0, top: '-30px', height: '60px', borderBottom: '3px solid #1d5c3a', borderRadius: '0 0 50% 50%' } }));
  const colors = ['#ff4d5e', '#ffc94a', '#2fd27a', '#5ab0ff'];
  for (let i = 0; i < 14; i++) {
    const x = (i + 0.5) / 14;
    const y = 24 + Math.sin(x * Math.PI) * 6;
    const c = colors[i % 4];
    g.append(h('div', { style: { position: 'absolute', left: x * 100 + '%', top: y + 'px', width: '12px', height: '16px', borderRadius: '50%', background: c, boxShadow: `0 0 12px 3px ${c}`, animation: `flicker ${rand(1.5, 3)}s ease-in-out ${-rand(0, 3)}s infinite` } }));
  }
}

/** Warm fireplace glow from the bottom of the room. */
export function hearthGlow(stage) {
  layer(stage, { left: 0, right: 0, bottom: 0, height: '45%', background: 'radial-gradient(ellipse 70% 80% at 50% 110%, rgba(255, 140, 50, .45), transparent 70%)', animation: 'flicker 3s ease-in-out infinite' });
}

/** Snowy window frame in a corner of a cosy room. */
export function frostWindow(stage, left = '6%', top = '10%') {
  const w = layer(stage, { left, top, width: '120px', height: '150px', borderRadius: '60px 60px 8px 8px', border: '8px solid #5a3a22', background: 'linear-gradient(180deg, #0d1c40, #2a4a85)', overflow: 'hidden', boxShadow: 'inset 0 0 20px rgba(255,255,255,.2)' });
  w.append(h('div', { style: { position: 'absolute', left: '50%', top: 0, bottom: 0, width: '6px', marginLeft: '-3px', background: '#5a3a22' } }));
  w.append(h('div', { style: { position: 'absolute', top: '50%', left: 0, right: 0, height: '6px', background: '#5a3a22' } }));
  for (let i = 0; i < 12; i++) w.append(h('div', { style: { position: 'absolute', left: rand(0, 100) + '%', top: rand(0, 100) + '%', width: '4px', height: '4px', borderRadius: '50%', background: '#fff', animation: `snowfall ${rand(3, 6)}s linear ${-rand(0, 6)}s infinite` } }));
  w.append(h('div', { style: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '18%', background: '#eef4ff', borderRadius: '50% 50% 0 0' } }));
}

/** Warm wood planks (workshop, kitchen). */
export function wood(stage, tone = '#5a3420') {
  stage.style.background = `repeating-linear-gradient(90deg, ${tone} 0 70px, color-mix(in srgb, ${tone} 85%, #000) 70px 72px), ${tone}`;
}

/** Spotlights for the band stage. */
export function spotlights(stage) {
  for (const [l, c, d] of [['15%', 'rgba(255, 220, 150, .22)', '0s'], ['55%', 'rgba(150, 200, 255, .18)', '-2s'], ['85%', 'rgba(255, 150, 200, .18)', '-4s']]) {
    layer(stage, { left: l, top: '-10%', width: '40%', height: '120%', marginLeft: '-20%', background: `linear-gradient(180deg, ${c}, transparent 80%)`, clipPath: 'polygon(45% 0, 55% 0, 100% 100%, 0 100%)', transformOrigin: '50% 0', animation: `sway 6s ease-in-out ${d} infinite alternate` });
  }
}

/** A soft dark wash so busy backgrounds don't fight with the game pieces. */
export function layerShade(stage, alpha = 0.35) {
  layer(stage, { inset: 0, background: `radial-gradient(ellipse at 50% 45%, rgba(0,0,0,${alpha * 0.4}), rgba(0,0,0,${alpha}))` });
}
