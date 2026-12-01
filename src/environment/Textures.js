import * as THREE from 'three';
import { mulberry32 } from '../game/utils.js';

// All textures are generated procedurally on canvas (no external assets required). See docs/ASSET_STATUS.md.
const canvases = new Map();
const texCache = new Map();

export function canvasFor(key, w, h, draw) {
  if (canvases.has(key)) return canvases.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h, mulberry32(hash(key)));
  canvases.set(key, c); return c;
}
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

export function toTexture(canvas, rx = 1, ry = 1, { srgb = true, repeat = true } = {}) {
  const key = (canvas.__id ||= Math.random().toString(36).slice(2)) + `|${rx}|${ry}|${srgb}`;
  if (texCache.has(key)) return texCache.get(key);
  const t = new THREE.CanvasTexture(canvas);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry); t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, t); return t;
}

export function speckle(ctx, w, h, n, rnd, lo, hi, a = 0.1, size = 1) {
  for (let i = 0; i < n; i++) {
    const v = lo + rnd() * (hi - lo);
    ctx.fillStyle = `rgba(${v},${v},${v},${a})`;
    ctx.fillRect(rnd() * w, rnd() * h, size * (0.5 + rnd()), size * (0.5 + rnd()));
  }
}
export function rgb(r, g, b) { return `rgb(${r | 0},${g | 0},${b | 0})`; }

