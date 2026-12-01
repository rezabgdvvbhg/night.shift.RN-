import * as THREE from 'three';
import { FBXLoader } from '../vendor/FBXLoader.js';
import { clone as skClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { makeLipSyncTrack } from './FacialAnimation.js';
import { clamp, damp } from '../game/utils.js';

/**
 * Supplied FBX characters (MakeHuman-style export: 69-bone Mixamo-named skeleton, 34 ARKit/viseme morph targets,
 * embedded 2048 textures, clips Idle/Walk/Run, units = cm).
 * Per-character config below: file, materials to hide (accessories that clash with the story), notes. The JSON profile stays authoritative for
 * height and walking speed; the FBX is only uniformly scaled to that height (proportions untouched).
 */
const UNIFORM = { 'Sheriff uniform shirt': 0x1e2b47, 'Sheriff uniform trousers': 0x151d30, 'Uniform pocket flaps': 0x1e2b47, 'Uniform shirt buttons': 0x0f1420, 'Sheriff uniform epaulettes': 0x1e2b47, 'Pocket stitching': 0x0f1420, 'Trouser gold side stripes': 0x151d30 };
export const FBX_CONFIG = {
  daniel: { file: 'daniel.fbx' },
  tara: { file: 'tara.fbx' },
  // Supplied model wears a thobe/keffiyeh and sunglasses. Outfit kept as supplied; sunglasses hidden so the face can be seen and animated.
  miller: { file: 'miller.fbx', hide: ['Sunglasses frame', 'Sunglasses lenses'] },
  walter: { file: 'walter.fbx' },
  // Both officers: the supplied sheriff outfits are tan/teal; the story says navy police uniform, so uniform fabric is re-colored (texture dropped, normal map kept).
  ruiz: { file: 'ruiz.fbx', flat: UNIFORM, tintHat: 0x1b2433, hide: ['Hat band', 'Hat sheriff badge'] },
  // Model contains BOTH a beret and a cowboy hat (plus sunglasses): keep the beret, hide the overlapping hat and sunglasses.
  officer2: { file: 'officer2.fbx', flat: UNIFORM, hide: ['Sand felt cowboy hat', 'Hat band', 'Hat sheriff badge', 'Sunglasses frame', 'Sunglasses lenses'] }
};
const REF_WALK = 1.25, REF_RUN = 3.0; // m/s the supplied in-place clips are assumed to represent (no root motion in the files)

const cache = new Map();
const texCache = new Map();

function limitTexture(tex, max) {
  const img = tex?.image; if (!img || !img.width || img.width <= max) return;
  let c = texCache.get(img);
  if (!c) { c = document.createElement('canvas'); const k = max / Math.max(img.width, img.height); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); texCache.set(img, c); }
  tex.image = c; tex.needsUpdate = true; tex.generateMipmaps = true;
}

function fixMaterial(m, cfg, maxTex, aniso) {
  for (const k of ['map', 'normalMap']) if (m[k]) { limitTexture(m[k], maxTex); m[k].anisotropy = aniso; }
  const n = new THREE.MeshStandardMaterial({ name: m.name, map: m.map, normalMap: m.normalMap, color: m.color, roughness: 0.85, metalness: 0 });
  if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
  const nm = m.name || '';
  if (/^Skin$/.test(nm)) { n.roughness = 0.58; }
  else if (/Skin details/.test(nm)) { n.visible = false; } // overlay atlas renders as scribbles around the eyes with this export; hidden (see docs/CHARACTERS_FBX.md)
  else if (/Eyes/.test(nm)) { n.roughness = 0.12; }
  else if (/Eyebrow|Eyelash/.test(nm)) { n.alphaTest = 0.3; n.side = THREE.DoubleSide; n.polygonOffset = true; n.polygonOffsetFactor = -6; n.polygonOffsetUnits = -6; n.roughness = 0.9; }
  else if (/Hair|Beard/.test(nm)) { n.alphaTest = 0.3; n.side = THREE.DoubleSide; n.roughness = 0.75; }
  else if (/Gold|Buckle|Watch|badge|Badge|frame/.test(nm) && !m.map) { n.metalness = 0.7; n.roughness = 0.35; }
  else if (/Sunglasses lenses/.test(nm)) { n.roughness = 0.05; n.metalness = 0.3; n.color = new THREE.Color(0x050505); }
  if (cfg.flat?.[nm] != null) { n.map = null; n.normalMap = null; n.color = new THREE.Color(cfg.flat[nm]); n.roughness = 0.9; }
  if (cfg.tintHat != null && /hat/i.test(nm) && !/badge/i.test(nm)) { n.flatShading = true; n.side = THREE.DoubleSide; n.map = null; n.normalMap = null; n.color = new THREE.Color(nm === 'Hat band' ? 0x0c0f16 : cfg.tintHat); n.roughness = 0.8; }
  if (cfg.hide?.includes(nm)) n.visible = false;
  return n;
}

