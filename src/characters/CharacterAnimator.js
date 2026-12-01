import * as THREE from 'three';
import { clamp, damp } from '../game/utils.js';

/** Procedural animation driving the named joints: idle (breathing, weight shift), walk/run cycle with foot-speed matching, talk gestures,
 *  sit, crouch, radio, hold-cup, cuffed, head/neck look-at. Per-character feel comes from the profile (age, stoop, walk speed, role). */
export class CharacterAnimator {
  constructor(built) {
    this.b = built; this.J = built.joints; this.p = built.profile; this.L = built.limbs; this.s = built.scale;
    this.phase = 0; this.walkBlend = 0; this.t0 = Math.random() * 10;
    this.blend = { sit: 0, crouch: 0, radio: 0, cup: 0, cuffed: 0, flowers: 0, lean: 0, hand: 0 };
    this.target = { sit: 0, crouch: 0, radio: 0, cup: 0, cuffed: 0, flowers: 0, lean: 0, hand: 0 };
    this.headYaw = 0; this.headPitch = 0; this.gesture = 0; this.talk = 0; this.fear = 0;
    this.elder = this.p.age > 65; this.cop = !!this.p.outfit.police;
    this.props = {};
  }
  setPose(name, v) { if (name in this.target) this.target[name] = v; }
  attachProp(name, mesh, socket = 'RightHand') { this.detachProp(name); this.b.parts.sockets[socket].add(mesh); this.props[name] = mesh; mesh.traverse((o) => { if (o.isMesh) { o.userData.keep = true; o.castShadow = true; } }); }
  detachProp(name) { const m = this.props[name]; if (m) { m.removeFromParent(); delete this.props[name]; } return m; }
  update(dt, t, c) {
    const J = this.J, s = this.s, L = this.L, B = this.blend, T = this.target;
    for (const k of Object.keys(B)) B[k] = damp(B[k], T[k], k === 'sit' ? 3.5 : 5, dt);
    const speed = c.speed || 0, run = speed > 2.2;
    this.walkBlend = damp(this.walkBlend, clamp(speed / 0.6, 0, 1), 9, dt);
    const wb = this.walkBlend * (1 - B.sit);
    this.phase += speed * dt / (run ? 1.9 : 1.35) * Math.PI * 2 / (this.elder ? 0.8 : 1);
    const sw = Math.sin(this.phase), amp = clamp(0.2 + 0.3 * speed / 1.35, 0, run ? 1.05 : 0.7) * wb;
    // legs
    const idleShift = Math.sin(t * 0.3 + this.t0) * 0.02 * (1 - wb);
    for (const [side, sg] of [['Left', 1], ['Right', -1]]) {
      const l = L[side], ph = sg === 1 ? 1 : -1;
      const flex = Math.max(0, Math.cos(this.phase) * ph) * amp * 1.35;
      l.up.rotation.x = -sw * ph * amp * (this.elder ? 0.75 : 1) * (1 - B.sit) + B.sit * -1.35 + B.crouch * -1.1;
      l.leg.rotation.x = flex + B.sit * 1.35 + B.crouch * 1.9;
      l.foot.rotation.x = -flex * 0.35 + B.crouch * -0.7;
      l.up.rotation.z = sg * (0.02 + idleShift * (sg === 1 ? 1 : -1) * 0.8) * (1 - B.sit);
      // arms
      const swing = sw * ph * amp * 0.75;
      const armBase = (this.cop ? 0.05 : 0.03);
      l.arm.rotation.x = swing * (this.cop ? 0.7 : 1); l.arm.rotation.z = sg * (armBase + 0.03 * wb);
      l.fore.rotation.x = -(0.12 + 0.22 * wb + (run ? 0.8 * wb : 0));
      l.hand.rotation.x = 0; l.hand.rotation.z = 0;
      for (const f of l.fingers) f.rotation.x = -0.2 - 0.12 * Math.sin(t * 0.7 + this.t0);
    }
    // body motion
    const bob = Math.abs(Math.cos(this.phase)) * 0.018 * s * wb * (run ? 1.6 : 1);
    J.Hips.position.y = J.Hips.userData.y0 + bob - B.sit * 0.075 * s - B.crouch * 0.3 * s;
    J.Hips.position.x = idleShift * 0.6;
    J.Hips.rotation.y = sw * 0.09 * wb; J.Spine.rotation.y = -sw * 0.07 * wb; J.Hips.rotation.z = Math.sin(this.phase) * 0.02 * wb + idleShift;
    const breath = Math.sin(t * 1.6 + this.t0) * (this.elder ? 0.7 : 1);
    J.Spine.rotation.x = this.p.stoop + (run ? 0.12 * wb : 0.015 * wb) + B.crouch * 0.4 + B.lean * 0.55 + B.sit * 0.05;
    J.Chest.rotation.x = 0.012 * breath + B.flowers * 0.0;
    const tor = this.b.parts.torso; if (tor) tor.scale.set(1 + 0.008 * breath, 1, 1 + 0.014 * breath);
    // talking gestures (right arm mostly)
    this.talk = damp(this.talk, c.talking ? 1 : 0, 6, dt);
    const R = L.Right, Lf = L.Left;
    const gAmp = this.talk * (this.cop ? 0.35 : this.elder ? 0.55 : 1) * (1 - wb) * (1 - B.radio) * (1 - B.cup) * (1 - B.cuffed);
    if (gAmp > 0.01) {
      const n1 = Math.sin(t * 2.1 + this.t0) * Math.sin(t * 0.7), n2 = Math.sin(t * 3.3 + 1.2);
      R.arm.rotation.x += -(0.35 + 0.35 * Math.max(0, n1)) * gAmp; R.fore.rotation.x += -(0.7 + 0.5 * Math.max(0, n2)) * gAmp; R.hand.rotation.z += 0.3 * n2 * gAmp;
      Lf.arm.rotation.x += -0.12 * gAmp * Math.max(0, -n1); Lf.fore.rotation.x += -0.3 * gAmp * Math.max(0, -n1);
      J.Spine.rotation.y += 0.05 * n1 * gAmp;
    }
    // radio: right hand to left shoulder mic
    if (B.radio > 0.01) { R.arm.rotation.x = R.arm.rotation.x * (1 - B.radio) + -1.15 * B.radio; R.arm.rotation.z = R.arm.rotation.z * (1 - B.radio) + 0.55 * B.radio; R.fore.rotation.x = R.fore.rotation.x * (1 - B.radio) + -1.9 * B.radio; }
    // hold cup / flowers: right hand in front at chest height
    const hold = Math.max(B.cup, B.flowers);
    if (hold > 0.01) { R.arm.rotation.x = R.arm.rotation.x * (1 - hold) + -0.55 * hold; R.arm.rotation.z = R.arm.rotation.z * (1 - hold) + 0.12 * hold; R.fore.rotation.x = R.fore.rotation.x * (1 - hold) + -1.45 * hold; }
    if (B.hand > 0.01) { Lf.arm.rotation.x = Lf.arm.rotation.x * (1 - B.hand) + -0.4 * B.hand; Lf.fore.rotation.x = Lf.fore.rotation.x * (1 - B.hand) + -1.1 * B.hand; } // hand on belt/counter
    // cuffed: hands behind back
    if (B.cuffed > 0.01) for (const [side, sg] of [['Left', 1], ['Right', -1]]) { const l = L[side]; l.arm.rotation.x = l.arm.rotation.x * (1 - B.cuffed) + 0.55 * B.cuffed; l.arm.rotation.z = l.arm.rotation.z * (1 - B.cuffed) + sg * -0.2 * B.cuffed; l.fore.rotation.x = l.fore.rotation.x * (1 - B.cuffed) + 0.15 * B.cuffed; }
    // fear tremor
    this.fear = damp(this.fear, c.fear ? 1 : 0, 4, dt);
    if (this.fear > 0.01) { for (const side of ['Left', 'Right']) L[side].fore.rotation.x += Math.sin(t * 38 + (side === 'Left' ? 0 : 2)) * 0.03 * this.fear; J.Head.rotation.z += Math.sin(t * 29) * 0.01 * this.fear; }
    // ponytail / coat physics
    const pony = this.b.parts.pony;
    if (pony.length) for (let i = 1; i < pony.length; i++) pony[i].rotation.x = (i === 1 ? 0.45 : 0) + Math.sin(this.phase * 2 - i * 0.6) * 0.14 * wb + Math.sin(t * 1.4 + i) * 0.03 + 0.18 * wb;
    if (pony.length) pony[0].rotation.z = Math.sin(this.phase) * 0.1 * wb;
    const sk = this.b.parts.skirt; if (sk) { sk.rotation.x = -0.02 + clamp(speed * 0.04, 0, 0.15) * -1 + Math.sin(this.phase * 2) * 0.03 * wb; sk.rotation.z = Math.sin(this.phase) * 0.04 * wb; }
    // head look (yaw/pitch relative to body)
    const ly = clamp(c.lookYaw || 0, -1.25, 1.25), lp = clamp(c.lookPitch || 0, -0.6, 0.6);
    this.headYaw = damp(this.headYaw, ly, c.lookSpeed || 6, dt); this.headPitch = damp(this.headPitch, lp, 6, dt);
    const nodTalk = Math.sin(t * 2.6 + this.t0) * 0.04 * this.talk;
    J.Neck.rotation.y = this.headYaw * 0.38; J.Head.rotation.y = this.headYaw * 0.42;
    J.Neck.rotation.x = this.headPitch * 0.4 + this.p.stoop * -0.5; J.Head.rotation.x = this.headPitch * 0.5 + nodTalk + 0.015 * Math.sin(t * 0.8 + this.t0);
    J.Head.rotation.z = Math.sin(t * 0.37 + this.t0) * 0.015;
    // eye gaze takes whatever neck+head couldn't cover
    const resY = ly - this.headYaw * 0.8; return { eyeYaw: clamp(resY, -0.5, 0.5), eyePitch: clamp(lp * 0.4, -0.35, 0.35) };
  }
}

