import * as THREE from 'three';
import { toTexture } from './Textures.js';
import { Tex2 } from './TexturesV2.js';

/** Sky dome, one-shot reflection bake, light halos and slow ground mist. */
export function buildAtmosphere(game, world) {
  const scene = game.renderer.scene, R = game.renderer.renderer;
  const G = new THREE.Group(); G.name = 'Atmosphere'; scene.add(G);
  const skyTex = toTexture(Tex2.sky(), 1, 1, { repeat: false });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(380, 24, 12), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false })); dome.renderOrder = -10; G.add(dome);
  // halos at canopy lights + street lamp, light cone under the lamp
  const halo = toTexture(Tex2.halo(), 1, 1, { repeat: false });
  const hm = (c, o) => new THREE.SpriteMaterial({ map: halo, color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const sprites = [];
  const sp = (x, y, z, s, c, o) => { const p = new THREE.Sprite(hm(c, o)); p.position.set(x, y, z); p.scale.set(s, s, 1); G.add(p); sprites.push(p); return p; };
  const lamp = sp(11, 6.5, 19, 9, 0xffd9a0, 0.65);
  for (const x of [-4, 0, 4]) for (const z of [10, 14]) sp(x, 4.6, z, 3.2, 0xf4f6e8, 0.35);
  sp(-15, 4.9, 19.8, 5, 0xffb080, 0.18);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(4.2, 6.2, 20, 1, true), new THREE.MeshBasicMaterial({ map: toTexture(Tex2.cone(), 1, 1, { repeat: false }), color: 0xffe2b0, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); cone.position.set(11, 3.3, 19); G.add(cone);
  // ground mist layers (slow drift)
  const mt = toTexture(Tex2.mist(), 3, 3); const mists = [];
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(90, 70), new THREE.MeshBasicMaterial({ map: mt.clone(), color: 0x6f7f90, transparent: true, opacity: 0.1 - i * 0.02, depthWrite: false, blending: THREE.NormalBlending })); m.material.map.needsUpdate = true; m.rotation.x = -Math.PI / 2; m.position.set(0, 0.25 + i * 0.5, 18); m.renderOrder = 4; G.add(m); mists.push(m); }
  // reflections: bake once from the lot; assigned to wet materials
  let env = null;
  try {
    const rt = new THREE.WebGLCubeRenderTarget(64); const cc = new THREE.CubeCamera(0.3, 200, rt); cc.position.set(0, 1.6, 13);
    mists.forEach((m) => (m.visible = false)); cc.update(R, scene); mists.forEach((m) => (m.visible = true)); env = rt.texture;
  } catch (e) { console.warn('env bake skipped', e); }
  if (env) for (const k of ['asphalt', 'concrete']) { const mat = world.builder?.m?.[k]; if (mat) { mat.envMap = env; mat.envMapIntensity = k === 'asphalt' ? 0.9 : 0.35; mat.needsUpdate = true; } }
  const a = { group: G, env, update(dt, t) { mists.forEach((m, i) => { m.material.map.offset.x = (t * 0.003 * (i + 1)) % 1; m.material.map.offset.y = (t * 0.0015 * (3 - i)) % 1; }); lamp.material.opacity = 0.6 + Math.sin(t * 1.7) * 0.05; } };
  return a;
}
