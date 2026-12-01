import * as THREE from 'three';
import { Tex, toTexture } from './Textures.js';
import { Tex2 } from './TexturesV2.js';
import { makeProducts } from './Products.js';

/** Shared construction helpers + material library for the environment. */
export class Builder {
  constructor(game, parent) {
    this.game = game; this.parent = parent; this.col = game.world.collision; this.batches = []; this.m = {}; this.mk();
  }
  mk() {
    const S = (o) => new THREE.MeshStandardMaterial(o); const M = this.m;
    const tex = (c, rx, ry) => toTexture(c, rx, ry);
    M.floor = S({ map: tex(Tex2.floor(), 1.45, 1.05), roughness: 1, metalness: 0.0, roughnessMap: tex(Tex2.floorRough(), 1.45, 1.05), bumpMap: tex(Tex2.floor(), 1.45, 1.05), bumpScale: 0.5 });
    M.wallInt = S({ map: tex(Tex2.wall('#b9b49e','#5f6b66','a'), 3, 1), roughness: 0.92 });
    M.wallInt2 = S({ map: tex(Tex2.wall('#9aa39a','#4d5a58','b'), 3, 1), roughness: 0.9 });
    M.wallExt = S({ map: tex(Tex.wall('#7a6f62', 'ext'), 4, 1), roughness: 0.95 });
    M.ceiling = S({ map: tex(Tex2.ceiling(), 3.5, 2.5), roughness: 0.95 });
    M.metal = S({ map: tex(Tex2.steel('#8a8d90','m'), 2, 2), roughness: 0.5, metalness: 0.6 });
    M.metalDark = S({ color: 0x2b2e31, roughness: 0.5, metalness: 0.7 });
    M.shelf = S({ map: tex(Tex2.steel('#6f7a7f','s'), 2, 2), roughness: 0.55, metalness: 0.4 });
    M.counter = S({ map: tex(Tex.laminate(), 3, 1), roughness: 0.5 });
    M.counterFront = S({ color: 0x3e4247, roughness: 0.7 });
    M.black = S({ color: 0x0d0d0e, roughness: 0.6 }); M.white = S({ color: 0xd9d8d2, roughness: 0.7 }); M.plastic = S({ color: 0xb7b4a8, roughness: 0.55 });
    M.beige = S({ color: 0xc9c2ad, roughness: 0.7 }); M.red = S({ color: 0x8a2b27, roughness: 0.6 }); M.blue = S({ color: 0x24405e, roughness: 0.6 });
    M.glass = new THREE.MeshPhysicalMaterial({ color: 0x9db5c4, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1, map: tex(Tex2.glass(), 3, 1) });
    M.glassDoor = new THREE.MeshPhysicalMaterial({ color: 0xa9c0cc, roughness: 0.05, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1 });
    M.doorWood = S({ color: 0x5a4a3a, roughness: 0.75, map: tex(Tex.wood(), 1, 1) });
    M.doorMetal = S({ color: 0x8b8f93, roughness: 0.5, metalness: 0.6 });
    M.asphalt = S({ map: tex(Tex2.asphalt(), 8, 6), roughness: 1, roughnessMap: tex(Tex2.asphaltRough(), 4, 3), envMapIntensity: 1.4 });
    M.concrete = S({ map: tex(Tex.concrete(), 6, 4), roughness: 0.9 });
    M.grass = S({ map: tex(Tex.grass(), 40, 40), roughness: 1 });
    M.tube = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf4f7e8, emissiveIntensity: 2.2, roughness: 0.4 });
    M.tubeB = M.tube.clone(); M.tubeC = M.tube.clone(); M.tubeD = M.tube.clone();
    M.fixture = S({ color: 0xcfcdc4, roughness: 0.6 });
    M.emissiveWarm = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffe0a8, emissiveIntensity: 1.6 });
    M.fridgeLight = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xe8f3ff, emissiveIntensity: 1.3 });
    M.rubber = S({ color: 0x151515, roughness: 0.9 });
    M.dirt = S({ color: 0x2a2620, roughness: 1 });
    M.tile = S({ map: tex(Tex2.tile(), 2, 2), roughness: 0.4 });
    M.cardboard = S({ color: 0x8a6f4c, roughness: 0.95 });
  }
  box(size, pos, mat, { parent = this.parent, solid = false, id = '', occ = false, cast = true, receive = true, rot = null } = {}) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(...size), typeof mat === 'string' ? this.m[mat] : mat); m.position.set(...pos);
    m.castShadow = cast; m.receiveShadow = receive; if (rot) m.rotation.set(...rot); parent.add(m);
    if (solid) this.col.add(pos[0] - size[0] / 2, pos[2] - size[2] / 2, pos[0] + size[0] / 2, pos[2] + size[2] / 2, id);
    if (occ) this.game.interactions.addOccluder(m);
    return m;
  }
  cyl(r, h, pos, mat, { parent = this.parent, seg = 16, solid = false, id = '', cast = true, rt = null } = {}) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt ?? r, r, h, seg), typeof mat === 'string' ? this.m[mat] : mat); m.position.set(...pos); m.castShadow = cast; m.receiveShadow = true; parent.add(m);
    if (solid) this.col.add(pos[0] - r, pos[2] - r, pos[0] + r, pos[2] + r, id); return m;
  }
  plane(w, h, pos, mat, rot = [0, 0, 0], parent = this.parent) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), typeof mat === 'string' ? this.m[mat] : mat); m.position.set(...pos); m.rotation.set(...rot); m.receiveShadow = true; parent.add(m); return m; }
  texMat(canvas, { emissive = 0, rough = 0.7, side = THREE.FrontSide, rx = 1, ry = 1 } = {}) { const m = new THREE.MeshStandardMaterial({ map: toTexture(canvas, rx, ry, { repeat: false }), roughness: rough, side }); if (emissive) { m.emissive = new THREE.Color(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = emissive; } return m; }
  /** Instanced product batch. */
  batch(key, geo, mat, extra = {}) { let b = this.batches.find((x) => x.key === key); if (!b) { b = { key, geo, mat, items: [], ...extra }; this.batches.push(b); } return b; }
  buildBatches() {
    for (const b of this.batches) {
      if (!b.items.length) continue; const im = new THREE.InstancedMesh(b.geo, b.mat, b.items.length); const d = new THREE.Object3D(), c = new THREE.Color();
      b.items.forEach((it, i) => { d.position.set(it.x, it.y, it.z); d.rotation.set(0, it.ry || 0, 0); d.scale.set(it.sx || 1, it.sy || 1, it.sz || 1); d.updateMatrix(); im.setMatrixAt(i, d.matrix); c.set(it.color ?? 0xffffff); im.setColorAt(i, c); });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.castShadow = true; im.receiveShadow = true; this.parent.add(im);
    }
    this.batches = [];
  }
  /** Realistic product library (see Products.js). */
  get P() { return this._P ||= makeProducts(this); }
  products() {
    const lab = (n) => toTexture(Tex.label(n), 1, 1, { repeat: false });
    const P = this._prod ||= {
      bag: [new THREE.BoxGeometry(0.2, 0.28, 0.06), new THREE.MeshStandardMaterial({ map: lab(1), roughness: 0.55 })],
      bag2: [new THREE.BoxGeometry(0.17, 0.24, 0.05), new THREE.MeshStandardMaterial({ map: lab(2), roughness: 0.55 })],
      box: [new THREE.BoxGeometry(0.14, 0.19, 0.075), new THREE.MeshStandardMaterial({ map: lab(3), roughness: 0.7 })],
      can: [new THREE.CylinderGeometry(0.033, 0.033, 0.12, 12), new THREE.MeshStandardMaterial({ map: lab(4), roughness: 0.3, metalness: 0.5 })],
      bottle: [new THREE.CylinderGeometry(0.034, 0.034, 0.24, 12), new THREE.MeshStandardMaterial({ map: lab(5), roughness: 0.3 })],
      carton: [new THREE.BoxGeometry(0.1, 0.05, 0.2), new THREE.MeshStandardMaterial({ map: lab(6), roughness: 0.6 })]
    };
    return P;
  }
  addProduct(kind, x, y, z, ry = 0) { const P = this.products()[kind]; const b = this.batch(kind, P[0], P[1]); const hue = new THREE.Color().setHSL(Math.random(), 0.35, 0.78); b.items.push({ x, y, z, ry, color: hue }); }
}
