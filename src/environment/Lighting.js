import * as THREE from 'three';
import { ROOMS } from './Interior.js';

/** All lighting: limited dynamic lights (perf), realistic fluorescent with scripted flicker/dim/blackout, room light, vehicle & police lights. */
export class Lighting {
  constructor(game, scene) {
    this.game = game; this.scene = scene; this.level = 1; this.flickerT = 0; this.flickerSev = 0; this.blackoutT = 0; this.fk = 1; this.fkC = 1; this.nextDip = 8 + Math.random() * 10;
    this.rooms = {}; this.quality = game.settings.quality; this.flashT = 0; this.policeOn = false; this.mats = {};
    this.ambient = new THREE.AmbientLight(0x2b3544, 0.42); scene.add(this.ambient);
    this.moon = new THREE.DirectionalLight(0x6b83a6, 0.34); this.moon.position.set(-22, 34, -12); scene.add(this.moon);
    const mk = (x, z, y = 2.6) => { const l = new THREE.PointLight(0xe9f4e2, 16, 12, 2); l.position.set(x, y, z); scene.add(l); return l; };
    this.A = mk(-4.2, 1.5); this.Bl = mk(-0.5, 1.8); this.C = mk(4.4, 0.6);
    this.spot = new THREE.SpotLight(0xf2f6ea, 30, 14, 1.35, 0.9, 1.6); this.spot.position.set(-1, 2.95, 1.8); this.spot.target.position.set(-1, 0, 1.8); scene.add(this.spot, this.spot.target);
    this.canopy = new THREE.PointLight(0xfff0d0, 34, 18, 2); this.canopy.position.set(0, 4.1, 12.5); scene.add(this.canopy);
    this.lamp = new THREE.PointLight(0xffd7a0, 26, 17, 2); this.lamp.position.set(11, 6.2, 19.0); scene.add(this.lamp);
    this.roomLight = new THREE.PointLight(0xffe8c0, 8, 6, 2); this.roomLight.position.set(5, 2.5, -3.7); scene.add(this.roomLight);
    this.vehicle = new THREE.SpotLight(0xfff4d8, 0, 38, 0.5, 0.5, 1.2); scene.add(this.vehicle, this.vehicle.target);
    this.police = new THREE.PointLight(0xff2020, 0, 20, 2); scene.add(this.police);
    this.lampMat = null; this.setQuality(this.quality);
  }
  registerFixtures(m) { this.mats = m; }
  buildRoomTubes(B) {
    for (const [id, r] of Object.entries(ROOMS)) {
      const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe9c0, emissiveIntensity: 2 });
      B.box([0.9, 0.03, 0.12], [r.c[0], 2.91, r.c[2]], mat, { cast: false }); this.rooms[id] = { on: true, mat };
    }
  }
  setRoom(id, on) { if (this.rooms[id]) this.rooms[id].on = on; }
  setStore(level) { this.level = level; }
  setQuality(q) {
    this.quality = q; const sh = q !== 'low';
    this.spot.castShadow = sh; this.spot.intensity = q === 'low' ? 0 : 30;
    if (sh) { const s = q === 'high' ? 1024 : 512; this.spot.shadow.mapSize.set(s, s); this.spot.shadow.bias = -0.0008; this.spot.shadow.normalBias = 0.03; this.spot.shadow.camera.near = 0.3; this.spot.shadow.camera.far = 12; }
    this.A.intensity = this.Bl.intensity = this.C.intensity = q === 'low' ? 22 : 16;
  }
  flicker(sec = 1.5, sev = 0.8) { this.flickerT = sec; this.flickerSev = sev; }
  blackout(sec = 2) { this.blackoutT = sec; }
  flash() { this.flashT = 0.35; }
  setPolice(on) { this.policeOn = on; if (!on) this.police.intensity = 0; }
  headlights(on, obj, dir = 1) { this.vehicleObj = on ? obj : null; this.vehicleDir = dir; if (!on) this.vehicle.intensity = 0; }
  update(dt, t) {
    // random subtle dips on the counter-side tube (environmental storytelling), plus scripted flicker
    this.nextDip -= dt; if (this.nextDip <= 0) { this.dipT = 0.12 + Math.random() * 0.2; this.nextDip = 10 + Math.random() * 25; }
    this.dipT = Math.max(0, (this.dipT || 0) - dt);
    let fk = 1;
    if (this.blackoutT > 0) { this.blackoutT -= dt; fk = this.blackoutT < 0.35 ? (Math.random() < 0.5 ? 0.7 : 0.1) : 0.0; }
    else if (this.flickerT > 0) { this.flickerT -= dt; this.fkHold = (this.fkHold ?? 0) - dt; if (this.fkHold <= 0) { this.fkHold = 0.03 + Math.random() * 0.09; this.fkVal = Math.random() < this.flickerSev * 0.6 ? 0.08 + Math.random() * 0.3 : 1; } fk = this.fkVal; }
    this.fk = fk; this.fkC = fk * (this.dipT > 0 ? 0.25 : 1);
    const L = this.level, base = this.quality === 'low' ? 22 : 16;
    this.A.intensity = base * L * fk; this.Bl.intensity = base * L * fk; this.C.intensity = base * L * this.fkC;
    if (this.quality !== 'low') this.spot.intensity = 30 * L * fk;
    if (this.mats.tube) { this.mats.tube.emissiveIntensity = 2.2 * L * fk; this.mats.tubeB.emissiveIntensity = 2.2 * L * fk; this.mats.tubeC.emissiveIntensity = 2.2 * L * this.fkC; }
    this.game.audio.lightBuzz = Math.max(0.0, L * (fk > 0.5 ? 1 : 0.1) * (this.dipT > 0 ? 1.7 : 1));
    // room light follows the closest lit room (one dynamic light for all four back rooms)
    const p = this.game.player.pos; let best = null, bd = 1e9;
    for (const [id, r] of Object.entries(ROOMS)) { if (!this.rooms[id]?.on) continue; const d = Math.hypot(p.x - r.c[0], p.z - r.c[2]); if (d < bd) { bd = d; best = id; } }
    for (const [id, r] of Object.entries(this.rooms)) r.mat.emissiveIntensity = r.on ? 2 * Math.max(0.15, fk) : 0.0;
    if (best && bd < 9) { const c = ROOMS[best].c; this.roomLight.position.set(c[0], 2.5, c[2]); this.roomLight.intensity = 8 * Math.max(0.1, fk); } else this.roomLight.intensity = 0;
    // street lamp: slow tired flicker
    this.lamp.intensity = 26 * (0.92 + 0.08 * Math.sin(t * 40) * (Math.sin(t * 0.7) > 0.93 ? 1 : 0)) * (Math.sin(t * 0.43) > 0.985 ? 0.4 : 1);
    // vehicle headlights follow the active vehicle
    if (this.vehicleObj) { const o = this.vehicleObj; const f = new THREE.Vector3(Math.sin(o.rotation.y), 0, Math.cos(o.rotation.y)).multiplyScalar(this.vehicleDir); this.vehicle.position.set(o.position.x + f.x * 1.9, 0.75, o.position.z + f.z * 1.9); this.vehicle.target.position.set(o.position.x + f.x * 12, 0.2, o.position.z + f.z * 12); this.vehicle.intensity = 90; }
    if (this.policeOn) { const k = Math.floor(t * 3.2) % 2; this.police.color.set(k ? 0x2848ff : 0xff2020); this.police.intensity = 26 + Math.sin(t * 20) * 6; const c = this.game.world.vehicles?.cruiser; if (c) this.police.position.set(c.group.position.x, 2.2, c.group.position.z); }
    // lightning flash
    if (this.flashT > 0) { this.flashT -= dt; this.ambient.intensity = 0.42 + 2.2 * Math.max(0, this.flashT / 0.35) * (Math.random() < 0.6 ? 1 : 0.3); } else this.ambient.intensity = 0.42;
  }
}
