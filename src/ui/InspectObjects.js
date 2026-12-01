import * as THREE from 'three';
import { NOTE_TEXT, receiptCanvas, noteCanvas, portraitCanvas, photoBackCanvas, counterPhotoCanvas } from '../data/story/Evidence.js';

const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.7, ...o });

function paper(canvas, w, h, curl = 0) {
  const g = new THREE.PlaneGeometry(w, h, 24, 24); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sin(x * 9) * curl + Math.cos(y * 7) * curl * 0.6); } g.computeVertexNormals();
  const m = new THREE.Mesh(g, std({ map: tex(canvas), side: THREE.DoubleSide, roughness: 0.9 })); return m;
}
export function receiptObject() { const g = new THREE.Group(); g.add(paper(receiptCanvas(), 0.14, 0.28, 0.004)); g.rotation.set(0, 0, 0.0); return g; }
export function noteObject(text) { const g = new THREE.Group(); g.add(paper(noteCanvas(text), 0.24, 0.18, 0.002)); return g; }
export function photoObject(side = 'front', portraitImg = null) {
  const g = new THREE.Group(); const w = 0.18, h = 0.23;
  const card = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.003), std({ color: 0xe8e2d2 })); g.add(card);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.92, h * 0.92), std({ map: tex(portraitCanvas()), roughness: 0.3 })); front.position.z = 0.0018; g.add(front);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std({ map: tex(photoBackCanvas()) })); back.position.z = -0.0018; back.rotation.y = Math.PI; g.add(back);
  g.userData.front = front; g.userData.portraitMat = front.material;
  if (portraitImg) new THREE.TextureLoader().load(portraitImg, (t) => { t.colorSpace = THREE.SRGBColorSpace; front.material.map = t; front.material.needsUpdate = true; });
  if (side === 'back') g.rotation.y = Math.PI; return g;
}
export function counterPhotoObject() { const g = new THREE.Group(); const w = 0.24, h = 0.18; g.add(new THREE.Mesh(new THREE.BoxGeometry(w + 0.01, h + 0.01, 0.003), std({ color: 0xeee9da }))); const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std({ map: tex(counterPhotoCanvas({ figureAlpha: 0.22 })), roughness: 0.3 })); f.position.z = 0.002; g.add(f); return g; }
export function clipObject() {
  const g = new THREE.Group(); const pts = []; const R = 0.022, r = 0.009;
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; pts.push(new THREE.Vector2(Math.cos(a) * rr, Math.sin(a) * rr)); }
  const shape = new THREE.Shape(pts); const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.0014, bevelSize: 0.0014, bevelSegments: 2 });
  const star = new THREE.Mesh(geo, std({ color: 0xff7fb0, roughness: 0.28, metalness: 0.05 })); g.add(star);
  const nick = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.006, 0.008), std({ color: 0xe8e8e8 })); nick.position.set(0.013, 0.012, 0.003); g.add(nick);
  const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.007, 0.006), std({ color: 0xb8bcc0, metalness: 0.9, roughness: 0.3 })); clasp.position.set(0, -0.016, -0.004); g.add(clasp);
  const hair = std({ color: 0x4a3226, roughness: 0.6 }); for (let i = 0; i < 6; i++) { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.01, -0.016, -0.005), new THREE.Vector3(-0.03 + i * 0.004, -0.03, -0.004 + i * 0.001), new THREE.Vector3(-0.045 + i * 0.01, -0.05 - i * 0.004, 0.0)]); g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 8, 0.0004, 4), hair)); }
  g.scale.setScalar(4.5); return g;
}
export function bagObject(contents = true) {
  const g = new THREE.Group(); const bag = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.03, 4, 4, 1), new THREE.MeshPhysicalMaterial({ color: 0xdde6ea, transparent: true, opacity: 0.28, roughness: 0.2, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })); g.add(bag);
  const seal = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.032), std({ color: 0xc8352c })); seal.position.y = 0.15; g.add(seal);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.06), std({ color: 0xf2f0e6 })); label.position.set(0, 0.1, 0.0165); g.add(label);
  if (contents) { const n = paper(noteCanvas(NOTE_TEXT), 0.14, 0.1, 0); n.position.set(-0.02, -0.04, 0.003); n.rotation.z = 0.15; g.add(n); const p = photoObject(); p.scale.setScalar(0.55); p.position.set(0.04, -0.06, 0.008); p.rotation.z = -0.2; g.add(p); const c = clipObject(); c.scale.setScalar(1.0); c.position.set(-0.05, -0.12, 0.01); g.add(c); }
  g.rotation.z = 0.05; return g;
}
