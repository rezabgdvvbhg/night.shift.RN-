import * as THREE from 'three';
import { clamp, damp } from '../game/utils.js';

/** Expression parameter vector: browRaise L/R (-1..1), tilt (+angry / -sad), lid openness (0..1.4), jaw (0..1), smile (-1..1), gazeDown (0..1). */
const BASE = () => ({ raiseL: 0, raiseR: 0, tilt: 0, lid: 1, jaw: 0, smile: 0, gazeDown: 0 });

// Built-in presets for names that a character JSON lists without parameters (facial_animations: [...]).
const PRESETS = {
  neutral: {}, speaking: { jaw: 0.15 }, focused: { tilt: 0.25, lid: 0.9 }, looking_sideways: {}, looking_down: { gazeDown: 0.6, lid: 0.8 }, looking_at_player: {},
  angry: { raiseL: -0.5, raiseR: -0.5, tilt: 0.85, lid: 0.85, smile: -0.2 }, suspicious: { raiseL: 0.35, raiseR: -0.1, tilt: 0.3, lid: 0.7 },
  concerned: { raiseL: 0.3, raiseR: 0.3, tilt: -0.5, lid: 1, smile: -0.35 }, worried: { raiseL: 0.45, raiseR: 0.45, tilt: -0.55, lid: 1.1, jaw: 0.1, smile: -0.2 },
  sad: { raiseL: 0.2, raiseR: 0.2, tilt: -0.9, lid: 0.8, smile: -0.5, gazeDown: 0.3 }, surprised: { raiseL: 1, raiseR: 1, lid: 1.35, jaw: 0.5 },
  gentle_smile: { smile: 0.5, lid: 0.9 }, warm_laugh: { smile: 1, lid: 0.7, jaw: 0.35 }, friendly: { smile: 0.55, lid: 0.95 }, subtle_smile: { smile: 0.3 },
  confused: { raiseL: 0.7, raiseR: 0.1, tilt: 0.2, lid: 0.85, jaw: 0.15 }, fear: { raiseL: 0.9, raiseR: 0.9, tilt: -0.35, lid: 1.4, jaw: 0.3, smile: -0.2 },
  shock: { raiseL: 1, raiseR: 1, lid: 1.4, jaw: 0.8 }, serious: { tilt: 0.25, lid: 0.95, smile: -0.05 }, questioning: { raiseL: 0.6, raiseR: 0, lid: 1, jaw: 0.1 },
  determined: { tilt: 0.45, lid: 0.95, smile: -0.1 }, grief: { raiseL: 0.2, raiseR: 0.2, tilt: -1, lid: 0.7, smile: -0.6, gazeDown: 0.5 }, exhausted: { lid: 0.62, gazeDown: 0.35, smile: -0.1 },
  anger: { raiseL: -0.5, raiseR: -0.5, tilt: 0.85, lid: 0.85, smile: -0.2 }
};
const ALIAS = { friendly: ['friendly', 'gentle_smile', 'subtle_smile'], gentle_smile: ['gentle_smile', 'subtle_smile', 'friendly'], subtle_smile: ['subtle_smile', 'gentle_smile', 'friendly'], anger: ['anger', 'angry'], angry: ['angry', 'anger'], determined: ['determined', 'serious', 'focused'], grief: ['grief', 'sad'], sad: ['sad', 'grief', 'concerned'], fear: ['fear', 'worried'], worried: ['worried', 'concerned', 'fear'], concerned: ['concerned', 'worried'] };

