import * as THREE from 'three';
import { $, el } from '../game/utils.js';
import { hint as mobHint } from '../systems/Platform.js';

/** Close inspection of objects (own transparent WebGL canvas over a blurred game view) + CCTV monitor view. */
export class InspectUI {
  constructor(game) {
    this.game = game; this.root = $('#inspect-root'); this.open_ = false; this.res = null;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(35, 1, 0.01, 10); this.cam.position.set(0, 0, 0.55);
    this.scene.add(new THREE.AmbientLight(0xffffff, 1.1)); const k = new THREE.DirectionalLight(0xfff2dd, 2.6); k.position.set(0.4, 0.6, 1); this.scene.add(k); const f = new THREE.DirectionalLight(0x8ea8c8, 0.8); f.position.set(-1, -0.2, 0.5); this.scene.add(f);
    this.pivot = new THREE.Group(); this.scene.add(this.pivot); this.items = []; this.idx = 0; this.seen = new Set(); this.zoom = 1; this.rot = { x: 0, y: 0 }; this.targetRot = { x: 0, y: 0 }; this.flip = 0; this.mode = 'object';
    this.canvas = document.createElement('canvas'); this.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; this.root.appendChild(this.canvas);
    this.r = null; this.tabs = el('div', 'ins-tabs'); this.title = el('div', 'ins-title'); this.desc = el('div', 'ins-desc'); this.hint = el('div', 'ins-hint'); this.root.append(this.tabs, this.title, this.desc, this.hint);
    this.cctv = el('canvas'); this.cctv.width = 640; this.cctv.height = 400; this.cctv.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(860px,88vw);border:2px solid #333;box-shadow:0 0 40px #000;display:none;background:#000'; this.root.appendChild(this.cctv);
    this.camSel = null; this.buildCCTVPanel();
    window.addEventListener('keydown', (e) => this.key(e)); window.addEventListener('wheel', (e) => { if (this.open_) this.zoom = Math.min(2.2, Math.max(0.6, this.zoom - e.deltaY * 0.001)); }, { passive: true });
    // touch: one finger rotates, two fingers pinch-zoom (mouse path below is unchanged)
    const tp = new Map(); let pinch = 0;
    document.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && this.open_ && this.mode === 'object') tp.set(e.pointerId, [e.clientX, e.clientY]); });
    document.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'touch' || !this.open_ || this.mode !== 'object' || !tp.has(e.pointerId)) return; const o = tp.get(e.pointerId); const dx = e.clientX - o[0], dy = e.clientY - o[1]; tp.set(e.pointerId, [e.clientX, e.clientY]);
      if (tp.size >= 2) { const pts = [...tp.values()], d = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]); if (pinch) this.zoom = Math.min(2.2, Math.max(0.6, this.zoom * (d / pinch))); pinch = d; }
      else { pinch = 0; this.targetRot.y += dx * 0.01; this.targetRot.x += dy * 0.01; }
    });
    for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, (e) => { tp.delete(e.pointerId); pinch = 0; });
    document.addEventListener('mousemove', (e) => { if (!this.open_ || this.mode !== 'object') return; if (document.pointerLockElement || e.buttons) { this.targetRot.y += e.movementX * 0.008; this.targetRot.x += e.movementY * 0.008; } });
  }
  /** Surveillance interface: enlarged feed + camera list (clickable) + ALL grid + close button. Pointer events are enabled only on this panel. */
  buildCCTVPanel() {
    const P = this.panel = el('div', 'cctv-panel'); P.style.display = 'none';
    const head = el('div', 'cctv-head'); this.cHead = el('span', 'cctv-title', 'SECURITY MONITOR'); this.cClock = el('span', 'cctv-clock'); const close = el('button', 'cctv-close', '✕ CLOSE'); close.type = 'button'; close.addEventListener('click', (e) => { e.stopPropagation(); this.close(); });
    head.append(this.cHead, this.cClock, close);
    const body = el('div', 'cctv-body'); const main = el('div', 'cctv-main'); this.cMain = el('canvas', 'cctv-view'); this.cMain.width = 640; this.cMain.height = 400; this.cInfo = el('div', 'cctv-info'); this.cNoise = el('div', 'cctv-noise'); main.append(this.cMain, this.cNoise, this.cInfo);
    const side = el('div', 'cctv-side'); this.cBtns = [];
    const mk = (idx, label) => { const b = el('button', 'cctv-cam'); b.type = 'button'; const c = el('canvas'); c.width = 160; c.height = 100; const t = el('span', '', label); b.append(c, t); b.addEventListener('click', (e) => { e.stopPropagation(); this.pick(idx); }); side.appendChild(b); return { b, c }; };
    const cams = this.game.world?.cams?.list || [{ id: 1, name: 'STORE' }, { id: 2, name: 'PUMPS' }, { id: 3, name: 'LOT' }, { id: 4, name: 'REAR' }];
    this.cNames = cams; cams.forEach((c, i) => this.cBtns.push(mk(i, `${c.id} · ${c.name}`))); this.cAll = mk(null, 'ALL · GRID'); this.cAll.c.remove();
    body.append(main, side); const foot = el('div', 'cctv-foot', mobHint('1–4 select camera · 0 all cameras · E / Esc close · feeds re-rendered from in-scene cameras every ~0.35 s')); P.append(head, body, foot); this.root.appendChild(P);
    P.addEventListener('mousedown', (e) => e.stopPropagation()); P.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  pick(i) { this.camSel = i; this.game.audio.play('click', { volume: 0.4 }); }
  ensureRenderer() {
    if (this.r) return; this.r = new THREE.WebGLRenderer({ canvas: this.canvas, alpha: true, antialias: true }); this.r.setClearColor(0, 0); this.r.outputColorSpace = THREE.SRGBColorSpace; this.r.toneMapping = THREE.ACESFilmicToneMapping; this.resize(); window.addEventListener('resize', () => this.resize());
  }
  resize() { if (!this.r) return; const w = window.innerWidth, h = window.innerHeight; this.r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  /** items: [{id,label,make,desc,flip}] ; resolves with the set of ids that were viewed. */
  open({ title = '', items, start = 0, hint = 'Mouse: rotate · Wheel: zoom · R: flip · Tab: next · E / Esc: put down' }) {
    this.ensureRenderer(); this.mode = 'object'; this.cctv.style.display = 'none'; this.canvas.style.display = 'block';
    this.items = items; this.seen = new Set(); this.title.textContent = title; this.hint.textContent = mobHint(hint); this.root.classList.add('on'); this.open_ = true; this.game.setState('inspect'); this.game.cam.setFocus(true);
    this.game.audio.play('paper'); this.select(start); return new Promise((res) => { this.res = res; });
  }
  select(i) {
    this.idx = (i + this.items.length) % this.items.length; const it = this.items[this.idx];
    while (this.pivot.children.length) this.pivot.remove(this.pivot.children[0]);
    const obj = it.make(); this.pivot.add(obj); this.obj = obj; this.rot = { x: 0.1, y: 0 }; this.targetRot = { x: 0.1, y: 0 }; this.flip = 0; this.targetFlip = 0; this.zoom = 1;
    this.desc.textContent = it.desc || ''; this.seen.add(it.id); this.game.audio.play(it.sound || 'handle');
    this.tabs.innerHTML = ''; if (this.items.length > 1) this.items.forEach((t, k) => { const d = el('div', 'ins-tab' + (k === this.idx ? ' cur' : '') + (this.seen.has(t.id) ? ' seen' : ''), t.label); this.tabs.appendChild(d); });
    this.game.events.emit('inspect:view', it.id);
  }
  openCCTV() {
    const cams = this.game.world.cams; if (!this.cNames || this.cNames.length !== cams.list.length) { /* camera list is fixed (4); nothing to rebuild */ }
    this.mode = 'cctv'; this.canvas.style.display = 'none'; this.cctv.style.display = 'none'; this.panel.style.display = 'flex'; this.title.textContent = ''; this.desc.textContent = ''; this.tabs.innerHTML = ''; this.hint.textContent = '';
    this.camSel = null; this.root.classList.add('on'); this.open_ = true; this.game.setState('inspect'); cams.active = true; cams.t = 0; this.seen = new Set();
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* headless */ }   // free the cursor for the interface
    this.game.events.emit('cctv:open'); this.game.audio.play('click'); return new Promise((res) => { this.res = res; });
  }
  key(e) {
    if (!this.open_) return;
    if (['Escape', 'KeyE', 'KeyQ', 'Space'].includes(e.code)) { e.preventDefault(); this.close(); return; }
    if (this.mode === 'cctv') { if (e.code.startsWith('Digit')) { const n = Number(e.code.slice(5)); this.camSel = n >= 1 && n <= 4 ? n - 1 : null; } return; }
    if (e.code === 'Tab' || e.code === 'ArrowRight') { e.preventDefault(); this.select(this.idx + 1); } else if (e.code === 'ArrowLeft') this.select(this.idx - 1); else if (e.code === 'KeyR' || e.code === 'KeyF') this.targetFlip = this.targetFlip ? 0 : Math.PI;
  }
  close() {
    if (!this.open_) return; const wasCCTV = this.mode === 'cctv'; this.open_ = false; this.root.classList.remove('on'); this.panel.style.display = 'none'; this.game.cam.setFocus(false); this.game.world.cams.active = false;
    const r = this.res; this.res = null; this.game.setState('playing'); if (wasCCTV) this.game.lock(); this.game.audio.play(wasCCTV ? 'click' : 'paper', { volume: 0.5 }); r?.(this.seen); this.game.events.emit('inspect:close', this.seen);
  }
  update(dt) {
    if (!this.open_) return;
    if (this.mode === 'cctv') { this.drawCCTV(); return; }
    this.rot.x += (this.targetRot.x - this.rot.x) * Math.min(1, dt * 10); this.rot.y += (this.targetRot.y - this.rot.y) * Math.min(1, dt * 10); this.flip += ((this.targetFlip || 0) - this.flip) * Math.min(1, dt * 8);
    this.pivot.rotation.set(this.rot.x, this.rot.y + this.flip, 0); this.pivot.scale.setScalar(this.zoom); this.pivot.position.y = Math.sin(performance.now() * 0.001) * 0.002;
    this.r.render(this.scene, this.cam);
  }
  drawCCTV() {
    const cams = this.game.world.cams, x = this.cMain.getContext('2d'), W = 640, H = 400, sel = this.camSel;
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.imageSmoothingEnabled = true; cams.drawGrid(x, W, H, sel);
    // surveillance look: desaturation is baked into the feed; add vignette + scan band here
    const g = x.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.85); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const bandY = (performance.now() / 18) % (H + 60) - 30; x.fillStyle = 'rgba(255,255,255,.04)'; x.fillRect(0, bandY, W, 26);
    if (sel == null) { x.strokeStyle = 'rgba(255,255,255,.25)'; x.lineWidth = 1; x.beginPath(); x.moveTo(W / 2, 0); x.lineTo(W / 2, H); x.moveTo(0, H / 2); x.lineTo(W, H / 2); x.stroke(); }
    const c = sel != null ? cams.list[sel] : null;
    this.cInfo.textContent = c ? `CAM ${c.id} · ${c.name} — ${c.loc}` : 'ALL CAMERAS · 1–4 to enlarge';
    this.cClock.textContent = cams.clockStr(); this.cHead.textContent = 'SECURITY MONITOR · ● REC';
    this.cBtns.forEach((b, i) => { b.b.classList.toggle('cur', sel === i); b.c.getContext('2d').drawImage(cams.frames[i], 0, 0, 160, 100); });
    this.cAll.b.classList.toggle('cur', sel == null);
  }
}
