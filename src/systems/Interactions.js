import * as THREE from 'three';
import { NOTE_TEXT } from '../data/story/Evidence.js';
import { receiptObject, noteObject, photoObject, clipObject, bagObject } from '../ui/InspectObjects.js';


/** Every interaction prompt in the game resolves here. run(id) is the single entry point used by the registry. */
export class Handlers {
  constructor(game) {
    this.game = game; this.counts = {}; this.switchState = {}; this.map = {};
    const g = game;
    const once = (key, id) => { if (this.counts[key]) return false; this.counts[key] = 1; return true; };
    const think = (id) => g.dialogue.play(id);
    Object.assign(this.map, {
      egg_elements: async () => { g.audio.play('paper'); g.hud.toast('Two elements circled in red. Someone had a favourite subject.'); },
      egg_crate: async () => { g.audio.play('box_open'); g.hud.toast('Taped shut. Whatever it is, it is not on the inventory sheet.'); },
      egg_tea: async () => { g.audio.play('cup_set'); g.hud.toast('Earl Grey. Hot. Definitely not coffee.'); },
      register: async () => {
        if (g.events.flag('customer_waiting') && !g.events.flag('rung_up')) { g.audio.play('register', { pos: { x: 3.4, y: 1.1, z: 2.6 } }); g.audio.play('drawer', { delay: 0.3 }); g.events.setFlag('rung_up'); g.hud.toast('Sale complete'); return; }
        g.audio.play('register'); if (once('register')) { g.audio.play('drawer', { delay: 0.3 }); await think('thought_register'); return; }
        await g.minigames.start('register'); // optional: add up a basket
      },
      coffee: async () => {
        if (!g.fast && !g.minigames.blocked()) { if (await g.minigames.start('coffee')) { g.events.setFlag('coffee_made'); if (once('coffee')) await think('thought_coffee_done'); } return; }
        g.audio.play('coffee'); g.hud.toast('Brewing a fresh pot...'); await g.wait(3); g.audio.play('beep'); g.events.setFlag('coffee_made'); if (once('coffee')) await think('thought_coffee_done');
      },
      delivery: async () => { await g.minigames.start('delivery'); },
      spill: async () => { if (await g.minigames.start('cleaning')) { g.world.props.spill.visible = false; g.audio.play('rustle'); } },
      microwave: async () => { if (!g.fast && !g.minigames.blocked()) { if (await g.minigames.start('microwave') && once('mw')) await think('thought_microwave'); return; } g.audio.play('click'); g.audio.play('microwave'); await g.wait(2); g.audio.play('beep'); if (once('mw')) await think('thought_microwave'); },
      trash_in: async () => { g.audio.play('rustle'); if (once('trash')) await think('thought_trash'); },
      shelf_a: async () => { g.audio.play('rustle'); if (once('shelf')) { await think('thought_shelf'); g.events.setFlag('shelf_done'); return; } if (!g.fast && !g.minigames.blocked()) await g.minigames.start('shelves'); g.events.setFlag('shelf_done'); },
      shelf_b: async () => { g.audio.play('rustle'); g.events.setFlag('shelf_done'); },
      records: async () => {
        g.audio.play('paper'); if (g.events.flag('call2_done')) { g.events.setFlag('found_gap'); await think('thought_records_oct'); } else if (once('records')) await think('thought_records'); else g.hud.toast('Old register tapes.');
      },
      cross: async () => { g.events.setFlag('cross_seen'); g.audio.play('rustle'); await think('thought_cross'); },
      office_monitor: async () => { await g.inspect.openCCTV(); if (once('monitor')) await think('thought_monitor'); },
      counter_monitor: async () => { await g.inspect.openCCTV(); },
      phone: async () => {
        if (g.events.flag('phone_ringing')) { g.audio.stopRing(); g.events.setFlag('phone_ringing', false); g.audio.play('phone_pickup'); g.events.setFlag('phone_answered'); return; }
        g.audio.play('click'); g.hud.toast('No dial tone.'); if (once('phone_silent')) { await think('thought_phone_silent'); return; } await g.minigames.start('telephone');
      },
      receipt: async () => { await this.inspectReceipt(); },
      bag: async () => { await this.inspectBag(); },
      truck: async () => { if (once('truck')) { g.events.setFlag('truck_inspected'); await think(g.events.flag('cctv_seen') ? 'truck_cctv' : 'truck_seen'); } else g.hud.toast('Gray pickup. Engine off.'); },
      window_look: async () => { await think('thought_window'); }
    });
    for (const r of ['store', 'bathroom', 'storage', 'office', 'backroom']) this.map['switch_' + r] = async () => this.toggleSwitch(r);
  }
  /** Interactables that are not part of the world specs (counter props whose visibility is story-driven). */
  registerExtras() {
    const g = this.game, I = g.interactions;
    I.register({ id: 'register', label: () => (g.events.flag('customer_waiting') && !g.events.flag('rung_up') ? 'Ring up customer' : 'Cash register'), center: [3.4, 1.2, 2.55], size: [0.5, 0.35, 0.5], range: 2.8, onInteract: () => this.run('register') });
    I.register({ id: 'phone', label: () => (g.events.flag('phone_ringing') ? 'Answer telephone' : 'Telephone'), center: [5.35, 1.12, 2.62], size: [0.3, 0.2, 0.3], range: 2.8, onInteract: () => this.run('phone') });
    I.register({ id: 'counter_monitor', label: 'Security monitor', center: [5.9, 1.2, 2.55], size: [0.35, 0.3, 0.35], range: 2.8, onInteract: () => this.run('counter_monitor') });
    I.register({ id: 'receipt', label: 'Inspect receipt', center: [3.95, 1.08, 2.72], size: [0.25, 0.12, 0.3], range: 2.8, enabled: () => g.world.props.receipt.visible, onInteract: () => this.run('receipt') });
    I.register({ id: 'bag', label: 'Inspect sealed bag', center: [4.7, 1.12, 2.75], size: [0.35, 0.2, 0.3], range: 2.8, enabled: () => g.events.flag('bag_on_counter') && !g.events.flag('bag_taken'), onInteract: () => this.run('bag') });
    I.register({ id: 'truck', label: 'Look at the truck', center: [12.4, 1.1, 14.2], size: [2.6, 2.0, 5.2], range: 14, enabled: () => g.world.vehicles.truck.group.visible && g.world.zoneAt(g.player.pos.x, g.player.pos.z) === 'outside', onInteract: () => this.run('truck') });
    // delivery box (storage room) + floor spill (appears after the 10:15 beat): optional activities
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.4, 0.5), new THREE.MeshStandardMaterial({ color: 0x8a6a42, roughness: 0.9 })); box.position.set(-1.9, 0.2, -3.4); box.rotation.y = 0.3; box.castShadow = true; g.renderer.scene.add(box);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.02, 0.1), new THREE.MeshStandardMaterial({ color: 0xc9b58a, roughness: 0.8 })); lid.position.set(0, 0.205, 0); box.add(lid);
    I.register({ id: 'delivery', label: 'Check delivery box', center: [-1.9, 0.5, -3.4], size: [0.8, 0.6, 0.7], range: 2.0, enabled: () => g.state === 'playing', onInteract: () => this.run('delivery') });
    const spill = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), new THREE.MeshStandardMaterial({ color: 0x1c1a14, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); spill.rotation.x = -Math.PI / 2; spill.scale.set(1.2, 0.8, 1); spill.position.set(-3.7, 0.012, 0.85); spill.visible = false; g.renderer.scene.add(spill); g.world.props.spill = spill;
    g.events.on?.('story:done', () => { if (g.story.done.has('receipt_truck') && !g.events.flag('mg_cleaning')) spill.visible = true; });
    I.register({ id: 'spill', label: 'Clean the spill', center: [-3.7, 0.2, 0.85], size: [1.3, 0.5, 0.9], range: 2.2, enabled: () => spill.visible && g.state === 'playing', onInteract: () => this.run('spill') });
    // a bag stand-in on the counter (visual for bag_on_counter)
    const bag = bagObject(true); bag.scale.setScalar(0.9); bag.position.set(4.7, 1.17, 2.75); bag.rotation.set(-1.45, 0, 0.5); bag.visible = false; g.renderer.scene.add(bag); g.world.props.bag = bag;
  }
  run(id) { const fn = this.map[id]; if (!fn) { console.warn('[handlers] no handler for', id); this.game.hud.toast('...'); return Promise.resolve(); } return Promise.resolve(fn()); }
  toggleSwitch(room) {
    const g = this.game, on = !(this.switchState[room] ?? true); this.switchState[room] = on; g.audio.play('switch');
    if (room === 'store') g.world.setStoreLights(on); else g.world.lighting.setRoom(room, on);
  }
  async inspectReceipt() {
    const g = this.game; g.events.setFlag('receipt_seen');
    await g.inspect.open({ title: 'Receipt', items: [{ id: 'receipt', label: 'Receipt', make: () => receiptObject(), desc: "Dale's Stop. Thermal paper, nearly faded. Dated 10/14/13.", sound: 'paper' }] });
    g.inventory.add('receipt'); g.events.setFlag('receipt_inspected'); if (!this.counts.rcpt) { this.counts.rcpt = 1; await g.dialogue.play('receipt_inspected'); }
  }
  async inspectBag() {
    const g = this.game;
    const items = [
      { id: 'bag', label: 'Sealed bag', make: () => { const w = new THREE.Group(); const b = bagObject(true); w.add(b); w.scale.setScalar(0.62); return w; }, desc: 'Clear evidence-style bag, red seal. Three things inside.', sound: 'bag' },
      { id: 'clip', label: 'Hair clip', make: () => clipObject(), desc: 'Pink, star-shaped plastic clip. One point is chipped. A few dark hairs are caught in it.', sound: 'handle' },
      { id: 'note', label: 'Note', make: () => noteObject(NOTE_TEXT), desc: 'Handwritten in blue ink on lined paper. It is addressed to you.', sound: 'paper' },
      { id: 'photo', label: 'Photograph', make: () => photoObject('front'), desc: 'A girl. R: flip. On the back: "Emily, Aug. 2013."', sound: 'paper' }
    ];
    const seen = await g.inspect.open({ title: 'Sealed bag', items });
    if (seen.has('clip')) g.inventory.add('hair_clip'); if (seen.has('note')) g.inventory.add('note'); if (seen.has('photo')) g.inventory.add('photograph'); g.inventory.add('evidence_bag');
    g.events.setFlag('bag_inspected'); if (seen.has('clip') && seen.has('note') && seen.has('photo')) g.events.setFlag('bag_fully_inspected');
    if (!this.counts.bagt) { this.counts.bagt = 1; await g.dialogue.play('bag_inspected'); }
  }
}
