import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { toTexture } from './Textures.js';
import { Tex2 } from './TexturesV2.js';

/**
 * Central vehicle configuration. Each supplied GLB is configured individually (nothing is shared blindly).
 *   key        id used by world.vehicles / story events
 *   file       GLB under public/assets/vehicles
 *   modelYaw   rotation (rad) applied to the model so that its FRONT points to local +Z (the game drives along +Z at yaw 0)
 *   length     real-world length in metres; the model is scaled uniformly so its measured length matches
 *   clearance  extra ground clearance (m), 0 = tyres touch the ground
 *   inset      collision rectangle is the measured body footprint minus this margin on each side
 *   character / scene   story association (documentation + QA)
 *   rest       parked placement { x, z, yaw } for vehicles that sit in the lot all night (others are placed by story events)
 */
export const VEHICLE_CONFIG = {
  tara:      { key: 'tara',      file: 'matiz.glb',       label: 'Daewoo Matiz (Tara)',            kind: 'sedan',  modelYaw: 0, length: 3.5, clearance: 0, inset: 0.03, character: 'tara',   scene: 'Tara leaves at 22:02' },
  truck:     { key: 'truck',     file: 'pickup.glb',      label: 'Pickup truck',                   kind: 'truck',  modelYaw: 0, length: 5.3, clearance: 0, inset: 0.03, character: 'walter', scene: 'Gray pickup, 22:15' },
  cruiser:   { key: 'cruiser',   file: 'police-car.glb',  label: 'Police car',                     kind: 'cruiser', modelYaw: 0, length: 5.1, clearance: 0, inset: 0.03, character: 'ruiz',   scene: 'Police arrival, 02:10', police: true },
  miller:    { key: 'miller',    file: 'mercedes-old.glb', label: 'Old Mercedes-Benz (Mr. Miller)', kind: 'sedan',  modelYaw: 0, length: 4.9, clearance: 0, inset: 0.03, character: 'miller', scene: 'Mr. Miller, 01:00' },
  danielCar: { key: 'danielCar', file: 'citroen.glb',     label: 'Citroën (civilian car)',         kind: 'sedan',  modelYaw: 0, length: 3.8, clearance: 0, inset: 0.03, character: 'daniel', scene: 'Parked in the lot all night', rest: { x: 9.0, z: 7.4, yaw: 0.2 } }
};

/** Loads every configured GLB once. Resolves to { key: gltfScene } ; failed files are simply missing (the world falls back to the procedural car). */
export async function loadVehicleModels(onProgress) {
  const loader = new GLTFLoader(), out = {}, keys = Object.keys(VEHICLE_CONFIG);
  await Promise.all(keys.map(async (k) => {
    try { const g = await loader.loadAsync('/assets/vehicles/' + VEHICLE_CONFIG[k].file); out[k] = g.scene; }
    catch (e) { console.warn('[vehicles] could not load', VEHICLE_CONFIG[k].file, e); }
    onProgress?.(k);
  }));
  return out;
}

/** Turns a loaded GLB into the `built` structure that VehicleActor expects. Measures the real mesh instead of trusting constants. */
export function buildGlbVehicle(cfg, template) {
  const model = template.clone(true), pivot = new THREE.Group(), group = new THREE.Group();
  pivot.rotation.y = cfg.modelYaw; pivot.add(model); group.add(pivot);
  group.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(group);
  const s = cfg.length / Math.max(0.01, box.max.z - box.min.z); model.scale.setScalar(s); group.updateMatrixWorld(true);   // length is measured along the driving axis (after modelYaw)
  box.setFromObject(group); const c = box.getCenter(new THREE.Vector3());
  pivot.position.set(-c.x, -box.min.y + cfg.clearance, -c.z);   // centre on the origin, tyres on y = 0
  group.updateMatrixWorld(true); box.setFromObject(group);
  const size = box.getSize(new THREE.Vector3());
  const mats = new Map();
  model.traverse((o) => {
    if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true; o.frustumCulled = true;
    for (const m of [].concat(o.material)) {
      mats.set(m.name, m);
      if (m.transparent) { m.depthWrite = false; }
      if (m.map) { m.map.anisotropy = 4; }
    }
  });
  let lightbar = null;
  if (cfg.police) {
    const red = [...mats.values()].find((m) => /lightbar_red/.test(m.name)), blue = [...mats.values()].find((m) => /lightbar_blue/.test(m.name));
    if (red && blue) { red.emissiveIntensity = 0; blue.emissiveIntensity = 0; lightbar = { red: { material: red }, blue: { material: blue } }; }
  }
  // The GLB bodies have lamps painted on the texture, so lit lamps are additive glow sprites (VehicleActor drives .material.emissiveIntensity).
  const glowTex = toTexture(Tex2.halo(), 1, 1, { repeat: false });
  const glow = (color, x, y, z, sz) => {
    const m = new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: true });
    Object.defineProperty(m, 'emissiveIntensity', { get() { return this._ei || 0; }, set(v) { this._ei = v; this.opacity = Math.min(1, v / 3) * 0.95; } });
    const sp = new THREE.Sprite(m); sp.scale.set(sz, sz, 1); sp.position.set(x, y, z); group.add(sp); return sp;
  };
  const fz = size.z / 2 + 0.03, hx = size.x * 0.3, hy = Math.min(0.75, size.y * 0.42);
  const heads = [glow(0xfff1c8, -hx, hy, fz, 0.9), glow(0xfff1c8, hx, hy, fz, 0.9)], tails = [glow(0xff2a1a, -hx, hy + 0.05, -fz, 0.55), glow(0xff2a1a, hx, hy + 0.05, -fz, 0.55)];
  tails.forEach((t) => (t.material.emissiveIntensity = 0.2));
  const collider = { hw: size.x / 2 - cfg.inset, hd: size.z / 2 - cfg.inset, size: size.toArray(), scale: s };
  return { group, kind: cfg.kind, heads, tails, lightbar, glb: true, collider, cfg, front: size.z / 2, height: size.y };
}
