const KEY = 'nightshift.save.v1';
/** Checkpoint save: written after each completed story event. Restores clock, flags, inventory, completed events and a safe player position. */
export class SaveSystem {
  constructor(game) { this.game = game; this.mem = null; }
  has() { try { return !!localStorage.getItem(KEY); } catch (e) { return !!this.mem; } }
  read() { try { const s = localStorage.getItem(KEY); return s ? JSON.parse(s) : this.mem; } catch (e) { return this.mem; } }
  save(label = '') {
    const g = this.game; const data = { v: 1, label, savedAt: Date.now(), minutes: g.story.minutes, done: [...g.story.done], ambient: [...g.story.ambientDone], flags: { ...g.events.flags }, inventory: g.inventory.toJSON(), player: { x: g.player.pos.x, z: g.player.pos.z, yaw: g.player.yaw }, lights: { ...g.world.lighting.rooms && Object.fromEntries(Object.entries(g.world.lighting.rooms).map(([k, v]) => [k, v.on])) } };
    this.mem = data; try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* storage blocked: memory fallback */ }
    g.events.emit('save', label); return data;
  }
  clear() { this.mem = null; try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } }
}
