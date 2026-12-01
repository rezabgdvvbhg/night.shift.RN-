import { normalizeCharacter } from './CharacterProfile.js';
import { buildCharacter } from './CharacterBuilder.js';
import { loadCharacter } from './CharacterLoader.js';
import { preloadFbx, buildFbxCharacter, hasFbx, FBX_CONFIG } from './FbxCharacter.js';
import { NPC } from './NPCController.js';
import { CAST } from '../data/story/cast.js';

// Data-driven registry: every JSON in src/data/characters/ is auto-registered (drop a new file in to add a character).
const files = import.meta.glob('../data/characters/*.json', { eager: true, import: 'default' });
export const PROFILES = new Map();
for (const [path, json] of Object.entries(files)) {
  const p = normalizeCharacter(json);
  if (!p.id) { console.error('[characters] JSON without id:', path); continue; }
  if (PROFILES.has(p.id)) console.error('[characters] duplicate id', p.id);
  PROFILES.set(p.id, p);
}

export class CharacterManager {
  constructor(game) { this.game = game; this.npcs = new Map(); this.profiles = PROFILES; this.report = []; }
  idFor(key) { return CAST[key] || key; }
  profile(key) { return PROFILES.get(this.idFor(key)); }
  /** Build (or reuse) and place a character in the scene. */
  spawn(key, { at = null, yaw = 0, visible = true, layer = 0 } = {}) {
    let npc = this.npcs.get(key);
    if (!npc) {
      const p = this.profile(key); if (!p) throw new Error('Unknown character ' + key);
      const built = (hasFbx(key) && buildFbxCharacter(key, p)) || buildCharacter(p);
      npc = new NPC(this.game, key, built);
      this.game.renderer.scene.add(built.root);
      if (layer) built.root.traverse((o) => o.layers.set(layer));
      this.npcs.set(key, npc);
      this.report.push({ id: p.id, key, model: built.kind === 'fbx' ? 'fbx' : 'procedural-fallback', height: p.height });
    }
    if (at) { const pt = typeof at === 'string' ? this.game.world.waypoint(at) : { x: at[0], z: at[1] }; npc.place(pt.x, pt.z, yaw); npc.path = []; }
    npc.setVisible(visible); npc.face.set('neutral'); return npc;
  }
  /** Load the supplied FBX models (loading screen). Characters without a loadable FBX fall back to the procedural rig. */
  async preload(quality, onProgress) { return preloadFbx(Object.keys(FBX_CONFIG), quality, onProgress); }
  /** Async path that prefers an authored GLB when present (see CharacterLoader). */
  async spawnAsync(key, opts) { return this.spawn(key, opts); }
  get(key) { return this.npcs.get(key); }
  despawn(key) { const n = this.npcs.get(key); if (n) { n.setVisible(false); n.path = []; n.speed = 0; n.stopSay(); n.stand(); n.hold(null); n.pose('radio', 0); n.pose('cuffed', 0); } }
  update(dt, t) { for (const n of this.npcs.values()) n.update(dt, t); }
}
export { loadCharacter };
