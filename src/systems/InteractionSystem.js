import * as THREE from 'three';

/**
 * Centralized interaction registry. Every registered interactable has an invisible hit proxy and a real onInteract handler.
 * def: { id, label: string|()=>string, center:[x,y,z], size:[w,h,d], range?, enabled?:()=>boolean, onInteract:(game)=>void|Promise, follow?:Object3D }
 */
export class InteractionSystem {
  constructor(game) {
    this.game = game; this.defs = new Map(); this.proxies = []; this.occluders = [];
    this.ray = new THREE.Raycaster(); this.ray.far = 3.2; this.current = null; this.busy = false;
    this.proxyMat = new THREE.MeshBasicMaterial({ visible: false });
    this._v = new THREE.Vector2(0, 0);
  }
  register(def) {
    const geo = new THREE.BoxGeometry(...def.size);
    const m = new THREE.Mesh(geo, this.proxyMat); m.position.set(...def.center); m.userData.interactId = def.id; m.visible = true;
    (def.parent || this.game.renderer.scene).add(m); m.updateMatrixWorld(true);
    def.proxy = m; def.range ??= 2.5; this.defs.set(def.id, def); this.proxies.push(m);
    return def;
  }
  remove(id) { const d = this.defs.get(id); if (!d) return; d.proxy.removeFromParent(); this.proxies = this.proxies.filter((p) => p !== d.proxy); this.defs.delete(id); }
  addOccluder(mesh) { this.occluders.push(mesh); }
  get(id) { return this.defs.get(id); }
  update() {
    const g = this.game; let found = null;
    if (g.canControl() && !this.busy) {
      for (const d of this.defs.values()) if (d.follow) { d.follow.getWorldPosition(d.proxy.position); d.proxy.updateMatrixWorld(true); }
      const cam = g.renderer.camera; this.ray.setFromCamera(this._v, cam);
      const hits = this.ray.intersectObjects(this.proxies, false);
      for (const h of hits) {
        const d = this.defs.get(h.object.userData.interactId);
        if (!d || (d.enabled && !d.enabled(g))) continue;
        if (h.distance > d.range) continue;
        const occ = this.ray.intersectObjects(this.occluders, false);
        if (occ.length && occ[0].distance < h.distance - 0.05) continue;
        found = d; break;
      }
    }
    this.current = found;
    g.hud?.setPrompt(found ? (typeof found.label === 'function' ? found.label(g) : found.label) : null);
  }
  async trigger() {
    const d = this.current; if (!d || this.busy) return;
    this.busy = true;
    try { await d.onInteract(this.game, d); } catch (e) { console.error('[interaction]', d.id, e); }
    this.busy = false;
  }
  /** Programmatic trigger for testing / story hooks. */
  async activate(id) {
    const d = this.defs.get(id); if (!d) throw new Error('no interactable ' + id);
    this.busy = true; try { await d.onInteract(this.game, d); } finally { this.busy = false; }
  }
}