export const Tex = {
  floorCanvas() {
    return canvasFor('floor', 512, 512, (x, w, h, r) => {
      const n = 8, s = w / n;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const dark = (i + j) % 2; const v = (dark ? 112 : 196) + (r() - 0.5) * 12;
        x.fillStyle = rgb(v, v + 3, v - (dark ? 4 : 12)); x.fillRect(i * s, j * s, s, s);
      }
      speckle(x, w, h, 5000, r, 20, 240, 0.12, 1.5);
      x.strokeStyle = 'rgba(30,30,26,.75)'; x.lineWidth = 2;
      for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s, h); x.stroke(); x.beginPath(); x.moveTo(0, i * s); x.lineTo(w, i * s); x.stroke(); }
      for (let i = 0; i < 18; i++) { x.strokeStyle = `rgba(30,28,24,${0.04 + r() * 0.07})`; x.lineWidth = 2 + r() * 6; x.beginPath(); const a = r() * w, b = r() * h; x.moveTo(a, b); x.lineTo(a + (r() - 0.5) * 220, b + (r() - 0.5) * 220); x.stroke(); }
    });
  },
  wall(color = '#b8b4a4', key = 'wall') {
    return canvasFor(key + color, 256, 256, (x, w, h, r) => {
      x.fillStyle = color; x.fillRect(0, 0, w, h);
      speckle(x, w, h, 3500, r, 0, 255, 0.05, 1.5);
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.8, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,16,10,.35)');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 10; i++) { x.fillStyle = `rgba(60,50,30,${0.02 + r() * 0.03})`; x.fillRect(r() * w, 0, 2 + r() * 8, h); }
    });
  },
  ceiling() {
    return canvasFor('ceiling', 256, 256, (x, w, h, r) => {
      x.fillStyle = '#c9c8c0'; x.fillRect(0, 0, w, h); speckle(x, w, h, 3000, r, 120, 220, 0.2, 1.5);
      x.strokeStyle = '#7a7a74'; x.lineWidth = 4; x.strokeRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) { x.fillStyle = `rgba(110,90,50,${0.05 + r() * 0.06})`; x.beginPath(); x.ellipse(r() * w, r() * h, 12 + r() * 30, 8 + r() * 20, 0, 0, 7); x.fill(); }
    });
  },
  asphalt() {
    return canvasFor('asphalt', 512, 512, (x, w, h, r) => {
      x.fillStyle = '#25272a'; x.fillRect(0, 0, w, h);
      speckle(x, w, h, 14000, r, 20, 130, 0.4, 1.4);
      for (let i = 0; i < 6; i++) { x.strokeStyle = 'rgba(8,8,9,.7)'; x.lineWidth = 1 + r() * 2; x.beginPath(); let a = r() * w, b = r() * h; x.moveTo(a, b); for (let k = 0; k < 8; k++) { a += (r() - 0.5) * 70; b += (r() - 0.3) * 70; x.lineTo(a, b); } x.stroke(); }
      for (let i = 0; i < 5; i++) { x.fillStyle = `rgba(5,5,6,${0.1 + r() * 0.12})`; x.beginPath(); x.ellipse(r() * w, r() * h, 20 + r() * 60, 10 + r() * 30, r() * 3, 0, 7); x.fill(); }
    });
  },
  concrete() {
    return canvasFor('concrete', 512, 512, (x, w, h, r) => {
      x.fillStyle = '#6f716f'; x.fillRect(0, 0, w, h); speckle(x, w, h, 9000, r, 60, 160, 0.25, 1.6);
      x.strokeStyle = 'rgba(30,30,30,.6)'; x.lineWidth = 3; x.strokeRect(0, 0, w, h);
      for (let i = 0; i < 6; i++) { x.fillStyle = `rgba(20,18,14,${0.05 + r() * 0.08})`; x.beginPath(); x.ellipse(r() * w, r() * h, 20 + r() * 70, 10 + r() * 40, r() * 3, 0, 7); x.fill(); }
    });
  },
  grass() {
    return canvasFor('grass', 256, 256, (x, w, h, r) => {
      x.fillStyle = '#1b2519'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 4000; i++) { x.strokeStyle = `rgba(${30 + r() * 30},${46 + r() * 40},${24 + r() * 20},.5)`; x.beginPath(); const a = r() * w, b = r() * h; x.moveTo(a, b); x.lineTo(a + (r() - 0.5) * 4, b - 3 - r() * 6); x.stroke(); }
    });
  },
  laminate() {
    return canvasFor('laminate', 256, 256, (x, w, h, r) => { x.fillStyle = '#b9b19b'; x.fillRect(0, 0, w, h); speckle(x, w, h, 2400, r, 40, 230, 0.25, 2); });
  },
  metal(c = '#8a8d90') {
    return canvasFor('metal' + c, 256, 256, (x, w, h, r) => { x.fillStyle = c; x.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(${r() < 0.5 ? 255 : 0},${r() < 0.5 ? 255 : 0},${r() < 0.5 ? 255 : 0},.04)`; x.fillRect(0, r() * h, w, 1 + r() * 2); } });
  },
  wood() {
    return canvasFor('wood', 256, 256, (x, w, h, r) => { x.fillStyle = '#4a3523'; x.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(${r() < 0.5 ? 20 : 120},${r() < 0.5 ? 14 : 80},10,.1)`; x.fillRect(0, r() * h, w, 1 + r() * 3); } });
  },
  denim() {
    return canvasFor('denim', 128, 128, (x, w, h, r) => { x.fillStyle = '#2d3036'; x.fillRect(0, 0, w, h); for (let i = -h; i < w; i += 3) { x.strokeStyle = `rgba(255,255,255,${0.03 + r() * 0.04})`; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h, h); x.stroke(); } speckle(x, w, h, 600, r, 0, 255, 0.07, 1); });
  },
  weave(base = '#303030', key = 'weave') {
    return canvasFor(key + base, 128, 128, (x, w, h, r) => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 2) { x.fillStyle = `rgba(255,255,255,${0.02 + r() * 0.03})`; x.fillRect(i, 0, 1, h); x.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.04})`; x.fillRect(0, i, w, 1); } });
  },
  knit(base = '#2a2b2a') {
    return canvasFor('knit' + base, 128, 128, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let j = 0; j < h; j += 4) for (let i = 0; i < w; i += 4) { x.fillStyle = (i / 4 + j / 4) % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.14)'; x.fillRect(i, j, 3, 3); } });
  },
  plaid(base = '#6f6252') {
    return canvasFor('plaid' + base, 128, 128, (x, w, h) => {
      x.fillStyle = base; x.fillRect(0, 0, w, h);
      for (let i = 0; i < w; i += 16) { x.fillStyle = 'rgba(40,30,20,.35)'; x.fillRect(i, 0, 6, h); x.fillRect(0, i, w, 6); x.fillStyle = 'rgba(200,190,160,.28)'; x.fillRect(i + 8, 0, 2, h); x.fillRect(0, i + 8, w, 2); }
    });
  },
  suede() {
    return canvasFor('suede', 128, 128, (x, w, h, r) => { x.fillStyle = '#4b3625'; x.fillRect(0, 0, w, h); speckle(x, w, h, 1800, r, 0, 255, 0.06, 1.3); for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(255,255,255,.04)'; x.beginPath(); x.ellipse(r() * w, r() * h, 20, 8, r() * 3, 0, 7); x.fill(); } });
  },
  /** Generic fictional product label (no real brands). */
  label(seed, w = 128, h = 128) {
    return canvasFor('label' + seed, w, h, (x, W, H, r) => {
      const hue = Math.floor(r() * 360); x.fillStyle = `hsl(${hue},62%,${40 + r() * 14}%)`; x.fillRect(0, 0, W, H);
      x.fillStyle = `hsl(${(hue + 40) % 360},70%,${55 + r() * 15}%)`; x.fillRect(0, H * 0.3, W, H * 0.22);
      x.fillStyle = 'rgba(255,255,255,.85)'; x.font = `bold ${H * 0.18}px sans-serif`; x.textAlign = 'center';
      const words = ['CRUNCH', 'SALTY', 'BBQ', 'FARM', 'SODA', 'MINT', 'JERKY', 'ORIGINAL', 'SNAX', 'DALE\'S'];
      x.fillText(words[Math.floor(r() * words.length)], W / 2, H * 0.47);
      x.beginPath(); x.arc(W / 2, H * 0.75, H * 0.14, 0, 7); x.fillStyle = `hsl(${(hue + 180) % 360},60%,60%)`; x.fill();
      speckle(x, W, H, 400, r, 0, 255, 0.06, 1);
    });
  },
  sign(text, { w = 512, h = 128, bg = '#7c1d1d', fg = '#f0e8d0', font = 'bold 72px sans-serif', sub = null, key = null } = {}) {
    return canvasFor(key || `sign|${text}|${bg}|${sub}`, w, h, (x, W, H, r) => {
      x.fillStyle = bg; x.fillRect(0, 0, W, H);
      x.strokeStyle = fg; x.lineWidth = 4; x.strokeRect(6, 6, W - 12, H - 12);
      x.fillStyle = fg; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(text, W / 2, sub ? H * 0.42 : H / 2);
      if (sub) { x.font = `bold ${H * 0.18}px sans-serif`; x.fillText(sub, W / 2, H * 0.8); }
      speckle(x, W, H, 600, r, 0, 255, 0.07, 1.5);
    });
  },
  poster(kind, seed = 0) {
    return canvasFor('poster' + kind + seed, 256, 360, (x, W, H, r) => {
      const hue = (seed * 67) % 360; x.fillStyle = `hsl(${hue},45%,28%)`; x.fillRect(0, 0, W, H);
      x.fillStyle = `hsl(${(hue + 30) % 360},65%,55%)`; x.fillRect(0, 0, W, H * 0.22);
      x.fillStyle = '#fff'; x.font = 'bold 34px sans-serif'; x.textAlign = 'center'; x.fillText(kind, W / 2, H * 0.14);
      x.fillStyle = `hsl(${(hue + 160) % 360},55%,60%)`; x.beginPath(); x.arc(W / 2, H * 0.5, 62, 0, 7); x.fill();
      x.fillStyle = 'rgba(255,255,255,.8)'; x.font = '18px sans-serif'; x.fillText('LIMITED TIME', W / 2, H * 0.84); x.fillText('WHILE SUPPLIES LAST', W / 2, H * 0.9);
      speckle(x, W, H, 900, r, 0, 255, 0.08, 1.5);
    });
  },
  grime() {
    return canvasFor('grime', 128, 128, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  },
  gradientDown() {
    return canvasFor('graddown', 4, 64, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.7)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  },
  strand(color = '#3a2417', key = 'strand') {
    return canvasFor(key + color, 128, 128, (x, w, h, r) => {
      x.fillStyle = color; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 420; i++) { const l = r() < 0.5; x.fillStyle = l ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.18)'; x.fillRect(r() * w, 0, 1, h); }
    });
  }
};
