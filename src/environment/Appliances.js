import * as THREE from 'three';

/**
 * Convenience-store appliances with real animatable parts. Both face -Z (toward the shop floor; the coffee bar stands against the front wall at z≈4.6).
 * Origin of each group = centre of the footprint on the counter top.
 *   Microwave: body shell + hollow cavity, hinged door (opens toward the shop), smoked glass, handle, keypad, live LCD, turntable plate, cavity glow.
 *   Coffee machine: stainless housing + head, bean hopper, control panel with option buttons and LCD, nozzle, drip tray with grate, cup platform, paper cup + liquid.
 * Dimensions are real-world scale (microwave 52x31x40 cm, bean-to-cup dispenser 36x56x40 cm).
 */
const std = (o) => new THREE.MeshStandardMaterial(o);
const M = {
  steel: () => std({ color: 0x9aa0a6, roughness: 0.34, metalness: 0.85 }), steelDark: () => std({ color: 0x4a4f55, roughness: 0.4, metalness: 0.8 }),
  black: () => std({ color: 0x0d0e10, roughness: 0.5, metalness: 0.2 }), plastic: () => std({ color: 0x1b1d20, roughness: 0.6 }), white: () => std({ color: 0xd9dadb, roughness: 0.5 }),
  cavity: () => std({ color: 0xc9ccce, roughness: 0.55, metalness: 0.3, side: THREE.BackSide })
};
/* Appliances are placed with scale.x = -1 (controls on the viewer's right), so every text texture is pre-flipped in x. */
function lcd(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; t.offset.x = 1; return { c, x, t, draw: (...a) => { draw(x, w, h, ...a); t.needsUpdate = true; } }; }
function add(parent, geo, mat, pos, o = {}) { const m = new THREE.Mesh(geo, mat); m.position.set(...pos); if (o.rot) m.rotation.set(...o.rot); m.castShadow = o.cast !== false; m.receiveShadow = true; parent.add(m); return m; }
const box = (p, w, h, d, mat, pos, o) => add(p, new THREE.BoxGeometry(w, h, d), mat, pos, o);
const cyl = (p, rt, rb, h, mat, pos, o = {}, seg = 24) => add(p, new THREE.CylinderGeometry(rt, rb, h, seg), mat, pos, o);