export function makeCup() { const g = new THREE.Group(); const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.027, 0.095, 16), new THREE.MeshStandardMaterial({ color: 0xe8e4da, roughness: 0.7 })); cup.position.y = 0.02; const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.0375, 0.032, 0.04, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0x6a4a30, roughness: 0.9, side: THREE.DoubleSide })); sleeve.position.y = 0.01; const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.037, 0.012, 16), new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.5 })); lid.position.y = 0.072; g.add(cup, sleeve, lid); g.rotation.x = 0; return g; }
export function makeFlowers() { const g = new THREE.Group(); const stem = new THREE.MeshStandardMaterial({ color: 0x3f5a35, roughness: 0.9 }); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, r = 0.02; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.26, 5), stem); st.position.set(Math.cos(a) * r * 0.6, 0.07, Math.sin(a) * r * 0.6); st.rotation.set(Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12); g.add(st); const fl = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xd9d6c8 : 0xbfb6a0, roughness: 0.85 })); fl.position.set(Math.cos(a) * r * 1.6, 0.21, Math.sin(a) * r * 1.6); g.add(fl); } const wrap = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0x8a7f66, roughness: 0.95, side: THREE.DoubleSide })); wrap.position.y = 0.04; wrap.rotation.x = Math.PI; g.add(wrap); return g; }
export function makeFolder() { const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.012, 0.28), new THREE.MeshStandardMaterial({ color: 0x8c7a52, roughness: 0.8 })); return m; }
