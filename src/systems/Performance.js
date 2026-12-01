/**
 * PerformanceManager: device tier detection, automatic quality (with hysteresis), dynamic resolution, frame-rate cap, shadow-caster LOD and a
 * development-only monitor (enable with ?debug in the URL, then F3 toggles it). Only RENDER settings change; simulation, story and audio never do.
 */
export const TIERS = ['low', 'medium', 'high'];
const LOW_GPU = /swiftshader|llvmpipe|software|mali-4|mali-t|adreno \(tm\) [2-4]\d\d|powervr|intel.*(hd|uhd) graphics (\d{3,4})\b|gma/i;
const HIGH_GPU = /nvidia|geforce|rtx|gtx|radeon rx|radeon pro|apple m\d|adreno \(tm\) [7-9]\d\d|mali-g7\d\d|mali-g[89]\d/i;

export function detectDevice() {
  let gpu = '';
  try { const c = document.createElement('canvas'), gl = c.getContext('webgl') || c.getContext('experimental-webgl'); const e = gl?.getExtension('WEBGL_debug_renderer_info'); gpu = e ? String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)) : ''; gl?.getExtension('WEBGL_lose_context')?.loseContext(); } catch (_) { /* ignore */ }
  const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
  const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 820);
  return { gpu, cores, mem, mobile };
}
export function detectTier(d = detectDevice(), mobileMode = d.mobile) {
  if (LOW_GPU.test(d.gpu)) return 'low';
  if (mobileMode) { if (d.mem <= 3 || d.cores <= 4) return 'low'; if (d.mem >= 6 && d.cores >= 8 && HIGH_GPU.test(d.gpu)) return 'high'; return 'medium'; }
  if (HIGH_GPU.test(d.gpu) && d.cores >= 6) return 'high';
  if (/intel/i.test(d.gpu) && d.cores <= 4) return 'low';
  return d.cores <= 2 ? 'low' : 'medium';
}

export class PerformanceManager {
  constructor(game) {
    this.game = game; this.dev = detectDevice(); this.maxTier = detectTier(this.dev, game.platform?.isMobile);
    this.ema = 16.7; this.samples = []; this.badWin = 0; this.goodWin = 0; this.lastChange = -99; this.lastTierChange = -999; this.upgraded = false; this.spikes = []; this.t = 0; this.grace = 3;
    this.debugOn = /[?&]debug\b/.test(location.search); this.panel = null; this.dyn = 1;
    window.addEventListener('keydown', (e) => { if (e.code === 'F3' && this.debugOn) { e.preventDefault(); this.togglePanel(); } });
    if (this.debugOn) this.togglePanel();
  }
  get auto() { return this.game.settings.qualityMode === 'auto'; }
  /** Resolve the quality tier to use right now (called before the renderer exists). */
  resolveInitial() { const s = this.game.settings; if (s.qualityMode === 'auto') s.quality = this.maxTier; else s.quality = s.qualityMode; return s.quality; }
  /** Target frame interval in ms for the cap preference; 0 = uncapped (the display refresh rate decides). */
  get capMs() { const c = this.game.settings.fpsCap; if (c === '30') return 1000 / 30; if (c === '60') return 1000 / 60; return this.game.platform?.isMobile ? 1000 / 60 : 0; }
  get targetFps() { const c = this.game.settings.fpsCap; return c === '30' ? 30 : 60; }
  frame(rawMs) {
    const g = this.game; if (g.state === 'paused' || g.state === 'loading' || document.hidden) { this.grace = 2.5; return; }
    this.t += rawMs / 1000; if (rawMs > 100) { this.spikes.push({ at: +this.t.toFixed(1), ms: Math.round(rawMs) }); if (this.spikes.length > 20) this.spikes.shift(); }
    if (this.grace > 0) { this.grace -= rawMs / 1000; return; }                                            // ignore hitches right after load / unpause
    this.ema += (Math.min(rawMs, 200) - this.ema) * 0.05; this.samples.push(Math.min(rawMs, 200));
    if (this.samples.length < 90) return;
    const avg = this.samples.reduce((a, b) => a + b, 0) / this.samples.length; this.samples.length = 0;
    const budget = 1000 / this.targetFps, bad = avg > budget * 1.3, good = avg < budget * 1.08;
    this.badWin = bad ? this.badWin + 1 : 0; this.goodWin = good ? this.goodWin + 1 : 0;
    if (this.badWin >= 1 && this.t - this.lastChange > 4) { this.lastChange = this.t; this.worse(); }
    else if (this.goodWin >= 6 && this.t - this.lastChange > 10 && this.dyn < 1) { this.lastChange = this.t; this.setDyn(Math.min(1, this.dyn + 0.05)); }
    else if (this.goodWin >= 25 && this.auto && !this.upgraded && this.dyn >= 1 && this.t - this.lastTierChange > 60) { const i = TIERS.indexOf(g.settings.quality); if (i < TIERS.indexOf(this.maxTier)) { this.upgraded = true; this.lastTierChange = this.t; this.setTier(TIERS[i + 1]); } }
  }
  worse() {
    const g = this.game, min = g.platform?.isMobile ? 0.55 : 0.65;
    if (this.dyn > min + 1e-6) { this.setDyn(Math.max(min, +(this.dyn - 0.1).toFixed(2))); return; }
    if (this.auto && this.t - this.lastTierChange > 20) { const i = TIERS.indexOf(g.settings.quality); if (i > 0) { this.lastTierChange = this.t; this.setTier(TIERS[i - 1]); this.setDyn(0.85); } }
  }
  setDyn(v) { this.dyn = v; this.game.renderer.dyn = v; this.game.renderer.resize(); }
  setTier(q) { this.game.settings.quality = q; this.game.renderer.applyQuality(q); this.game.saveSettings?.(); }
  togglePanel() {
    if (this.panel) { this.panel.remove(); this.panel = null; return; }
    const p = this.panel = document.createElement('pre'); p.style.cssText = 'position:fixed;left:6px;top:6px;z-index:9999;margin:0;padding:6px 8px;background:#000a;color:#8f8;font:11px/1.35 monospace;pointer-events:none;white-space:pre'; document.body.appendChild(p);
    this.timer = setInterval(() => { if (!this.panel) return clearInterval(this.timer); const g = this.game, r = g.renderer?.renderer, i = r?.info; if (!i) return;
      p.textContent = `FPS ${(1000 / this.ema).toFixed(0)}  frame ${this.ema.toFixed(1)}ms\nquality ${g.settings.quality}${this.auto ? ' (auto, max ' + this.maxTier + ')' : ''}\nres ${r.domElement.width}x${r.domElement.height}  dyn ${this.dyn.toFixed(2)}  pr ${r.getPixelRatio().toFixed(2)}\ncalls ${i.render.calls}  tris ${i.render.triangles}\ngeo ${i.memory.geometries}  tex ${i.memory.textures}\nGPU ${this.dev.gpu.slice(0, 44)}\nspikes ${this.spikes.map((s) => s.ms).join(',')}`; }, 500);
  }
}
