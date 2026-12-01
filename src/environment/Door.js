import * as THREE from 'three';
import { damp } from '../game/utils.js';

/** Swing door. Hinge at (x,z); leaf extends along local +X of a Y-rotated base. Collision toggles with openness. */
export class Door {
  constructor(game, o) {
    this.game = game; this.id = o.id; this.openAngle = o.openAngle ?? 1.55; this.angle = 0; this.target = 0; this.locked = !!o.locked;
    this.width = o.width ?? 0.9; this.height = o.height ?? 2.05; this.autoCloseNpc = !!o.npc; this.npcHold = 0; this.label = o.label || 'door'; this.glass = !!o.glass;
    this.base = new THREE.Group(); this.base.position.set(o.x, 0, o.z); this.base.rotation.y = o.baseRot ?? 0;
    this.swing = new THREE.Group(); this.base.add(this.swing);
    const mat = o.material;
    this.leaf = new THREE.Mesh(new THREE.BoxGeometry(this.width, o.leafHeight ?? this.height, o.thickness ?? 0.05), mat); this.leaf.position.set(this.width / 2, (o.leafHeight ?? this.height) / 2 + (o.y0 ?? 0), 0);
    this.leaf.castShadow = true; this.swing.add(this.leaf);
    if (o.handle !== false) {
      const hm = new THREE.MeshStandardMaterial({ color: 0xb5b8bb, roughness: 0.3, metalness: 0.9 });
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.4, 0.03), hm); h.position.set(this.width - 0.1, this.height * 0.5, 0.045); const h2 = h.clone(); h2.position.z = -0.045; this.swing.add(h, h2);
    }
    this.collisionBox = o.box ? game.world.collision.add(...o.box, this.id) : null;
    this.onOpen = o.onOpen; this.onClose = o.onClose; this.playedOpen = false; this.sounds = o.sounds || ['door_open', 'door_close'];
    game.renderer.scene.add(this.base); this.base.updateMatrixWorld(true);
    game.interactions.addOccluder(this.leaf);
    const cx = o.interactCenter || [o.x + this.width / 2, this.height / 2, o.z];
    game.interactions.register({
      id: 'door_' + this.id, label: () => (this.locked ? `${this.label} (locked)` : this.target > 0 ? `Close ${this.label}` : `Open ${this.label}`), center: [0, this.height / 2, 0], size: [this.width, this.height, 0.5], parent: this.leaf, range: o.range ?? 2.6,
      onInteract: () => this.toggle(true)
    });
    // proxy parent is the leaf so center is local: shift to leaf-local origin
    const d = game.interactions.get('door_' + this.id); d.proxy.position.set(0, 0, 0);
  }
  get openAmount() { return Math.abs(this.angle / this.openAngle); }
  isPassable() { return this.openAmount > 0.75; }
  toggle(byPlayer = false) {
    if (this.locked && byPlayer) { this.game.audio.play('handle', { pos: this.base.position }); this.game.hud?.toast(this.id === 'back_exit' ? 'The back door is locked.' : 'Locked.'); return; }
    this.setOpen(this.target === 0);
  }
  setOpen(open) {
    this.target = open ? this.openAngle : 0;
    const sound = this.glass ? (open ? 'glass_door_open' : 'glass_door_close') : (open ? 'door_open' : 'door_close');
    if (this.game.audio) { this.game.audio.play(sound, { pos: { x: this.base.position.x, y: 1.2, z: this.base.position.z } }); if (open) this.onOpen?.(); else this.onClose?.(); }
  }
  requestOpen() { this.npcHold = 1.6; if (this.target === 0) { this.npcOpened = true; this.setOpen(true); } }
  update(dt) {
    if (this.npcHold > 0) { this.npcHold -= dt; if (this.npcHold <= 0 && this.npcOpened && this.target !== 0) { this.npcOpened = false; this.setOpen(false); } }
    this.angle = damp(this.angle, this.target, 6, dt); if (Math.abs(this.angle - this.target) < 0.002) this.angle = this.target;
    this.swing.rotation.y = this.angle;
    if (this.collisionBox) this.collisionBox.enabled = this.openAmount < 0.35;
  }
}
