import * as THREE from 'three';
import { Tex, toTexture } from './Textures.js';
import { Tex2 } from './TexturesV2.js';
import { mulberry32 } from '../game/utils.js';

/** Wet forecourt, road furniture, overhead lines: a lived-in, lonely highway stop. */
export function buildExteriorDetail(game, B, world, G, env) {
  const M = B.m, rnd = mulberry32(777);
  const add = (m) => { G.add(m); return m; };
  const pudMat = (i) => new THREE.MeshStandardMaterial({ color: 0x050709, roughness: 0.03, metalness: 0.0, envMap: env || null, envMapIntensity: 1.6, transparent: true, opacity: 0.85, alphaMap: toTexture(Tex2.puddle(i), 1, 1, { repeat: false, srgb: false }), depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
  const mats = [pudMat(1), pudMat(2), pudMat(3)];
  const spots = [[-3, 11], [0.5, 14], [4.5, 10.5], [-6, 14.5], [2, 18], [-9, 18.5], [8, 16], [-1.5, 22.5], [6, 25], [-8, 26], [0, 27.5], [10, 23]];
  for (const [x, z] of spots) { const s = 2 + rnd() * 3; const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s * (0.6 + rnd() * 0.4)), mats[Math.floor(rnd() * 3)]); m.rotation.set(-Math.PI / 2, 0, rnd() * 3); m.position.set(x, 0.015 + rnd() * 0.004, z); m.renderOrder = 3; add(m); }
  // storm drain + manhole
  B.cyl(0.45, 0.02, [7.2, 0.01, 17], 'metalDark', { seg: 18, cast: false });
  for (let i = -2; i <= 2; i++) B.box([0.7, 0.025, 0.04], [-4.8, 0.012, 19 + i * 0.1], 'black', { cast: false });
  // road: centre line (broken) already exists; add edge wear & skid marks that lead toward the cross
  const skid = new THREE.MeshBasicMaterial({ color: 0x040405, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  for (const dz of [-0.35, 0.35]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(14, 0.16), skid); m.rotation.x = -Math.PI / 2; m.position.set(6.5, 0.02, 25.5 + dz); m.rotation.z = 0.02; add(m); }
  // pump hoses & holsters
  for (const px of [-3, 3]) for (const side of [-1, 1]) { B.box([0.12, 0.3, 0.1], [px + side * 0.34, 1.1, 12.6], 'black', { cast: false }); const hose = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.018, 6, 18, Math.PI * 1.3), new THREE.MeshStandardMaterial({ color: 0x111, roughness: 0.6 })); hose.position.set(px + side * 0.32, 0.95, 12.6); hose.rotation.set(0, Math.PI / 2, 0.4); add(hose); }
  // hazard-striped bollards & canopy column bands + curbs
  const stripe = document.createElement('canvas'); stripe.width = 64; stripe.height = 64; const sx = stripe.getContext('2d'); sx.fillStyle = '#d9b320'; sx.fillRect(0, 0, 64, 64); sx.fillStyle = '#111'; for (let i = -2; i < 6; i++) { sx.beginPath(); sx.moveTo(i * 16, 0); sx.lineTo(i * 16 + 8, 0); sx.lineTo(i * 16 + 40, 64); sx.lineTo(i * 16 + 32, 64); sx.fill(); }
  const hz = new THREE.MeshStandardMaterial({ map: toTexture(stripe, 1, 1, { repeat: false }), roughness: 0.6 });
  for (const x of [-3, 3]) for (const z of [11.7, 13.5]) B.cyl(0.04, 0.12, [x - 0.9, 0.35, z], hz, { seg: 8, cast: false });
  // weeds in cracks along the building front and fence line
  const weed = new THREE.MeshStandardMaterial({ color: 0x2c3a1e, roughness: 1, side: THREE.DoubleSide });
  for (let i = 0; i < 40; i++) { const w = new THREE.Mesh(new THREE.ConeGeometry(0.03 + rnd() * 0.03, 0.2 + rnd() * 0.3, 4), weed); w.position.set(-8 + rnd() * 16, 0.1, 5.5 + rnd() * 0.3); w.rotation.z = (rnd() - 0.5) * 0.5; add(w); }
  // road signs near the memorial cross: ROUTE 9, MILLBROOK 12, deer crossing
  const sign = (txt, sub, x, z, bg, fg, key, ry = 0) => { B.cyl(0.04, 2.6, [x, 1.3, z], 'metalDark', { seg: 6 }); B.box([1.0, 0.7, 0.03], [x, 2.5, z + 0.05], B.texMat(Tex.sign(txt, { w: 256, h: 180, bg, fg, font: 'bold 44px sans-serif', sub, key }), { rough: 0.35 }), { rot: [0, ry, 0] }); };
  sign('ROUTE 9', 'NORTH', 14.2, 19.2, '#0d3b2a', '#eee', 'rt9', -0.3);
  sign('MILLBROOK', '12 MI', -20, 31.2, '#0d3b2a', '#eee', 'mb12');
  // power lines between the pole row (z=33, every 18 m from x=-110)
  const wire = new THREE.LineBasicMaterial({ color: 0x07090c });
  for (let i = 0; i < 13; i++) for (const [dz, dy] of [[-0.9, 8.5], [0, 8.8], [0.9, 8.5]]) {
    const x0 = -110 + i * 18, x1 = x0 + 18, pts = []; for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push(new THREE.Vector3(x0 + 18 * t, dy - Math.sin(t * Math.PI) * 0.9, 33 + dz)); }
    add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wire));
  }
  for (let i = 0; i < 14; i++) B.box([0.12, 0.12, 2.2], [-110 + i * 18, 8.7, 33], 'metalDark', { cast: false });
  return G;
}
