// Procedurally drawn evidence artwork. PLACEHOLDERS: no reference portrait/photo assets were supplied (see docs/ASSET_STATUS.md).
// If /public/assets/characters/emily/emily_portrait.png exists it is loaded over the placeholder at runtime.
import { mulberry32 } from '../../game/utils.js';

const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function noise(x, w, h, n, a = 0.08, seed = 7) { const r = mulberry32(seed); for (let i = 0; i < n; i++) { const v = r() * 255; x.fillStyle = `rgba(${v},${v},${v},${a})`; x.fillRect(r() * w, r() * h, 1.5, 1.5); } }

export function receiptCanvas() {
  const c = mk(320, 640), x = c.getContext('2d');
  x.fillStyle = '#d9d4c3'; x.fillRect(0, 0, 320, 640);
  noise(x, 320, 640, 3000, 0.1);
  x.fillStyle = '#3d3a33'; x.font = 'bold 22px "Courier New", monospace'; x.textAlign = 'center';
  const lines = [
    ["DALE'S STOP #0417", 'b'], ['Rt 9 - MILLBROOK OH', ''], ['', ''], ['10/14/13       11:41 PM', ''], ['REG 01  TRN 0388', ''], ['-----------------------', ''],
    ['PUMP 03  UNLEADED', ''], ['  8.412 GAL @ 3.35', ''], ['FUEL            $20.00', ''], ['-----------------------', ''], ['SUBTOTAL        $20.00', ''], ['TAX               $0.00', ''],
    ['TOTAL           $20.00', 'b'], ['CASH             $20.00', ''], ['CHANGE            $0.00', ''], ['', ''], ['THANK YOU - DRIVE SAFE', '']
  ];
  let y = 46; for (const [t, s] of lines) { x.font = `${s === 'b' ? 'bold ' : ''}18px "Courier New", monospace`; x.fillText(t, 160, y); y += 30; }
  x.fillStyle = 'rgba(60,45,20,.18)'; x.beginPath(); x.ellipse(90, 540, 60, 30, 0.4, 0, 7); x.fill();
  x.fillStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i < 9; i++) x.fillRect(0, 70 * i, 320, 2);
  return c;
}

export function noteCanvas(text) {
  const c = mk(512, 384), x = c.getContext('2d');
  x.fillStyle = '#e4dfcf'; x.fillRect(0, 0, 512, 384); noise(x, 512, 384, 3500, 0.07, 11);
  x.strokeStyle = 'rgba(80,100,140,.25)'; x.lineWidth = 1; for (let i = 60; i < 384; i += 34) { x.beginPath(); x.moveTo(20, i); x.lineTo(492, i); x.stroke(); }
  x.fillStyle = '#22262e'; x.font = 'italic 27px "Segoe Script","Bradley Hand","Comic Sans MS",cursive';
  const words = text.split(' '); let line = '', y = 58; const rows = [];
  for (const w of words) { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > 450) { rows.push(line); line = w; } else line = t; }
  rows.push(line); rows.forEach((r, i) => { x.save(); x.translate(26, y + i * 34); x.rotate((i % 2 ? 0.004 : -0.003)); x.fillText(r, 0, 0); x.restore(); });
  x.fillStyle = 'rgba(80,60,30,.12)'; x.beginPath(); x.ellipse(430, 330, 70, 40, 0.3, 0, 7); x.fill();
  return c;
}

/** Placeholder portrait of Emily Hayes (stylized illustration, NOT the supplied reference). */
export function portraitCanvas() {
  const c = mk(360, 460), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 460); g.addColorStop(0, '#6e7d8a'); g.addColorStop(1, '#3d4650'); x.fillStyle = g; x.fillRect(0, 0, 360, 460);
  x.fillStyle = '#3b2a22'; x.beginPath(); x.ellipse(180, 210, 118, 150, 0, 0, 7); x.fill();           // hair back
  x.fillStyle = '#3a4a5a'; x.beginPath(); x.moveTo(40, 460); x.quadraticCurveTo(180, 330, 320, 460); x.fill(); // shoulders
  x.fillStyle = '#d3a98f'; x.fillRect(158, 290, 44, 60);                                                // neck
  x.beginPath(); x.ellipse(180, 220, 82, 100, 0, 0, 7); x.fill();                                       // face
  x.fillStyle = '#4a3226'; x.beginPath(); x.ellipse(180, 150, 90, 62, 0, Math.PI, 0); x.fill();      // fringe
  x.fillStyle = '#2b1a14'; x.beginPath(); x.ellipse(148, 222, 9, 5, 0, 0, 7); x.ellipse(212, 222, 9, 5, 0, 0, 7); x.fill();
  x.strokeStyle = '#6c4a3c'; x.lineWidth = 3; x.beginPath(); x.moveTo(132, 205); x.lineTo(162, 203); x.moveTo(198, 203); x.lineTo(228, 205); x.stroke();
  x.strokeStyle = '#a66a62'; x.lineWidth = 4; x.beginPath(); x.moveTo(158, 276); x.quadraticCurveTo(180, 288, 202, 276); x.stroke();
  // pink star hair clip
  x.fillStyle = '#ff7fb0'; x.beginPath(); const cx = 262, cy = 148;
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 11 : 26; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.closePath(); x.fill();
  x.strokeStyle = 'rgba(120,20,60,.6)'; x.lineWidth = 2; x.stroke();
  noise(x, 360, 460, 5000, 0.1, 3);
  x.fillStyle = 'rgba(255,255,255,.04)'; x.fillRect(0, 0, 360, 230);
  return c;
}

