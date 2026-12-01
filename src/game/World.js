import * as THREE from 'three';
import { CollisionWorld } from '../environment/Collision.js';
import { Lighting } from '../environment/Lighting.js';
import { Sky } from '../environment/Sky.js';
import { Weather } from '../environment/Weather.js';
import { buildGasStation } from '../environment/GasStation.js';
import { ROOMS } from '../environment/Interior.js';
import { VehicleActor, buildPickup, buildSedan, buildCruiser } from '../environment/Vehicles.js';
import { VEHICLE_CONFIG, buildGlbVehicle } from '../environment/VehicleModels.js';
import { SecurityCams } from '../environment/SecurityCams.js';
import { receiptCanvas } from '../data/story/Evidence.js';
import { toTexture } from '../environment/Textures.js';

const WP = {
  door_out: [0, 6.0], door_in: [0, 4.0], entry: [0, 3.4], center: [-0.5, 2.2], cust_counter_l: [2.0, 3.6], cust_counter: [4.2, 3.8], front_w: [-2.4, 3.2],
  coffee: [-5.2, 3.6], stool_a: [-2.75, 3.5], aisle_e: [-1.7, 0.8], aisle_mid: [-3.7, 0.8], aisle_w: [-5.85, 0.8], cooler_spot: [-5.85, 2.6],
  gap_front: [6.6, 3.6], gap: [6.6, 2.6], beh_mid: [5.0, 1.2], reg: [3.6, 1.4], office_door: [1.1, -1.8], office_in: [1.1, -3.6], back_door_in: [5.0, -1.8],
  apron: [0, 7.4], lot_mid: [3.5, 8.4], lot_east: [8, 10], truck_door: [12.4, 15.9], cross: [11.5, 19.3], lot_west: [-7, 8.6], pump_e: [3, 9.2], pump_w: [-3, 9.2], cr_n: [0, 9.0], cr_wf: [-1.7, 9.9], cr_pf: [1.7, 9.9], cr_dw: [-1.6, 12.6], cr_bw: [-1.6, 13.8], cr_pe: [1.7, 12.6],
  esc_d: [-0.2, 2.7], esc_o: [1.1, 2.9], ruiz_talk: [-1.15, 3.6], off_stand: [3.4, 3.95], ruiz_mark: [1.8, 3.3], off_route: [2.0, 4.2]
};
const EDGES = [['door_out', 'door_in'], ['door_in', 'entry'], ['entry', 'center'], ['entry', 'cust_counter_l'], ['cust_counter_l', 'cust_counter'], ['cust_counter', 'gap_front'], ['gap_front', 'gap'], ['gap', 'beh_mid'], ['beh_mid', 'reg'],
  ['entry', 'front_w'], ['front_w', 'coffee'], ['front_w', 'stool_a'], ['center', 'aisle_e'], ['aisle_e', 'aisle_mid'], ['aisle_mid', 'aisle_w'], ['aisle_w', 'cooler_spot'], ['cooler_spot', 'coffee'], ['center', 'front_w'],
  ['center', 'office_door'], ['office_door', 'office_in'], ['beh_mid', 'back_door_in'], ['door_out', 'apron'], ['apron', 'lot_mid'], ['lot_mid', 'lot_east'], ['lot_east', 'truck_door'], ['truck_door', 'cross'],
  ['apron', 'lot_west'], ['lot_mid', 'pump_e'], ['apron', 'pump_w'], ['apron', 'cr_n'], ['cr_n', 'cr_wf'], ['cr_wf', 'cr_dw'], ['cr_dw', 'cr_bw'], ['cr_n', 'cr_pf'], ['cr_pf', 'cr_pe'],
  ['center', 'esc_d'], ['esc_d', 'entry'], ['esc_d', 'esc_o'], ['esc_o', 'cust_counter_l'], ['front_w', 'ruiz_talk'], ['entry', 'ruiz_talk'], ['off_route', 'off_stand'], ['entry', 'off_route'], ['entry', 'ruiz_mark'], ['ruiz_mark', 'ruiz_talk'], ['cust_counter', 'off_stand']];

