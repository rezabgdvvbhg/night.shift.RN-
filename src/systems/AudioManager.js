import { I18n } from '../i18n/I18n.js';
import { VOICE } from '../data/story/cast.js';

/**
 * Centralized audio manager. ALL sounds are procedurally synthesized with WebAudio (original, no third-party assets).
 * They are temporary placeholders (see docs/ASSET_STATUS.md). Real files dropped in public/assets/audio/sfx/<name>.mp3 or
 * public/assets/audio/voice/<audio id>.mp3 are used in preference when present.
 */
export class AudioManager {
  constructor(game) {
    this.game = game; this.ctx = null; this.ready = false; this.loops = {};
    this.vol = { master: game.settings.master, music: game.settings.music, sfx: game.settings.sfx };
    this.fileExists = new Map(); this.voiceNodes = new Set(); this.ttsOn = game.settings.tts;
    this.indoor = 1; this.rain = 0; this.wind = 0.25; this.musicLevel = 0; this.lightBuzz = 1;
    this._ringTimer = null; this.log = [];
  }
  init() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const ctx = this.ctx = new AC();
    this.master = ctx.createGain(); this.comp = ctx.createDynamicsCompressor();
    this.musicBus = ctx.createGain(); this.sfxBus = ctx.createGain(); this.outdoorBus = ctx.createGain();
    this.outdoorLP = ctx.createBiquadFilter(); this.outdoorLP.type = 'lowpass'; this.outdoorLP.frequency.value = 600;
    this.outdoorBus.connect(this.outdoorLP); this.outdoorLP.connect(this.sfxBus);
    this.musicBus.connect(this.master); this.sfxBus.connect(this.master); this.master.connect(this.comp); this.comp.connect(ctx.destination);
    this.applyVolumes();
    this.white = this.makeNoise('white'); this.brown = this.makeNoise('brown');
    this.ready = true;
    this.startAmbience();
  }
  resume() { this.ctx?.resume?.(); }
  applyVolumes() {
    if (!this.ctx) return;
    this.master.gain.value = this.vol.master; this.musicBus.gain.value = this.vol.music; this.sfxBus.gain.value = this.vol.sfx;
  }
  setVolume(kind, v) { this.vol[kind] = v; this.applyVolumes(); }
  makeNoise(type) {
    const ctx = this.ctx, len = ctx.sampleRate * 3, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (type === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    return b;
  }
  src(buf, loop = true) { const s = this.ctx.createBufferSource(); s.buffer = buf; s.loop = loop; return s; }
  gain(v = 1) { const g = this.ctx.createGain(); g.gain.value = v; return g; }
  filt(type, f, q = 1) { const b = this.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
  panner(pos) {
    const p = this.ctx.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse';
    p.refDistance = 1.5; p.rolloffFactor = 1.3; p.maxDistance = 60;
    if (p.positionX) { p.positionX.value = pos.x; p.positionY.value = pos.y ?? 1; p.positionZ.value = pos.z; } else p.setPosition(pos.x, pos.y ?? 1, pos.z);
    return p;
  }
  setPannerPos(p, pos) { if (p.positionX) { p.positionX.value = pos.x; p.positionY.value = pos.y ?? 1; p.positionZ.value = pos.z; } else p.setPosition(pos.x, pos.y ?? 1, pos.z); }
  setListener(pos, yaw) {
    if (!this.ctx) return; const l = this.ctx.listener, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    if (l.positionX) { l.positionX.value = pos.x; l.positionY.value = 1.6; l.positionZ.value = pos.z; l.forwardX.value = fx; l.forwardY.value = 0; l.forwardZ.value = fz; l.upX.value = 0; l.upY.value = 1; l.upZ.value = 0; }
    else { l.setPosition(pos.x, 1.6, pos.z); l.setOrientation(fx, 0, fz, 0, 1, 0); }
  }
  /** Output node for a sound: positional if pos given. */
  out(pos, outdoor = false) {
    const bus = outdoor ? this.outdoorBus : this.sfxBus;
    if (!pos) return bus;
    const p = this.panner(pos); p.connect(bus); return p;
  }
  tone(f, t, dur, { type = 'sine', vol = 0.2, to = null, dest, a = 0.005 } = {}) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05);
  }
  burst(t, dur, { type = 'bandpass', f = 1000, q = 1, vol = 0.3, to = null, dest, a = 0.003, brown = false } = {}) {
    const s = this.src(brown ? this.brown : this.white, false), fl = this.filt(type, f, q), g = this.ctx.createGain();
    if (to) fl.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(dest); s.start(t, Math.random() * 2, dur + 0.05);
  }

  /** One-shot sounds. opts: { pos, volume, outdoor } */
  play(name, opts = {}) {
    if (!this.ready) return null;
    const ctx = this.ctx, t = ctx.currentTime + (opts.delay || 0), v = opts.volume ?? 1;
    this.log.push(name); if (this.log.length > 60) this.log.shift();
    const dest = this.out(opts.pos, opts.outdoor);
    const B = (dur, o) => this.burst(t, dur, { dest, ...o, vol: (o.vol ?? 0.3) * v });
    const T = (f, dur, o = {}) => this.tone(f, t + (o.at || 0), dur, { dest, ...o, vol: (o.vol ?? 0.2) * v });
    if (name.startsWith('step_')) {
      const m = name.slice(5); const r = 0.85 + Math.random() * 0.3;
      if (m === 'tile') { B(0.07, { f: 1700 * r, q: 0.9, vol: 0.5 }); B(0.12, { type: 'lowpass', f: 220, vol: 0.35, brown: true }); }
      else if (m === 'concrete') { B(0.09, { f: 1100 * r, q: 0.7, vol: 0.45 }); B(0.1, { type: 'lowpass', f: 300, vol: 0.3, brown: true }); }
      else if (m === 'asphalt') { B(0.12, { f: 2400 * r, q: 0.5, vol: 0.4 }); B(0.1, { type: 'lowpass', f: 260, vol: 0.28, brown: true }); }
      else if (m === 'wet') { B(0.16, { f: 1500 * r, q: 0.5, vol: 0.4 }); B(0.2, { type: 'highpass', f: 3500, vol: 0.12 }); }
      else if (m === 'grass') { B(0.14, { type: 'lowpass', f: 900, vol: 0.28, brown: true }); }
      else { B(0.1, { type: 'lowpass', f: 500, vol: 0.28, brown: true }); }
      return;
    }
    switch (name) {
      case 'door_open': B(0.45, { type: 'lowpass', f: 400, to: 900, vol: 0.2 }); T(90, 0.35, { type: 'sawtooth', to: 140, vol: 0.05 }); B(0.08, { f: 1800, vol: 0.25 }); break;
      case 'door_close': B(0.12, { type: 'lowpass', f: 500, vol: 0.5, brown: true }); B(0.06, { f: 1500, vol: 0.3 }); T(70, 0.2, { vol: 0.25, to: 40 }); break;
      case 'glass_door_open': B(0.3, { f: 900, q: 0.6, vol: 0.12 }); B(0.06, { f: 2500, vol: 0.2 }); break;
      case 'glass_door_close': B(0.1, { f: 1300, vol: 0.3 }); T(180, 0.2, { vol: 0.12, to: 90 }); break;
      case 'bell': T(2093, 1.4, { vol: 0.18 }); T(2637, 1.1, { vol: 0.12, at: 0.12 }); T(3136, 0.8, { vol: 0.05, at: 0.12 }); break;
      case 'click': B(0.025, { f: 3000, q: 2, vol: 0.4 }); break;
      case 'switch': B(0.03, { f: 2200, q: 3, vol: 0.5 }); T(1400, 0.05, { type: 'square', vol: 0.06 }); break;
      case 'rustle': B(0.28, { type: 'bandpass', f: 3500, q: 0.4, vol: 0.09 }); break;
      case 'handle': B(0.12, { f: 1800, q: 1, vol: 0.2 }); T(220, 0.1, { type: 'triangle', vol: 0.05 }); break;
      case 'paper': B(0.35, { type: 'highpass', f: 2600, vol: 0.12 }); break;
      case 'bag': B(0.5, { type: 'highpass', f: 3200, vol: 0.18 }); B(0.3, { f: 5000, q: 0.5, vol: 0.1 }); break;
      case 'thud': T(60, 0.25, { vol: 0.5, to: 35 }); B(0.1, { type: 'lowpass', f: 300, vol: 0.4, brown: true }); break;
      case 'creak': T(140, 0.9, { type: 'sawtooth', vol: 0.05, to: 190 }); T(380, 0.8, { type: 'sawtooth', vol: 0.025, to: 300 }); break;
      case 'register': T(1500, 0.05, { type: 'square', vol: 0.07 }); T(2000, 0.07, { type: 'square', vol: 0.07, at: 0.06 }); B(0.2, { f: 700, q: 0.6, vol: 0.2, to: 300 }); break;
      case 'drawer': B(0.18, { type: 'lowpass', f: 700, vol: 0.4 }); B(0.4, { f: 4000, q: 2, vol: 0.12 }); break;
      case 'coffee': B(2.2, { type: 'bandpass', f: 1600, q: 0.8, vol: 0.12 }); B(2.2, { type: 'lowpass', f: 300, vol: 0.2, brown: true }); break;
      case 'beep': T(2400, 0.12, { type: 'square', vol: 0.06 }); T(2400, 0.12, { type: 'square', vol: 0.06, at: 0.2 }); T(2400, 0.12, { type: 'square', vol: 0.06, at: 0.4 }); break;
      case 'mw_door_open': B(0.07, { f: 2200, q: 3, vol: 0.35 }); B(0.16, { type: 'lowpass', f: 500, vol: 0.25, brown: true }); T(160, 0.12, { type: 'triangle', vol: 0.06, to: 110 }); break;
      case 'mw_door_close': B(0.05, { type: 'lowpass', f: 700, vol: 0.55, brown: true }); B(0.04, { f: 3000, q: 4, vol: 0.3 }); T(120, 0.1, { vol: 0.2, to: 70 }); break;
      case 'mw_hum': B(1.1, { type: 'lowpass', f: 420, vol: 0.14, brown: true }); T(100, 1.1, { type: 'sawtooth', vol: 0.035 }); T(200, 1.1, { type: 'square', vol: 0.012 }); break;
      case 'mw_key': B(0.02, { f: 3400, q: 3, vol: 0.25 }); T(1800, 0.03, { type: 'square', vol: 0.03 }); break;
      case 'grind': B(1.6, { type: 'bandpass', f: 900, q: 1.2, vol: 0.2, a: 0.05 }); B(1.6, { type: 'lowpass', f: 200, vol: 0.25, brown: true }); T(90, 1.5, { type: 'sawtooth', vol: 0.04 }); break;
      case 'pour': B(0.7, { type: 'bandpass', f: 2600, q: 0.7, vol: 0.09 }); B(0.7, { type: 'lowpass', f: 350, vol: 0.12, brown: true }); break;
      case 'cup_set': B(0.05, { f: 1400, q: 2, vol: 0.2 }); B(0.07, { type: 'lowpass', f: 400, vol: 0.2, brown: true }); break;
      case 'register_open': B(0.05, { f: 1800, q: 2, vol: 0.3 }); T(1500, 0.3, { type: 'triangle', vol: 0.05, to: 1500 }); B(0.2, { type: 'lowpass', f: 600, vol: 0.2, brown: true, a: 0.02 }); break;
      case 'scan_beep': T(1900, 0.09, { type: 'square', vol: 0.05 }); break;
      case 'box_open': B(0.25, { type: 'highpass', f: 1800, vol: 0.12 }); B(0.15, { type: 'lowpass', f: 300, vol: 0.2, brown: true }); break;
      case 'scrub': B(0.22, { type: 'bandpass', f: 1800, q: 0.5, vol: 0.12, a: 0.05 }); break;
      case 'microwave': B(1.6, { type: 'lowpass', f: 500, vol: 0.12, brown: true }); T(120, 1.6, { type: 'sawtooth', vol: 0.04 }); break;
      case 'can': B(0.08, { f: 4000, q: 3, vol: 0.2 }); T(900, 0.12, { type: 'triangle', vol: 0.06, to: 500 }); break;
      case 'fridge_door': B(0.15, { type: 'lowpass', f: 900, vol: 0.3 }); B(0.5, { f: 2500, q: 0.5, vol: 0.05 }); break;
      case 'fridge_odd': for (let i = 0; i < 9; i++) B(0.09, { type: 'bandpass', f: 180 + Math.random() * 90, q: 2, vol: 0.5 }); T(48, 1.6, { type: 'sawtooth', vol: 0.12, to: 36 }); B(1.4, { type: 'bandpass', f: 600, q: 3, vol: 0.06 }); break;
      case 'text_buzz': for (let i = 0; i < 3; i++) T(150, 0.14, { type: 'square', vol: 0.12, at: i * 0.22 }); break;
      case 'phone_pickup': B(0.1, { f: 1200, vol: 0.3 }); T(300, 0.08, { type: 'triangle', vol: 0.1 }); break;
      case 'phone_hangup': B(0.08, { f: 1000, vol: 0.3 }); T(380, 0.1, { type: 'triangle', vol: 0.08 }); T(420, 0.35, { type: 'sine', vol: 0.05, at: 0.12 }); break;
      case 'radio_static': B(1.2, { type: 'bandpass', f: 2400, q: 0.4, vol: 0.1 }); break;
      case 'radio_chirp': B(0.12, { type: 'bandpass', f: 1800, q: 1, vol: 0.2 }); T(1200, 0.08, { type: 'sine', vol: 0.08 }); B(0.5, { type: 'bandpass', f: 2200, q: 0.3, vol: 0.06, a: 0.2 }); break;
      case 'cuffs': B(0.04, { f: 3800, q: 4, vol: 0.6 }); B(0.04, { f: 3000, q: 4, vol: 0.6, }); T(2400, 0.04, { type: 'square', vol: 0.06, at: 0.1 }); B(0.05, { f: 4200, q: 4, vol: 0.5 }); break;
      case 'car_door': B(0.1, { type: 'lowpass', f: 600, vol: 0.6, brown: true }); B(0.05, { f: 1800, q: 2, vol: 0.3 }); T(90, 0.22, { vol: 0.3, to: 45 }); break;
      case 'pump_click': B(0.04, { f: 2800, q: 3, vol: 0.5 }); break;
      case 'keys': for (let i = 0; i < 5; i++) B(0.05, { f: 4000 + Math.random() * 2500, q: 5, vol: 0.18 }); break;
      case 'thunder': B(3.5, { type: 'lowpass', f: 160, to: 50, vol: 1.1, a: 0.5, brown: true }); break;
      case 'skid': B(1.8, { type: 'bandpass', f: 2600, q: 6, vol: 0.28, to: 1400, a: 0.2 }); B(1.8, { type: 'highpass', f: 3500, vol: 0.1, a: 0.3 }); break;
      case 'crash': B(0.18, { type: 'lowpass', f: 450, vol: 1.0, brown: true }); T(55, 0.5, { vol: 0.7, to: 28 }); B(0.9, { type: 'highpass', f: 4500, vol: 0.22, a: 0.01 }); for (let i = 0; i < 7; i++) B(0.06, { f: 3000 + Math.random() * 4000, q: 4, vol: 0.2 }); break;
      case 'siren': { // two-tone wail that swells and recedes (Doppler-ish), ~9 s
        const o = ctx.createOscillator(), gn = ctx.createGain(), lp = this.filt('lowpass', 2200); o.type = 'sawtooth';
        for (let i = 0; i < 18; i++) o.frequency.setValueAtTime(i % 2 ? 700 : 1000, t + i * 0.5), o.frequency.linearRampToValueAtTime(i % 2 ? 1000 : 700, t + i * 0.5 + 0.48);
        gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(0.16 * v, t + 3.5); gn.gain.linearRampToValueAtTime(0.0001, t + 9);
        o.connect(lp); lp.connect(gn); gn.connect(dest); o.start(t); o.stop(t + 9.1); break; }
      default: break;
    }
  }
  playFile(name, opts = {}) { /* hook for authored files: public/assets/audio/sfx/<name>.mp3 */ }

  // ---------- Telephone ----------
  startRing(pos) {
    this.stopRing(); if (!this.ready) return;
    const ring = () => {
      const t = this.ctx.currentTime, dest = this.out(pos);
      for (let k = 0; k < 2; k++) for (let i = 0; i < 8; i++) {
        const at = t + k * 0.5 + i * 0.05;
        this.tone(1420, at, 0.045, { type: 'square', vol: 0.07, dest }); this.tone(1880, at + 0.0, 0.045, { type: 'square', vol: 0.05, dest });
      }
    };
    ring(); this._ringTimer = setInterval(ring, 3000);
  }
  stopRing() { if (this._ringTimer) clearInterval(this._ringTimer); this._ringTimer = null; }

  // ---------- Looping ambience ----------
  startAmbience() {
    const c = this.ctx, L = this.loops;
    const mk = (n) => (L[n] = { gain: this.gain(0) });
    // refrigerator hum (positional at coolers)
    { const l = mk('fridge'), p = this.panner({ x: -6.4, y: 1.2, z: 1.0 }); l.pan = p;
      const o1 = c.createOscillator(); o1.type = 'sine'; o1.frequency.value = 58; const o2 = c.createOscillator(); o2.type = 'sawtooth'; o2.frequency.value = 116.4; const lp = this.filt('lowpass', 260);
      const g2 = this.gain(0.35); o1.connect(l.gain); o2.connect(g2); g2.connect(lp); lp.connect(l.gain); l.gain.connect(p); p.connect(this.sfxBus); o1.start(); o2.start(); l.base = 0.11; l.gain.gain.value = l.base; }
    // fluorescent buzz
    { const l = mk('buzz'), p = this.panner({ x: 1.0, y: 2.8, z: 1.0 }); l.pan = p;
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 120; const bp = this.filt('bandpass', 1800, 4); const n = this.src(this.white); const hp = this.filt('highpass', 6000);
      const gn = this.gain(0.1); o.connect(bp); bp.connect(l.gain); n.connect(hp); hp.connect(gn); gn.connect(l.gain); l.gain.connect(p); p.connect(this.sfxBus); o.start(); n.start(); l.base = 0.018; l.gain.gain.value = l.base; }
    // air conditioning
    { const l = mk('ac'), p = this.panner({ x: 2.5, y: 2.8, z: -1.0 }); l.pan = p; const n = this.src(this.brown); const lp = this.filt('lowpass', 520);
      const lfo = c.createOscillator(); lfo.frequency.value = 0.07; const lg = this.gain(120); lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
      n.connect(lp); lp.connect(l.gain); l.gain.connect(p); p.connect(this.sfxBus); n.start(); l.base = 0.22; l.gain.gain.value = l.base; }
    // wind (outdoor bus, muffled when indoors)
    { const l = mk('wind'); const n = this.src(this.brown); const bp = this.filt('bandpass', 500, 0.7); const lfo = c.createOscillator(); lfo.frequency.value = 0.11; const lg = this.gain(260); lfo.connect(lg); lg.connect(bp.frequency); lfo.start();
      const lfo2 = c.createOscillator(); lfo2.frequency.value = 0.19; const lg2 = this.gain(0.1); lfo2.connect(lg2); lg2.connect(l.gain.gain); lfo2.start();
      n.connect(bp); bp.connect(l.gain); l.gain.connect(this.outdoorBus); n.start(); l.gain.gain.value = 0.2; }
    // rain
    { const l = mk('rain'); const n = this.src(this.white); const hp = this.filt('highpass', 1400); const lp = this.filt('lowpass', 9000); n.connect(hp); hp.connect(lp); lp.connect(l.gain); l.gain.connect(this.outdoorBus); n.start(); l.gain.gain.value = 0; }
    // pump electrics (positional)
    { const l = mk('pump'), p = this.panner({ x: 0, y: 1.2, z: 12.5 }); l.pan = p; const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = 100; const o2 = c.createOscillator(); o2.type = 'triangle'; o2.frequency.value = 200.3; const g2 = this.gain(0.3);
      o.connect(l.gain); o2.connect(g2); g2.connect(l.gain); l.gain.connect(p); p.connect(this.outdoorBus); o.start(); o2.start(); l.gain.gain.value = 0.02; }
    // music drone (silent by default - silence matters)
    { const l = mk('drone'); const o1 = c.createOscillator(), o2 = c.createOscillator(), o3 = c.createOscillator(); o1.type = o2.type = 'sawtooth'; o3.type = 'sine';
      o1.frequency.value = 55; o2.frequency.value = 55.7; o3.frequency.value = 82.4; const lp = this.filt('lowpass', 220); const lfo = c.createOscillator(); lfo.frequency.value = 0.05; const lg = this.gain(90); lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
      o1.connect(lp); o2.connect(lp); o3.connect(lp); lp.connect(l.gain); l.gain.connect(this.musicBus); o1.start(); o2.start(); o3.start(); l.gain.gain.value = 0; }
    this.scheduleTraffic();
    this.tickAmbience(0);
  }
  scheduleTraffic() {
    const go = () => {
      if (!this.ready) return;
      if (this.game.state === 'playing' && Math.random() > (this.game.story?.nightProgress ?? 0) * 0.5) this.carPass({ far: true });
      const np = this.game.story?.nightProgress ?? 0; this._traffic = setTimeout(go, (22000 + Math.random() * 30000) * (1 + np * 2.2));   // traffic thins out as the night deepens
    };
    this._traffic = setTimeout(go, 12000 + Math.random() * 12000);
  }
  carPass({ far = true, dir = 1 } = {}) {
    if (!this.ready) return; const c = this.ctx, t = c.currentTime, dur = far ? 5 : 3, side = Math.random() < 0.5 ? -1 : 1;
    const p = this.panner({ x: -60 * side, y: 1, z: 28 }); const g = this.gain(0); p.connect(this.outdoorBus);
    const n = this.src(this.brown, false); const bp = this.filt('bandpass', 400, 0.8); n.connect(bp); bp.connect(g); g.connect(p);
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 48; const lp = this.filt('lowpass', 200); o.connect(lp); lp.connect(g);
    const set = (x) => this.setPannerPos(p, { x, y: 1, z: 28 });
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(far ? 0.5 : 0.9, t + dur * 0.5); g.gain.linearRampToValueAtTime(0, t + dur);
    n.start(t, Math.random() * 2, dur + 0.2); o.start(t); o.stop(t + dur + 0.2);
    const t0 = performance.now(); const iv = setInterval(() => { const k = (performance.now() - t0) / 1000 / dur; if (k >= 1) { clearInterval(iv); p.disconnect(); return; } set(side * -60 + side * 120 * k); bp.frequency.value = 300 + 300 * Math.sin(k * 3.1); }, 60);
  }
  /** Engine for vehicles; returns controller. kind: truck | cruiser | sedan */
  startEngine(kind = 'sedan', pos = { x: 0, y: 1, z: 20 }) {
    if (!this.ready) return { update() {}, stop() {} };
    const c = this.ctx, base = kind === 'truck' ? 38 : kind === 'cruiser' ? 46 : 52, p = this.panner(pos), g = this.gain(0);
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = base; const o2 = c.createOscillator(); o2.type = 'square'; o2.frequency.value = base / 2; const lp = this.filt('lowpass', 260);
    const n = this.src(this.brown); const nb = this.filt('lowpass', 420); const ng = this.gain(0.6);
    o.connect(lp); o2.connect(lp); lp.connect(g); n.connect(nb); nb.connect(ng); ng.connect(g); g.connect(p); p.connect(this.outdoorBus);
    o.start(); o2.start(); n.start(); g.gain.setTargetAtTime(0.3, c.currentTime, 0.4);
    return {
      update: (pp, speed) => { this.setPannerPos(p, { x: pp.x, y: 1, z: pp.z }); const r = Math.min(1, speed / 8); o.frequency.setTargetAtTime(base * (1 + r * 1.6), c.currentTime, 0.2); o2.frequency.setTargetAtTime(base / 2 * (1 + r * 1.6), c.currentTime, 0.2); lp.frequency.setTargetAtTime(240 + r * 260, c.currentTime, 0.2); },
      stop: (fade = 1.2) => { g.gain.setTargetAtTime(0, c.currentTime, fade / 3); setTimeout(() => { try { o.stop(); o2.stop(); n.stop(); p.disconnect(); } catch (e) { /* ignore */ } }, fade * 1500); }
    };
  }
  tickAmbience(dt) {
    if (!this.ready) return;
    const t = this.ctx.currentTime, L = this.loops;
    // Indoor/outdoor muffling.
    const g = this.game, doorOpen = g.world?.frontDoor?.openAmount > 0.3 ? 1 : 0;
    const inside = g.player && g.world?.zoneAt(g.player.pos.x, g.player.pos.z) !== 'outside' ? 1 : 0;
    const cutoff = inside ? (doorOpen ? 2800 : 650) : 9000;
    this.outdoorLP.frequency.setTargetAtTime(cutoff, t, 0.25);
    L.rain.gain.gain.setTargetAtTime(this.rain * 0.28, t, 0.5);
    L.wind.gain.gain.setTargetAtTime(this.wind * 0.35, t, 0.8);
    L.drone.gain.gain.setTargetAtTime(this.musicLevel * 0.22, t, 1.5);
    L.buzz.gain.gain.setTargetAtTime(L.buzz.base * this.lightBuzz, t, 0.03);
    // Keep the fridge hum slightly alive.
    L.fridge.gain.gain.setTargetAtTime(L.fridge.base * (0.9 + Math.sin(performance.now() * 0.0004) * 0.1), t, 0.2);
  }
  setMusic(v) { this.musicLevel = v; }
  setWeather(rain, wind) { if (rain !== undefined) this.rain = rain; if (wind !== undefined) this.wind = wind; }

  // ---------- Voice / dialogue audio ----------
  /** Voice manifest: { clips: { <audio id>: { dur, speaker } } }. Durations come from the real recordings and drive subtitle timing. */
  async loadVoiceManifest() {
    if (this.vm) return this.voiceManifest;
    this.vm = { en: {}, fa: {} };
    for (const [lang, dir] of [['en', 'voice'], ['fa', 'voice_fa']]) {
      try { const r = await fetch(`/assets/audio/${dir}/manifest.json`); this.vm[lang] = r.ok ? (await r.json()).clips || {} : {}; } catch (e) { this.vm[lang] = {}; }   // a missing language pack just means subtitles only
    }
    return this.voiceManifest;
  }
  /** Manifest of the currently selected voice language. */
  get voiceManifest() { return this.vm ? this.vm[I18n.voice] || {} : null; }
  voiceDir() { return I18n.voice === 'fa' ? 'voice_fa' : 'voice'; }
  voiceInfo(id) { return id && this.vm ? (this.vm[I18n.voice] || {})[id] || null : null; }
  /** Real duration (s) of the recording for a dialogue line, or null when the line has no recording. */
  voiceDur(id) { return this.voiceInfo(id)?.dur ?? null; }
  async fileFor(id) {
    if (!id) return null;
    if (this.voiceInfo(id)) return `/assets/audio/${this.voiceDir()}/${id}.mp3`;
    return null;   // no recording in this language: subtitle only
    if (this.fileExists.has(id)) return this.fileExists.get(id);
    let url = null;   // optional extra files dropped in later (not in the manifest)
    for (const ext of ['mp3', 'ogg', 'wav']) {
      try { const u = `/assets/audio/voice/${id}.${ext}`; const r = await fetch(u, { method: 'HEAD' }); const ct = r.headers.get('content-type') || ''; if (r.ok && /audio|ogg|octet/.test(ct)) { url = u; break; } } catch (e) { /* none */ }
    }
    this.fileExists.set(id, url); return url;
  }
  /** Warm the browser cache for upcoming lines so playback starts without a gap. */
  preloadVoices(ids) {
    this.preloaded ||= new Map();
    for (const id of ids) { if (!id || this.preloaded.has(I18n.voice + id) || !this.voiceInfo(id)) continue; const a = new Audio(); a.preload = 'auto'; a.src = `/assets/audio/${this.voiceDir()}/${id}.mp3`; this.preloaded.set(I18n.voice + id, a); }
  }
  /**
   * Plays the recorded voice of a line. Only one voice at a time (a new line stops the previous one), never twice for the same id within 1.5 s.
   * Recorded lines never use text-to-speech; only lines without any recording fall back to the placeholder TTS (if enabled in Settings).
   * opts: { phone, pos } — phone applies a telephone band-pass; pos gives the voice a 3D position (speaker in the room).
   */
  async speak(line, speakerKey, duration, { phone = false, pos = null } = {}) {
    const handle = { stop() {}, kind: 'none', id: line.audio };
    if (!this.ready) return handle;
    const now = performance.now(); this.voiceLog ||= [];
    if (this.lastVoice && this.lastVoice.id === line.audio && now - this.lastVoice.t < 1500) { this.voiceLog.push({ id: line.audio, skipped: 'duplicate' }); return handle; }
    const info = this.voiceInfo(line.audio);
    if (info && info.speaker !== speakerKey) { console.warn('[voice] speaker mismatch, not playing', line.audio, info.speaker, speakerKey); this.voiceLog.push({ id: line.audio, skipped: 'speaker mismatch' }); return handle; }
    this.stopVoices();
    const url = await this.fileFor(line.audio);
    if (url) {
      try {
        const el = new Audio(url); el.preload = 'auto'; const node = this.ctx.createMediaElementSource(el); const g = this.gain((phone ? 1.35 : 1.15) * (info?.gain ?? 1));
        let tail = node;
        if (phone) { const hp = this.filt('highpass', 320, 0.7), lp = this.filt('lowpass', 3300, 0.7); node.connect(hp); hp.connect(lp); tail = lp; }
        tail.connect(g); g.connect(pos && !phone ? this.out(pos) : this.voiceBus());
        const rec = { el, id: line.audio, t: now }; this.lastVoice = rec; this.activeVoice = rec;
        el.addEventListener('ended', () => { if (this.activeVoice === rec) this.activeVoice = null; });
        await el.play(); this.voiceLog.push({ id: line.audio, kind: 'file', t: Math.round(now) });
        handle.stop = () => { el.pause(); if (this.activeVoice === rec) this.activeVoice = null; }; handle.kind = 'file'; return handle;
      } catch (e) { this.voiceLog.push({ id: line.audio, error: String(e && e.message || e) }); /* fall through to text only */ }
    }
    if (!info && this.ttsOn && 'speechSynthesis' in window && line.text && !/^\(/.test(line.text)) {
      try {
        const u = new SpeechSynthesisUtterance(line.text.replace(/[—…]/g, ', ')); const v = VOICE[speakerKey] || VOICE.daniel;
        u.pitch = v.pitch; const est = Math.max(1, line.text.length / 14); u.rate = Math.min(1.6, Math.max(0.7, v.rate * est / Math.max(duration, 1)));
        u.volume = Math.min(1, this.vol.master * Math.max(0.2, this.vol.sfx)); u.lang = 'en-US';
        const vs = speechSynthesis.getVoices().filter((x) => /en[-_]US/i.test(x.lang)); if (vs.length) u.voice = vs[(speakerKey || '').length % vs.length];
        speechSynthesis.speak(u); handle.stop = () => speechSynthesis.cancel(); handle.kind = 'tts'; this.voiceLog.push({ id: line.audio, kind: 'tts' });
      } catch (e) { /* ignore */ }
    }
    return handle;
  }
  /** Dry voice bus (not low-passed when the player is outside), slightly above effects so dialogue stays clear. */
  voiceBus() { return this.sfxBus; }
  pauseVoices() { try { this.activeVoice?.el.pause(); speechSynthesis?.pause?.(); } catch (e) { /* */ } }
  resumeVoices() { try { if (this.activeVoice && !this.activeVoice.el.ended) this.activeVoice.el.play(); speechSynthesis?.resume?.(); } catch (e) { /* */ } }
  stopVoices() { try { this.activeVoice?.el.pause(); this.activeVoice = null; speechSynthesis?.cancel?.(); } catch (e) { /* */ } }
}