export function photoBackCanvas() {
  const c = mk(360, 460), x = c.getContext('2d');
  x.fillStyle = '#d8d2c0'; x.fillRect(0, 0, 360, 460); noise(x, 360, 460, 4000, 0.08, 5);
  x.fillStyle = '#2a2a30'; x.font = 'italic 30px "Segoe Script","Bradley Hand",cursive'; x.fillText('Emily', 40, 380); x.font = 'italic 22px "Segoe Script","Bradley Hand",cursive'; x.fillText('Aug. 2013', 40, 416);
  x.fillStyle = 'rgba(120,110,90,.25)'; x.fillRect(0, 440, 360, 20);
  return c;
}

/** Photo taken 10:01 PM (the "2019 opening image"). With subtle figure => the unresolved contradiction. */
export function counterPhotoCanvas({ figure = true, figureAlpha = 0.2, w = 640, h = 480 } = {}) {
  const c = mk(w, h), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6a7a72'); g.addColorStop(0.6, '#4e5a54'); g.addColorStop(1, '#2d3430'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  // ceiling lights
  x.fillStyle = 'rgba(255,255,240,.85)'; x.fillRect(40, 18, 180, 10); x.fillRect(300, 14, 200, 10);
  // right side: glass door and dark lot
  x.fillStyle = '#10151c'; x.fillRect(w * 0.7, h * 0.12, w * 0.26, h * 0.62); x.strokeStyle = '#8a9298'; x.lineWidth = 4; x.strokeRect(w * 0.7, h * 0.12, w * 0.26, h * 0.62);
  x.fillStyle = 'rgba(210,225,200,.08)'; x.fillRect(w * 0.7, h * 0.12, w * 0.12, h * 0.62);
  // shelves left
  for (let i = 0; i < 4; i++) { x.fillStyle = '#5b6560'; x.fillRect(10, 90 + i * 58, 190, 6); for (let k = 0; k < 9; k++) { x.fillStyle = `hsl(${(k * 47 + i * 30) % 360},45%,45%)`; x.fillRect(16 + k * 20, 62 + i * 58, 15, 28); } }
  // counter
  x.fillStyle = '#7a735f'; x.fillRect(0, h * 0.74, w, h * 0.26); x.fillStyle = '#9b9278'; x.fillRect(0, h * 0.74, w, 8);
  // Tara (left), Daniel (right of center)
  const person = (px, shirt, hair, ponytail) => {
    x.fillStyle = shirt; x.beginPath(); x.ellipse(px, h * 0.8, 62, 80, 0, Math.PI, 0); x.fill(); x.fillRect(px - 62, h * 0.8 - 2, 124, 40);
    x.fillStyle = '#d0a68b'; x.beginPath(); x.ellipse(px, h * 0.48, 38, 48, 0, 0, 7); x.fill();
    x.fillStyle = hair; x.beginPath(); x.ellipse(px, h * 0.42, 42, 40, 0, Math.PI, 0); x.fill();
    if (ponytail) { x.beginPath(); x.ellipse(px - 34, h * 0.34, 14, 28, 0.5, 0, 7); x.fill(); }
    x.fillStyle = '#2a1d17'; x.beginPath(); x.ellipse(px - 14, h * 0.485, 4, 3, 0, 0, 7); x.ellipse(px + 14, h * 0.485, 4, 3, 0, 0, 7); x.fill();
    x.strokeStyle = '#7e4f45'; x.lineWidth = 3; x.beginPath(); x.moveTo(px - 10, h * 0.55); x.quadraticCurveTo(px, h * 0.575, px + 10, h * 0.55); x.stroke();
  };
  person(w * 0.27, '#343c4c', '#3a2417', true); person(w * 0.52, '#202631', '#2b1d14', false);
  // Subtle figure in the glass door reflection / lot: girl with ponytail & pink star clip
  if (figure) {
    x.save(); x.globalAlpha = figureAlpha;
    const fx = w * 0.83, fy = h * 0.5; x.fillStyle = '#9aa6b0'; x.beginPath(); x.ellipse(fx, fy + 64, 22, 46, 0, Math.PI, 0); x.fill(); x.fillRect(fx - 22, fy + 62, 44, 52);
    x.fillStyle = '#d7b39b'; x.beginPath(); x.ellipse(fx, fy + 20, 15, 19, 0, 0, 7); x.fill();
    x.fillStyle = '#3b2a22'; x.beginPath(); x.ellipse(fx, fy + 12, 17, 15, 0, Math.PI, 0); x.fill(); x.beginPath(); x.ellipse(fx + 15, fy + 8, 6, 16, -0.4, 0, 7); x.fill();
    x.fillStyle = '#ff7fb0'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 3 : 7; x.lineTo(fx + 16 + Math.cos(a) * r, fy + 2 + Math.sin(a) * r); } x.fill();
    x.restore();
  }
  noise(x, w, h, 9000, 0.12, 21);
  const v = x.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.85); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.45)'); x.fillStyle = v; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(255,170,60,.85)'; x.font = 'bold 20px "Courier New", monospace'; x.textAlign = 'right'; x.fillText("10 14 '19   10:01 PM", w - 16, h - 14);
  return c;
}

export function cctvStampText(cam, minutes) { return `CAM ${cam}  10/14/2019  ${minutes}`; }

/** Text of the handwritten note in the bag (DRAFT, non-canon; see docs/story). */
export const NOTE_TEXT = "Daniel,\nYou were eighteen. She was sixteen.\nI waited six years for you to say it.\nI'm not going anywhere.\n— W.";
