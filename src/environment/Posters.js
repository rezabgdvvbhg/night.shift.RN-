import * as THREE from 'three';
import { mulberry32 } from '../game/utils.js';

/**
 * Wall posters loaded from public/assets/posters/manifest.json. Each entry: { file, slot, width? }.
 * Posters are real image textures on thin paper planes with a darker paper edge, tape at the top corners and a slight wall offset,
 * sitting on named wall slots that were checked to be free of fixtures, signs and interactables.
 */
export const POSTER_SLOTS = {
  east_a: { x: 6.93, y: 1.55, z: 3.4, ry: -Math.PI / 2 },
  east_b: { x: 6.93, y: 1.55, z: -2.8, ry: -Math.PI / 2 },
  east_c: { x: 6.93, y: 1.55, z: 2.55, ry: -Math.PI / 2 },
  east_d: { x: 6.93, y: 1.55, z: -1.9, ry: -Math.PI / 2 }
};

export async function loadPosters(game, parent) {
  let list = [];
  try { const r = await fetch('/assets/posters/manifest.json'); if (r.ok) { const j = JSON.parse(await r.text()); list = Array.isArray(j.posters) ? j.posters : []; } } catch (e) { return 0; }   // no manifest / not JSON: nothing to place
  const loader = new THREE.TextureLoader(); const rnd = mulberry32(77); let n = 0;
  for (const p of list) {
    const slot = POSTER_SLOTS[p.slot]; if (!slot || !p.file) continue;
    try {
      const tex = await loader.loadAsync('/assets/posters/' + encodeURIComponent(p.file)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const w = p.width ?? 0.5, h = w * (tex.image.height / tex.image.width);
      const g = new THREE.Group(); g.position.set(slot.x, slot.y, slot.z); g.rotation.y = slot.ry + (rnd() - 0.5) * 0.03; parent.add(g);
      const edge = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.012, h + 0.012), new THREE.MeshStandardMaterial({ color: 0x2a2620, roughness: 1 })); edge.position.z = 0.002; g.add(edge);
      const paper = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82, metalness: 0, color: 0xe8e3d6 })); paper.position.z = 0.0035; paper.receiveShadow = true; g.add(paper);
      for (const sx of [-1, 1]) { const tape = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.022), new THREE.MeshStandardMaterial({ color: 0xd8d0b0, transparent: true, opacity: 0.55, roughness: 0.6 })); tape.position.set(sx * (w / 2 - 0.02), h / 2 - 0.006, 0.005); tape.rotation.z = sx * 0.5; g.add(tape); }
      n++;
    } catch (e) { console.warn('[posters] could not load', p.file); }
  }
  return n;
}
