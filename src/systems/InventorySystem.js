export const ITEM_DEFS = {
  flashlight: { name: 'Flashlight', desc: 'Heavy rubber flashlight kept under the register.' },
  receipt: { name: 'Old receipt', desc: 'Thermal receipt, almost faded. Dated 10/14/13.' },
  evidence_bag: { name: 'Sealed bag', desc: 'A clear bag with a red seal.' },
  hair_clip: { name: 'Pink star hair clip', desc: 'Pink, star-shaped, plastic. One point is chipped.' },
  note: { name: 'Handwritten note', desc: 'Blue ink on lined paper.' },
  photograph: { name: 'Photograph', desc: 'A girl. "Emily, Aug. 2013" on the back.' }
};
export class InventorySystem {
  constructor(game) { this.game = game; this.items = new Set(); }
  add(id) { if (this.items.has(id)) return; this.items.add(id); this.game.events.setFlag('item_' + id, true); this.game.events.emit('inventory:add', id); }
  has(id) { return this.items.has(id); }
  list() { return [...this.items].map((id) => ({ id, ...(ITEM_DEFS[id] || {}) })); }
  clear() { this.items.clear(); }
  load(arr) { this.items = new Set(arr || []); }
  toJSON() { return [...this.items]; }
}