/** Parse the JSON token strings (e.g. "slightly_raised_and_tensed") into an expression vector. */
export function parseExpression(def) {
  const e = BASE(); const b = String(def.eyebrows ?? ''), ey = String(def.eyes ?? ''), m = String(def.mouth ?? '');
  const amt = b.includes('fully') ? 1 : b.includes('slightly') ? 0.4 : b.includes('strongly') ? 1 : 0.75;
  if (b.includes('inner')) { e.raiseL = e.raiseR = 0.25; e.tilt = -0.9; }
  else if (b.includes('raised')) {
    e.raiseL = e.raiseR = amt; if (b.includes('asymmetric')) e.raiseR = amt * 0.1; if (b.includes('one_')) e.raiseR = 0;
  }
  if (b.includes('lowered')) { e.raiseL = e.raiseR = -amt * 0.6; e.tilt = amt * 0.85; }
  if (b.includes('tensed')) e.tilt += b.includes('raised') ? -0.35 : 0.35;
  if (ey.includes('wide')) e.lid = 1.38; else if (ey.includes('narrow')) e.lid = 0.68; else if (ey.includes('heavy')) e.lid = 0.62;
  else if (ey.includes('soft') || ey.includes('warm')) e.lid = 0.9; else if (ey.includes('intense') || ey.includes('direct') || ey.includes('focused')) e.lid = 0.92;
  if (ey.includes('downward') || ey.includes('downcast')) e.gazeDown = 0.5;
  if (def.eyelids === 'heavy') e.lid = 0.62; if (def.eyes === 'tired_direct_gaze') { e.lid = 0.75; }
  if (String(def.jaw ?? '').includes('dropped')) e.jaw = 1; else if (m.includes('slightly_open')) e.jaw = 0.25; else if (m.includes('open')) e.jaw = 0.6;
  if (m.includes('frown')) e.smile = -0.5; else if (m.includes('smile')) e.smile = 0.45; else if (m.includes('tight') || m.includes('firm')) e.smile = -0.1;
  const k = def.intensity ?? 1; const out = BASE();
  for (const key of Object.keys(out)) out[key] = key === 'lid' ? 1 + (e[key] - 1) * Math.min(1, k + 0.2) : e[key] * Math.min(1, k + 0.15);
  return out;
}

/** Procedural viseme-ish lip sync track from text + duration (no audio analysis required; replaced by amplitude when real voice audio plays). */
export function makeLipSyncTrack(text, duration) {
  const words = text.split(/\s+/).filter(Boolean); const events = []; let total = 0;
  const units = words.map((w) => { const syl = Math.max(1, (w.toLowerCase().match(/[aeiouy]+/g) || []).length); const pause = /[.,;:!?—…-]$/.test(w) ? (/[.!?…]$/.test(w) ? 1.6 : 0.8) : 0; total += syl + pause; return { w, syl, pause }; });
  const unit = (duration * 0.96) / Math.max(1, total); let t = 0;
  for (const u of units) {
    for (let i = 0; i < u.syl; i++) { const v = /[ou]/i.test(u.w) ? 'round' : /[ie]/i.test(u.w) ? 'wide' : 'open'; events.push({ t, d: unit * 0.9, a: 0.35 + Math.random() * 0.6, v }); t += unit; }
    t += u.pause * unit;
  }
  return { duration, events, at(time) {
    for (const e of events) if (time >= e.t && time < e.t + e.d) { const k = (time - e.t) / e.d; return { open: e.a * Math.sin(Math.PI * k), shape: e.v }; }
    return { open: 0, shape: 'open' };
  } };
}