/** The supplied FBX meshes are fully un-indexed (~150k verts, 34 morph targets). Weld identical vertices into an indexed geometry:
 *  ~5x less vertex/morph memory and GPU vertex work, identical look. Groups (per-material ranges) stay valid because triangle order is preserved. */
function weld(geo) {
  const A = geo.attributes, P = A.position, n = P.count, names = Object.keys(A);
  const cols = names.map((k) => A[k]), q = (v) => Math.round(v * 2e4);
  const map = new Map(), remap = new Uint32Array(n), keep = [];
  for (let i = 0; i < n; i++) {
    let key = '';
    for (const a of cols) { const sz = a.itemSize; for (let c = 0; c < sz; c++) key += q(a.array[i * sz + c]) + ','; }
    let j = map.get(key); if (j === undefined) { j = keep.length; keep.push(i); map.set(key, j); } remap[i] = j;
  }
  if (keep.length > n * 0.9) return null;
  const out = new THREE.BufferGeometry(), m = keep.length;
  const sub = (a) => { const sz = a.itemSize, Ctor = a.array.constructor, arr = new Ctor(m * sz); for (let k = 0; k < m; k++) for (let c = 0; c < sz; c++) arr[k * sz + c] = a.array[keep[k] * sz + c]; return new THREE.BufferAttribute(arr, sz, a.normalized); };
  for (const k of names) out.setAttribute(k, sub(A[k]));
  out.setIndex(new THREE.BufferAttribute(m > 65535 ? remap : new Uint16Array(remap), 1));
  for (const k of Object.keys(geo.morphAttributes)) { out.morphAttributes[k] = geo.morphAttributes[k].map((a) => { const b = sub(a); b.name = a.name; return b; }); }
  out.morphTargetsRelative = geo.morphTargetsRelative; for (const g of geo.groups) out.addGroup(g.start, g.count, g.materialIndex);
  out.boundingSphere = geo.boundingSphere?.clone() ?? null; out.boundingBox = geo.boundingBox?.clone() ?? null; return out;
}

/** Load all supplied FBX once (called during the loading screen). */
export async function preloadFbx(keys, quality = 'medium', onProgress) {
  const maxTex = quality === 'high' ? 2048 : quality === 'medium' ? 1024 : 512;
  const loader = new FBXLoader(); let done = 0;
  await Promise.all(keys.map(async (key) => {
    const cfg = FBX_CONFIG[key]; if (!cfg) return;
    try {
      const obj = await loader.loadAsync('/assets/characters/fbx/' + cfg.file);
      await new Promise((r) => setTimeout(r, 0));
      // embedded images decode asynchronously; wait until every map has pixel data
      const t0 = performance.now();
      const pending = () => { let p = 0; obj.traverse((o) => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m.map && !(m.map.image && m.map.image.width)) p++; }); }); return p; };
      while (pending() && performance.now() - t0 < 6000) await new Promise((r) => setTimeout(r, 60));
      obj.traverse((o) => {
        if (!o.isSkinnedMesh) return;
        o.material = (Array.isArray(o.material) ? o.material : [o.material]).map((m) => fixMaterial(m, cfg, maxTex, 4));
        try { const before = o.geometry.attributes.position.count; const g2 = weld(o.geometry); if (g2) { o.geometry.dispose(); o.geometry = g2; o.userData.weld = [before, g2.attributes.position.count]; } } catch (e) { console.error('[fbx] weld failed', String(e)); }
        o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false; o.userData.keep = true;
      });
      for (const clip of obj.animations) { // in-place: remove horizontal root motion on the hips
        for (const tr of clip.tracks) if (/^Hips\.position$/.test(tr.name)) { const v = tr.values; for (let i = 3; i < v.length; i += 3) { v[i] = v[0]; v[i + 2] = v[2]; } }
      }
      cache.set(key, obj);
    } catch (e) { console.error('[fbx] failed to load', key, e); }
    onProgress?.(++done / keys.length, key);
  }));
  return [...cache.keys()];
}
export const hasFbx = (key) => cache.has(key);

