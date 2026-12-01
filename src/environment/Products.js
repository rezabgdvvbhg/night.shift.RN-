import * as THREE from 'three';
import { canvasFor, toTexture } from './Textures.js';
import { mulberry32 } from '../game/utils.js';

/**
 * Convenience-store products: believable dimensions (metres), proper silhouettes (lathe cans/bottles, pillow-shaped bags),
 * generated packaging with invented brand names, many variants per type. Geometry origins sit at the BOTTOM-CENTRE of each
 * product so `y` is simply the shelf surface (nothing floats or sinks). Everything is instanced per variant.
 */
const rr = (x, a, b, w, h, r) => { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); };
const star = (x, cx, cy, R, n = 10, k = 0.55) => { x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2, r = i % 2 ? R * k : R; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.closePath(); };
const wear = (x, W, H, r) => { for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,255,255,${r() * 0.06})`; x.fillRect(r() * W, r() * H, 1 + r() * 8, 1); } const g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(0,0,0,.18)'); g.addColorStop(0.5, 'rgba(255,255,255,.05)'); g.addColorStop(1, 'rgba(0,0,0,.2)'); x.fillStyle = g; x.fillRect(0, 0, W, H); };

const DEF = {
  // type: { variants:[{name,bg,fg,acc,ico}], size:[w,h,d] }
  chips: [['CRUNCHIES', '#c8372d', '#fff1c9', '#f2c230', 0], ['SALT & VINEGAR', '#2f6fb0', '#f5f0dc', '#e6e6e6', 1], ['SPICY RINGS', '#7a1d1d', '#ffd9a0', '#ff8a1e', 2], ['CORN CRISPS', '#d99a22', '#3a2208', '#8c3b10', 1], ['NACHO', '#b2342a', '#ffe9b0', '#f4b429', 2], ['PLAIN', '#e6d9a8', '#7a1f1c', '#3b6a35', 0]],
  cookies: [['OATIES', '#8a5a2b', '#fff3d0', '#e9c46a', 0], ['CHOC CHUNK', '#3b2a22', '#f3dcb6', '#c9873b', 2], ['SANDWICH CREME', '#1f4d8a', '#ffffff', '#e8e8e8', 1], ['WAFERS', '#b8398a', '#fff3f8', '#f4d35e', 0]],
  candy: [['NUTTY BAR', '#6b3b1e', '#ffe9b8', '#e2a43a', 0], ['CARAMEL', '#c98a1c', '#4a2308', '#fff0c8', 1], ['SOUR WORMS', '#2c9a3f', '#ffffff', '#f2e63a', 2], ['FRUIT DROPS', '#d1426f', '#ffffff', '#ffe36b', 2], ['DARK CHOC', '#2a1c1c', '#e8c27a', '#9b2d2d', 1]],
  cereal: [['DALE\'S O\'S', '#d6402c', '#fff0c8', '#f4c542', 2], ['HONEY FLAKES', '#e0a420', '#4a2a06', '#ffffff', 0], ['BRAN', '#6c8a3a', '#fffbe8', '#3b2a12', 1]],
  can: [['COLA', '#a31d22', '#ffffff', '#111111', 0], ['LEMON-LIME', '#46a83a', '#ffffff', '#e8f55a', 1], ['ORANGE POP', '#e07a1c', '#ffffff', '#ffd84a', 2], ['ROOT BEER', '#4a2a16', '#f4e2c2', '#c9873b', 0], ['ENERGY', '#101820', '#9cff3a', '#ff3a6a', 1], ['GRAPE', '#6a3a9a', '#ffffff', '#c9a3ff', 2]],
  bottle: [['SPRING WATER', '#cfe8f4', '#1d4f7a', '#3b86c6', 0], ['ICED TEA', '#b36a1c', '#fff6e0', '#3b2a12', 1], ['SPORT', '#2a8ad6', '#ffffff', '#f2ff3a', 2], ['JUICE', '#e35a1c', '#ffffff', '#ffd23a', 0], ['LEMONADE', '#e8d22a', '#5a4a05', '#ffffff', 1], ['COLA 20OZ', '#a31d22', '#ffffff', '#111111', 0]],
  gum: [['MINT FRESH', '#2f9ab8', '#ffffff', '#ffffff', 0], ['SPEARMINT', '#3aa05a', '#ffffff', '#f2f7e0', 0], ['FRUIT BURST', '#d84a8a', '#ffffff', '#ffe36b', 2], ['CINNAMON', '#b3262a', '#fff0d0', '#f2a43a', 1]],
  cig: [['WESTON', '#d8c9a0', '#6b1d1d', '#a02424', 1], ['RED RIDGE', '#b01e24', '#ffffff', '#1a1a1a', 0], ['MENTHOL', '#2e8a5a', '#ffffff', '#d8f2e4', 0], ['BLUE CREEK', '#2d5aa0', '#ffffff', '#c8d8f0', 0], ['GOLD LEAF', '#c79a2a', '#2b1c05', '#fff0b0', 1]],
  jerky: [['BEEF JERKY', '#5a1f14', '#f5d9a0', '#c8372d', 2], ['TERIYAKI', '#222222', '#f2c230', '#b02a2a', 1]],
  cup: [['COFFEE CUPS', '#f4efe4', '#5a3a1e', '#8a5a2b', 0]]
};
const SIZE = { chips: [0.20, 0.28, 0.06], cookies: [0.15, 0.2, 0.05], candy: [0.045, 0.14, 0.025], cereal: [0.2, 0.3, 0.07], can: [0.066, 0.122, 0.066], bottle: [0.066, 0.215, 0.066], gum: [0.075, 0.1, 0.016], cig: [0.056, 0.086, 0.022], jerky: [0.12, 0.2, 0.025], cup: [0.09, 0.1, 0.09] };

function packTexture(type, i) {
  const [name, bg, fg, acc, ico] = DEF[type][i];
  const portrait = type !== 'can' && type !== 'bottle';
  const W = type === 'can' || type === 'bottle' ? 192 : 128, H = type === 'can' ? 128 : type === 'bottle' ? 256 : 192;
  return canvasFor(`prod_${type}_${i}`, W, H, (x, w, h, r) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    if (type === 'bottle') { // liquid colour body, wrap label band, cap
      x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(0, h * 0.05, w, h * 0.04);
      x.fillStyle = fg; x.fillRect(0, h * 0.34, w, h * 0.34); x.fillStyle = acc; x.fillRect(0, h * 0.34, w, h * 0.04); x.fillRect(0, h * 0.64, w, h * 0.04);
      x.fillStyle = bg === '#cfe8f4' ? '#ffffff' : bg; x.font = 'bold 15px sans-serif'; x.textAlign = 'center'; x.fillText(name, w / 2, h * 0.53);
      x.fillStyle = acc; x.fillRect(0, h * 0.93, w, h * 0.07);       // cap
      wear(x, w, h, r); return;
    }
    if (type === 'can') { x.fillStyle = '#c9ccd0'; x.fillRect(0, 0, w, h * 0.07); x.fillRect(0, h * 0.93, w, h * 0.07); const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(0,0,0,.35)'); g.addColorStop(0.3, 'rgba(255,255,255,.35)'); g.addColorStop(0.7, 'rgba(0,0,0,.1)'); g.addColorStop(1, 'rgba(0,0,0,.4)'); x.fillStyle = acc; x.fillRect(0, h * 0.4, w, h * 0.06); x.fillStyle = fg; x.font = 'bold 17px sans-serif'; x.textAlign = 'center'; x.fillText(name, w / 2, h * 0.3); x.fillText(name, w / 2 + w * 0.5 > w ? w / 2 : w / 2, h * 0.3); x.fillStyle = g; x.fillRect(0, 0, w, h); return; }
    // flat packaging: gradient + header band + big icon + name
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, bg); g.addColorStop(1, 'rgba(0,0,0,.35)'); x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = acc; x.fillRect(0, 0, w, h * 0.09); x.fillRect(0, h * 0.93, w, h * 0.07);
    x.fillStyle = 'rgba(255,255,255,.14)'; x.beginPath(); x.arc(w * 0.5, h * 0.52, w * 0.36, 0, 7); x.fill();
    x.fillStyle = acc; if (ico === 0) { x.beginPath(); x.arc(w * 0.5, h * 0.52, w * 0.22, 0, 7); x.fill(); } else if (ico === 1) { rr(x, w * 0.28, h * 0.36, w * 0.44, h * 0.32, 8); x.fill(); } else { star(x, w * 0.5, h * 0.52, w * 0.28); x.fill(); }
    x.fillStyle = fg; x.textAlign = 'center'; x.font = `bold ${Math.min(22, Math.floor(w * 0.9 / Math.max(5, name.length) * 1.6))}px sans-serif`; x.fillText(name, w / 2, h * 0.2);
    if (type === 'cig') { x.fillStyle = '#111'; x.fillRect(0, h * 0.78, w, h * 0.16); x.fillStyle = '#fff'; x.font = 'bold 9px sans-serif'; x.fillText('WARNING', w / 2, h * 0.87); }
    if (type === 'gum') { x.fillStyle = fg; x.font = 'bold 12px sans-serif'; x.fillText('SUGAR FREE', w / 2, h * 0.85); }
    wear(x, w, h, r);
  });
}

/** Silhouette geometries with the origin at the bottom centre. */
function latheGeo(points, H, seg = 14) {
  const g = new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), seg); const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setY(i, Math.min(1, Math.max(0, p.getY(i) / H)));
  g.computeVertexNormals(); return g;
}
function pillowBag(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d, 1, 8, 1); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = p.getY(i) / h + 0.5, bulge = Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.04) / 0.88))), zf = Math.abs(p.getZ(i)) / (d / 2); p.setZ(i, Math.sign(p.getZ(i)) * (d / 2) * (t > 0.94 || t < 0.04 ? 0.15 : 0.35 + 0.65 * bulge)); if (t > 0.9) p.setX(i, p.getX(i) * (1 - (t - 0.9) * 0.5)); }
  g.translate(0, h / 2, 0); g.computeVertexNormals(); return g;
}
const GEO = {
  chips: () => pillowBag(...SIZE.chips), jerky: () => pillowBag(...SIZE.jerky),
  can: () => latheGeo([[0, 0], [0.027, 0], [0.0325, 0.006], [0.033, 0.016], [0.033, 0.104], [0.0325, 0.112], [0.028, 0.119], [0.0265, 0.122], [0, 0.122]], 0.122),
  bottle: () => latheGeo([[0, 0], [0.028, 0], [0.033, 0.01], [0.033, 0.13], [0.03, 0.15], [0.017, 0.178], [0.0125, 0.19], [0.0125, 0.215], [0, 0.215]], 0.215),
  cup: () => { const g = new THREE.CylinderGeometry(0.045, 0.032, 0.1, 14, 1, true); g.translate(0, 0.05, 0); return g; }
};
const box = (t) => () => { const [w, h, d] = SIZE[t]; const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); return g; };

/** Product factory bound to a Builder. put(type, x, y, z, ry, variant?) — y = surface the product stands on. */
export function makeProducts(B, seed = 4242) {
  const rnd = mulberry32(seed), geos = {}, mats = {};
  const geo = (t) => (geos[t] ||= (GEO[t] || box(t))());
  const mat = (t, i) => (mats[t + i] ||= new THREE.MeshStandardMaterial({ map: toTexture(packTexture(t, i), 1, 1, { repeat: false }), roughness: t === 'can' || t === 'bottle' ? 0.32 : 0.55, metalness: t === 'can' ? 0.55 : 0, side: t === 'cup' ? THREE.DoubleSide : THREE.FrontSide }));
  const api = {
    size: (t) => SIZE[t], variants: (t) => DEF[t].length,
    put(type, x, y, z, ry = 0, variant = null) { const i = variant ?? Math.floor(rnd() * DEF[type].length); const b = B.batch(`p_${type}${i}`, geo(type), mat(type, i)); b.items.push({ x, y, z, ry: ry + (rnd() - 0.5) * 0.06 }); return i; },
    /** A straight row along local X (width = product width + gap) on a surface; returns the number placed. */
    row(type, x0, x1, y, z, ry, gap = 0.012, variantPool = null) {
      const w = SIZE[type][0] + gap; let n = 0, v = variantPool ? variantPool[Math.floor(rnd() * variantPool.length)] : null, run = 2 + Math.floor(rnd() * 4);
      for (let x = x0 + w / 2; x <= x1 - w / 2 + 1e-6; x += w) { if (run-- <= 0) { v = variantPool ? variantPool[Math.floor(rnd() * variantPool.length)] : Math.floor(rnd() * DEF[type].length); run = 2 + Math.floor(rnd() * 4); } api.put(type, x, y, z, ry, v); n++; }
      return n;
    }
  };
  return api;
}