export function buildMicrowave() {
  const g = new THREE.Group(); const F = -0.2;                 // front plane z
  const steel = M.steel(), dark = M.black(), cav = M.cavity();
  // feet, shell (hollow: back, top, bottom, left side), control column
  for (const [x, z] of [[-0.21, -0.15], [0.21, -0.15], [-0.21, 0.15], [0.21, 0.15]]) cyl(g, 0.018, 0.02, 0.014, dark, [x, 0.007, z], {}, 10);
  const y0 = 0.014, H = 0.30; const cy = y0 + H / 2;
  box(g, 0.52, 0.012, 0.40, steel, [0, y0 + 0.006, 0]); box(g, 0.52, 0.012, 0.40, steel, [0, y0 + H - 0.006, 0]);
  box(g, 0.012, H, 0.40, steel, [-0.254, cy, 0]); box(g, 0.52, H, 0.012, steel, [0, cy, 0.194]);
  // control column (right): dark facia on a steel block
  box(g, 0.145, H, 0.37, steel, [0.1875, cy, -0.015]); const facia = box(g, 0.135, H - 0.02, 0.006, M.plastic(), [0.1875, cy, F + 0.003], { cast: false });
  // cavity: inner box with light-grey walls (BackSide planes), floor, ceiling glow patch
  const cw = 0.355, ch = H - 0.026, cd = 0.37; const cavMesh = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, cd), cav); cavMesh.position.set(-0.0775, cy, -0.003); g.add(cavMesh);
  const glowMat = std({ color: 0xffffff, emissive: 0xfff2cf, emissiveIntensity: 0, roughness: 1 }); const glow = box(g, 0.2, 0.004, 0.14, glowMat, [-0.0775, cy + ch / 2 - 0.004, -0.02], { cast: false });
  // turntable: roller ring + glass plate
  const plateG = new THREE.Group(); plateG.position.set(-0.0775, y0 + 0.032, -0.003); g.add(plateG);
  cyl(plateG, 0.135, 0.135, 0.008, std({ color: 0xaad0d4, roughness: 0.1, transparent: true, opacity: 0.55, metalness: 0 }), [0, 0, 0], { cast: false }, 40);
  cyl(plateG, 0.03, 0.03, 0.01, M.white(), [0, -0.006, 0], { cast: false }, 12);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; box(plateG, 0.012, 0.01, 0.012, dark, [Math.cos(a) * 0.012, 0.008, Math.sin(a) * 0.012], { cast: false }); }   // small marks: visibly rotates
  cyl(g, 0.12, 0.12, 0.004, M.steelDark(), [-0.0775, y0 + 0.014, -0.003], { cast: false }, 32);
  // item slot (food), hidden until placed
  const item = new THREE.Group(); item.position.set(-0.0775, y0 + 0.04, -0.003); item.visible = false; plateG.parent.add(item);
  const tray = box(item, 0.13, 0.025, 0.09, std({ color: 0xe2d8c0, roughness: 0.8 }), [0, 0.012, 0]); const food = box(item, 0.11, 0.03, 0.07, std({ color: 0xb9843c, roughness: 0.9 }), [0, 0.035, 0]);
  // door: hinge at the cavity's left edge; opens toward the shop floor
  const hinge = new THREE.Group(); hinge.position.set(-0.255, cy, F - 0.012); g.add(hinge);
  const doorW = 0.362, doorH = H - 0.012; const door = new THREE.Group(); door.position.set(doorW / 2, 0, 0); hinge.add(door);
  box(door, doorW, doorH, 0.022, M.plastic(), [0, 0, 0]);
  const glass = add(door, new THREE.PlaneGeometry(doorW - 0.07, doorH - 0.07), std({ color: 0x121a1c, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.55 }), [0, 0, -0.0125], { rot: [0, Math.PI, 0], cast: false });
  const mesh = add(door, new THREE.PlaneGeometry(doorW - 0.07, doorH - 0.07), std({ color: 0x050607, roughness: 0.9, transparent: true, opacity: 0.35 }), [0, 0, -0.0132], { rot: [0, Math.PI, 0], cast: false });
  box(door, 0.014, doorH - 0.05, 0.014, steel, [doorW / 2 - 0.012, 0, -0.026]);   // handle bar
  for (const y of [doorH / 2 - 0.045, -doorH / 2 + 0.045]) box(door, 0.014, 0.012, 0.022, steel, [doorW / 2 - 0.012, y, -0.014]);
  // keypad + LCD
  const L = lcd(160, 64, (x, w, h, text, on) => { x.fillStyle = '#071008'; x.fillRect(0, 0, w, h); x.fillStyle = on ? '#8dff9c' : '#2f6b3a'; x.font = 'bold 44px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h / 2 + 2); });
  L.draw('0:00', false);
  const dispMat = std({ map: L.t, emissive: 0xffffff, emissiveMap: L.t, emissiveIntensity: 0.9, roughness: 0.4 });
  add(g, new THREE.PlaneGeometry(0.11, 0.044), dispMat, [0.1875, cy + 0.105, F - 0.0005], { rot: [0, Math.PI, 0], cast: false });
  const keys = [];
  const cap = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['', '0', '']];
  cap.forEach((row, r) => row.forEach((k, c) => { if (!k) return; keys.push(box(g, 0.03, 0.02, 0.006, std({ color: 0x3a3e44, roughness: 0.5 }), [0.1875 + (c - 1) * 0.036, cy + 0.045 - r * 0.026, F - 0.004], { cast: false })); }));
  const startBtn = box(g, 0.05, 0.022, 0.008, std({ color: 0x2f8a46, roughness: 0.5, emissive: 0x0a2a10, emissiveIntensity: 0.5 }), [0.1875 - 0.025, cy - 0.075, F - 0.005], { cast: false });
  const stopBtn = box(g, 0.05, 0.022, 0.008, std({ color: 0xa83a30, roughness: 0.5 }), [0.1875 + 0.03, cy - 0.075, F - 0.005], { cast: false });
  const lab = lcd(128, 24, (x, w, h) => { x.fillStyle = '#1b1d20'; x.fillRect(0, 0, w, h); x.fillStyle = '#9aa0a6'; x.font = '15px sans-serif'; x.textAlign = 'center'; x.fillText('KITCHENPRO 1100W', w / 2, 17); }); lab.draw();
  add(g, new THREE.PlaneGeometry(0.1, 0.0188), new THREE.MeshBasicMaterial({ map: lab.t }), [0.1875, cy - 0.112, F - 0.0005], { rot: [0, Math.PI, 0], cast: false });
  const mw = { group: g, door, hinge, plate: plateG, item, food, glowMat, L, openness: 0, openTarget: 0, running: false, glowTarget: 0, startBtn, stopBtn, keys, spin: 0, pos: new THREE.Vector3() };
  mw.setDoor = (open) => { mw.openTarget = open ? 1 : 0; }; mw.setDisplay = (t, on = true) => L.draw(t, on); mw.setRunning = (r) => { mw.running = r; };
  mw.setLight = (on) => { mw.glowTarget = on ? 1 : 0; }; mw.showItem = (v, color) => { item.visible = v; if (color != null) food.material.color.setHex(color); };
  mw.update = (dt) => {
    mw.openness += (mw.openTarget - mw.openness) * Math.min(1, dt * 7); const k = mw.openness;
    hinge.rotation.y = k * -1.9;                                   // negative: swings out toward -z (the shop floor)
    glowMat.emissiveIntensity += (mw.glowTarget * 2.4 - glowMat.emissiveIntensity) * Math.min(1, dt * 10);
    if (mw.running) plateG.rotation.y += dt * 1.1; item.rotation.y = plateG.rotation.y;
  };
  return mw;
}

