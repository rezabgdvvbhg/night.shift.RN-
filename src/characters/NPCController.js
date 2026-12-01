import * as THREE from 'three';
import { CharacterAnimator, makeCup, makeFlowers, makeFolder } from './CharacterAnimator.js';
import { FacialAnimation, makeLipSyncTrack } from './FacialAnimation.js';
import { FbxAnimator, FbxFace } from './FbxCharacter.js';
import { dampAngle, wrapAngle, clamp } from '../game/utils.js';

/** NPC: movement over the world's waypoint graph (no sliding: animation speed follows actual speed), turning with head-leads-body,
 *  natural gaze (never a constant stare), personal distance, speech/lip-sync, props and special poses. */
export class NPC {
  constructor(game, key, built) {
    this.game = game; this.key = key; this.built = built; this.p = built.profile; this.root = built.root;
    const fbx = built.kind === 'fbx'; this.anim = fbx ? new FbxAnimator(built) : new CharacterAnimator(built); this.face = fbx ? new FbxFace(built) : new FacialAnimation(built.face, this.p);
    this.yaw = 0; this.speed = 0; this.path = []; this.resolveWalk = null; this.run = false; this.state = 'idle';
    this.talking = false; this.lookMode = 'ambient'; this.lookTarget = null; this.gazeT = 0; this.gazeAt = null; this.gazeOff = new THREE.Vector2();
    this.faceTarget = null; this.sitSpot = null; this.holdBlock = false; this.visible = true; this.t = 0; this.eyeCache = { eyeYaw: 0, eyePitch: 0 };
    this.vpos = new THREE.Vector3(); this.tmp = new THREE.Vector3();
  }
  get pos() { return this.root.position; }
  place(x, z, yaw = this.yaw) { this.root.position.set(x, 0, z); this.yaw = yaw; this.root.rotation.y = yaw; }
  setVisible(v) { this.root.visible = v; this.visible = v; }
  headWorld() { return this.built.joints.Head.getWorldPosition(this.vpos).add(new THREE.Vector3(0, 0.07 * this.built.scale, 0)); }
  /** Walk along waypoint graph (names) or raw [x,z]. Resolves on arrival. */
  walkTo(dest, { run = false, finalYaw = null } = {}) {
    const g = this.game; const pts = g.world.route(this.pos, dest);
    this.path = pts; this.run = run; this.finalYaw = finalYaw; this.state = 'walk';
    return new Promise((res) => { if (this.resolveWalk) this.resolveWalk(); this.resolveWalk = res; if (!pts.length) this._arrive(); });
  }
  teleportTo(dest) { const g = this.game; const pts = g.world.route(this.pos, dest); const e = pts[pts.length - 1] || this.pos; this.place(e.x, e.z); this.path = []; if (this.resolveWalk) { const r = this.resolveWalk; this.resolveWalk = null; r(); } }
  _arrive() { this.path = []; this.state = 'idle'; if (this.finalYaw != null) this.faceTarget = { yaw: this.finalYaw }; const r = this.resolveWalk; this.resolveWalk = null; r?.(); }
  faceToward(target) { this.faceTarget = target === 'player' ? { player: true } : (target?.isVector3 ? { point: target } : (Array.isArray(target) ? { point: new THREE.Vector3(target[0], 0, target[1]) } : target)); }
  stopFacing() { this.faceTarget = null; }
  lookAt(target, dur = 0) { this.lookMode = target ? 'fixed' : 'ambient'; this.lookTarget = target; if (dur > 0) setTimeout(() => { this.lookMode = 'ambient'; this.lookTarget = null; }, dur * 1000); }
  express(name, dur = 0) { this.face.set(name, { dur }); }
  say(line, duration) { this.talking = true; this.face.speak(makeLipSyncTrack(line.text || '', duration)); this.face.set(line.emotion || 'neutral', { speed: 8 }); if (line.emotion && line.emotion !== 'neutral') this.face.baseName = line.emotion; }
  stopSay() { this.talking = false; this.face.stopSpeech(); }
  pose(name, v) { this.anim.setPose(name, v); }
  hold(prop) { if (!prop) { this.anim.detachProp('prop'); this.pose('cup', 0); this.pose('flowers', 0); return; } const m = prop === 'cup' ? makeCup() : prop === 'flowers' ? makeFlowers() : makeFolder(); this.anim.attachProp('prop', m); this.pose(prop === 'flowers' ? 'flowers' : prop === 'cup' ? 'cup' : 'hand', 1); }
  sit(spot) { this.sitSpot = spot; this.pose('sit', 1); }
  stand() { this.sitSpot = null; this.pose('sit', 0); }
  update(dt, time) {
    if (!this.visible) return; this.t += dt; const g = this.game, pl = g.player.pos;
    // ---- movement ----
    let desiredSpeed = 0, moveYaw = null;
    if (this.path.length) {
      const wp = this.path[0], dx = wp.x - this.pos.x, dz = wp.z - this.pos.z, d = Math.hypot(dx, dz);
      const wpDoor = wp.door;
      if (wpDoor && !wpDoor.isPassable()) { wpDoor.requestOpen(); desiredSpeed = 0; moveYaw = Math.atan2(dx, dz); }
      else if (d < 0.12) { this.path.shift(); if (!this.path.length) this._arrive(); }
      else {
        moveYaw = Math.atan2(dx, dz);
        desiredSpeed = this.p.walkSpeed * (this.run ? 2.1 : 1) * Math.min(1, 0.35 + d * 1.2);
        const pd = Math.hypot(pl.x - this.pos.x, pl.z - this.pos.z);
        if (pd < 0.9) { const dot = ((pl.x - this.pos.x) * dx + (pl.z - this.pos.z) * dz) / (pd * d + 1e-6); if (dot > 0.4) desiredSpeed = 0; }
        if (Math.abs(wrapAngle(moveYaw - this.yaw)) > 0.9) desiredSpeed *= 0.25;
      }
    }
    this.speed += (desiredSpeed - this.speed) * Math.min(1, dt * 6);
    if (this.speed < 0.01) this.speed = 0;
    if (moveYaw !== null && this.path.length) {
      this.yaw = dampAngle(this.yaw, moveYaw, this.speed > 0.1 ? 7 : 4, dt);
      const f = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); this.pos.x += f.x * this.speed * dt; this.pos.z += f.z * this.speed * dt;
    } else if (this.faceTarget && !this.sitSpot) {
      let ty = this.yaw; const ft = this.faceTarget;
      if (ft.player) ty = Math.atan2(pl.x - this.pos.x, pl.z - this.pos.z); else if (ft.point) ty = Math.atan2(ft.point.x - this.pos.x, ft.point.z - this.pos.z); else if (ft.yaw != null) ty = ft.yaw;
      const diff = wrapAngle(ty - this.yaw); if (Math.abs(diff) > 0.22) this.yaw = dampAngle(this.yaw, ty, 2.6, dt);
    }
    if (this.sitSpot) { this.pos.x += (this.sitSpot.x - this.pos.x) * Math.min(1, dt * 3); this.pos.z += (this.sitSpot.z - this.pos.z) * Math.min(1, dt * 3); this.yaw = dampAngle(this.yaw, this.sitSpot.yaw ?? this.yaw, 3, dt); }
    // personal distance: step back from the player if they crowd a stationary, talking NPC
    if (!this.path.length && !this.sitSpot && this.talking) {
      const pd = Math.hypot(pl.x - this.pos.x, pl.z - this.pos.z);
      if (pd < 0.85) { const nx = (this.pos.x - pl.x) / (pd + 1e-5), nz = (this.pos.z - pl.z) / (pd + 1e-5), nxp = this.pos.x + nx * dt * 0.6, nzp = this.pos.z + nz * dt * 0.6; if (!g.world.collision.blocked(nxp, nzp, 0.22)) { this.pos.x = nxp; this.pos.z = nzp; } }
    }
    // ---- spacing: NPCs never occupy the same spot (soft push, symmetric because the other NPC runs the same rule) and never stand inside a parked vehicle ----
    for (const o of g.characters.npcs.values()) {
      if (o === this || !o.visible) continue; const dx = this.pos.x - o.pos.x, dz = this.pos.z - o.pos.z, d = Math.hypot(dx, dz), min = 0.62;
      if (d < min) { const k = (min - d) * Math.min(1, dt * 5) * 0.5, nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0; this.pos.x += nx * k; this.pos.z += nz * k; }
    }
    if (g.world.collision) for (const b of g.world.collision.near(this.pos.x, this.pos.z, 0.4)) if (b.enabled && b.id?.startsWith('vehicle_') && g.world.collision.blocked(this.pos.x, this.pos.z, 0.3)) { g.world.collision.resolve(this.pos, 0.3); break; }
    this.root.rotation.y = this.yaw;
    // ---- gaze ----
    const head = this.headWorld(); let tgt = null;
    if (this.lookMode === 'fixed' && this.lookTarget) tgt = this.lookTarget === 'player' ? this._playerHead() : (this.lookTarget.isVector3 ? this.lookTarget : new THREE.Vector3(this.lookTarget[0], this.lookTarget[1] ?? 1.5, this.lookTarget[2]));
    else {
      this.gazeT -= dt;
      if (this.gazeT <= 0) {
        const near = Math.hypot(pl.x - this.pos.x, pl.z - this.pos.z) < 6, conv = this.talking || this.faceTarget?.player;
        const pPlayer = conv ? 0.7 : near ? 0.3 : 0.05; this.gazeAt = Math.random() < pPlayer ? 'player' : 'around';
        this.gazeT = this.gazeAt === 'player' ? 1.2 + Math.random() * 2.2 : 1.5 + Math.random() * 3; this.gazeOff.set((Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 0.35);
      }
      if (this.gazeAt === 'player' && Math.hypot(pl.x - this.pos.x, pl.z - this.pos.z) < 12) tgt = this._playerHead();
      else { const f = new THREE.Vector3(Math.sin(this.yaw + this.gazeOff.x), 0, Math.cos(this.yaw + this.gazeOff.x)); tgt = this.tmp.copy(head).addScaledVector(f, 4); tgt.y = head.y + this.gazeOff.y; }
    }
    let ly = 0, lp = 0;
    if (tgt) { const dx = tgt.x - head.x, dz = tgt.z - head.z, dy = tgt.y - head.y; ly = wrapAngle(Math.atan2(dx, dz) - this.yaw); lp = -Math.atan2(dy, Math.hypot(dx, dz)); if (Math.abs(ly) > 1.9) { ly = 0; lp = 0; } }
    const eye = this.anim.update(dt, this.t, { speed: this.speed, talking: this.talking, lookYaw: ly, lookPitch: lp, lookSpeed: this.speed > 0.1 ? 4 : 7, fear: this.face.exprName === 'fear' });
    this.face.eyeTargetYaw = eye.eyeYaw; this.face.eyeTargetPitch = eye.eyePitch; this.face.update(dt);
  }
  _playerHead() { const p = this.game.player; return this.tmp.set(p.pos.x, p.baseEye - p.crouch * 0.5, p.pos.z); }
}
