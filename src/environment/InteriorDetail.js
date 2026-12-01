import * as THREE from 'three';
import { Tex, toTexture } from './Textures.js';
import { Tex2 } from './TexturesV2.js';
import { mulberry32 } from '../game/utils.js';

/** Extra realism + unease inside the store. All decorative and non-solid, placed away from waypoints/interactions. */
export function buildInteriorDetail(game, B, world, G) {
  const M = B.m, rnd = mulberry32(1013), H = 3.0;
  const T = (c, o = {}) => new THREE.MeshStandardMaterial({ map: toTexture(c, 1, 1, { repeat: false }), roughness: 0.8, ...o });
  const decal = (w, h, pos, rot, mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(...pos); m.rotation.set(...rot); m.renderOrder = 2; G.add(m); return m; };
  const dark = (op, key) => new THREE.MeshStandardMaterial({ color: 0x05070a, roughness: 0.08, metalness: 0, transparent: true, opacity: op, alphaMap: toTexture(Tex2.puddle(key), 1, 1, { repeat: false, srgb: false }), depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });

  // entrance: rubber mat + wet footprints dragged toward the counter
  B.box([1.7, 0.02, 1.0], [0, 0.012, 4.3], 'rubber', { cast: false });
  for (let i = 0; i < 6; i++) decal(0.9 + rnd() * 0.6, 0.6 + rnd() * 0.4, [-0.4 + i * 0.45 + rnd() * 0.3, 0.014, 3.4 - i * 0.5 + rnd() * 0.3], [-Math.PI / 2, 0, rnd() * 3], dark(0.55, 1 + (i % 3)));
  // mopped / spilled slicks near the aisles
  for (const [x, z] of [[-1.2, 0.6], [1.1, -1.0], [3.4, 0.9]]) decal(1.4, 1.1, [x, 0.013, z], [-Math.PI / 2, 0, rnd() * 3], dark(0.35, 2));

  // ceiling: stains, vents, conduit
  for (const [x, z] of [[-4.6, -3.6], [-3.0, 1.4], [1.8, -3.4], [5.5, -3.6]]) decal(1.8, 1.8, [x, H - 0.012, z], [Math.PI / 2, 0, 0], new THREE.MeshBasicMaterial({ map: toTexture(Tex.grime(), 1, 1, { repeat: false }), color: 0x4a3418, transparent: true, opacity: 0.45, depthWrite: false }));
  for (const [x, z] of [[-2.0, 3.0], [2.2, 1.4], [5.0, 0.6]]) { B.box([0.6, 0.04, 0.6], [x, H - 0.02, z], 'metal', { cast: false }); for (let k = -2; k <= 2; k++) B.box([0.5, 0.01, 0.015], [x, H - 0.045, z + k * 0.1], 'black', { cast: false }); }
  B.box([0.12, 0.12, 8.5], [-5.6, H - 0.2, -0.5], 'metal', { cast: false }); B.box([0.06, 0.06, 10], [6.6, H - 0.1, 0], 'metalDark', { cast: false });

  // notices taped on the glass + ticking Oct-2013 calendar in the office (tapes for that month are missing)
  const note = (txt, w, h, pos, rot, bg = '#e8e2c8', fg = '#2a2622', k) => B.box([w, h, 0.004], pos, T(Tex.sign(txt, { w: 256, h: Math.round(256 * h / w), bg, fg, font: 'bold 28px sans-serif', key: k }), { emissive: 0 }), { cast: false });
  note('NO RESTROOM\nWITHOUT PURCHASE', 0.4, 0.3, [-2.4, 1.5, 4.96], [0, 0, 0], '#e8e2c8', '#7a1f1c', 'n1');
  note('WE CARD\nEVERYONE', 0.32, 0.22, [1.2, 1.35, 4.96], [0, 0, 0.03], '#d8d2b8', '#222', 'n2');
  note('CASH DROP SAFE\nEMPLOYEES HAVE\nNO ACCESS', 0.34, 0.34, [3.0, 1.45, 4.96], [0, 0, -0.02], '#ddd8c0', '#222', 'n3');
  B.box([0.36, 0.45, 0.005], [1.0, 1.65, -4.94], T(Tex2.calendar(), { roughness: 0.9 }), { cast: false });

  // counter clutter (clear of register 3.4, receipt 3.95, bag 4.7, phone 5.35, CRT 5.9)
  B.cyl(0.07, 0.13, [4.35, 1.1, 2.88], T(Tex.glass ? Tex.glass() : Tex2.glass(), { transparent: true, opacity: 0.5, roughness: 0.1 }), { seg: 12 });
  B.box([0.28, 0.12, 0.22], [2.95, 1.1, 2.78], 'metalDark', { cast: false });          // lottery terminal
  B.box([0.04, 0.3, 0.12], [6.05, 1.2, 2.3], 'black', { cast: false });               // lighter rack
  for (let i = 0; i < 7; i++) B.box([0.09, 0.005, 0.05], [3.6 + rnd() * 2.4, 1.056, 2.35 + rnd() * 0.5], i % 2 ? 'white' : 'beige', { cast: false, rot: [0, rnd() * 3, 0] });  // loose slips

  // fallen product + wet floor sign + mop bucket
  for (let i = 0; i < 6; i++) B.addProduct(i % 2 ? 'can' : 'bag', -2.4 + rnd() * 1.4, 0.03, 0.2 + rnd() * 1.6, rnd() * 3);
  const sg = new THREE.Group(); sg.position.set(-2.55, 0, 0.9); sg.rotation.y = 0.5; G.add(sg);
  const yel = new THREE.MeshStandardMaterial({ color: 0xd9b320, roughness: 0.5 });
  B.box([0.32, 0.55, 0.02], [0, 0.28, 0.12], yel, { parent: sg, rot: [0.22, 0, 0] }); B.box([0.32, 0.55, 0.02], [0, 0.28, -0.12], yel, { parent: sg, rot: [-0.22, 0, 0] });
  B.cyl(0.17, 0.3, [6.3, 0.15, 1.0], T(Tex2.steel('#8a8a86', 'bucket')), { seg: 12 }); B.cyl(0.02, 1.3, [6.38, 0.65, 0.96], 'metal', { seg: 6 });

  // fire extinguisher, security mirror, bulletin boards
  B.cyl(0.07, 0.38, [6.85, 0.55, 3.4], 'red', { seg: 10 }); B.box([0.08, 0.16, 0.03], [6.9, 1.0, 3.4], 'black', { cast: false });
  const mir = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xaab4bb, metalness: 1, roughness: 0.08 })); mir.position.set(6.55, H - 0.32, 4.6); mir.rotation.x = -Math.PI / 2 - 0.5; mir.rotation.z = 0.6; G.add(mir);

  return G;
}
