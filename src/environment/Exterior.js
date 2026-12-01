import * as THREE from 'three';
import { Tex, toTexture } from './Textures.js';
import { mulberry32 } from '../game/utils.js';

export function buildExterior(game, B, world) {
  const G = new THREE.Group(); G.name = 'Exterior'; B.parent = G; game.renderer.scene.add(G);
  const M = B.m, rnd = mulberry32(4242);
  const spec = (id, label, c, s, r = 2.6) => world.spec(id, label, c, s, r);
  // ground, lot, apron, road
  B.plane(400, 400, [0, -0.06, 0], 'grass', [-Math.PI / 2, 0, 0]).material.map.repeat.set(80, 80);
  B.box([48, 0.04, 17.4], [0, -0.04, 13.8], 'asphalt', { cast: false });
  B.box([18, 0.04, 4.2], [0, -0.02, 7.2], 'concrete', { cast: false }); B.box([14.6, 0.04, 0.2], [0, -0.02, 5.1], 'concrete');
  for (const x of [-4, 4]) B.box([2.4, 0.05, 4.2], [x, -0.01, 7.2], 'concrete');
  B.box([240, 0.03, 9], [0, -0.04, 26.5], 'asphalt', { cast: false }); B.box([240, 0.02, 3], [0, -0.05, 21.6], B.m.dirt, { cast: false });
  const yellow = new THREE.MeshBasicMaterial({ color: 0x9c8a3a }), white = new THREE.MeshBasicMaterial({ color: 0xbdbdb4 });
  for (let x = -118; x < 118; x += 6) B.box([3, 0.005, 0.14], [x, -0.02, 26.5], yellow, { cast: false });
  B.box([240, 0.005, 0.12], [0, -0.02, 22.7], white, { cast: false }); B.box([240, 0.005, 0.12], [0, -0.02, 30.3], white, { cast: false });
  for (let i = 0; i < 9; i++) B.box([0.1, 0.006, 2.6], [-8.4 + i * 2.1, 0.01, 7.9], white, { cast: false });
  // store roof + parapet + facade sign
  B.box([14.8, 0.35, 10.8], [0, 3.2, 0], 'wallExt', { cast: true }); B.box([14.8, 0.35, 0.3], [0, 3.55, 5.2], 'wallExt');
  // facade sign: backing box mounted flat on the roof-slab face (front face z=5.4), lettering plane just in front — no overlap with the slab
  B.box([5.4, 0.8, 0.1], [0, 3.2, 5.45], 'metalDark', { cast: false });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.7), B.texMat(Tex.sign("DALE'S STOP", { w: 1024, h: 140, bg: '#6e1d1b', fg: '#f1e6c9', font: 'bold 98px sans-serif', key: 'facade' }), { emissive: 0.5 })); sign.position.set(0, 3.2, 5.505); G.add(sign);
  B.box([1.4, 0.9, 1.1], [3.5, 3.9, -2], 'metal'); B.cyl(0.35, 0.15, [3.5, 4.4, -2], 'metalDark');
  B.box([14.8, 0.3, 0.12], [0, 0.15, 5.12], 'concrete');
  // canopy
  B.box([14.6, 0.4, 7.4], [0, 4.7, 12.6], 'metal', { cast: true });
  B.box([14.7, 0.5, 0.1], [0, 4.55, 16.3], B.texMat(Tex.sign('FUEL · 24 HOURS', { w: 1024, h: 80, bg: '#c9c3ae', fg: '#6e1d1b', font: 'bold 54px sans-serif', key: 'fascia' }), { emissive: 0.35 }));
  B.box([14.7, 0.5, 0.1], [0, 4.55, 8.9], 'wallExt'); B.box([0.1, 0.5, 7.4], [7.3, 4.55, 12.6], 'wallExt'); B.box([0.1, 0.5, 7.4], [-7.3, 4.55, 12.6], 'wallExt');
  for (const x of [-5.5, 5.5]) for (const z of [9.8, 15.4]) B.cyl(0.22, 4.5, [x, 2.25, z], 'concrete', { solid: true, id: 'canopy_col', seg: 10 });
  for (const x of [-4.5, 0, 4.5]) for (const z of [10.6, 14.6]) B.box([1.3, 0.05, 0.4], [x, 4.47, z], 'tube', { cast: false });
  // pumps
  const pumpTex = B.texMat(Tex.sign('UNLEADED', { w: 256, h: 128, bg: '#1d2b3b', fg: '#d8e0e8', font: 'bold 36px sans-serif', sub: '$2.79', key: 'pump' }));
  world.pumps = [];
  for (const x of [-3, 3]) {
    B.box([1.0, 0.18, 4.6], [x, 0.09, 12.6], 'concrete', { solid: true, id: 'island' });
    B.box([0.48, 1.55, 0.7], [x, 0.95, 12.6], B.m.red, { solid: true, id: 'pump' });
    for (const sg of [-1, 1]) { B.box([0.4, 0.3, 0.02], [x, 1.35, 12.6 + sg * 0.36], 'black'); B.plane(0.36, 0.18, [x, 1.15, 12.6 + sg * 0.37], pumpTex, [0, sg > 0 ? 0 : Math.PI, 0]); }
    B.box([0.5, 0.15, 0.72], [x, 1.8, 12.6], 'metalDark');
    // fuel nozzles in holsters on both flanks of the pump, each with a hose looping from a port on the pump body
    for (const sg of [-1, 1]) {
      const hx = x + sg * 0.24;
      B.box([0.07, 0.26, 0.14], [hx + sg * 0.035, 1.0, 12.6], 'metalDark', { cast: false });          // holster bracket (touches pump flank)
      const ng = new THREE.Group(); ng.position.set(hx + sg * 0.095, 1.02, 12.6); G.add(ng);
      B.box([0.05, 0.2, 0.06], [0, 0.04, 0], 'black', { parent: ng }); B.box([0.04, 0.02, 0.09], [sg * 0.01, -0.07, 0.0], 'metalDark', { parent: ng });   // body + trigger guard
      const sp = B.cyl(0.011, 0.3, [sg * 0.03, -0.12, 0], 'metal', { parent: ng, seg: 8 }); sp.rotation.z = -sg * 0.28;                                   // spout dropping into the holster
      const curve = new THREE.CatmullRomCurve3([[hx, 0.62, 12.6], [hx + sg * 0.16, 0.46, 12.6], [hx + sg * 0.3, 0.52, 12.6], [hx + sg * 0.3, 0.9, 12.6], [hx + sg * 0.14, 1.12, 12.6]].map((p) => new THREE.Vector3(...p)));
      const hose = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.017, 8), B.m.rubber); hose.castShadow = true; G.add(hose);
    }
    world.pumps.push({ x, z: 12.6 }); B.cyl(0.07, 0.9, [x, 0.5, 14.7], 'red', { solid: true, id: 'bollard' }); B.cyl(0.07, 0.9, [x, 0.5, 10.5], 'red', { solid: true, id: 'bollard' });
  }
  // store-front dressing: ice chest, bins, air machine, bench, newspaper box
  B.box([1.6, 1.2, 0.7], [-5.2, 0.6, 5.65], 'white', { solid: true, id: 'ice' }); B.plane(1.0, 0.3, [-5.2, 0.95, 6.01], B.texMat(Tex.sign('ICE', { w: 256, h: 80, bg: '#2d6ea6', font: 'bold 56px sans-serif', key: 'ice' })));
  for (const x of [2.6, -2.7]) { B.cyl(0.32, 0.9, [x, 0.45, 6.0], 'metalDark', { solid: true, id: 'bin' }); B.cyl(0.34, 0.05, [x, 0.92, 6.0], 'black'); }
  B.box([0.5, 1.5, 0.45], [7.4, 0.75, 6.2], 'blue', { solid: true, id: 'air' }); B.box([0.35, 0.2, 0.02], [7.4, 1.2, 6.43], 'black');
  B.box([1.5, 0.08, 0.5], [4.4, 0.5, 5.6], 'doorWood', { solid: true, id: 'bench' }); B.box([1.5, 0.5, 0.06], [4.4, 0.8, 5.35], 'doorWood');
  B.box([0.5, 1.0, 0.45], [6.3, 0.5, 5.6], 'red', { solid: true, id: 'news' });
  // dumpster & rear
  B.box([2.3, 1.4, 1.3], [-10, 0.7, -3.4], new THREE.MeshStandardMaterial({ color: 0x24402e, roughness: 0.7 }), { solid: true, id: 'dumpster' }); B.box([2.35, 0.1, 1.4], [-10, 1.45, -3.4], 'black');
  B.box([46, 2.4, 0.15], [0, 1.2, -9.6], M.dirt, { solid: true, id: 'fence' }); for (let x = -22; x <= 22; x += 2) B.box([0.12, 2.6, 0.12], [x, 1.3, -9.6], 'doorWood');
  B.box([0.15, 2.4, 20], [-22.8, 1.2, 0], M.dirt, { solid: true, id: 'fenceW' }); B.box([0.15, 2.4, 20], [22.8, 1.2, 0], M.dirt, { solid: true, id: 'fenceE' });
  for (let x = -21; x <= 21; x += 3) { B.box([0.1, 0.9, 0.1], [x, 0.45, 21.7], 'doorWood'); } B.box([44, 0.08, 0.06], [0, 0.8, 21.7], 'doorWood'); B.box([44, 0.08, 0.06], [0, 0.5, 21.7], 'doorWood');
  // roadside price sign
  for (const dx of [-0.9, 0.9]) B.cyl(0.07, 5.3, [-15 + dx, 2.65, 19.7], 'metalDark', { seg: 8 });
  B.col.add(-16.1, 19.45, -13.9, 19.95, 'pole');
  B.box([2.8, 2.4, 0.2], [-15, 5.9, 19.8], 'metalDark');   // cabinet sits on the posts (4.7 → 7.1), posts stop inside it
  B.plane(2.6, 2.2, [-15, 5.9, 19.915], B.texMat(Tex.sign("DALE'S STOP", { w: 512, h: 256, bg: '#6e1d1b', fg: '#f1e6c9', font: 'bold 74px sans-serif', sub: 'UNLEADED 2.79', key: 'pole' }), { emissive: 0.45 }));
  // street lamp + memorial cross (environmental storytelling)
  B.cyl(0.1, 6.4, [11, 3.2, 19.0], 'metalDark', { solid: true, id: 'lamp', seg: 8 }); B.box([1.2, 0.1, 0.1], [10.5, 6.35, 19.0], 'metalDark'); B.box([0.5, 0.12, 0.3], [9.95, 6.3, 19.0], new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xffd7a0, emissiveIntensity: 2.2 }));
  const cross = new THREE.Group(); cross.position.set(12.2, 0, 20.5); G.add(cross); world.crossGroup = cross;
  const wood = new THREE.MeshStandardMaterial({ color: 0xcfcbbd, roughness: 0.85 }); const cm = (w, h, d, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood); m.position.set(x, y, 0); m.castShadow = true; cross.add(m); };
  cm(0.07, 1.0, 0.05, 0, 0.5); cm(0.5, 0.07, 0.05, 0, 0.78);
  const old = new THREE.MeshStandardMaterial({ color: 0x6c6254, roughness: 1 });
  for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), old); f.position.set((rnd() - 0.5) * 0.7, 0.05 + rnd() * 0.08, 0.1 + rnd() * 0.25); cross.add(f); }
  world.crossFresh = new THREE.Group(); cross.add(world.crossFresh); world.crossFresh.visible = false;
  for (let i = 0; i < 7; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xe2dfd2 : 0xc9bfa2, roughness: 0.85 })); f.position.set((rnd() - 0.5) * 0.4, 0.1 + rnd() * 0.08, 0.28 + rnd() * 0.12); world.crossFresh.add(f); }
  B.box([0.9, 0.04, 0.6], [12.2, 0.02, 20.7], M.dirt, { cast: false });
  spec('cross', 'Look at the roadside cross', [12.2, 0.6, 20.5], [1.0, 1.3, 0.8], 3.2);
  // distant dressing: trees, buildings (silhouettes), hedges
  const trunkG = new THREE.CylinderGeometry(0.2, 0.3, 4, 6), leafG = new THREE.ConeGeometry(2.0, 6.5, 7);
  const trees = []; const add = (x, z) => trees.push([x, z, 0.8 + rnd() * 1.1]);
  for (let i = 0; i < 90; i++) { const a = rnd() * Math.PI * 2, r = 40 + rnd() * 60; const x = Math.cos(a) * r * 1.6, z = Math.sin(a) * r; if (z > 16 && z < 36 && Math.abs(x) < 130) continue; add(x, z); }
  for (let i = 0; i < 30; i++) add(-30 + rnd() * 60, -14 - rnd() * 25); for (let i = 0; i < 18; i++) { add(-34 - rnd() * 12, -8 + rnd() * 30); add(34 + rnd() * 12, -8 + rnd() * 30); }
  const tI = new THREE.InstancedMesh(trunkG, new THREE.MeshStandardMaterial({ color: 0x2b2118, roughness: 1 }), trees.length), lI = new THREE.InstancedMesh(leafG, new THREE.MeshStandardMaterial({ color: 0x14221a, roughness: 1 }), trees.length), d = new THREE.Object3D();
  trees.forEach(([x, z, s], i) => { d.position.set(x, 2 * s, z); d.scale.set(s, s, s); d.rotation.set(0, rnd() * 6, 0); d.updateMatrix(); tI.setMatrixAt(i, d.matrix); d.position.y = 6 * s; d.updateMatrix(); lI.setMatrixAt(i, d.matrix); });
  G.add(tI, lI);
  const bm = new THREE.MeshStandardMaterial({ color: 0x0c1015, roughness: 1 });
  const bx = (w, h, dd, x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), bm); m.position.set(x, h / 2, z); G.add(m); };
  bx(18, 9, 14, -70, 70); bx(8, 14, 8, 60, 90); const silo = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 26, 12), bm); silo.position.set(-38, 13, 85); G.add(silo);
  const tw = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 4, 12), bm); tw.position.set(110, 24, 120); const tl = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 22, 6), bm); tl.position.set(110, 11, 120); G.add(tw, tl);
  for (let i = 0; i < 14; i++) { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 9, 6), bm); pole.position.set(-110 + i * 18, 4.5, 33); G.add(pole); }
  // moon
  const moon = new THREE.Mesh(new THREE.SphereGeometry(5, 16, 12), new THREE.MeshBasicMaterial({ color: 0xc9d3e0, fog: false })); moon.position.set(-90, 95, -120); G.add(moon);
  B.buildBatches();
  return G;
}