export class FacialAnimation {
  constructor(face, profile) {
    this.f = face; this.p = profile; this.cur = BASE(); this.tar = BASE(); this.speed = 6;
    this.nextBlink = 1 + Math.random() * 3; this.blinkT = -1; this.speech = null; this.speechT = 0; this.mouth = 0; this.shape = 'open';
    this.exprName = 'neutral'; this.holdUntil = 0; this.eyeYaw = 0; this.eyePitch = 0; this.eyeTargetYaw = 0; this.eyeTargetPitch = 0; this.sacc = 0; this.unblinking = false;
    this.defs = {};
    for (const [name, def] of Object.entries(profile.expressions ?? {})) this.defs[name] = parseExpression(def);
  }
  has(name) { return !!(this.defs[name] || PRESETS[name]); }
  set(name, { dur = 0, speed = 6 } = {}) {
    const names = ALIAS[name] || [name]; let v = null;
    for (const n of names) { if (this.defs[n]) { v = this.defs[n]; this.exprName = n; break; } if ((this.p.exprNames ?? []).includes(n) || PRESETS[n]) { v = { ...BASE(), ...PRESETS[n] }; this.exprName = n; break; } }
    if (!v) { v = { ...BASE(), ...(PRESETS[name] || {}) }; this.exprName = name; }
    this.tar = { ...BASE(), ...v }; this.speed = speed; this.holdUntil = dur > 0 ? performance.now() + dur * 1000 : 0;
    this.baseName = dur > 0 ? this.baseName : name;
  }
  speak(track) { this.speech = track; this.speechT = 0; }
  stopSpeech() { this.speech = null; }
  blink() { if (this.blinkT < 0) this.blinkT = 0; }
  update(dt) {
    if (this.holdUntil && performance.now() > this.holdUntil) { this.holdUntil = 0; this.set(this.baseName || 'neutral'); }
    const c = this.cur, t = this.tar, k = this.speed;
    for (const key of Object.keys(c)) c[key] = damp(c[key], t[key], k, dt);
    // blink
    this.nextBlink -= dt; if (this.nextBlink <= 0 && this.blinkT < 0 && !this.unblinking) { this.blinkT = 0; this.nextBlink = 2 + Math.random() * 4.5; }
    let blink = 0;
    if (this.blinkT >= 0) { this.blinkT += dt; const u = this.blinkT / 0.17; blink = u < 0.5 ? u * 2 : (u < 1 ? (1 - u) * 2 : 0); if (u >= 1) this.blinkT = -1; }
    // lip sync
    let open = 0, round = 0;
    if (this.speech) { this.speechT += dt; if (this.speechT > this.speech.duration) this.speech = null; else { const s = this.speech.at(this.speechT); open = s.open; round = s.shape === 'round' ? 1 : s.shape === 'wide' ? -1 : 0; } }
    this.mouth = damp(this.mouth, open, 22, dt); this.shape = damp(this.shape === 'open' ? 0 : this.shape, round, 14, dt);
    // eye saccades
    this.sacc -= dt; if (this.sacc <= 0) { this.sacc = 0.6 + Math.random() * 2.4; this.sx = (Math.random() - 0.5) * 0.05; this.sy = (Math.random() - 0.5) * 0.035; }
    this.eyeYaw = damp(this.eyeYaw, this.eyeTargetYaw + (this.sx || 0), 18, dt); this.eyePitch = damp(this.eyePitch, this.eyeTargetPitch + (this.sy || 0) - c.gazeDown * 0.25, 18, dt);
    const F = this.f, lidOpen = Math.max(0, c.lid * (1 - blink * 0.98));
    for (const side of ['L', 'R']) {
      F['lid' + side].rotation.x = -1.05 * clamp(lidOpen, 0, 1.45);
      const br = F['brow' + side], raise = side === 'L' ? c.raiseL : c.raiseR, sgn = side === 'L' ? 1 : -1;
      br.position.y = br.userData.y0 + raise * 0.0085 * br.userData.s; br.rotation.z = sgn * c.tilt * 0.34 + (br.userData.rz0 || 0);
      br.position.x = br.userData.x0 - sgn * Math.max(0, c.tilt) * 0.0025 * br.userData.s;
      F['eye' + side].rotation.set(this.eyePitch, this.eyeYaw, 0);
    }
    const jaw = clamp(c.jaw + this.mouth * 0.75, 0, 1.2);
    F.jaw.rotation.x = jaw * 0.16; F.lipU.position.y = F.lipU.userData.y0 + jaw * 0.0015 * F.lipU.userData.s;
    const wide = (1 - 0.35 * Math.max(0, this.shape)) * (1 + 0.15 * Math.max(0, -this.shape));
    F.lipU.scale.x = F.lipL.scale.x = wide; F.mouthGap.scale.y = 0.2 + jaw * 3.2; F.mouthGap.visible = jaw > 0.05;
    for (const s of [1, -1]) { const cn = s === 1 ? F.cornerL : F.cornerR; cn.position.y = cn.userData.y0 + c.smile * 0.0075 * cn.userData.s; cn.position.x = cn.userData.x0 * (1 + c.smile * 0.08 - this.shape * 0.12); }
  }
}