const MORPH_ALIAS = { blinkL: 'eyeBlinkLeft', blinkR: 'eyeBlinkRight' };
/** Expression → morph weights. Values are deliberately restrained (realistic, never cartoonish). */
const EXPR = {
  neutral: {},
  happy: { mouthSmile: 0.45, eyeSquintLeft: 0.2, eyeSquintRight: 0.2 }, gentle_smile: { mouthSmile: 0.3, eyeSquintLeft: 0.12, eyeSquintRight: 0.12 }, smile: { mouthSmile: 0.4 },
  sad: { mouthFrown: 0.45, browInnerUp: 0.55, eyeSquintLeft: 0.1, eyeSquintRight: 0.1 },
  worried: { browInnerUp: 0.6, mouthFrown: 0.2, mouthPress: 0.1 }, concerned: { browInnerUp: 0.45, mouthFrown: 0.15 },
  angry: { browDownLeft: 0.65, browDownRight: 0.65, mouthPress: 0.3, eyeSquintLeft: 0.3, eyeSquintRight: 0.3, noseSneerLeft: 0.2, noseSneerRight: 0.2 },
  surprised: { eyeWideLeft: 0.7, eyeWideRight: 0.7, browInnerUp: 0.5, browOuterUpLeft: 0.5, browOuterUpRight: 0.5, jawOpen: 0.18 },
  suspicious: { browDownLeft: 0.45, eyeSquintLeft: 0.35, eyeSquintRight: 0.2, mouthPress: 0.15 }, focused: { browDownLeft: 0.25, browDownRight: 0.25, eyeSquintLeft: 0.15, eyeSquintRight: 0.15 },
  tired: { eyeBlinkLeft: 0.28, eyeBlinkRight: 0.28, browInnerUp: 0.12, mouthFrown: 0.1 },
  fear: { eyeWideLeft: 0.6, eyeWideRight: 0.6, browInnerUp: 0.85, mouthStretch: 0.3, jawOpen: 0.1 }
};
const GENERIC = (name) => { const n = (name || 'neutral').toLowerCase(); for (const k of Object.keys(EXPR)) if (n.includes(k)) return EXPR[k]; if (/calm|tense|stern|serious/.test(n)) return EXPR.focused; if (/exhaust|weary|sleepy/.test(n)) return EXPR.tired; return EXPR.neutral; };

/** Face driver for the supplied models: blinks, expressions, viseme lip-sync, all via the models' own morph targets. */
export class FbxFace {
  constructor(built) {
    this.meshes = []; built.model.traverse((o) => { if (o.isSkinnedMesh && o.morphTargetDictionary) this.meshes.push(o); });
    this.dict = this.meshes[0]?.morphTargetDictionary || {}; this.cur = {}; this.tar = {}; this.exprName = 'neutral'; this.baseName = 'neutral'; this.speed = 6;
    this.nextBlink = 1 + Math.random() * 3; this.blinkT = -1; this.speech = null; this.speechT = 0; this.mouth = 0; this.shape = 'open'; this.holdUntil = 0; this.time = 0;
    this.eyeTargetYaw = 0; this.eyeTargetPitch = 0; this.supported = Object.keys(this.dict).length > 0;
  }
  has(name) { return !!EXPR[name]; }
  set(name, { dur = 0, speed = 6 } = {}) { this.exprName = name || 'neutral'; this.tar = { ...GENERIC(name) }; this.speed = speed; if (dur > 0) this.holdUntil = this.time + dur; else this.holdUntil = 0; if (dur <= 0) this.baseName = this.exprName; }
  speak(track) { this.speech = track; this.speechT = 0; }
  stopSpeech() { this.speech = null; this.mouth = 0; }
  blink() { this.blinkT = 0; }
  update(dt) {
    if (!this.supported) return; this.time += dt;
    if (this.holdUntil && this.time > this.holdUntil) { this.holdUntil = 0; this.set(this.baseName, { speed: 4 }); this.baseName = this.exprName; }
    this.nextBlink -= dt; if (this.nextBlink <= 0 && this.blinkT < 0) { this.blinkT = 0; this.nextBlink = 2.2 + Math.random() * 4.5; }
    let blink = 0; if (this.blinkT >= 0) { this.blinkT += dt; const k = this.blinkT / 0.17; blink = k < 0.45 ? k / 0.45 : Math.max(0, 1 - (k - 0.45) / 0.55); if (k >= 1) this.blinkT = -1; }
    let open = 0, shape = this.shape;
    if (this.speech) { this.speechT += dt; const s = this.speech.at(this.speechT); open = s.open; shape = s.shape; if (this.speechT > this.speech.duration + 0.2) this.speech = null; }
    this.mouth += (open - this.mouth) * Math.min(1, dt * 16);
    const W = { ...this.tar };
    const add = (k, v) => { W[k] = Math.max(W[k] || 0, v); };
    add('eyeBlinkLeft', blink); add('eyeBlinkRight', blink);
    const m = this.mouth; if (m > 0.02) { W.jawOpen = (W.jawOpen || 0) * 0.5 + m * 0.42; const vis = shape === 'round' ? 'viseme_O' : shape === 'wide' ? 'viseme_E' : 'viseme_aa'; W[vis] = m * 0.75; if (shape === 'wide') W.mouthSmile = Math.max(W.mouthSmile || 0, m * 0.15); }
    const keys = new Set([...Object.keys(this.cur), ...Object.keys(W)]); const k = Math.min(1, dt * this.speed);
    for (const key of keys) {
      const rate = /Blink|viseme|jawOpen/.test(key) ? Math.min(1, dt * 30) : k; const v = (this.cur[key] || 0) + ((W[key] || 0) - (this.cur[key] || 0)) * rate; this.cur[key] = v;
      for (const me of this.meshes) { const idx = me.morphTargetDictionary[key]; if (idx !== undefined) me.morphTargetInfluences[idx] = clamp(v, 0, 1); }
    }
  }
}