export class World {
  constructor(game) {
    this.game = game; this.collision = new CollisionWorld(); this.doors = {}; this.props = {}; this.specs = []; this.vehicles = {}; this.wp = {}; this.adj = {};
    for (const [k, v] of Object.entries(WP)) { this.wp[k] = { x: v[0], z: v[1], name: k }; this.adj[k] = []; }
    for (const [a, b] of EDGES) { this.adj[a].push(b); this.adj[b].push(a); }
    this.lighting = new Lighting(game, game.renderer.scene); game.lighting = this.lighting;
    this.weather = new Weather(game, game.renderer.scene);
    this.sky = new Sky(game, game.renderer.scene);
    this.storeLightsOn = true;
  }
  build() {
    const g = this.game;
    buildGasStation(g, this);
    this.wp.door_out.door = this.doors.front; this.wp.door_in.door = this.doors.front;
    this.props.receipt.material = new THREE.MeshStandardMaterial({ map: toTexture(receiptCanvas(), 1, 1, { repeat: false }), roughness: 0.9 });
    // vehicles
    const mk = (id, built) => (this.vehicles[id] = new VehicleActor(g, built, id));
    // Supplied GLB vehicles (VehicleModels.js); if a file failed to load the procedural stand-in is used so the story still runs.
    const FALLBACK = { truck: () => buildPickup(0x6c6f72), cruiser: () => buildCruiser(), miller: () => buildSedan(0x6e5b3a), tara: () => buildSedan(0x3c5a7a), danielCar: () => buildSedan(0x7a7a78) };
    for (const [key, cfg] of Object.entries(VEHICLE_CONFIG)) { const tpl = g.vehicleModels?.[key]; mk(key, tpl ? buildGlbVehicle(cfg, tpl) : FALLBACK[key]()); }
    { const r = VEHICLE_CONFIG.danielCar.rest; this.vehicles.danielCar.place(r.x, r.z, r.yaw); }
    this.cams = new SecurityCams(g);
    this.drawClock(0);
    // register interactions
    for (const s of this.specs) {
      if (g.interactions.get(s.id)) continue;
      g.interactions.register({ id: s.id, label: s.label, center: s.center, size: s.size, range: s.range, enabled: s.enabled, onInteract: (game) => game.handlers.run(s.id) });
    }
    g.renderer.tierize(g.renderer.scene);
  }
  spec(id, label, center, size, range = 2.5, extra = {}) { this.specs.push({ id, label, center, size, range, ...extra }); }
  waypoint(name) { const p = this.wp[name]; if (!p) throw new Error('unknown waypoint ' + name); return p; }
  /** Dijkstra over the waypoint graph from the closest waypoint to pos; dest may be a name or [x,z]. */
  route(pos, dest) {
    const near = (x, z) => { let b = null, bd = 1e9; for (const [k, p] of Object.entries(this.wp)) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; b = k; } } return b; };
    const start = near(pos.x, pos.z); const goal = typeof dest === 'string' ? dest : near(dest[0], dest[1]);
    const dist = { [start]: 0 }, prev = {}, q = new Set(Object.keys(this.wp));
    while (q.size) { let u = null; for (const k of q) if (u === null || (dist[k] ?? 1e9) < (dist[u] ?? 1e9)) u = k; if ((dist[u] ?? 1e9) >= 1e9) break; q.delete(u); if (u === goal) break;
      for (const v of this.adj[u]) { const a = this.wp[u], b = this.wp[v], nd = dist[u] + Math.hypot(a.x - b.x, a.z - b.z); if (nd < (dist[v] ?? 1e9)) { dist[v] = nd; prev[v] = u; } } }
    const names = []; for (let c = goal; c; c = prev[c]) { names.unshift(c); if (c === start) break; }
    const pts = names.map((n) => this.wp[n]); if (Array.isArray(dest)) pts.push({ x: dest[0], z: dest[1] });
    // skip the start waypoint if we are already past it
    if (pts.length > 1 && Math.hypot(pts[0].x - pos.x, pts[0].z - pos.z) < 0.4) pts.shift();
    return pts;
  }
  zoneAt(x, z) {
    if (x < -7 || x > 7 || z > 5 || z < -5) return 'outside';
    if (z < -2.5) { for (const [id, r] of Object.entries(ROOMS)) if (x >= r.x0 && x < r.x1) return id; }
    if (x > 2.5 && z < 2.2) return 'behind_counter'; return 'store';
  }
  surfaceAt(x, z) {
    const wet = this.weather.level > 0.3;
    if (this.zoneAt(x, z) !== 'outside') return 'tile';
    if (x < -23 || x > 23 || z < -5.2) return 'grass';
    if (z < 9.3 && Math.abs(x) < 9) return wet ? 'wet' : 'concrete';
    return wet ? 'wet' : 'asphalt';
  }
  drawClock(minutes) {
    const c = this.clock.canvas, x = c.getContext('2d'); x.clearRect(0, 0, 256, 256); x.fillStyle = '#e6e2d4'; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill(); x.strokeStyle = '#222'; x.lineWidth = 8; x.stroke();
    x.fillStyle = '#222'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; x.fillRect(128 + Math.sin(a) * 104 - 3, 128 - Math.cos(a) * 104 - 3, 6, 6); }
    const m = minutes % 60, h = (minutes / 60) % 12; const hand = (a, l, w) => { x.lineWidth = w; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l); x.stroke(); };
    x.strokeStyle = '#111'; hand(h / 12 * Math.PI * 2, 62, 9); hand(m / 60 * Math.PI * 2, 94, 5); this.clock.tex.needsUpdate = true;
  }
  setStoreLights(on) { this.storeLightsOn = on; this.lighting.setStore(on ? 1 : 0.0); }
  setRain(level, wind) { this.weather.set(level, wind); }
  setCrossFresh(v) { this.crossFresh.visible = v; }
  update(dt, t) {
    for (const d of Object.values(this.doors)) d.update(dt);
    for (const v of Object.values(this.vehicles)) v.update(dt);
    this.lighting.update(dt, t); this.weather.update(dt); this.props.coffee?.update(dt, t); this.props.microwave?.update(dt); this.sky.setNight(this.game.story?.nightProgress ?? 0); this.sky.update(dt, t); this.cams.update(dt); this.atmosphere?.update(dt, t);
    const lb = this.vehicles.cruiser.b.lightbar; if (lb) { const on = this.lighting.policeOn && this.vehicles.cruiser.group.visible; const k = Math.floor(t * 3.2) % 2; lb.red.material.emissiveIntensity = on && !k ? 4 : 0; lb.blue.material.emissiveIntensity = on && k ? 4 : 0; }
    const m = this.game.story?.minutes; if (m != null && Math.floor(m) !== this._cm) { this._cm = Math.floor(m); this.drawClock(this._cm); }
  }
}
