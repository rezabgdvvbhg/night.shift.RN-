import * as THREE from 'three';
import { Tex, toTexture } from './Textures.js';
import { Tex2 } from './TexturesV2.js';
import { mulberry32 } from '../game/utils.js';

/**
 * Back-of-house rooms, rebuilt from scratch (map connections, doors, partitions and the office desk group are untouched).
 *   Office   x -0.8..3  : desk group (kept), notice/key board, coat rack, paper tray, bin, plant, safe, wall calendar (kept in InteriorDetail)
 *   Storage  x -4..-0.8 : metal shelving (organised back wall, messy west wall), pallet + crates, dolly, cleaning station, paper goods, breaker panel
 *   Restroom x -7..-4   : tiled single-user room: toilet, sink, mirror, soap + towel dispensers, TP holder, bin, plumbing, floor drain
 *   Break room x 3..7   : lockers, coat hooks, table + chairs, mini fridge + kettle, notice board, cleaning corner, bin, personal belongings
 * Walking lanes kept clear: every door lane (door centre ± 0.55) from z=-2.5 to z=-3.6, plus the back-exit lane x 4.5..5.5 in the break room.
 * Furniture that blocks movement registers a collision box (B.col.add / solid: true); everything else is decorative.
 */
export function dressRooms(game, B, world, G) {
  const rnd = mulberry32(4242), H = 3.0, M = B.m;
  const S = (o) => new THREE.MeshStandardMaterial(o);
  const mat = {
    steel: S({ color: 0x8a9096, roughness: 0.45, metalness: 0.75 }), steelDark: S({ color: 0x3f444a, roughness: 0.5, metalness: 0.7 }), rack: S({ color: 0x4f6a86, roughness: 0.55, metalness: 0.6 }),
    white: S({ color: 0xdcdcd6, roughness: 0.35 }), porcelain: S({ color: 0xeceae4, roughness: 0.18 }), black: S({ color: 0x0f1012, roughness: 0.6 }), chrome: S({ color: 0xcfd3d6, roughness: 0.12, metalness: 1 }),
    plastic: S({ color: 0x2b2f35, roughness: 0.6 }), grey: S({ color: 0x70757a, roughness: 0.7 }), wood: S({ color: 0x6b4d33, roughness: 0.85 }), woodLight: S({ color: 0x9a7a52, roughness: 0.85 }),
    locker: S({ color: 0x5a6f63, roughness: 0.5, metalness: 0.55 }), blue: S({ color: 0x2f4a6d, roughness: 0.8 }), red: S({ color: 0xa3322a, roughness: 0.6 }), yellow: S({ color: 0xd8b420, roughness: 0.55 }),
    green: S({ color: 0x3f6b3a, roughness: 0.8 }), fabric: S({ color: 0x4a4038, roughness: 1 }), pipe: S({ color: 0xb9742c, roughness: 0.4, metalness: 0.85 }), paper: S({ color: 0xe6e1d0, roughness: 0.9 }),
    tileW: S({ map: toTexture(Tex2.tile(), 2.4, 1.5), roughness: 0.28, color: 0xe4e8e6 }), tileFloor: S({ map: toTexture(Tex2.tile(), 3, 2.5), roughness: 0.35, color: 0x9ea8a6 }), conc: S({ color: 0x6f716d, roughness: 1 })
  };
  const cardCols = [0x8a6f4c, 0x9a7b55, 0x7d6544, 0xa38a63, 0x6f593c].map((c) => S({ color: c, roughness: 0.95 }));
  const sign = (txt, w, h, o = {}) => B.texMat(Tex.sign(txt, { w: o.pw ?? 256, h: o.ph ?? Math.max(32, Math.round(256 * h / w)), bg: o.bg ?? '#e8e2c8', fg: o.fg ?? '#2a2622', font: o.font ?? 'bold 28px sans-serif', key: o.key ?? ('r:' + txt) }), { rough: 0.9 });
  const box = (size, pos, m, o = {}) => B.box(size, pos, m, o);
  const cyl = (r, h, pos, m, o = {}) => B.cyl(r, h, pos, m, o);
  const wallPlane = (w, h, pos, m, ry = 0) => B.plane(w, h, pos, m, [0, ry, 0]);
  const solid = (x0, z0, x1, z1, id) => B.col.add(x0, z0, x1, z1, id);
  const spec = (id, label, c, s, r = 2.2) => world.spec(id, label, c, s, r);

  // ───────────────── common: a wall switch beside every back-room door (these toggle the room light) ─────────────────
  const wallSwitch = (room, x, z, ry) => { box([0.08, 0.12, 0.012], [x, 1.25, z], mat.white, { cast: false, rot: [0, ry, 0] }); box([0.025, 0.045, 0.012], [x, 1.25, z + (ry ? 0 : 0.008)], mat.grey, { cast: false, rot: [0, ry, 0] }); spec('switch_' + room, 'Light switch', [x, 1.25, z], [0.4, 0.4, 0.4], 1.8); };
  // switches sit on the store side of each door frame? no: inside the room, on the partition, to the right of the door as you enter (z=-2.58 face)
  wallSwitch('bathroom', -4.7, -2.585, 0); wallSwitch('storage', -1.45, -2.585, 0); wallSwitch('office', 1.7, -2.585, 0); wallSwitch('backroom', 5.75, -2.585, 0);

  // ═════════════════════════ BREAK ROOM (x 3..7, z -5..-2.5) ═════════════════════════
  {
    // floor: worn linoleum patch under the table, wall base strip
    const lino = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.5), S({ color: 0x4d5148, roughness: 0.9 })); lino.rotation.x = -Math.PI / 2; lino.position.set(6.0, 0.006, -3.6); lino.receiveShadow = true; G.add(lino);
    // west wall: three lockers facing east + coat hooks on the back wall left of the exit door
    for (let i = 0; i < 3; i++) { const z = -4.55 + i * 0.52; box([0.45, 1.85, 0.5], [3.3, 0.925, z], mat.locker, { solid: i === 0 }); box([0.01, 0.5, 0.2], [3.54, 1.45, z], mat.steelDark, { cast: false }); for (let k = 0; k < 4; k++) box([0.012, 0.012, 0.16], [3.545, 1.58 + k * 0.025, z], mat.black, { cast: false });
      box([0.012, 0.1, 0.012], [3.545, 1.2, z + 0.15], mat.chrome, { cast: false }); wallPlane(0.07, 0.035, [3.547, 1.7, z], sign(['M. R.', 'T. H.', 'D. W.'][i], 0.07, 0.035, { key: 'lk' + i, pw: 128, ph: 48, font: 'bold 28px sans-serif' }), Math.PI / 2); }
    solid(3.05, -4.82, 3.56, -3.2, 'lockers');
    box([0.35, 0.02, 0.5], [3.3, 1.86, -3.99], mat.steelDark, { cast: false });   // slanted lockers tops (dust)
    box([1.1, 0.04, 0.03], [3.85, 1.7, -4.955], mat.wood, { cast: false }); for (const x of [3.7, 4.1, 4.4]) { cyl(0.012, 0.07, [x, 1.66, -4.925], mat.chrome, { seg: 6, cast: false }).rotation.x = Math.PI / 2; }
    // coats on the hooks: a rain jacket and a grey work hoodie
    for (const [x, c, w] of [[3.7, 0x39506a, 0.3], [4.1, 0x4a4b4f, 0.34]]) { const co = box([w, 0.7, 0.07], [x, 1.28, -4.9], S({ color: c, roughness: 1 }), { cast: false }); co.rotation.z = (rnd() - 0.5) * 0.06; box([w + 0.04, 0.08, 0.1], [x, 1.62, -4.9], S({ color: c, roughness: 1 }), { cast: false }); }
    // back wall right of the exit door: notice board
    box([0.9, 0.62, 0.02], [6.15, 1.55, -4.96], mat.woodLight, { cast: false });   // front face at z -4.95
    const nb = (txt, w, h, x, y, rot, bg = '#e8e2c8', fg = '#2a2622', k) => box([w, h, 0.004], [x, y, -4.945], sign(txt, w, h, { bg, fg, key: k, font: 'bold 22px sans-serif' }), { cast: false, rot: [0, 0, rot] });
    nb('SHIFT\nSCHEDULE', 0.22, 0.28, 5.95, 1.6, 0.03, '#e8e2c8', '#2a2622', 'nb1'); nb('CASH HANDLING\nPROCEDURE', 0.2, 0.22, 6.22, 1.64, -0.04, '#d8d4bd', '#2a2622', 'nb2'); nb('BREAK ROOM:\nCLEAN UP\nAFTER YOURSELF', 0.22, 0.24, 6.46, 1.48, 0.05, '#e9d9a8', '#7a1f1f', 'nb3'); nb('EMERGENCY\nNUMBERS', 0.2, 0.2, 5.84, 1.38, -0.02, '#e8e2c8', '#7a1f1f', 'nb4');
    // mini fridge (NE) with a kettle and mugs on top, magnets on the door
    box([0.55, 0.95, 0.55], [6.6, 0.475, -4.68], mat.white, { solid: true, id: 'mini_fridge' }); box([0.01, 0.9, 0.5], [6.32, 0.5, -4.68], mat.grey, { cast: false }); box([0.02, 0.3, 0.03], [6.315, 0.65, -4.5], mat.chrome, { cast: false });
    cyl(0.07, 0.19, [6.55, 1.045, -4.68], mat.steel, { seg: 14 }); box([0.1, 0.02, 0.02], [6.55, 1.15, -4.6], mat.black, { cast: false });
    for (const [x, c] of [[6.72, 0xb8b0a0], [6.42, 0x2f4a6d]]) cyl(0.03, 0.08, [x, 1.0, -4.82], S({ color: c, roughness: 0.4 }), { seg: 10, cast: false });
    for (const [z, c] of [[-4.6, 0xc43c2c], [-4.78, 0x3c8a5a], [-4.45, 0xd8b420]]) box([0.012, 0.04, 0.04], [6.31, 1.0 - (z + 4.6) * 0.8, z], S({ color: c }), { cast: false });
    // table (east zone) with three chairs; lane x 4.5..5.5 stays free
    cyl(0.5, 0.05, [6.0, 0.74, -3.6], mat.woodLight, { seg: 28 }); cyl(0.04, 0.72, [6.0, 0.37, -3.6], mat.steelDark, { seg: 10 }); cyl(0.26, 0.03, [6.0, 0.015, -3.6], mat.steelDark, { seg: 16 }); solid(5.52, -4.1, 6.48, -3.1, 'break_table');
    const chair = (x, z, ry, c, id) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; G.add(g); box([0.42, 0.04, 0.42], [0, 0.46, 0], c, { parent: g }); box([0.42, 0.42, 0.04], [0, 0.69, -0.2], c, { parent: g }); for (const [dx, dz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) cyl(0.016, 0.45, [dx, 0.225, dz], mat.steelDark, { parent: g, seg: 6 }); solid(x - 0.22, z - 0.22, x + 0.22, z + 0.22, id); return g; };
    chair(6.0, -2.93, Math.PI, mat.blue, 'chair2'); chair(6.62, -3.55, -Math.PI / 2, mat.blue, 'chair3'); chair(5.9, -4.35, 0.15, mat.red, 'chair4');
    // personal belongings: lunchbox, thermos, paperback, energy-drink can, a hoodie over a chair back
    box([0.24, 0.14, 0.15], [5.85, 0.83, -3.5], S({ color: 0x2f5a6d, roughness: 0.5 }), { rot: [0, 0.4, 0] }); cyl(0.04, 0.2, [6.12, 0.86, -3.45], mat.steel, { seg: 12 }); box([0.14, 0.02, 0.2], [6.15, 0.775, -3.75], S({ color: 0x7a3d2d, roughness: 0.8 }), { rot: [0, -0.6, 0], cast: false });
    cyl(0.032, 0.12, [5.78, 0.83, -3.82], S({ color: 0x1f7a58, roughness: 0.35, metalness: 0.5 }), { seg: 12, cast: false }); box([0.46, 0.34, 0.1], [6.0, 0.64, -2.7], S({ color: 0x4a4b4f, roughness: 1 }), { cast: false, rot: [0.12, 0, 0] });
    // cleaning corner (SW of the door lane): bucket, broom, wet-floor sign, supplies shelf
    cyl(0.17, 0.3, [3.4, 0.15, -2.85], mat.yellow, { seg: 12 }); cyl(0.012, 1.3, [3.5, 0.68, -2.8], mat.steel, { seg: 6 }).rotation.z = 0.12; cyl(0.012, 1.35, [3.28, 0.68, -2.72], mat.wood, { seg: 6 }).rotation.z = -0.1;
    solid(3.2, -3.0, 3.6, -2.62, 'clean_corner');
    // bin + small shelf with first-aid kit
    cyl(0.16, 0.38, [6.82, 0.19, -2.85], mat.grey, { seg: 14 });
    box([0.09, 0.2, 0.28], [6.925, 1.5, -3.3], mat.white, { cast: false }); box([0.012, 0.2, 0.05], [6.875, 1.5, -3.3], mat.red, { cast: false }); box([0.012, 0.05, 0.2], [6.875, 1.5, -3.3], mat.red, { cast: false });   // first-aid kit on the east wall
    // a table lamp on the fridge side for a warmer practical light
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.1, 12), S({ color: 0xffe3a8, emissive: 0xffd48a, emissiveIntensity: 0.9 })); lamp.position.set(6.64, 1.15, -4.84); G.add(lamp); cyl(0.012, 0.1, [6.64, 1.07, -4.84], mat.black, { seg: 6, cast: false });
  }

  // ═════════════════════════ OFFICE additions (x -0.8..3) ═════════════════════════
  {
    // coat rack, key board, paper tray + pen cup on the desk, bin, plant, shelf of binders
    cyl(0.02, 1.7, [-0.55, 0.85, -4.72], mat.steelDark, { seg: 6 }); cyl(0.17, 0.02, [-0.55, 0.01, -4.72], mat.steelDark, { seg: 12 }); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; box([0.14, 0.02, 0.02], [-0.55 + Math.cos(a) * 0.07, 1.65, -4.72 + Math.sin(a) * 0.07], mat.steelDark, { rot: [0, -a, 0], cast: false }); }
    box([0.4, 0.75, 0.1], [-0.51, 1.2, -4.72], S({ color: 0x5a3a2a, roughness: 1 }), { cast: false });   // jacket hung on the rack
    box([0.3, 0.35, 0.02], [0.1, 1.5, -4.96], mat.wood, { cast: false }); for (let k = 0; k < 5; k++) cyl(0.008, 0.04, [0.0 + k * 0.05, 1.42, -4.93], mat.chrome, { seg: 6, cast: false });
    box([0.3, 0.06, 0.22], [1.9, 0.805, -3.75], mat.black, { cast: false }); for (let i = 0; i < 4; i++) box([0.26, 0.004, 0.18], [1.9, 0.84 + i * 0.006, -3.75], mat.paper, { cast: false, rot: [0, (rnd() - 0.5) * 0.3, 0] });
    cyl(0.04, 0.1, [2.7, 0.8, -3.85], S({ color: 0x3a3e44, roughness: 0.5 }), { seg: 12, cast: false }); for (let k = 0; k < 3; k++) cyl(0.004, 0.16, [2.7 + (k - 1) * 0.012, 0.9, -3.85], k === 1 ? mat.red : mat.blue, { seg: 4, cast: false });
    cyl(0.17, 0.34, [-0.5, 0.17, -3.3], mat.grey, { seg: 14 });
    const pot = cyl(0.12, 0.2, [2.75, 0.1, -4.75], S({ color: 0x8a5a3a, roughness: 0.8 }), { seg: 12 }); for (let k = 0; k < 7; k++) { const l = box([0.04, 0.32, 0.01], [2.75 + (rnd() - 0.5) * 0.12, 0.38, -4.75 + (rnd() - 0.5) * 0.12], mat.green, { cast: false, rot: [(rnd() - 0.5) * 0.7, rnd() * 3, (rnd() - 0.5) * 0.7] }); l.position.y += 0.05; }
    solid(2.6, -4.9, 2.9, -4.6, 'plant');
    for (let k = 0; k < 6; k++) box([0.05 + rnd() * 0.02, 0.28, 0.22], [2.1 + k * 0.065, 1.78, -4.84], S({ color: [0x274a6a, 0x6a2a2a, 0x2a2a2a, 0x3a5a3a][k % 4], roughness: 0.7 }), { cast: false }); box([0.5, 0.025, 0.26], [2.3, 1.62, -4.835], mat.steelDark, { cast: false });
  }

  // ═════════════════════════ STORAGE (x -4..-0.8, z -5..-2.5) ═════════════════════════
  {
    const labels = ['SNACKS', 'DRINKS', 'PAPER', 'CLEANING', 'TOBACCO'];
    // wall mounted & freestanding shelving: units are 0.9 wide, 0.4 deep, 4 levels
    const unit = (cx, cz, w, rot, organised, id) => {
      const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = rot; G.add(g); const d = 0.42, hh = 1.9;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box([0.04, hh, 0.04], [sx * (w / 2 - 0.02), hh / 2, sz * (d / 2 - 0.02)], mat.rack, { parent: g });
      const ys = [0.18, 0.66, 1.14, 1.62]; for (const y of ys) { box([w, 0.03, d], [0, y, 0], mat.steel, { parent: g }); box([w, 0.05, 0.015], [0, y + 0.03, d / 2 - 0.01], mat.rack, { parent: g, cast: false }); }
      let seed = 0; ys.forEach((y, li) => { let x = -w / 2 + 0.06; while (x < w / 2 - 0.2) { const bw = 0.16 + rnd() * 0.22, bh = 0.14 + rnd() * 0.26, bd = 0.22 + rnd() * 0.14; if (x + bw > w / 2 - 0.04) break; const lean = organised ? 0 : (rnd() - 0.5) * 0.25;
        const m = cardCols[(rnd() * cardCols.length) | 0]; const b = box([bw, bh, bd], [x + bw / 2, y + 0.015 + bh / 2, (organised ? 0 : (rnd() - 0.5) * 0.04)], m, { parent: g, cast: false, rot: [0, organised ? 0 : lean, 0] });
        if (rnd() < 0.5) box([bw * 0.6, 0.025, 0.004], [x + bw / 2, y + 0.015 + bh * 0.6, bd / 2 + 0.005], paperMat(), { parent: g, cast: false }); x += bw + (organised ? 0.025 : 0.01 + rnd() * 0.05); seed++; } });
      if (organised) labels.slice(0, 4).forEach((t, i) => wallPlane(0.14, 0.04, [-w / 2 + 0.2 + i * (w / 4.4), 0.215 + (i % 1) * 0.0, d / 2 + 0.013], sign(t, 0.14, 0.04, { key: 'sl' + t, pw: 128, ph: 40, font: 'bold 20px sans-serif' })).parent = g);
      solid(cx - (rot ? d / 2 : w / 2), cz - (rot ? w / 2 : d / 2), cx + (rot ? d / 2 : w / 2), cz + (rot ? w / 2 : d / 2), id); return g;
    };
    const pm = S({ color: 0xe6e1d0, roughness: 0.9 }); function paperMat() { return pm; }
    // back wall: organised units (z -4.78 facing the room, +z)
    unit(-3.05, -4.76, 1.0, 0, true, 'stor_a'); unit(-2.0, -4.76, 1.0, 0, true, 'stor_b'); unit(-1.18, -4.76, 0.6, 0, true, 'stor_c');
    // west wall: messy units rotated 90°, boxes leaning
    unit(-3.72, -4.1, 1.1, Math.PI / 2, false, 'stor_d');
    // pallet with stacked delivery crates and shrink-wrap, east of the door lane (the delivery box lives at -1.9, -3.4)
    for (let i = 0; i < 5; i++) box([0.8, 0.025, 0.14], [-1.2, 0.1, -4.35 + i * 0.2], mat.woodLight, { cast: false }); for (const x of [-1.55, -1.2, -0.85]) box([0.1, 0.07, 1.0], [x, 0.05, -3.9], mat.woodLight, { cast: false });
    solid(-1.6, -4.4, -0.8, -3.4, 'pallet');
    for (const [x, z, w, h, d, ry, y] of [[-1.3, -3.85, 0.5, 0.4, 0.42, 0.05, 0.11], [-1.05, -4.15, 0.42, 0.34, 0.4, -0.1, 0.11], [-1.3, -3.85, 0.4, 0.3, 0.36, -0.15, 0.51]]) box([w, h, d], [x, y + h / 2, z], cardCols[(rnd() * 5) | 0], { rot: [0, ry, 0] });
    for (const [x, z] of [[-1.3, -3.85], [-1.05, -4.15]]) box([0.3, 0.012, 0.09], [x, 0.45, z - 0.2], S({ color: 0xe8e3d6, roughness: 0.9 }), { cast: false });
    // hand truck (dolly) leaning on the east wall
    box([0.03, 1.2, 0.03], [-0.9, 0.6, -2.95], mat.steelDark, { cast: false }); box([0.03, 1.2, 0.03], [-0.9, 0.6, -2.7], mat.steelDark, { cast: false }); box([0.3, 0.02, 0.26], [-0.97, 0.04, -2.82], mat.steelDark, { cast: false }); cyl(0.07, 0.03, [-0.9, 0.07, -3.0], mat.black, { seg: 12, cast: false }).rotation.z = Math.PI / 2;
    // cleaning station on the west wall near the door: mop bucket + wringer, broom, spray bottles on a hook board, wet-floor sign, bleach shelf
    cyl(0.2, 0.34, [-3.55, 0.17, -2.9], mat.yellow, { seg: 12 }); box([0.3, 0.12, 0.2], [-3.55, 0.4, -2.9], mat.grey, { cast: false }); cyl(0.012, 1.35, [-3.35, 0.68, -2.78], mat.wood, { seg: 6 }).rotation.z = 0.1; cyl(0.012, 1.4, [-3.3, 0.7, -2.66], mat.wood, { seg: 6 }).rotation.z = -0.08;
    for (let k = 0; k < 3; k++) { cyl(0.025, 0.2, [-3.95 + 0.17, 1.2, -2.78 - k * 0.14], S({ color: [0x2a7ab8, 0x3a9a4a, 0xc46a2a][k], roughness: 0.4 }), { seg: 8, cast: false }).position.x = -3.9; }
    const ws = new THREE.Group(); ws.position.set(-3.45, 0, -3.35); ws.rotation.y = 0.9; G.add(ws); box([0.32, 0.55, 0.02], [0, 0.28, 0.1], mat.yellow, { parent: ws, rot: [0.22, 0, 0] }); box([0.32, 0.55, 0.02], [0, 0.28, -0.1], mat.yellow, { parent: ws, rot: [-0.22, 0, 0] });
    solid(-3.75, -3.1, -3.15, -2.55, 'clean_station');
    // paper goods: receipt rolls, napkin cases, TP cases stacked on the back shelf (tall labels) + open case
    for (let k = 0; k < 3; k++) box([0.3, 0.2, 0.26], [-3.2 + k * 0.28, 1.43, -4.72], S({ color: 0xe8e3d6, roughness: 0.9 }), { cast: false }); box([0.32, 0.25, 0.28], [-2.35, 0.93, -4.72], S({ color: 0xd9d6cb, roughness: 0.9 }), { cast: false });
    // breaker panel + water-heater pipe on the east wall, ceiling pipe run, floor drain, safety stripe
    box([0.1, 0.55, 0.42], [-0.91, 1.5, -4.2], mat.steelDark, { cast: false }); wallPlane(0.3, 0.12, [-0.962, 1.9, -4.2], sign('MAIN PANEL\nDO NOT BLOCK', 0.3, 0.12, { key: 'pnl', bg: '#b82a22', fg: '#f2eadb', font: 'bold 20px sans-serif' }), -Math.PI / 2);
    for (let k = 0; k < 6; k++) box([0.012, 0.02, 0.045], [-0.962, 1.32 + k * 0.07, -4.2 + (k % 2 ? 0.08 : -0.08)], mat.black, { cast: false });
    cyl(0.04, 2.5, [-0.92, 1.25, -3.2], mat.pipe, { seg: 8, cast: false }); cyl(0.05, 2.2, [-0.95, H - 0.18, -3.75], mat.pipe, { seg: 8, cast: false }).rotation.x = Math.PI / 2;
    const drain = cyl(0.12, 0.012, [-2.4, 0.008, -4.1], mat.black, { seg: 16, cast: false }); for (let k = -2; k <= 2; k++) box([0.2, 0.004, 0.012], [-2.4, 0.016, -4.1 + k * 0.04], mat.steelDark, { cast: false });
    box([0.12, 0.003, 1.6], [-2.4 + 0.5, 0.008, -3.6], S({ color: 0xc7a423, roughness: 0.7 }), { cast: false }); box([0.12, 0.003, 1.6], [-2.4 - 0.5, 0.008, -3.6], S({ color: 0xc7a423, roughness: 0.7 }), { cast: false });
  }

  // ═════════════════════════ RESTROOM (x -7..-4, z -5..-2.5) ═════════════════════════
  {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 2.4), mat.tileFloor); f.rotation.x = -Math.PI / 2; f.position.set(-5.5, 0.008, -3.75); f.receiveShadow = true; G.add(f);
    // wainscot tile (1.4 m) on the back, west and east walls (inside faces), with a thin cap rail
    for (const [w, pos, ry] of [[3.0, [-5.5, 0.7, -4.925], 0], [2.5, [-6.925, 0.7, -3.75], Math.PI / 2], [2.5, [-4.075, 0.7, -3.75], -Math.PI / 2]]) { const t = wallPlane(w, 1.4, pos, mat.tileW, ry); t.receiveShadow = true; box(ry === 0 ? [w, 0.025, 0.02] : [0.02, 0.025, w], [pos[0] + (ry === 0 ? 0 : ry > 0 ? 0.005 : -0.005), 1.4, pos[2] + (ry === 0 ? 0.005 : 0)], mat.steel, { cast: false }); }
    // toilet: tank against back wall at x -6.3, bowl facing +z
    box([0.38, 0.4, 0.17], [-6.3, 0.6, -4.84], mat.porcelain, { cast: true }); box([0.4, 0.03, 0.19], [-6.3, 0.815, -4.84], mat.porcelain, { cast: false }); cyl(0.04, 0.03, [-6.17, 0.835, -4.84], mat.chrome, { seg: 10, cast: false });
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.4, 20), mat.porcelain); bowl.scale.z = 1.35; bowl.position.set(-6.3, 0.2, -4.53); bowl.castShadow = true; G.add(bowl); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 8, 22), mat.porcelain); rim.rotation.x = Math.PI / 2; rim.scale.y = 1.35; rim.position.set(-6.3, 0.41, -4.53); G.add(rim);
    const seat = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.19, 24), S({ color: 0xf0eee8, roughness: 0.3, side: THREE.DoubleSide })); seat.rotation.x = -Math.PI / 2; seat.scale.y = 1.35; seat.position.set(-6.3, 0.425, -4.53); G.add(seat); box([0.36, 0.03, 0.1], [-6.3, 0.2, -4.78], mat.porcelain, { cast: false });
    cyl(0.01, 0.4, [-6.3, 0.2, -4.92], mat.chrome, { seg: 6, cast: false }); box([0.02, 0.02, 0.1], [-6.45, 0.12, -4.9], mat.chrome, { cast: false }); box([0.04, 0.05, 0.04], [-6.45, 0.12, -4.84], mat.red, { cast: false });   // supply line + shutoff
    solid(-6.55, -4.95, -6.05, -4.28, 'toilet');
    // toilet-paper holder + spare roll on the west wall next to the toilet, grab bar behind
    box([0.1, 0.03, 0.14], [-6.9, 0.72, -4.35], mat.chrome, { cast: false }); cyl(0.055, 0.1, [-6.88, 0.72, -4.35], mat.paper, { seg: 14, cast: false }).rotation.z = Math.PI / 2; box([0.04, 0.04, 0.8], [-6.88, 0.82, -3.95], mat.chrome, { cast: false });
    // sink on the back wall at x -4.9 (wall-hung basin, chrome tap, p-trap and supply pipes visible below)
    box([0.55, 0.16, 0.4], [-4.9, 0.84, -4.76], mat.porcelain, { solid: true, id: 'sink' }); box([0.46, 0.04, 0.3], [-4.9, 0.935, -4.76], S({ color: 0xdcdad4, roughness: 0.15 }), { cast: false });
    cyl(0.012, 0.1, [-4.9, 1.0, -4.9], mat.chrome, { seg: 8, cast: false }); box([0.012, 0.012, 0.09], [-4.9, 1.05, -4.85], mat.chrome, { cast: false }); box([0.1, 0.012, 0.012], [-4.9, 1.0, -4.89], mat.chrome, { cast: false });
    cyl(0.025, 0.2, [-4.9, 0.6, -4.8], mat.chrome, { seg: 8 }); const trap = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 8, 14, Math.PI), mat.chrome); trap.rotation.set(0, 0, Math.PI); trap.position.set(-4.9, 0.5, -4.8); G.add(trap); cyl(0.015, 0.4, [-4.9, 0.3, -4.94], mat.chrome, { seg: 6, cast: false });
    for (const dx of [-0.12, 0.12]) { cyl(0.008, 0.4, [-4.9 + dx, 0.55, -4.92], mat.chrome, { seg: 6, cast: false }); box([0.03, 0.03, 0.03], [-4.9 + dx, 0.38, -4.9], dx < 0 ? mat.blue : mat.red, { cast: false }); }
    // mirror above the sink (clean), soap dispenser on the divider wall, paper-towel dispenser, bin
    box([0.62, 0.8, 0.012], [-4.9, 1.65, -4.956], S({ color: 0x8a9aa2, metalness: 0.25, roughness: 0.12, emissive: 0x1a2428 }), { cast: false }); box([0.66, 0.84, 0.01], [-4.9, 1.65, -4.962], mat.steelDark, { cast: false });
    box([0.1, 0.18, 0.1], [-4.62, 1.15, -4.91], mat.white, { cast: false }); box([0.04, 0.04, 0.04], [-4.62, 1.04, -4.88], mat.grey, { cast: false });
    box([0.28, 0.36, 0.14], [-4.12, 1.3, -3.7], mat.white, { cast: false }); box([0.2, 0.05, 0.1], [-4.12, 1.08, -3.7], mat.grey, { cast: false }); wallPlane(0.18, 0.06, [-4.047, 1.36, -3.7], sign('PAPER TOWELS', 0.18, 0.06, { key: 'ptw', pw: 192, ph: 64, bg: '#dedcd4', font: 'bold 22px sans-serif' }), -Math.PI / 2);
    cyl(0.14, 0.38, [-4.3, 0.19, -3.35], mat.grey, { seg: 14 }); solid(-4.45, -3.5, -4.15, -3.2, 'rr_bin');
    // small shelf with spare TP and a plunger, air freshener, "Wet floor" sign propped against the west wall
    box([0.35, 0.02, 0.18], [-6.8, 1.4, -3.3], mat.chrome, { cast: false }); for (let k = 0; k < 2; k++) cyl(0.05, 0.1, [-6.85 + k * 0.1, 1.46, -3.3], mat.paper, { seg: 14, cast: false }); cyl(0.012, 0.5, [-6.85, 0.25, -2.8], mat.wood, { seg: 6, cast: false }); cyl(0.06, 0.07, [-6.85, 0.035, -2.8], mat.black, { seg: 10, cast: false });
    // floor drain, baseboard cove, notice
    cyl(0.07, 0.01, [-5.6, 0.012, -3.7], mat.steelDark, { seg: 14, cast: false });
    wallPlane(0.3, 0.15, [-4.3, 1.7, -4.958], sign('PLEASE WASH\nYOUR HANDS', 0.3, 0.15, { key: 'wash2', bg: '#e8e2c8', fg: '#1d3b55', font: 'bold 22px sans-serif' }), 0);
  }

  // ═════════════ optional Easter eggs: original props only, small, away from every cinematic frame; each is a one-line toast on E ═════════════
  {
    // office back wall: a periodic-table style chart, two cells circled in red (wink at a chemistry-teacher story)
    wallPlane(0.5, 0.34, [1.9, 1.7, -4.958], sign('Br   Ba\nELEMENTS', 0.5, 0.34, { key: 'egg_elem', bg: '#e9e4cf', fg: '#8a1f1a', font: 'bold 30px sans-serif' }));
    spec('egg_elements', 'Chart', [1.9, 1.7, -4.9], [0.6, 0.4, 0.3], 2.0);
    // storage: a taped crate that says what is on everybody's mind
    box([0.5, 0.4, 0.4], [-3.3, 0.2, -4.55], cardCols[1], { cast: false });
    wallPlane(0.3, 0.12, [-3.3, 0.3, -4.349], sign("WHAT'S IN\nTHE BOX?", 0.3, 0.12, { key: 'egg_box', bg: '#c8b48a', fg: '#2a2622', font: 'bold 26px sans-serif' }));
    spec('egg_crate', 'Crate', [-3.3, 0.25, -4.5], [0.6, 0.5, 0.5], 1.8);
    // break room: a teacup next to the coffee habit
    cyl(0.04, 0.08, [5.4, 0.78, -3.5], mat.porcelain, { seg: 12, cast: false });
    spec('egg_tea', 'Teacup', [5.4, 0.78, -3.5], [0.2, 0.2, 0.2], 1.6);
  }
  return G;
}
