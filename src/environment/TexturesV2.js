import { canvasFor, speckle, rgb } from './Textures.js';

/** Second-generation procedural surface textures: worn, dirty, wet. Everything is drawn on canvas (no external assets). */
const blot = (x, cx, cy, r, col, a, sy = 1, rot = 0) => {
  x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(1, sy);
  const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.6, `rgba(${col},${a * 0.45})`); g.addColorStop(1, `rgba(${col},0)`);
  x.fillStyle = g; x.fillRect(-r, -r, r * 2, r * 2); x.restore();
};
const streak = (x, px, py, len, w, col, a) => { const g = x.createLinearGradient(0, py, 0, py + len); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.15, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(px, py, w, len); };

export const Tex2 = {
  /** Checker lino tile: chipped, dirty grout, traffic lanes, scuffs, stains, mop arcs, gum. 8x8 tiles. */
  floor() {
    return canvasFor('v2floor', 1024, 1024, (x, W, H, r) => {
      const n = 8, s = W / n;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const dark = (i + j) % 2; const v = (dark ? 70 : 178) + (r() - 0.5) * 16;
        x.fillStyle = dark ? rgb(v * 0.92, v, v * 0.95) : rgb(v, v * 0.98, v * 0.88); x.fillRect(i * s, j * s, s, s);
        const g = x.createLinearGradient(i * s, j * s, i * s + s, j * s + s); g.addColorStop(0, 'rgba(255,255,255,.07)'); g.addColorStop(1, 'rgba(0,0,0,.12)'); x.fillStyle = g; x.fillRect(i * s, j * s, s, s);
        if (r() < 0.18) { x.strokeStyle = 'rgba(15,14,12,.55)'; x.lineWidth = 1.4; x.beginPath(); let a = i * s + r() * s, b = j * s + r() * s; x.moveTo(a, b); for (let k = 0; k < 5; k++) { a += (r() - 0.5) * 34; b += (r() - 0.5) * 34; x.lineTo(a, b); } x.stroke(); }
        if (r() < 0.14) { x.fillStyle = 'rgba(20,18,14,.45)'; x.fillRect(i * s + (r() < 0.5 ? 0 : s - 9), j * s + r() * s, 9, 6 + r() * 12); }   // chipped corner
      }
      x.strokeStyle = 'rgba(28,26,20,.92)'; x.lineWidth = 4; for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s, H); x.stroke(); x.beginPath(); x.moveTo(0, i * s); x.lineTo(W, i * s); x.stroke(); }
      for (let i = 0; i < 26; i++) blot(x, r() * W, r() * H, 40 + r() * 140, '22,18,10', 0.1 + r() * 0.12, 0.4 + r() * 0.6, r() * 3);          // grime
      for (let i = 0; i < 6; i++) blot(x, r() * W, r() * H, 60 + r() * 120, '70,50,20', 0.14, 0.7, r() * 3);                                       // old stains
      for (let i = 0; i < 40; i++) { x.strokeStyle = `rgba(10,10,10,${0.12 + r() * 0.25})`; x.lineWidth = 1 + r() * 2; x.beginPath(); const a = r() * W, b = r() * H; x.moveTo(a, b); x.lineTo(a + (r() - 0.5) * 80, b + (r() - 0.5) * 30); x.stroke(); } // black scuffs
      for (let i = 0; i < 9; i++) { x.strokeStyle = `rgba(230,228,215,${0.05 + r() * 0.06})`; x.lineWidth = 10 + r() * 14; x.beginPath(); x.arc(r() * W, r() * H, 80 + r() * 160, r() * 6, r() * 6 + 1.5); x.stroke(); } // mop arcs
      for (let i = 0; i < 14; i++) { x.fillStyle = 'rgba(20,18,16,.6)'; x.beginPath(); x.arc(r() * W, r() * H, 2 + r() * 2.5, 0, 7); x.fill(); } // gum
      speckle(x, W, H, 14000, r, 10, 240, 0.1, 1.6);
    });
  },
  /** Roughness for the floor: grout and dirt rough, wet/mopped patches glossy. */
  floorRough() {
    return canvasFor('v2floorR', 512, 512, (x, W, H, r) => {
      x.fillStyle = 'rgb(150,150,150)'; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 12; i++) blot(x, r() * W, r() * H, 40 + r() * 110, '40,40,40', 0.6, 0.4 + r() * 0.5, r() * 3);   // mopped / wet, glossy
      for (let i = 0; i < 18; i++) blot(x, r() * W, r() * H, 30 + r() * 70, '230,230,230', 0.5, 0.6, r() * 3);              // dirty, matte
      const s = W / 8; x.strokeStyle = 'rgb(235,235,235)'; x.lineWidth = 3; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s, H); x.stroke(); x.beginPath(); x.moveTo(0, i * s); x.lineTo(W, i * s); x.stroke(); }
    });
  },
  /** Painted drywall: two-tone with chair rail + rubber base, water streaks, mildew, scuffs, peeling, nicotine haze. */
  wall(upper = '#b9b49e', lower = '#5f6b66', key = 'a') {
    return canvasFor('v2wall' + key + upper + lower, 512, 256, (x, W, H, r) => {
      const rail = H * 0.62;
      x.fillStyle = upper; x.fillRect(0, 0, W, rail); x.fillStyle = lower; x.fillRect(0, rail, W, H - rail);
      x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, rail - 3, W, 3); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(0, rail, W, 3);
      speckle(x, W, H, 16000, r, 0, 255, 0.05, 1.8);
      const nic = x.createLinearGradient(0, 0, 0, rail); nic.addColorStop(0, 'rgba(120,95,40,.32)'); nic.addColorStop(0.35, 'rgba(120,95,40,0)'); x.fillStyle = nic; x.fillRect(0, 0, W, rail);
      for (let i = 0; i < 16; i++) streak(x, r() * W, 0, 120 + r() * 360, 3 + r() * 14, '40,32,18', 0.1 + r() * 0.2);           // water streaks
      for (let i = 0; i < 7; i++) blot(x, r() * W, H - r() * 30, 40 + r() * 70, '15,25,12', 0.35, 0.5, 0);                      // mildew at base
      for (let i = 0; i < 30; i++) { x.strokeStyle = `rgba(${r() < 0.5 ? '20,20,20' : '235,235,225'},${0.08 + r() * 0.14})`; x.lineWidth = 1 + r() * 3; x.beginPath(); const a = r() * W, b = rail + r() * (H - rail); x.moveTo(a, b); x.lineTo(a + (r() - 0.5) * 70, b + (r() - 0.5) * 26); x.stroke(); } // scuffs
      for (let i = 0; i < 5; i++) { const px = r() * W, py = r() * rail * 0.9, pw = 20 + r() * 50, ph = 14 + r() * 30; x.fillStyle = 'rgba(222,218,200,.5)'; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 7; k++) x.lineTo(px + (k / 6) * pw + (r() - 0.5) * 6, py + (k % 2 ? ph : 0) + (r() - 0.5) * 8); x.fill(); } // peeling
      x.fillStyle = 'rgba(12,12,11,.9)'; x.fillRect(0, H - H * 0.05, W, H * 0.05);                                              // rubber base
      for (let i = 0; i < 10; i++) blot(x, r() * W, r() * H, 30 + r() * 80, '30,24,14', 0.1, 1, 0);
    });
  },
  /** Drop ceiling: 4x4 tiles per image, T-bar grid, fissures, brown water-damage rings, one cracked tile. */
  ceiling() {
    return canvasFor('v2ceil', 512, 512, (x, W, H, r) => {
      const s = W / 4;
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        const v = 196 + (r() - 0.5) * 14; x.fillStyle = rgb(v, v * 0.99, v * 0.93); x.fillRect(i * s, j * s, s, s);
        for (let k = 0; k < 90; k++) { x.fillStyle = `rgba(90,85,70,${0.1 + r() * 0.2})`; x.fillRect(i * s + r() * s, j * s + r() * s, 2 + r() * 8, 1 + r() * 1.5); }
        if (r() < 0.4) { const cx = i * s + r() * s, cy = j * s + r() * s, R = 30 + r() * 70; for (let k = 3; k > 0; k--) blot(x, cx, cy, R * k / 3, '110,80,30', 0.13, 0.9, r()); x.strokeStyle = 'rgba(90,60,20,.4)'; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, R * 0.55, 0, 7); x.stroke(); }
      }
      x.strokeStyle = 'rgb(122,122,116)'; x.lineWidth = 9; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s, H); x.stroke(); x.beginPath(); x.moveTo(0, i * s); x.lineTo(W, i * s); x.stroke(); }
      x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 2; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * s + 5, 0); x.lineTo(i * s + 5, H); x.stroke(); }
      x.strokeStyle = 'rgba(30,26,20,.8)'; x.lineWidth = 2; x.beginPath(); x.moveTo(s * 2.2, s * 1.1); x.lineTo(s * 2.5, s * 1.4); x.lineTo(s * 2.45, s * 1.8); x.stroke();
    });
  },
  /** Wet, patched, cracked asphalt with oil stains and tyre lanes. */
  asphalt() {
    return canvasFor('v2asph', 512, 512, (x, W, H, r) => {
      x.fillStyle = '#1c1e21'; x.fillRect(0, 0, W, H);
      speckle(x, W, H, 40000, r, 25, 150, 0.35, 1.5);
      for (let i = 0; i < 5; i++) { x.fillStyle = `rgba(8,8,9,${0.3 + r() * 0.25})`; x.fillRect(r() * W, r() * H, 120 + r() * 300, 70 + r() * 200); }   // patches
      for (let i = 0; i < 9; i++) { x.strokeStyle = 'rgba(4,4,5,.95)'; x.lineWidth = 2 + r() * 3; x.beginPath(); let a = r() * W, b = r() * H; x.moveTo(a, b); for (let k = 0; k < 14; k++) { a += (r() - 0.5) * 80; b += (r() - 0.3) * 70; x.lineTo(a, b); } x.stroke(); } // tar-sealed cracks
      for (let i = 0; i < 10; i++) blot(x, r() * W, r() * H, 20 + r() * 60, '10,8,6', 0.7, 0.6 + r() * 0.4, r() * 3);    // oil
      for (let i = 0; i < 4; i++) { x.fillStyle = `rgba(120,120,120,${0.04 + r() * 0.05})`; x.fillRect(r() * W * 0.8, 0, 36 + r() * 30, H); } // tyre lanes
    });
  },
  asphaltRough() {
    return canvasFor('v2asphR', 512, 512, (x, W, H, r) => {
      x.fillStyle = 'rgb(140,140,140)'; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 16; i++) blot(x, r() * W, r() * H, 30 + r() * 90, '8,8,8', 0.95, 0.5 + r() * 0.5, r() * 3);      // standing water: mirror smooth
      for (let i = 0; i < 20; i++) blot(x, r() * W, r() * H, 20 + r() * 60, '60,60,60', 0.55, 0.7, r() * 3);
    });
  },
  /** Irregular puddle alpha mask (white = water). */
  puddle(seed = 1) {
    return canvasFor('v2pud' + seed, 256, 256, (x, W, H, r) => {
      x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 9; i++) blot(x, W / 2 + (r() - 0.5) * 90, H / 2 + (r() - 0.5) * 70, 36 + r() * 50, '255,255,255', 1, 0.6 + r() * 0.5, r() * 3);
    });
  },
  /** Raindrop trails + dust on glass (RGBA). */
  glass() {
    return canvasFor('v2glass', 256, 256, (x, W, H, r) => {
      x.clearRect(0, 0, W, H);
      for (let i = 0; i < 90; i++) { const px = r() * W, py = r() * H * 0.7, l = 30 + r() * 220; const g = x.createLinearGradient(0, py, 0, py + l); g.addColorStop(0, 'rgba(210,225,240,0)'); g.addColorStop(0.7, `rgba(210,225,240,${0.14 + r() * 0.18})`); g.addColorStop(1, 'rgba(210,225,240,.4)'); x.fillStyle = g; x.fillRect(px, py, 1 + r() * 1.4, l); x.beginPath(); x.fillStyle = 'rgba(225,235,245,.45)'; x.arc(px + 0.5, py + l, 1.6 + r() * 1.6, 0, 7); x.fill(); }
      for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(220,232,245,${0.12 + r() * 0.25})`; x.beginPath(); x.arc(r() * W, r() * H, 0.8 + r() * 2, 0, 7); x.fill(); }
      const d = x.createLinearGradient(0, H * 0.7, 0, H); d.addColorStop(0, 'rgba(60,56,46,0)'); d.addColorStop(1, 'rgba(60,56,46,.5)'); x.fillStyle = d; x.fillRect(0, H * 0.7, W, H * 0.3);
    });
  },
  /** Bathroom: small cream tiles with dirty grout, rust drips and a water stain. */
  tile() {
    return canvasFor('v2tile', 512, 512, (x, W, H, r) => {
      const n = 12, s = W / n;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = 188 + (r() - 0.5) * 18; x.fillStyle = rgb(v * 0.97, v, v * 0.93); x.fillRect(i * s, j * s, s, s); }
      x.strokeStyle = 'rgba(60,56,44,.85)'; x.lineWidth = 2.4; for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s, H); x.stroke(); x.beginPath(); x.moveTo(0, i * s); x.lineTo(W, i * s); x.stroke(); }
      for (let i = 0; i < 7; i++) streak(x, r() * W, r() * H * 0.4, 100 + r() * 220, 3 + r() * 5, '120,60,24', 0.25 + r() * 0.2);
      for (let i = 0; i < 12; i++) blot(x, r() * W, r() * H, 20 + r() * 60, '30,28,20', 0.2, 0.8, r() * 3);
      speckle(x, W, H, 6000, r, 20, 240, 0.08, 1.4);
    });
  },
  /** Faded fictional calendar page. Oct 2013: the 1st fell on a Tuesday; the 14th is circled, days before it crossed out. */
  calendar() {
    return canvasFor('v2cal', 256, 320, (x, W, H, r) => {
      x.fillStyle = '#d8d2bc'; x.fillRect(0, 0, W, H); x.fillStyle = '#6b2a22'; x.fillRect(0, 0, W, 44);
      x.fillStyle = '#e9dfc4'; x.font = 'bold 22px sans-serif'; x.textAlign = 'center'; x.fillText('OCTOBER 2013', W / 2, 30);
      x.fillStyle = '#44403a'; x.font = 'bold 11px sans-serif'; ['S', 'M', 'T', 'W', 'T', 'F', 'S'].forEach((d, i) => x.fillText(d, 20 + i * 36, 62));
      x.font = '14px sans-serif'; for (let d = 1; d <= 31; d++) { const idx = d + 1, col = idx % 7, row = Math.floor(idx / 7); const px = 20 + col * 36, py = 90 + row * 38; x.fillStyle = col === 0 ? '#8a2b27' : '#33302b'; x.fillText(String(d), px, py);
        if (d < 14) { x.strokeStyle = 'rgba(40,40,60,.7)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(px - 10, py - 12); x.lineTo(px + 10, py + 4); x.stroke(); }
        if (d === 14) { x.strokeStyle = 'rgba(160,30,30,.85)'; x.lineWidth = 3; x.beginPath(); x.ellipse(px, py - 5, 15, 13, 0.2, 0, 7); x.stroke(); } }
      for (let i = 0; i < 6; i++) blot(x, r() * W, r() * H, 30 + r() * 60, '90,70,30', 0.18, 1, 0); speckle(x, W, H, 1200, r, 0, 255, 0.08, 1.5);
    });
  },
  /** Corrugated/cardboard with tape and print. */
  cardboard() {
    return canvasFor('v2card', 256, 256, (x, W, H, r) => {
      x.fillStyle = '#8c7048'; x.fillRect(0, 0, W, H); for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '60,40,16' : '190,150,96'},.07)`; x.fillRect(0, r() * H, W, 1 + r() * 2); }
      x.fillStyle = 'rgba(200,185,140,.75)'; x.fillRect(0, H / 2 - 14, W, 28);
      x.fillStyle = 'rgba(40,30,20,.75)'; x.font = 'bold 20px sans-serif'; x.textAlign = 'center'; x.fillText('THIS SIDE UP', W / 2, H * 0.2); x.fillText('↑↑', W / 2, H * 0.84);
      for (let i = 0; i < 8; i++) blot(x, r() * W, r() * H, 20 + r() * 40, '30,22,12', 0.25, 1, 0); speckle(x, W, H, 1500, r, 0, 255, 0.1, 1.4);
    });
  },
  /** Sky: overcast night, clouds lit faintly by a hidden moon. Mapped on a dome (u = azimuth, v = elevation). */
  sky() {
    return canvasFor('v2sky', 512, 256, (x, W, H, r) => {
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#04060a'); g.addColorStop(0.5, '#0c1119'); g.addColorStop(0.85, '#1a222c'); g.addColorStop(1, '#222a33'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 160; i++) blot(x, r() * W, H * (0.25 + r() * 0.6), 40 + r() * 110, '70,84,102', 0.05 + r() * 0.08, 0.28 + r() * 0.3, 0);
      blot(x, W * 0.18, H * 0.3, 150, '150,170,196', 0.2, 1, 0);      // moon glow behind cloud
      for (let i = 0; i < 90; i++) blot(x, r() * W, H * (0.1 + r() * 0.8), 30 + r() * 70, '4,6,9', 0.08 + r() * 0.1, 0.3, 0);
    });
  },
  /** Soft drifting ground mist (alpha in luminance). */
  mist() {
    return canvasFor('v2mist', 256, 256, (x, W, H, r) => {
      x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 70; i++) { const cx = r() * W, cy = r() * H, R = 50 + r() * 110; for (const ox of [-W, 0, W]) blot(x, cx + ox, cy, R, '255,255,255', 0.1 + r() * 0.1, 0.5 + r() * 0.4, 0); }
    });
  },
  /** Soft additive light cone (for the street lamp / canopy). */
  cone() {
    return canvasFor('v2cone', 64, 256, (x, W, H) => { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,230,180,.55)'); g.addColorStop(1, 'rgba(255,230,180,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); const m = x.createLinearGradient(0, 0, W, 0); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(0.5, 'rgba(0,0,0,0)'); m.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = m; x.fillRect(0, 0, W, H); });
  },
  halo() {
    return canvasFor('v2halo', 128, 128, (x, W, H) => { const g = x.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2); g.addColorStop(0, 'rgba(255,240,205,.9)'); g.addColorStop(0.25, 'rgba(255,225,170,.28)'); g.addColorStop(1, 'rgba(255,225,170,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); });
  },
  /** Locker/steel door: scratched grey paint with rust. */
  steel(base = '#6e757a', key = 'a') {
    return canvasFor('v2steel' + key + base, 256, 256, (x, W, H, r) => {
      x.fillStyle = base; x.fillRect(0, 0, W, H); speckle(x, W, H, 3000, r, 0, 255, 0.08, 1.4);
      for (let i = 0; i < 40; i++) { x.strokeStyle = `rgba(230,230,230,${0.06 + r() * 0.1})`; x.lineWidth = 1; x.beginPath(); const a = r() * W, b = r() * H; x.moveTo(a, b); x.lineTo(a + (r() - 0.5) * 60, b + (r() - 0.5) * 6); x.stroke(); }
      for (let i = 0; i < 7; i++) blot(x, r() * W, H - r() * 60, 14 + r() * 36, '110,54,22', 0.45, 0.8, 0);
      for (let i = 0; i < 6; i++) streak(x, r() * W, r() * H * 0.5, 60 + r() * 120, 2 + r() * 4, '100,50,22', 0.3);
    });
  },
  /** Plain stained concrete block wall (back of building / rear). */
  block() {
    return canvasFor('v2block', 512, 512, (x, W, H, r) => {
      x.fillStyle = '#6a6862'; x.fillRect(0, 0, W, H); const bh = H / 8, bw = W / 4;
      for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { const off = j % 2 ? bw / 2 : 0, v = 96 + (r() - 0.5) * 24; x.fillStyle = rgb(v, v, v * 0.96); x.fillRect(i * bw + off + 2, j * bh + 2, bw - 4, bh - 4); }
      for (let i = 0; i < 12; i++) streak(x, r() * W, r() * H * 0.4, 100 + r() * 300, 4 + r() * 16, '20,18,14', 0.18);
      for (let i = 0; i < 8; i++) blot(x, r() * W, H - r() * 40, 30 + r() * 70, '14,22,12', 0.35, 0.6, 0); speckle(x, W, H, 8000, r, 0, 255, 0.06, 1.6);
    });
  }
};
