import { dressRooms } from './Rooms.js';
import { buildCoffeeMachine, buildMicrowave } from './Appliances.js';
import { loadPosters } from './Posters.js';
import * as THREE from 'three';
import { Tex, toTexture } from './Textures.js';
import { Door } from './Door.js';
import { buildInteriorDetail } from './InteriorDetail.js';

export const ROOMS = {
  bathroom: { x0: -7, x1: -4, z0: -5, z1: -2.5, c: [-5.5, 2.5, -3.75] },
  storage: { x0: -4, x1: -0.8, z0: -5, z1: -2.5, c: [-2.4, 2.5, -3.75] },
  office: { x0: -0.8, x1: 3, z0: -5, z1: -2.5, c: [1.1, 2.5, -3.75] },
  backroom: { x0: 3, x1: 7, z0: -5, z1: -2.5, c: [5, 2.5, -3.75] }
};

export function buildInterior(game, B, world) {
  const G = new THREE.Group(); G.name = 'Interior'; B.parent = G; game.renderer.scene.add(G);
  const M = B.m, H = 3.0;
  const spec = (id, label, center, size, range = 2.5, extra = {}) => world.spec(id, label, center, size, range, extra);

  // ---------- Shell ----------
  const slab = B.plane(14, 10, [0, 0, 0], 'floor', [-Math.PI / 2, 0, 0]); slab.receiveShadow = true;
  B.plane(14, 10, [0, H, 0], 'ceiling', [Math.PI / 2, 0, 0]);
  // exterior wall cores + interior skins
  const wall = (cx, cz, w, d, mat = 'wallExt', { y0 = 0, h = H, id = 'wall', skin = null } = {}) => {
    const m = B.box([w, h, d], [cx, y0 + h / 2, cz], mat, { solid: true, id, occ: true });
    if (skin) { const t = 0.03; B.box([skin.axis === 'x' ? t : w, h, skin.axis === 'x' ? d : t], [skin.axis === 'x' ? cx + skin.dir * (w / 2 + t / 2) : cx, y0 + h / 2, skin.axis === 'z' ? cz + skin.dir * (d / 2 + t / 2) : cz], M.wallInt, { occ: false }); }
    return m;
  };
  wall(-7.1, 0, 0.2, 10.4, 'wallExt', { skin: { axis: 'x', dir: 1 } }); wall(7.1, 0, 0.2, 10.4, 'wallExt', { skin: { axis: 'x', dir: -1 } });
  wall(0, -5.1, 14.4, 0.2, 'wallExt', { skin: { axis: 'z', dir: 1 } });
  // front wall: low base, header, glass and mullions with a door gap at x -0.55..0.55
  for (const [x0, x1] of [[-7.2, -0.55], [0.55, 7.2]]) {
    const w = x1 - x0, cx = (x0 + x1) / 2;
    B.box([w, 0.85, 0.2], [cx, 0.425, 5.0], 'wallExt', { solid: true, id: 'front_base', occ: true });
    B.box([w, 0.03, 0.04], [cx, 0.86, 4.92], 'metal');
    const glass = B.plane(w, 1.6, [cx, 1.65, 5.0], 'glass'); glass.renderOrder = 2;
    const n = Math.round(w / 2.1); for (let i = 0; i <= n; i++) B.box([0.06, 1.6, 0.1], [x0 + (w * i) / n, 1.65, 5.0], 'metal');
  }
  B.box([14.4, 0.55, 0.2], [0, 2.725, 5.0], 'wallExt', { occ: true }); B.box([14.4, 0.55, 0.03], [0, 2.725, 4.89], M.wallInt);
  B.box([14.4, 0.04, 0.12], [0, 2.45, 5.0], 'metal'); B.box([1.1, 0.08, 0.2], [0, 2.1, 5.0], 'metal');
  // front door (glass, swings outward)
  const frontDoor = new Door(game, { id: 'front', x: -0.55, z: 5.0, width: 1.1, height: 2.05, thickness: 0.05, material: M.glassDoor, openAngle: -1.55, box: [-0.55, 4.93, 0.55, 5.07], glass: true, npc: true, label: 'door', range: 3,
    onOpen: () => game.audio.play('bell', { pos: { x: 0, y: 2, z: 4.6 } }) });
  // door frame
  B.box([0.06, 2.1, 0.12], [-0.58, 1.05, 5.0], 'metal'); B.box([0.06, 2.1, 0.12], [0.58, 1.05, 5.0], 'metal');
  world.frontDoor = frontDoor; world.doors.front = frontDoor;
  // partition + room dividers
  const gaps = { bathroom: -5.5, storage: -2.4, office: 1.1, backroom: 5.0 }; const gs = Object.entries(gaps).map(([k, c]) => [c - 0.45, c + 0.45]).sort((a, b) => a[0] - b[0]);
  let prev = -7.0; const segs = []; for (const [a, b] of gs) { segs.push([prev, a]); prev = b; } segs.push([prev, 7.0]);
  for (const [a, b] of segs) { B.box([b - a, H, 0.15], [(a + b) / 2, H / 2, -2.5], 'wallInt', { solid: true, id: 'partition', occ: true }); }
  for (const [a, b] of gs) B.box([b - a, H - 2.1, 0.15], [(a + b) / 2, 2.1 + (H - 2.1) / 2, -2.5], 'wallInt');
  for (const x of [-4, -0.8, 3]) B.box([0.12, H, 2.5], [x, H / 2, -3.75], 'wallInt2', { solid: true, id: 'divider', occ: true });
  for (const [room, c] of Object.entries(gaps)) {
    const d = new Door(game, { id: room, x: c - 0.45, z: -2.5, width: 0.9, height: 2.05, thickness: 0.045, material: M.doorWood, openAngle: 1.5, box: [c - 0.45, -2.58, c + 0.45, -2.42], label: room === 'bathroom' ? 'bathroom door' : room + ' door' });
    world.doors[room] = d;
  }
  // employee exit (locked)
  world.doors.back_exit = new Door(game, { id: 'back_exit', x: 4.55, z: -4.9, width: 0.9, height: 2.05, material: M.doorMetal, openAngle: -1.5, locked: true, label: 'back door', baseRot: 0 });
  B.plane(0.28, 0.16, [5.0, 2.25, -4.958], B.texMat(Tex.sign('EXIT', { w: 128, h: 64, bg: '#1c4a2a', font: 'bold 34px sans-serif', key: 'exitsign' })));

  // ---------- Lighting fixtures (flickerable groups) ----------
  const fixtures = [[-4.5, 0.6, 'tube'], [-4.5, 3.6, 'tube'], [-1.6, 0.6, 'tubeB'], [-1.6, 3.6, 'tubeB'], [1.2, 1.0, 'tubeB'], [3.2, 3.6, 'tubeC'], [4.4, 0.4, 'tubeC'], [6.0, 2.0, 'tubeC']];
  for (const [x, z, mn] of fixtures) { B.box([1.3, 0.07, 0.22], [x, H - 0.035, z], 'fixture'); B.box([1.2, 0.03, 0.14], [x, H - 0.085, z], mn, { cast: false }); }
  for (const r of Object.values(ROOMS)) { B.box([1.0, 0.07, 0.2], [r.c[0], H - 0.035, r.c[2]], 'fixture'); }
  world.lighting.registerFixtures({ tube: M.tube, tubeB: M.tubeB, tubeC: M.tubeC });
  // CCTV domes
  for (const [x, z] of [[6.55, 4.5], [-6.5, -1.8]]) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.black); d.position.set(x, H - 0.04, z); d.rotation.x = Math.PI; d.position.y = H - 0.05; G.add(d); }

  // ---------- Counter & checkout ----------
  const cx0 = 2.5, cx1 = 6.2, cz0 = 2.2, cz1 = 3.0;
  B.box([cx1 - cx0, 1.0, cz1 - cz0], [(cx0 + cx1) / 2, 0.5, (cz0 + cz1) / 2], 'counterFront', { solid: true, id: 'counter', occ: true });
  B.box([cx1 - cx0 + 0.1, 0.05, cz1 - cz0 + 0.14], [(cx0 + cx1) / 2, 1.025, (cz0 + cz1) / 2 + 0.03], 'counter');
  B.box([cx1 - cx0, 0.1, 0.03], [(cx0 + cx1) / 2, 0.05, cz1 + 0.005], 'black');
  const reg = new THREE.Group(); reg.position.set(3.4, 1.05, 2.6); G.add(reg);
  B.box([0.4, 0.14, 0.4], [0, 0.07, 0], 'beige', { parent: reg }); B.box([0.3, 0.1, 0.3], [0, 0.18, 0.02], 'black', { parent: reg });
  const scr = B.box([0.26, 0.17, 0.02], [0, 0.31, -0.06], 'black', { parent: reg }); scr.rotation.x = -0.25;
  B.box([0.3, 0.03, 0.32], [0, 0.155, 0.2], 'black', { parent: reg });
  const drawer = B.box([0.36, 0.05, 0.3], [0, 0.03, 0.0], 'metalDark', { parent: reg }); world.props.drawer = drawer; drawer.position.z = 0;
  // receipt (story clue) lies on the counter
  const receipt = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.17), new THREE.MeshStandardMaterial({ color: 0xd9d4c3, roughness: 0.9 })); receipt.rotation.set(-Math.PI / 2, 0, 0.35); receipt.position.set(3.95, 1.056, 2.72); receipt.visible = false; G.add(receipt); world.props.receipt = receipt;
  // telephone
  const phone = new THREE.Group(); phone.position.set(5.35, 1.05, 2.62); G.add(phone);
  B.box([0.2, 0.07, 0.24], [0, 0.035, 0], 'beige', { parent: phone }); const hs = B.box([0.06, 0.05, 0.2], [0, 0.095, 0], 'beige', { parent: phone }); B.box([0.12, 0.012, 0.1], [0, 0.075, 0.07], 'black', { parent: phone });
  world.props.phoneHandset = hs; world.props.phone = phone;
  // security monitor (CRT) on counter
  const crt = new THREE.Group(); crt.position.set(5.9, 1.05, 2.55); G.add(crt);
  B.box([0.3, 0.26, 0.3], [0, 0.13, 0], 'beige', { parent: crt }); B.box([0.04, 0.05, 0.04], [0, -0.01, 0], 'black', { parent: crt });
  const sc = document.createElement('canvas'); sc.width = 128; sc.height = 96; const crtTex = new THREE.CanvasTexture(sc); crtTex.colorSpace = THREE.SRGBColorSpace;
  const crtScr = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.17), new THREE.MeshBasicMaterial({ map: crtTex, color: 0xaaccaa })); crtScr.position.set(0, 0.14, -0.152); crtScr.rotation.y = Math.PI; crt.add(crtScr);
  crt.rotation.y = Math.PI; world.crt = { canvas: sc, tex: crtTex };
  // counter-top bits
  B.box([0.25, 0.3, 0.18], [2.85, 1.2, 2.45], 'red', { }); B.box([0.1, 0.1, 0.1], [3.9, 1.1, 2.4], 'white');
  // gum & mints stand on the counter (customer side), two stepped tiers
  B.box([0.62, 0.03, 0.12], [2.9, 1.065, 2.84], 'metalDark'); B.box([0.62, 0.09, 0.1], [2.9, 1.095, 2.72], 'metalDark');
  B.P.row('gum', 2.6, 3.2, 1.08, 2.84, 0, 0.006, [0, 1, 2, 3]); B.P.row('gum', 2.6, 3.2, 1.14, 2.72, 0, 0.006, [1, 0, 3, 2]);
  // cigarette & lottery display behind the counter
  const cig = new THREE.Group(); cig.position.set(3.2, 0, -2.3); G.add(cig);
  B.box([2.4, 1.9, 0.22], [0, 0.95, 0], 'shelf', { parent: cig });
  B.col.add(3.2 - 1.2, -2.3 - 0.11, 3.2 + 1.2, -2.3 + 0.11, 'cigs');   // world-space footprint (was registered at the origin by mistake)
  B.box([2.4, 0.5, 0.03], [0, 2.15, 0.1], B.texMat(Tex.sign('CIGARETTES · LOTTERY', { w: 512, h: 96, bg: '#2a2d33', fg: '#d9cfa6', font: 'bold 44px sans-serif', key: 'cigsign' })));
  for (let r = 0; r < 8; r++) { const y = 0.3 + r * 0.19; B.box([2.3, 0.02, 0.07], [0, y - 0.01, 0.155], 'metalDark', { parent: cig, cast: false }); B.P.row('cig', 3.2 - 1.15, 3.2 + 1.15, y, -2.15, 0, 0.004, r % 2 ? [0, 1, 2, 3, 4] : [1, 0, 4, 2, 3]); }
  // wall clock
  const clk = document.createElement('canvas'); clk.width = clk.height = 256; world.clock = { canvas: clk, tex: null, hand: [0, 0] };
  const ct = new THREE.CanvasTexture(clk); ct.colorSpace = THREE.SRGBColorSpace; world.clock.tex = ct;
  const clock = new THREE.Mesh(new THREE.CircleGeometry(0.22, 32), new THREE.MeshStandardMaterial({ map: ct, roughness: 0.6 })); clock.position.set(6.93, 2.25, 0.4); clock.rotation.y = -Math.PI / 2; G.add(clock);
  B.box([0.05, 0.46, 0.46], [6.95, 2.25, 0.4], 'black');

  // ---------- Shelves (gondolas with real instanced 3D products) ----------
  const gondola = (cx, cz, len, id) => {
    const g = new THREE.Group(); g.position.set(cx, 0, cz); G.add(g);
    B.box([len, 0.12, 0.5], [0, 0.06, 0], 'shelf', { parent: g, solid: false }); B.box([len, 1.5, 0.03], [0, 0.75, 0], 'shelf', { parent: g });
    for (const sg of [-1, 1]) B.box([0.04, 1.5, 0.5], [sg * len / 2, 0.75, 0], 'shelf', { parent: g });
    B.box([len + 0.04, 0.05, 0.54], [0, 1.52, 0], 'shelf', { parent: g });
    B.col.add(cx - len / 2, cz - 0.27, cx + len / 2, cz + 0.27, id);
    const tiers = [0.2, 0.54, 0.88, 1.22];
    for (const t of tiers) { B.box([len, 0.025, 0.46], [0, t, 0], 'shelf', { parent: g }); for (const sg of [-1, 1]) B.box([len, 0.03, 0.01], [0, t + 0.01, sg * 0.235], B.texMat(Tex.sign('$1.99', { w: 64, h: 16, bg: '#e8d84a', fg: '#222', font: 'bold 12px sans-serif', key: 'price' }), { }), { parent: g }); }
    const plan = [['cereal', 'cookies', 'jerky'], ['chips', 'cookies', 'chips'], ['chips', 'jerky', 'chips'], ['candy', 'candy', 'cookies']];
    plan.forEach((types, ti) => { const y = tiers[ti] + 0.0125; for (const sg of [-1, 1]) { const seg = (len - 0.1) / types.length; types.forEach((type, k) => { const x0 = cx - len / 2 + 0.05 + k * seg, x1 = x0 + seg - 0.04; const rows = type === 'candy' ? 3 : 2; for (let row = 0; row < rows; row++) B.P.row(type, x0, x1, y, cz + sg * (0.07 + row * (B.P.size(type)[2] + 0.025)), sg > 0 ? 0 : Math.PI); }); } });
    return g;
  };
  gondola(-3.7, -0.2, 3.4, 'shelfA'); gondola(-3.7, 1.8, 3.4, 'shelfB');
  for (const [z, id] of [[-0.2, 'shelf_a'], [1.8, 'shelf_b']]) spec(id, 'Straighten shelf', [-3.7, 0.8, z], [3.4, 1.6, 0.9], 2.4);
  B.box([2.6, 0.5, 0.04], [-3.7, 2.4, 0.8], B.texMat(Tex.sign('SNACKS · CANDY', { w: 512, h: 96, bg: '#6b2a22', font: 'bold 52px sans-serif', key: 'hang1' }))); B.box([0.02, 0.6, 0.02], [-4.9, 2.7, 0.8], 'black'); B.box([0.02, 0.6, 0.02], [-2.5, 2.7, 0.8], 'black');

  // ---------- Coolers along left wall ----------
  const zc = [-1.25, 0.05, 1.35, 2.65];
  zc.forEach((z, i) => {
    // hollow cabinet (back, sides, plinth, header) so the stock is actually visible behind the glass door
    B.col.add(-7.0, z - 0.64, -6.3, z + 0.64, 'cooler' + i);
    B.box([0.04, 2.1, 1.28], [-6.98, 1.05, z], 'metalDark', { occ: true }); B.box([0.7, 2.1, 0.04], [-6.65, 1.05, z - 0.62], 'metalDark'); B.box([0.7, 2.1, 0.04], [-6.65, 1.05, z + 0.62], 'metalDark');
    B.box([0.7, 0.16, 1.28], [-6.65, 0.08, z], 'metalDark'); B.box([0.7, 0.14, 1.28], [-6.65, 2.03, z], 'metalDark');
    B.box([0.04, 0.05, 1.12], [-6.36, 1.93, z], 'fridgeLight', { cast: false });
    const dr = ['can', 'bottle', 'can', 'bottle']; const shelfY = [0.18, 0.6, 1.02, 1.44];
    shelfY.forEach((y, si) => { B.box([0.62, 0.02, 1.2], [-6.65, y, z], 'shelf'); const type = (si + i) % 2 ? 'can' : 'bottle'; const pr = B.P.size(type)[0] + 0.008;
      for (let lane = 0; lane < 15; lane++) { const lz = z - 0.56 + lane * (1.12 / 14); const v = (lane >> 1) % B.P.variants(type); for (let dpt = 0; dpt < 6; dpt++) B.P.put(type, -6.93 + dpt * pr, y + 0.01, lz, 0, v); } });
    const d = new Door(game, { id: 'cooler' + i, x: -6.3, z: z - 0.62, width: 1.24, height: 1.95, thickness: 0.03, material: M.glassDoor, baseRot: -Math.PI / 2, openAngle: 1.6, glass: true, label: 'cooler door', range: 2.3, y0: 0.03, handle: false, onOpen: () => game.audio.play('fridge_door', { pos: { x: -6.3, y: 1, z } }), onClose: () => game.audio.play('fridge_door', { pos: { x: -6.3, y: 1, z } }) });
    world.doors['cooler' + i] = d;
  });
  B.box([0.06, 0.3, 5.4], [-6.97, 2.25, 0.7], B.texMat(Tex.sign('COLD DRINKS', { w: 512, h: 64, bg: '#1d3b55', fg: '#d8e6f0', font: 'bold 40px sans-serif', key: 'cold' })));

  // ---------- Coffee bar, microwave, window ledge & stools ----------
  B.box([2.3, 0.95, 0.5], [-5.45, 0.475, 4.62], 'counterFront', { solid: true, id: 'coffee_bar' }); B.box([2.4, 0.04, 0.56], [-5.45, 0.97, 4.62], 'counter');
  // Appliances (Appliances.js): real geometry with animatable parts; both face the shop floor (-Z)
  const coffee = buildCoffeeMachine(); coffee.group.position.set(-6.05, 0.99, 4.62); coffee.group.scale.x = -1; G.add(coffee.group); world.props.coffee = coffee;
  const mw = buildMicrowave(); mw.group.position.set(-4.85, 0.99, 4.62); mw.group.scale.x = -1; G.add(mw.group); world.props.microwave = mw;
  B.box([0.35, 0.04, 0.2], [-5.35, 1.0, 4.62], 'red');
  spec('coffee', 'Make fresh coffee', [-6.05, 1.2, 4.62], [0.5, 0.6, 0.5], 2.4); spec('microwave', 'Use microwave', [-4.85, 1.15, 4.62], [0.6, 0.4, 0.5], 2.4);
  B.box([2.0, 0.05, 0.42], [-2.25, 1.05, 4.66], 'counter'); B.box([0.05, 1.05, 0.3], [-3.2, 0.52, 4.66], 'metal'); B.box([0.05, 1.05, 0.3], [-1.3, 0.52, 4.66], 'metal');
  world.stools = [];
  for (const x of [-2.75, -1.8]) { const st = new THREE.Group(); st.position.set(x, 0, 4.1); G.add(st); B.cyl(0.19, 0.04, [0, 0.62, 0], 'red', { parent: st }); B.cyl(0.02, 0.6, [0, 0.31, 0], 'metal', { parent: st }); B.cyl(0.18, 0.02, [0, 0.01, 0], 'metal', { parent: st }); B.col.add(x - 0.2, 3.9, x + 0.2, 4.3, 'stool'); world.stools.push({ x, z: 4.1 }); }
  B.cyl(0.2, 0.7, [1.35, 0.35, 4.55], B.m.metalDark, { solid: true, id: 'trash_in', seg: 14 });
  B.plane(1.4, 0.9, [0, 0.012, 4.35], new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 1 }), [-Math.PI / 2, 0, 0]);
  spec('trash_in', 'Check trash can', [1.35, 0.6, 4.55], [0.5, 0.8, 0.5], 2.2);

  // ---------- Signs, posters, switches ----------
  const poster = (kind, seed, x, y, z, ry) => B.plane(0.5, 0.7, [x, y, z], B.texMat(Tex.poster(kind, seed), { rough: 0.8 }), [0, ry, 0]);
  poster('HOT DOGS', 1, 6.93, 1.5, 1.7, -Math.PI / 2); poster('LOTTERY', 4, 6.93, 1.5, -1.0, -Math.PI / 2); poster('COLD BEER', 9, -2.0, 1.6, -2.4, 0); poster('FRESH COFFEE', 6, -6.2, 1.8, 4.992, Math.PI);
  // two-sided window signs: readable from the street (+z) and from inside (-z); OPEN hangs from the header bar by two short chains, WE CARD is taped to the glass
  const twoSided = (w, h, x, y, z, mat) => { B.plane(w, h, [x, y, z + 0.006], mat); B.plane(w, h, [x, y, z - 0.006], mat, [0, Math.PI, 0]); B.box([w + 0.03, h + 0.03, 0.008], [x, y, z], 'black', { cast: false }); };
  const openMat = B.texMat(Tex.sign('OPEN', { w: 256, h: 96, bg: '#1a0d0c', fg: '#e24a3a', font: 'bold 66px sans-serif', key: 'opensign', emissive: 1 }), { emissive: 1.2 });
  twoSided(0.9, 0.3, -1.66, 2.0, 4.93, openMat);
  for (const dx of [-0.35, 0.35]) B.cyl(0.004, 0.27, [-1.66 + dx, 2.29, 4.93], 'metal', { seg: 6, cast: false });
  twoSided(0.5, 0.2, -1.66, 1.4, 4.99, B.texMat(Tex.sign('WE CARD', { w: 256, h: 96, bg: '#f0e7c8', fg: '#7a1f1f', font: 'bold 54px sans-serif', key: 'wecard' })));
  // office — the employee desk, chair, filing cabinet, monitor and desk items are one arrangement, rotated 180° about (1.9, -4.2): (x, z) -> (3.8 - x, -8.4 - z)
  { B.box([1.5, 0.05, 0.7], [2.2, 0.75, -3.85], 'wood' in M ? M.wood : 'doorWood', { solid: true, id: 'desk' }); B.box([0.05, 0.75, 0.6], [2.9, 0.375, -3.85], 'black'); B.box([0.05, 0.75, 0.6], [1.5, 0.375, -3.85], 'black');
    B.box([0.5, 0.9, 0.45], [1.1, 0.45, -3.7], 'metal', { solid: true, id: 'filing' }); B.cyl(0.25, 0.05, [2.3, 0.45, -4.7], 'black', { solid: true, id: 'chair' }); B.box([0.45, 0.5, 0.06], [2.3, 0.75, -4.9], 'black');
    for (const [x, ry] of [[2.55, 0.2 + Math.PI], [1.95, -0.2 + Math.PI]]) { const m = new THREE.Group(); m.position.set(x, 0.78, -3.8); m.rotation.y = ry; G.add(m); B.box([0.4, 0.34, 0.38], [0, 0.17, 0], 'beige', { parent: m }); }
    const oc = document.createElement('canvas'); oc.width = 256; oc.height = 192; world.officeMon = { canvas: oc, tex: new THREE.CanvasTexture(oc) }; world.officeMon.tex.colorSpace = THREE.SRGBColorSpace;
    const os = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.3), new THREE.MeshBasicMaterial({ map: world.officeMon.tex, color: 0xaaccaa })); os.position.set(2.25, 0.97, -3.98); os.rotation.y = Math.PI; G.add(os);
    B.plane(0.8, 0.6, [1.6, 1.6, -4.958], new THREE.MeshStandardMaterial({ color: 0x8a6b44, roughness: 0.9 })); B.plane(0.3, 0.2, [1.4, 1.6, -4.952], B.texMat(Tex.sign('SHIFT SCHEDULE', { w: 256, h: 128, bg: '#e4e0d2', fg: '#222', font: 'bold 26px sans-serif', key: 'sched' })));
    B.box([0.4, 0.3, 0.3], [0.2, 0.15, -4.7], 'cardboard', { solid: true, id: 'records' });
    spec('office_monitor', 'View security cameras', [2.25, 1.0, -3.95], [0.8, 0.5, 0.4], 2.2); spec('records', 'Old register tapes', [0.2, 0.4, -4.7], [0.6, 0.6, 0.6], 2.2); }
  loadPosters(game, G);   // optional user-supplied wall posters (public/assets/posters/manifest.json)
  // misc interior dressing: dirt decals
  const grime = new THREE.MeshBasicMaterial({ map: toTexture(Tex.grime(), 1, 1, { repeat: false }), transparent: true, opacity: 0.3, depthWrite: false });
  for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1 + Math.random(), 0.7 + Math.random()), grime); m.rotation.x = -Math.PI / 2; m.position.set(-6 + Math.random() * 12, 0.012, -2 + Math.random() * 6.8); m.rotation.z = Math.random() * 3; G.add(m); }
  const ao = new THREE.MeshBasicMaterial({ map: toTexture(Tex.gradientDown(), 1, 1, { repeat: false }), transparent: true, opacity: 0.55, depthWrite: false });   // baked-style wall/floor contact darkening
  for (const [x, z, w, ry] of [[0, -4.9, 14, 0], [0, 4.88, 14, Math.PI], [-6.9, 0, 10, Math.PI / 2], [6.9, 0, 10, -Math.PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.6), ao); m.position.set(x, 0.3, z); m.rotation.y = ry; G.add(m); }
  buildInteriorDetail(game, B, world, G);
  dressRooms(game, B, world, G);
  B.buildBatches();
  return G;
}
