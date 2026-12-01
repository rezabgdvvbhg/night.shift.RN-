import * as THREE from 'three';
import { smooth } from './utils.js';

/** Owns the final camera pose: first-person gameplay pose, scripted cinematic poses, smooth transitions, shake and focus blur. */
export class CameraDirector {
  constructor(game) {
    this.game = game; this.cam = game.renderer.camera;
    this.mode = 'player';
    this.cur = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 75, roll: 0 };
    this.target = null; this.tween = null;
    this.shakeAmp = 0; this.shakeT = 0; this.shakeDur = 0; this._tmp = new THREE.Vector3();
  }
  playerPose() {
    const p = this.game.player.getEyePose();
    const f = this._tmp.set(-Math.sin(p.yaw) * Math.cos(p.pitch), Math.sin(p.pitch), -Math.cos(p.yaw) * Math.cos(p.pitch));
    return { pos: p.pos.clone(), look: p.pos.clone().add(f), fov: this.game.settings.fov, roll: p.roll };
  }
  desired() {
    if (this.mode === 'player') return this.playerPose();
    const t = this.target;
    return { pos: t.pos.clone(), look: (t.lookFn ? t.lookFn() : t.look).clone(), fov: t.fov ?? 60, roll: 0 };
  }
  _startTween(dur) {
    return new Promise((res) => { this.tween = { t: 0, dur: Math.max(0.01, dur), from: { pos: this.cur.pos.clone(), look: this.cur.look.clone(), fov: this.cur.fov, roll: this.cur.roll }, res }; });
  }
  /** Smoothly move to a cinematic pose. pose = { pos:[x,y,z], look:[x,y,z]|lookFn, fov } */
  moveTo(pose, dur = 1.5) {
    this.target = { pos: new THREE.Vector3(...pose.pos), look: pose.look ? new THREE.Vector3(...pose.look) : null, lookFn: pose.lookFn, fov: pose.fov };
    if (!this.target.look && !this.target.lookFn) this.target.look = new THREE.Vector3();
    this.mode = 'cinematic'; this.game.cinematicActive = true;
    if (this.game.fast) { this.tween = null; return Promise.resolve(); }
    return this._startTween(dur);
  }
  cut(pose) { this.moveTo(pose, 0.01); }
  release(dur = 1.2) {
    const was = this.mode; this.mode = 'player'; this.target = null; this.game.cinematicActive = false;
    if (was === 'player' || this.game.fast) { this.tween = null; return Promise.resolve(); }
    return this._startTween(dur);
  }
  shake(amp = 0.02, dur = 0.6) { this.shakeAmp = amp; this.shakeDur = dur; this.shakeT = dur; }
  setFocus(on) { document.getElementById('game-root').classList.toggle('focus-blur', !!on); }
  update(dt, time) {
    const d = this.desired();
    if (this.tween) {
      const tw = this.tween; tw.t += dt; const k = smooth(tw.t / tw.dur);
      this.cur.pos.lerpVectors(tw.from.pos, d.pos, k); this.cur.look.lerpVectors(tw.from.look, d.look, k);
      this.cur.fov = tw.from.fov + (d.fov - tw.from.fov) * k; this.cur.roll = tw.from.roll + (d.roll - tw.from.roll) * k;
      if (tw.t >= tw.dur) { this.tween = null; tw.res(); }
    } else { this.cur.pos.copy(d.pos); this.cur.look.copy(d.look); this.cur.fov = d.fov; this.cur.roll = d.roll; }
    const c = this.cam; c.position.copy(this.cur.pos);
    let sx = 0, sy = 0, sr = 0;
    if (this.shakeT > 0) { this.shakeT -= dt; const a = this.shakeAmp * Math.max(0, this.shakeT / this.shakeDur); sx = (Math.random() - 0.5) * a; sy = (Math.random() - 0.5) * a; sr = (Math.random() - 0.5) * a * 0.8; }
    c.position.x += sx; c.position.y += sy;
    c.up.set(0, 1, 0); c.lookAt(this.cur.look);
    c.rotateZ(this.cur.roll + sr);
    if (Math.abs(c.fov - this.cur.fov) > 0.01) { c.fov = this.cur.fov; c.updateProjectionMatrix(); }
  }
}