const Q = new THREE.Quaternion(), PQ = new THREE.Quaternion(), WQ = new THREE.Quaternion(), V = new THREE.Vector3(), AX = new THREE.Vector3();
/** Procedural layer on top of the supplied Idle/Walk/Run clips: head/neck look-at, talking gestures, hold/sit/cuffed/radio poses. */
export class FbxAnimator {
  constructor(built) {
    this.b = built; this.mixer = built.mixer; this.act = built.actions; this.bones = built.joints; this.root = built.root; this.model = built.model;
    this.target = { cup: 0, flowers: 0, sit: 0, cuffed: 0, radio: 0, fear: 0, folder: 0 }; this.cur = { ...this.target }; this.props = {};
    this.lookY = 0; this.lookP = 0; this.talkW = 0; this.refWalk = REF_WALK * (built.profile.walkSpeed / 1.35 || 1);
    for (const a of Object.values(this.act)) a.play(); this.setW(1, 0, 0); this.act.Idle.time = Math.random() * 3;
  }
  setPose(name, v) { if (name in this.target) this.target[name] = v; }
  attachProp(name, mesh) { this.detachProp(name); this.root.add(mesh); this.props[name] = mesh; mesh.traverse((o) => { if (o.isMesh) { o.userData.keep = true; o.castShadow = true; } }); }
  detachProp(name) { const m = this.props[name]; if (m) { m.removeFromParent(); delete this.props[name]; } return m; }
  setW(i, w, r) { this.act.Idle.setEffectiveWeight(i); this.act.Walk.setEffectiveWeight(w); this.act.Run.setEffectiveWeight(r); }
  rot(bone, axis, ang) { if (!bone || Math.abs(ang) < 1e-4) return; bone.parent.getWorldQuaternion(PQ); bone.getWorldQuaternion(WQ); Q.setFromAxisAngle(axis, ang); WQ.premultiply(Q); bone.quaternion.copy(PQ.invert().multiply(WQ)); bone.updateWorldMatrix(false, true); }
  update(dt, t, o) {
    const c = this.cur, tg = this.target; for (const k in c) c[k] = damp(c[k], tg[k], 5, dt);
    const speed = o.speed, loco = clamp(speed / 0.35, 0, 1), runMix = clamp((speed - 1.7) / 1.1, 0, 1), sitK = c.sit > 0.5 ? 0 : 1;
    this.setW((1 - loco) + (1 - sitK) * loco, loco * (1 - runMix) * sitK, loco * runMix * sitK);
    this.act.Walk.timeScale = clamp(speed / this.refWalk, 0.55, 1.5); this.act.Run.timeScale = clamp(speed / REF_RUN, 0.6, 1.4);
    this.mixer.update(dt); this.root.updateMatrixWorld(true);
    const B = this.bones; this.root.getWorldQuaternion(WQ); const right = AX.set(1, 0, 0).applyQuaternion(WQ).clone(), fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(WQ), UP = new THREE.Vector3(0, 1, 0);
    // sitting
    this.model.position.y = -0.3 * c.sit;
    if (c.sit > 0.01) { this.rot(B.LeftUpLeg, right, -1.5 * c.sit); this.rot(B.RightUpLeg, right, -1.5 * c.sit); this.rot(B.LeftLeg, right, 1.5 * c.sit); this.rot(B.RightLeg, right, 1.5 * c.sit); }
    // cuffed: arms straight behind the back, hands together
    if (c.cuffed > 0.01) { const w = c.cuffed; this.rot(B.LeftArm, right, 0.5 * w); this.rot(B.RightArm, right, 0.5 * w); this.rot(B.LeftArm, fwd, -0.3 * w); this.rot(B.RightArm, fwd, 0.3 * w); this.rot(B.LeftForeArm, right, 0.12 * w); this.rot(B.RightForeArm, right, 0.12 * w); }
    // radio: right hand to shoulder
    if (c.radio > 0.01) { this.rot(B.RightArm, right, -0.45 * c.radio); this.rot(B.RightForeArm, right, -1.9 * c.radio); }
    // held props (cup, flowers, folder): right forearm raised
    const hold = Math.max(c.cup, c.flowers, c.folder);
    if (hold > 0.01) { this.rot(B.RightArm, right, -0.35 * hold); this.rot(B.RightForeArm, right, -1.15 * hold); }
    // fear: shoulders hunched, hands lifted a little
    if (c.fear > 0.01) { this.rot(B.Spine1, right, 0.14 * c.fear); this.rot(B.LeftArm, right, -0.2 * c.fear); this.rot(B.RightArm, right, -0.2 * c.fear); }
    // talking gestures (natural, restrained)
    this.talkW = damp(this.talkW, o.talking && speed < 0.1 && c.sit < 0.5 && c.cuffed < 0.5 ? 1 : 0, 3, dt); const tw = this.talkW;
    if (tw > 0.01) {
      const s1 = Math.sin(t * 1.7), s2 = Math.sin(t * 2.6 + 1.2), s3 = Math.sin(t * 1.1 + 2.1);
      if (hold < 0.1 && c.radio < 0.1) { this.rot(B.RightArm, right, -(0.18 + 0.12 * s1) * tw); this.rot(B.RightForeArm, right, -(0.55 + 0.45 * Math.max(0, s2)) * tw); }
      this.rot(B.LeftArm, right, -(0.1 + 0.08 * s3) * tw); this.rot(B.LeftForeArm, right, -(0.3 + 0.3 * Math.max(0, Math.sin(t * 2.1 + 0.4))) * tw);
      this.rot(B.Spine1, right, 0.03 * s3 * tw);
    }
    // head / neck look-at (never snaps; limited range)
    const ly = clamp(o.lookYaw, -1.1, 1.1), lp = clamp(o.lookPitch, -0.55, 0.55) + (c.fear * 0.2);
    this.lookY = damp(this.lookY, ly, o.lookSpeed, dt); this.lookP = damp(this.lookP, lp, o.lookSpeed, dt);
    this.rot(B.Spine2, UP, this.lookY * 0.15); this.rot(B.Neck, UP, this.lookY * 0.3); this.rot(B.Head, UP, this.lookY * 0.55); this.rot(B.Neck, right, this.lookP * 0.35); this.rot(B.Head, right, this.lookP * 0.65);
    // props follow the right hand
    const hand = B.RightHand; for (const p of Object.values(this.props)) { hand.getWorldPosition(V); this.root.worldToLocal(V); p.position.copy(V).addScaledVector(new THREE.Vector3(0, 1, 0), -0.02); p.position.z += 0.05; }
    return { eyeYaw: 0, eyePitch: 0 };
  }
}

/** Build one runtime instance from the cached FBX. Returns a structure compatible with NPC (see NPCController). */
export function buildFbxCharacter(key, profile) {
  const src = cache.get(key); if (!src) return null;
  const model = skClone(src); model.animations = src.animations;
  model.updateMatrixWorld(true);
  const joints = {}; model.traverse((o) => { if (o.isBone) joints[o.name] = o; });
  const top = joints.HeadTop_End || joints.Head; const topY = top.getWorldPosition(new THREE.Vector3()).y; // cm, rest pose
  const target = profile.height || 1.78, s = target / topY; model.scale.setScalar(s);
  const root = new THREE.Group(); root.add(model); root.name = 'fbx_' + key;
  const mixer = new THREE.AnimationMixer(model); const actions = {};
  for (const clip of src.animations) actions[clip.name] = mixer.clipAction(clip);
  for (const n of ['Idle', 'Walk', 'Run']) if (!actions[n]) throw new Error(`[fbx] ${key}: missing clip ${n}`);
  return { kind: 'fbx', root, model, joints, profile, height: target, scale: 1, mixer, actions, face: null, limbs: null, parts: { sockets: {} } };
}