export function buildCoffeeMachine() {
  const g = new THREE.Group(); const steel = M.steel(), dark = M.black(), sd = M.steelDark(), pl = M.plastic();
  // drip tray with grate + cup platform
  box(g, 0.36, 0.028, 0.30, sd, [0, 0.014, -0.03]); box(g, 0.33, 0.006, 0.26, std({ color: 0x15171a, roughness: 0.6, metalness: 0.5 }), [0, 0.031, -0.03]);
  for (let i = 0; i < 9; i++) box(g, 0.31, 0.004, 0.008, steel, [0, 0.036, -0.145 + i * 0.027], { cast: false });
  // rear column + head (overhang) = the housing
  box(g, 0.36, 0.56, 0.12, steel, [0, 0.28, 0.14]); box(g, 0.36, 0.17, 0.30, steel, [0, 0.475, 0.04]); box(g, 0.34, 0.012, 0.28, sd, [0, 0.382, 0.04]);
  box(g, 0.364, 0.02, 0.124, sd, [0, 0.57, 0.14]);                                  // top cap
  // bean hopper (smoked, on top) + lid
  const hop = cyl(g, 0.105, 0.075, 0.17, std({ color: 0x241a12, roughness: 0.2, transparent: true, opacity: 0.8, metalness: 0.1 }), [0, 0.67, 0.14], {}, 24);
  cyl(g, 0.108, 0.108, 0.02, pl, [0, 0.765, 0.14], {}, 24); cyl(g, 0.07, 0.07, 0.008, M.black(), [0, 0.6, 0.14], {}, 20);
  for (let i = 0; i < 14; i++) { const a = i * 2.4; box(g, 0.016, 0.01, 0.026, std({ color: 0x3a2314, roughness: 0.8 }), [Math.cos(a) * 0.045, 0.612 + (i % 4) * 0.012, 0.14 + Math.sin(a) * 0.045], { rot: [a, a * 0.7, 0], cast: false }); }
  // control panel on the head front (faces -z)
  const PF = 0.04 - 0.151;                                                          // head front plane
  box(g, 0.30, 0.13, 0.006, M.plastic(), [0, 0.475, PF - 0.003], { cast: false });
  const L = lcd(256, 80, (x, w, h, a, b, on) => { x.fillStyle = '#05090c'; x.fillRect(0, 0, w, h); x.fillStyle = on ? '#9fe8ff' : '#3b5f6b'; x.font = 'bold 30px sans-serif'; x.textAlign = 'center'; x.fillText(a, w / 2, 34); x.font = '20px sans-serif'; x.fillText(b || '', w / 2, 62); });
  L.draw('READY', 'Choose coffee', false);
  add(g, new THREE.PlaneGeometry(0.15, 0.047), std({ map: L.t, emissive: 0xffffff, emissiveMap: L.t, emissiveIntensity: 0.85, roughness: 0.4 }), [0, 0.505, PF - 0.0065], { rot: [0, Math.PI, 0], cast: false });
  const names = ['REGULAR', 'DARK', 'DECAF']; const btnMats = [], btns = [];
  names.forEach((n, i) => {
    const m = std({ color: 0x2b2f35, roughness: 0.45, emissive: 0xffb050, emissiveIntensity: 0 }); btnMats.push(m);
    btns.push(box(g, 0.075, 0.026, 0.008, m, [-0.09 + i * 0.09, 0.447, PF - 0.0075], { cast: false }));
    const t = lcd(96, 20, (x, w, h) => { x.fillStyle = '#16181b'; x.fillRect(0, 0, w, h); x.fillStyle = '#c8ccd0'; x.font = 'bold 14px sans-serif'; x.textAlign = 'center'; x.fillText(n, w / 2, 15); }); t.draw();
    add(g, new THREE.PlaneGeometry(0.075, 0.0156), new THREE.MeshBasicMaterial({ map: t.t }), [-0.09 + i * 0.09, 0.42, PF - 0.0065], { rot: [0, Math.PI, 0], cast: false });
  });
  const startM = std({ color: 0x2f8a46, roughness: 0.5, emissive: 0x2f8a46, emissiveIntensity: 0.15 }); const start = cyl(g, 0.016, 0.016, 0.008, startM, [0.125, 0.505, PF - 0.0075], { rot: [Math.PI / 2, 0, 0] }, 16); start.rotation.x = Math.PI / 2;
  // nozzle block + spout
  box(g, 0.1, 0.035, 0.1, sd, [0, 0.367, -0.03]); cyl(g, 0.014, 0.01, 0.03, steel, [0, 0.335, -0.03], {}, 12); const stream = cyl(g, 0.0035, 0.0035, 0.2, std({ color: 0x2a1a0e, roughness: 0.2 }), [0, 0.22, -0.03], { cast: false }, 8); stream.visible = false;
  // steam wand on the right side, small and decorative
  cyl(g, 0.006, 0.006, 0.14, steel, [0.14, 0.25, -0.09], {}, 8); box(g, 0.012, 0.012, 0.012, dark, [0.14, 0.32, -0.09]);
  // cup stand (where the paper cup sits) + paper cup + liquid
  const cup = new THREE.Group(); cup.position.set(0, 0.034, -0.03); g.add(cup);
  cyl(cup, 0.036, 0.027, 0.095, std({ color: 0xf1ece0, roughness: 0.8 }), [0, 0.0475, 0], {}, 20); cyl(cup, 0.039, 0.039, 0.006, std({ color: 0xf1ece0, roughness: 0.8 }), [0, 0.095, 0], {}, 20);
  cyl(cup, 0.037, 0.037, 0.03, std({ color: 0x8a3a24, roughness: 0.7 }), [0, 0.055, 0], {}, 20);                // sleeve
  const liq = cyl(cup, 0.0335, 0.0305, 0.08, std({ color: 0x2b1a0e, roughness: 0.15 }), [0, 0.04, 0], { cast: false }, 20); liq.scale.y = 0.001;
  cup.visible = false;
  // spare cups stack (the "select a cup" step): sleeve of cups on the counter to the right
  const stack = new THREE.Group(); stack.position.set(0.255, 0, -0.04); g.add(stack); const cupMat = std({ color: 0xf1ece0, roughness: 0.8 });
  for (let i = 0; i < 4; i++) cyl(stack, 0.04, 0.03, 0.1, cupMat, [0, 0.05 + i * 0.012, 0], {}, 18);
  // second size cup set: tall/small, selectable in the mini-game
  const stackS = new THREE.Group(); stackS.position.set(0.34, 0, -0.06); g.add(stackS); for (let i = 0; i < 3; i++) cyl(stackS, 0.032, 0.024, 0.075, std({ color: 0xc9a46a, roughness: 0.8 }), [0, 0.038 + i * 0.01, 0], {}, 16);
  const cm = { group: g, cup, liq, stream, L, btnMats, btns, startM, stack, stackS, level: 0, pouring: false, size: 'M', steamT: 0 };
  cm.setDisplay = (a, b, on = true) => L.draw(a, b, on);
  cm.pick = (i) => btnMats.forEach((m, k) => { m.emissiveIntensity = k === i ? 1.6 : 0; });
  cm.setCup = (v) => { cup.visible = v; };
  cm.setSize = (s) => { cm.size = s; cup.scale.set(s === 'S' ? 0.88 : 1, s === 'S' ? 0.8 : 1, s === 'S' ? 0.88 : 1); };
  cm.setLevel = (k) => { cm.level = k; liq.scale.y = Math.max(0.001, k); liq.position.y = 0.005 + 0.04 * Math.max(0.001, k); };
  cm.setPour = (on) => { cm.pouring = on; stream.visible = on; };
  cm.update = (dt, t) => { if (cm.pouring) { stream.scale.x = stream.scale.z = 0.8 + 0.3 * Math.sin(t * 40); } };
  return cm;
}
