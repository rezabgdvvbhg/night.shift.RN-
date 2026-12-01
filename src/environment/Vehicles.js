import * as THREE from 'three';

const S = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.35, ...o });

function wheel(parent, x, z, r = 0.34) {
  const g = new THREE.Group(); g.position.set(x, r, z); parent.add(g);
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.26, 20), S(0x111111, { roughness: 0.9, metalness: 0 })); tire.rotation.z = Math.PI / 2; g.add(tire);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.55, 0.28, 14), S(0x8a8d90, { metalness: 0.8 })); hub.rotation.z = Math.PI / 2; g.add(hub); return g;
}
function lamp(parent, x, y, z, color, w = 0.3) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 0.05), new THREE.MeshStandardMaterial({ color: 0x222222, emissive: color, emissiveIntensity: 0 })); m.position.set(x, y, z); parent.add(m); return m; }

export function buildPickup(color = 0x6a6d70) {
  const g = new THREE.Group(), paint = S(color, { roughness: 0.55 }), glass = S(0x10161c, { roughness: 0.1, metalness: 0.9 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.85, 5.2), paint); body.position.y = 0.85; g.add(body);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.78, 1.9), paint); cab.position.set(0, 1.62, 0.7); g.add(cab);
  const gl = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.55, 1.5), glass); gl.position.set(0, 1.65, 0.75); g.add(gl);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 1.9), S(0x222324, { roughness: 0.9 })); bed.position.set(0, 1.28, -1.6); g.add(bed);
  for (const sx of [-0.95, 0.95]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 1.9), paint); w.position.set(sx, 1.5, -1.6); g.add(w); }
  const tg = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.5, 0.08), paint); tg.position.set(0, 1.5, -2.55); g.add(tg);
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.28, 0.2), S(0x3a3c3e)); bumper.position.set(0, 0.55, 2.65); g.add(bumper);
  const mud = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.35, 5.0), S(0x3a352c, { roughness: 1, metalness: 0 })); mud.position.y = 0.55; g.add(mud);
  for (const [x, z] of [[-0.95, 1.7], [0.95, 1.7], [-0.95, -1.7], [0.95, -1.7]]) wheel(g, x, z, 0.4);
  const heads = [lamp(g, -0.7, 0.95, 2.62, 0xfff2d0), lamp(g, 0.7, 0.95, 2.62, 0xfff2d0)], tails = [lamp(g, -0.8, 1.2, -2.62, 0xff2010, 0.2), lamp(g, 0.8, 1.2, -2.62, 0xff2010, 0.2)];
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.2), new THREE.MeshStandardMaterial({ color: 0xcfcab8, roughness: 0.6 })); plate.position.set(0, 0.8, -2.63); plate.rotation.y = Math.PI; g.add(plate);
  return { group: g, heads, tails, kind: 'truck', halfLen: 2.6 };
}
export function buildSedan(color = 0x6b2a2a, kind = 'sedan') {
  const g = new THREE.Group(), paint = S(color, { roughness: 0.5 }), glass = S(0x0f151b, { roughness: 0.1, metalness: 0.9 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.62, 4.5), paint); body.position.y = 0.62; g.add(body);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.55, 2.3), paint); cab.position.set(0, 1.18, -0.2); g.add(cab);
  const gl = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.4, 2.1), glass); gl.position.set(0, 1.2, -0.2); g.add(gl);
  for (const [x, z] of [[-0.82, 1.4], [0.82, 1.4], [-0.82, -1.4], [0.82, -1.4]]) wheel(g, x, z, 0.32);
  const heads = [lamp(g, -0.6, 0.72, 2.26, 0xfff2d0, 0.28), lamp(g, 0.6, 0.72, 2.26, 0xfff2d0, 0.28)], tails = [lamp(g, -0.65, 0.78, -2.26, 0xff2010, 0.3), lamp(g, 0.65, 0.78, -2.26, 0xff2010, 0.3)];
  return { group: g, heads, tails, kind, halfLen: 2.3 };
}
export function buildCruiser() {
  const v = buildSedan(0x0e0f12, 'cruiser'), g = v.group;
  const white = S(0xe8e8e4, { roughness: 0.5 });
  for (const sx of [-0.905, 0.905]) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.4, 2.3), white); d.position.set(sx, 0.55, 0); g.add(d); }
  const bar = new THREE.Group(); bar.position.set(0, 1.52, -0.2); g.add(bar);
  const red = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.28), new THREE.MeshStandardMaterial({ color: 0x330000, emissive: 0xff1a1a, emissiveIntensity: 0 })); red.position.x = -0.3; const blue = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.28), new THREE.MeshStandardMaterial({ color: 0x000022, emissive: 0x2a48ff, emissiveIntensity: 0 })); blue.position.x = 0.3; bar.add(red, blue);
  v.lightbar = { red, blue };
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#e8e8e4'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#12233a'; x.font = 'bold 44px sans-serif'; x.textAlign = 'center'; x.fillText('POLICE', 128, 48);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  for (const sx of [-0.915, 0.915]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.27), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 })); p.position.set(sx, 0.58, 0); p.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2; g.add(p); }
  return v;
}

