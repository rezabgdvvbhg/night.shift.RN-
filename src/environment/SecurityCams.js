import * as THREE from 'three';

/** Real CCTV: the scene is re-rendered from fixed camera positions (low-res) and drawn with scanlines. Blind spots are real: nothing covers the west side or rear. */
export class SecurityCams {
  constructor(game) {
    this.game = game; this.W = 320; this.H = 200; this.t = 0; this.active = false; this.list = [
      { id: 1, name: 'STORE', loc: 'Store interior — checkout & aisles', pos: [6.55, 2.75, 4.55], look: [-1, 1, -1.5], fov: 78 },
      { id: 2, name: 'PUMPS', loc: 'Fuel pumps & canopy', pos: [5.6, 4.3, 9.1], look: [0, 0.5, 14], fov: 80 },
      { id: 3, name: 'LOT', loc: 'Front lot & road', pos: [-6.7, 2.7, 4.9], look: [4, 0.4, 15], fov: 85 },
      { id: 4, name: 'REAR', loc: 'West aisle & coolers', pos: [-6.6, 2.7, -1.6], look: [-1, 0.8, 1], fov: 85 }
    ];
    this.rt = new THREE.WebGLRenderTarget(this.W, this.H, { colorSpace: THREE.SRGBColorSpace }); this.rt.texture.colorSpace = THREE.SRGBColorSpace;
    this.cams = this.list.map((c) => { const cam = new THREE.PerspectiveCamera(c.fov, this.W / this.H, 0.1, 80); cam.position.set(...c.pos); cam.lookAt(...c.look); cam.layers.enable(0); cam.layers.enable(2); return cam; });
    this.buf = new Uint8Array(this.W * this.H * 4); this.frames = this.list.map(() => document.createElement('canvas')); this.frames.forEach((c) => { c.width = this.W; c.height = this.H; });
    this.img = new ImageData(this.W, this.H);
  }
  clockStr() { return this.game.story?.clockString?.() ?? ''; }
  capture(i) {
    const R = this.game.renderer.renderer, scene = this.game.renderer.scene, W = this.W, H = this.H;
    const prevBg = scene.background; R.setRenderTarget(this.rt); R.render(scene, this.cams[i]); R.setRenderTarget(null);
    R.readRenderTargetPixels(this.rt, 0, 0, W, H, this.buf);
    const d = this.img.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const s = ((H - 1 - y) * W + x) * 4, o = (y * W + x) * 4; let v = (this.buf[s] * 0.3 + this.buf[s + 1] * 0.59 + this.buf[s + 2] * 0.11) * 1.7 + (Math.random() - 0.5) * 22;
      if (y % 3 === 0) v *= 0.82; v = Math.max(0, Math.min(255, v)); d[o] = v * 0.86; d[o + 1] = v; d[o + 2] = v * 0.88; d[o + 3] = 255;
    }
    const x = this.frames[i].getContext('2d'); x.putImageData(this.img, 0, 0);
    x.font = 'bold 14px monospace'; x.fillStyle = 'rgba(230,240,230,.9)'; x.fillText(`CAM ${this.list[i].id} ${this.list[i].name}`, 8, 18); x.fillText(this.clockStr(), 8, H - 8);
    if (Math.floor(performance.now() / 600) % 2) { x.fillStyle = '#d33'; x.beginPath(); x.arc(W - 14, 14, 4.5, 0, 7); x.fill(); }
  }
  /** Draw a feed grid into a target canvas (used by the monitor inspect view). */
  drawGrid(ctx, w, h, only = null) {
    const idx = only != null ? [only] : [0, 1, 2, 3];
    if (idx.length === 1) ctx.drawImage(this.frames[idx[0]], 0, 0, w, h); else idx.forEach((k, n) => ctx.drawImage(this.frames[k], (n % 2) * (w / 2), Math.floor(n / 2) * (h / 2), w / 2, h / 2));
  }
  update(dt) {
    this.t -= dt; const near = this.game.player && Math.hypot(this.game.player.pos.x - 5.9, this.game.player.pos.z - 2.6) < 4.5;
    if (!this.active && !near) return;
    if (this.t > 0) return; this.t = this.active ? 0.35 : 0.9;
    const idx = this.active ? [0, 1, 2, 3] : [this.rr = ((this.rr ?? -1) + 1) % 4];
    for (const i of idx) this.capture(i);
    const w = this.game.world; const c = w.crt; if (c) { const x = c.canvas.getContext('2d'); x.drawImage(this.frames[this.rr ?? 0], 0, 0, c.canvas.width, c.canvas.height); c.tex.needsUpdate = true; }
    if (w.officeMon && this.active) { /* office monitors share the same grid when viewed */ }
  }
}
