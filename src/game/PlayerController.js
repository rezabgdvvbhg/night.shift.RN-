import * as THREE from 'three';
import { clamp, damp } from './utils.js';

export class PlayerController {
  constructor(game) {
    this.game = game;
    this.pos = new THREE.Vector3(4.3, 0, 1.0);
    this.yaw = Math.PI; this.pitch = 0;
    this.vel = new THREE.Vector2();
    this.keys = new Set();
    this.baseEye = 1.68; this.crouch = 0; this.bobT = 0; this.bobAmt = 0; this.stepAcc = 0;
    this.running = false; this.radius = 0.28;
    this.flashlightOn = false; this.flashlightEnabled = false; this.zone = 'behind_counter';
    this.speedNow = 0; this._eye = new THREE.Vector3();
    this.bind();
    const cam = game.renderer.camera;
    this.flash = new THREE.SpotLight(0xfff2d8, 0, 20, 0.4, 0.55, 1.6);
    this.flash.position.set(0.12, -0.08, 0); this.flash.target.position.set(0, 0, -6);
    cam.add(this.flash); cam.add(this.flash.target);
  }
  bind() {
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.keys.add(e.code);
      if (!this.game.canControl()) return;
      if (e.code === 'KeyF') this.toggleFlashlight();
      if (e.code === 'KeyE') this.game.interactions.trigger();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
    document.addEventListener('mousemove', (e) => {
      if (!this.game.canControl() || document.pointerLockElement !== this.game.renderer.renderer.domElement) return;
      if (Math.abs(e.movementX) > 300 || Math.abs(e.movementY) > 300) return;   // ignore the spurious jump some browsers report when pointer lock is (re)acquired
      const s = this.game.settings.sensitivity * 0.0022;
      this.yaw -= e.movementX * s;
      this.pitch -= e.movementY * s * (this.game.settings.invertY ? -1 : 1);
      this.pitch = clamp(this.pitch, -1.45, 1.45);
    });
  }
  toggleFlashlight(force) {
    if (!this.flashlightEnabled) { if (force === undefined) this.game.hud?.toast('No flashlight.'); return; }
    this.flashlightOn = force ?? !this.flashlightOn;
    this.flash.intensity = this.flashlightOn ? 3.2 : 0;
    this.game.audio.play('click');
  }
  teleport(x, z, yaw) { this.pos.set(x, 0, z); if (yaw !== undefined) this.yaw = yaw; this.vel.set(0, 0); }
  lookAtPoint(x, z) { this.yaw = Math.atan2(-(x - this.pos.x), -(z - this.pos.z)); }
  getEyePose() {
    const bob = Math.sin(this.bobT * 2) * 0.02 * this.bobAmt;
    const sway = Math.sin(this.bobT) * 0.012 * this.bobAmt;
    const y = this.baseEye - this.crouch * 0.55 + bob;
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    this._eye.set(this.pos.x + right.x * sway, y, this.pos.z + right.z * sway);
    return { pos: this._eye, yaw: this.yaw, pitch: this.pitch, roll: -sway * 0.15 };
  }
  update(dt) {
    const g = this.game;
    const control = g.canControl();
    let wx = 0, wz = 0;
    if (control) {
      const k = this.keys;
      const an = g.input?.move;   // analog stick from the touch UI (zero on desktop)
      const f = Math.max(-1, Math.min(1, (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - (an ? an.y : 0)));
      const s = Math.max(-1, Math.min(1, (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0) + (an ? an.x : 0)));
      const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
      wx = -sy * f + cy * s; wz = -cy * f - sy * s;
      const l = Math.hypot(wx, wz); if (l > 1) { wx /= l; wz /= l; }
      this.running = (k.has('ShiftLeft') || k.has('ShiftRight')) && f > 0 && !this.crouchHeld;
      this.crouchHeld = k.has('ControlLeft') || k.has('KeyC');
    }
    const speed = this.crouchHeld ? 1.0 : this.running ? 3.3 : 1.7;
    const tx = wx * speed, tz = wz * speed;
    const acc = (tx || tz) ? 11 : 9;
    this.vel.x = damp(this.vel.x, tx, acc, dt); this.vel.y = damp(this.vel.y, tz, acc, dt);
    this.crouch = damp(this.crouch, this.crouchHeld ? 1 : 0, 10, dt);
    const before = { x: this.pos.x, z: this.pos.z };
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.y * dt;
    g.world.collision.resolve(this.pos, this.radius);
    this.speedNow = Math.hypot(this.pos.x - before.x, this.pos.z - before.z) / Math.max(dt, 1e-4);
    const moving = this.speedNow > 0.25;
    this.bobAmt = damp(this.bobAmt, moving ? (this.running ? 1.5 : 1) : 0, 8, dt);
    if (moving) { this.bobT += dt * (this.running ? 9.5 : 6.6); this.stepAcc += this.speedNow * dt; }
    const stride = this.running ? 1.05 : 0.78;
    if (this.stepAcc > stride) {
      this.stepAcc = 0;
      g.audio.play('step_' + g.world.surfaceAt(this.pos.x, this.pos.z), { volume: this.running ? 1 : 0.65, pos: this.pos });
    }
    this.zone = g.world.zoneAt(this.pos.x, this.pos.z);
    // Fixed pitch return when locked into a cinematic is handled by the camera director.
  }
}