/** A drivable vehicle actor: follows a spline at speed, with engine audio and headlights. */
export class VehicleActor {
  constructor(game, built, id) { this.game = game; this.id = id; this.b = built; this.group = built.group; this.group.visible = false; this.speed = 0; this.engine = null; this.lightsOn = false; game.renderer.scene.add(this.group); this.group.traverse((o) => { o.castShadow = true; });
    // Collision footprint (rotated rectangle matching the visible body). Active only while the vehicle is parked and visible.
    const c = built.collider; this.box = c ? game.world.collision.addOriented(0, 0, c.hw, c.hd, 0, 'vehicle_' + id) : null; if (this.box) this.box.enabled = false;
  }
  syncCollider() { if (!this.box) return; const p = this.group.position; this.box.enabled = this.group.visible && !this.run; this.game.world.collision.moveOriented(this.box, p.x, p.z, this.group.rotation.y); }
  place(x, z, yaw) { this.group.position.set(x, 0, z); this.group.rotation.y = yaw; this.group.visible = true; this.syncCollider(); }
  hide() { this.group.visible = false; if (this.box) this.box.enabled = false; this.stopEngine(); this.setLights(false); }
  setLights(on) { this.lightsOn = on; for (const h of this.b.heads) h.material.emissiveIntensity = on ? 3 : 0; this.game.world.lighting.headlights(on, this.group); }
  brake(on) { for (const t of this.b.tails) t.material.emissiveIntensity = on ? 2.5 : 0.2; }
  startEngine() { if (!this.engine) this.engine = this.game.audio.startEngine(this.b.kind, { x: this.group.position.x, y: 1, z: this.group.position.z }); }
  stopEngine() { this.engine?.stop(); this.engine = null; }
  /** Drive through points [[x,z],...] at m/s; resolves when stopped at the end. */
  drive(points, { speed = 8, lights = true, endSpeed = 0, siren = false, reverse = false } = {}) {
    const g = this.game; const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal'); const len = curve.getLength();
    this.group.visible = true; if (this.box) this.box.enabled = false; this.startEngine(); if (lights) this.setLights(true);
    return new Promise((res) => { this.run = { curve, len, d: 0, vmax: speed, endSpeed, res, v: 0, reverse }; });
  }
  update(dt) {
    const r = this.run; if (!r) { if (this.engine) this.engine.update(this.group.position, this.speed); return; }
    const fast = this.game.fast; const remain = r.len - r.d;
    const brakeDist = (r.v * r.v) / (2 * 3.5) + 0.3;
    const target = remain < brakeDist ? Math.max(0.0, r.endSpeed) : r.vmax; r.v += (target - r.v) * Math.min(1, dt * (target < r.v ? 1.6 : 0.8));
    this.brake(target < r.v - 0.3);
    r.d += (fast ? r.vmax * 4 : Math.max(r.v, remain < 0.5 ? 0.4 : 0.0)) * dt; this.speed = r.v;
    const u = Math.min(1, r.d / r.len); const p = r.curve.getPointAt(u), t = r.curve.getTangentAt(Math.min(0.999, u));
    this.group.position.set(p.x, 0, p.z);
    const want = Math.atan2(t.x, t.z) + (r.reverse ? Math.PI : 0);   // reversing: nose points away from the direction of travel; yaw eases toward the wanted heading (no instant flips)
    if (fast || r.d < 0.01) { this.group.rotation.y = r.d < 0.01 && !fast && !r.reverse ? this.group.rotation.y : want; } else { let df = want - this.group.rotation.y; df = Math.atan2(Math.sin(df), Math.cos(df)); this.group.rotation.y += df * Math.min(1, dt * 4); }
    if (this.engine) this.engine.update(this.group.position, r.v);
    if (u >= 1 || remain < 0.05) { this.run = null; this.speed = 0; this.brake(false); this.syncCollider(); r.res(); }
  }
}
