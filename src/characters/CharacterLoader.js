import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { buildCharacter } from './CharacterBuilder.js';

/**
 * Loads a character: tries the authored GLB named by the JSON (asset_files.model) first; if it does not exist, builds the detailed
 * procedural rig. NOTE: no GLB files were supplied, so the GLB path is implemented but UNTESTED against a real model (docs/ASSET_STATUS.md).
 * A GLB is expected to expose bones named like rig.bone_names (Hips, Spine, Chest, Neck, Head, LeftArm, ...).
 */
export async function loadCharacter(profile) {
  const url = profile.assetFiles?.model;
  if (url) {
    try {
      const r = await fetch('/' + url.replace(/^\//, ''), { method: 'HEAD' });
      const ct = r.headers.get('content-type') || '';
      if (r.ok && /gltf|octet-stream/.test(ct)) {
        const gltf = await new GLTFLoader().loadAsync('/' + url.replace(/^\//, ''));
        const root = gltf.scene; const joints = {}; root.traverse((o) => { if (o.isBone || o.name) joints[o.name] = o; });
        console.info('[character] loaded GLB for', profile.id);
        return { glb: true, root, joints, profile, height: profile.height, scale: profile.height / 1.78 };
      }
    } catch (e) { /* fall back */ }
  }
  return buildCharacter(profile);
}
export { buildCharacter };
