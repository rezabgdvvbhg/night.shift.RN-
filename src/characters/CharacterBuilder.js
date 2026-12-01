import * as THREE from 'three';
import { Tex, toTexture } from '../environment/Textures.js';
import { mulberry32 } from '../game/utils.js';

/**
 * Procedural, fully rigged humanoid built from a normalized character profile (see CharacterProfile.js).
 * Bones/joints use the names from the character JSON (Root, Hips, Spine, Chest, Neck, Head, LeftArm, ...). Faces have eyes with
 * gaze + eyelids, brows, jaw/lips and mouth corners for expressions + lip sync. This is a stand-in for a future authored GLB:
 * CharacterLoader tries asset_files.model first and only falls back to this when no model file exists.
 */
const hashStr = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const col = (h) => new THREE.Color(h);

function skinCanvas(p, rnd) {
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  x.fillStyle = p.skin; x.fillRect(0, 0, W, H);
  const blob = (u, v, rx, ry, color, a) => { const g = x.createRadialGradient(u, v, 1, u, v, Math.max(rx, ry)); g.addColorStop(0, color.replace('A', a)); g.addColorStop(1, color.replace('A', 0)); x.save(); x.translate(u, v); x.scale(rx / Math.max(rx, ry), ry / Math.max(rx, ry)); x.translate(-u, -v); x.fillStyle = g; x.fillRect(u - Math.max(rx, ry), v - Math.max(rx, ry), Math.max(rx, ry) * 2, Math.max(rx, ry) * 2); x.restore(); };
  for (const s of [-1, 1]) {
    blob(256 + s * 95, 275, 60, 42, 'rgba(190,90,80,A)', 0.2);        // cheek warmth
    blob(256 + s * 66, 243, 34, 20, 'rgba(70,45,40,A)', 0.28);        // eye socket
    if (p.eyeBags) blob(256 + s * 66, 262, 36, 12, 'rgba(70,50,60,A)', p.age > 60 ? 0.38 : 0.26);
  }
  blob(256, 345, 56, 26, 'rgba(160,70,70,A)', 0.0);
  for (let i = 0; i < 16000; i++) { x.fillStyle = `rgba(90,52,42,${0.03 + rnd() * 0.06})`; x.fillRect(rnd() * W, rnd() * H, 1.5, 1.5); }
  for (let i = 0; i < 6000; i++) { x.fillStyle = `rgba(255,235,220,${0.03 + rnd() * 0.05})`; x.fillRect(rnd() * W, rnd() * H, 1.2, 1.2); }
  if (p.freckles) for (let i = 0; i < 160; i++) { const u = 256 + (rnd() - 0.5) * 180, v = 270 + (rnd() - 0.5) * 50; x.fillStyle = `rgba(130,80,55,${0.15 + rnd() * 0.25})`; x.beginPath(); x.arc(u, v, 1 + rnd() * 1.8, 0, 7); x.fill(); }
  const w = p.wrinkles;
  if (w > 0.05) {
    x.lineCap = 'round';
    for (let k = 0; k < 4; k++) { x.strokeStyle = `rgba(70,45,38,${0.12 + w * 0.3})`; x.lineWidth = 1 + w * 1.5; x.beginPath(); const y = 128 + k * 15; x.moveTo(256 - 78, y); for (let i = 1; i <= 8; i++) x.lineTo(256 - 78 + i * 19.5, y + Math.sin(i + k) * 2.5); x.stroke(); }
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++) { x.strokeStyle = `rgba(70,45,38,${0.1 + w * 0.28})`; x.lineWidth = 1 + w; x.beginPath(); x.moveTo(256 + s * 100, 240 + k * 4); x.lineTo(256 + s * (122 + k * 4), 228 + k * 14); x.stroke(); }
      x.strokeStyle = `rgba(70,45,38,${0.1 + w * 0.34})`; x.lineWidth = 2 + w * 2; x.beginPath(); x.moveTo(256 + s * 34, 292); x.quadraticCurveTo(256 + s * 62, 318, 256 + s * 56, 352); x.stroke();
      x.lineWidth = 1 + w; x.beginPath(); x.moveTo(256 + s * 25, 224); x.lineTo(256 + s * 27, 205); x.stroke();
    }
  }
  if (p.ageSpots) for (let i = 0; i < 50; i++) { x.fillStyle = `rgba(110,75,50,${0.12 + rnd() * 0.2})`; x.beginPath(); x.ellipse(256 + (rnd() - 0.5) * 220, 150 + rnd() * 160, 2 + rnd() * 4, 1.5 + rnd() * 3, rnd() * 3, 0, 7); x.fill(); }
  const fh = p.facialHair;
  if (fh.type !== 'none') {
    const dens = fh.type === 'mustache' ? 0.12 : fh.density;
    const n = Math.floor(9000 * (fh.type === 'stubble' ? Math.max(0.2, fh.density) : 0.25));
    for (let i = 0; i < n; i++) {
      const u = 256 + (rnd() - 0.5) * 300, v = 300 + rnd() * 150; const inJaw = Math.abs(u - 256) < 150 * (1 - (v - 300) / 400);
      if (!inJaw && !(v < 360 && Math.abs(u - 256) < 60)) continue;
      x.fillStyle = `rgba(${fh.color.length > 4 ? parseInt(fh.color.slice(1, 3), 16) : 60},${fh.color.length > 4 ? parseInt(fh.color.slice(3, 5), 16) : 55},${fh.color.length > 4 ? parseInt(fh.color.slice(5, 7), 16) : 50},${(0.3 + rnd() * 0.5) * (fh.type === 'stubble' ? 1 : dens * 2)})`;
      x.fillRect(u, v, 1.3, 1.3);
    }
  }
  return c;
}

export function buildCharacter(p) {
  const rnd = mulberry32(hashStr(p.id)); const H = p.height, s = H / 1.78, g = p.girth, bw = p.broad;
  const root = new THREE.Group(); root.name = 'Root'; const J = { Root: root }; const meshes = [];
  const joint = (name, parent, x = 0, y = 0, z = 0) => { const o = new THREE.Group(); o.name = name; o.position.set(x, y, z); parent.add(o); J[name] = o; return o; };
  const add = (parent, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); meshes.push(m); return m; };
  const std = (color, rough = 0.85, extra = {}) => new THREE.MeshStandardMaterial({ color: col(color), roughness: rough, metalness: 0, ...extra });

  // ---- Materials (match JSON material specs: PBR skin w/ SSS-ish sheen, matte fabric, worn shoes, hair) ----
  const skinTex = toTexture(skinCanvas(p, rnd), 1, 1, { repeat: false });
  const faceMat = new THREE.MeshPhysicalMaterial({ map: skinTex, bumpMap: skinTex, bumpScale: 0.55, roughness: 0.72, metalness: 0, sheen: 0.5, sheenRoughness: 0.5, sheenColor: col('#ff9a86') });
  const skinMat = new THREE.MeshPhysicalMaterial({ color: col(p.skin), roughness: 0.74, metalness: 0, sheen: 0.4, sheenRoughness: 0.5, sheenColor: col('#ff9a86') });
  const lipMat = std('#a8625a', 0.55); const teethMat = std('#e8e2d4', 0.4); const mouthDark = new THREE.MeshBasicMaterial({ color: 0x1a0a0a });
  const O = p.outfit;
  const fabric = (c, tex, rep = [6, 6]) => { const m = std(c, 0.88); if (tex) { m.map = toTexture(tex, rep[0], rep[1]); m.color = col('#ffffff'); m.color.set(c).lerp(col('#ffffff'), 0.0); } return m; };
  const tintTex = (canvas, c, rep) => { const m = new THREE.MeshStandardMaterial({ map: toTexture(canvas, rep[0], rep[1]), color: col(c), roughness: 0.88 }); return m; };

  // ---- Skeleton ----
  const hipY = 0.535 * H, spineY = 0.06 * H, chestY = 0.12 * H, neckY = 0.12 * H, headY = 0.035 * H;
  const Hips = joint('Hips', root, 0, hipY, 0), Spine = joint('Spine', Hips, 0, spineY, 0), Chest = joint('Chest', Spine, 0, chestY, 0);
  const Neck = joint('Neck', Chest, 0, neckY, 0), Head = joint('Head', Neck, 0, headY, 0);
  const shW = 0.2 * s * bw, shY = 0.095 * H;
  const thigh = 0.245 * H, shin = 0.245 * H, ankle = 0.045 * H, uarm = 0.165 * H, farm = 0.145 * H;
  const limbs = {};
  for (const [side, sg] of [['Left', 1], ['Right', -1]]) {
    const arm = joint(side + 'Arm', Chest, sg * shW, shY, 0), fore = joint(side + 'ForeArm', arm, 0, -uarm, 0), hand = joint(side + 'Hand', fore, 0, -farm, 0);
    const up = joint(side + 'UpLeg', Hips, sg * 0.088 * s * g, 0, 0), leg = joint(side + 'Leg', up, 0, -thigh, 0), foot = joint(side + 'Foot', leg, 0, -shin, 0);
    limbs[side] = { arm, fore, hand, up, leg, foot, sg };
  }
  // bone-name aliases from JSON rig.bone_names (stable mapping for GLB swap-in)
  J.pelvis = Hips; const bn = p.boneNames || {};
  for (const [k, v] of Object.entries(bn)) if (!J[v]) J[v] = J[{ pelvis: 'Hips', spine: 'Spine', chest: 'Chest', neck: 'Neck', head: 'Head', root: 'Root' }[k]] || null;

  const capsule = (r, len, mat, parent, y0 = 0) => { const m = add(parent, new THREE.CapsuleGeometry(r, Math.max(0.001, len - 2 * r), 6, 14), mat, 0, y0 - len / 2, 0); return m; };
  const lathe = (pts, mat, parent, sx, sz, y = 0) => { const geo = new THREE.LatheGeometry(pts.map(([r, yy]) => new THREE.Vector2(r, yy)), 32); geo.scale(sx, 1, sz); const m = add(parent, geo, mat, 0, y, 0); return m; };

  // ---- Torso ----
  const tp = (k = 1, hem = 0) => [[0.001, hem], [0.15 * k, hem + 0.001 * 0], [0.15 * k, 0.1], [0.138 * k, 0.22], [0.158 * k, 0.36], [0.168 * k * bw, 0.46], [0.172 * k * bw, 0.49], [0.11 * k, 0.525], [0.055 * k, 0.55], [0.001, 0.552]].map(([r, yy]) => [r * s, yy * s]);
  const tsz = 0.66 * g;
  const torso = lathe(tp(1), skinMat, Spine, g, tsz, -spineY);
  const top = O.top, outer = O.outer, sweat = O.sweater, inner = O.innerShirt;
  const shirtColor = top?.color ?? inner?.color ?? sweat?.color ?? '#555555';
  const shirtMat = top ? tintTex(Tex.weave(top.color, 'shirt'), top.color, [5, 5]) : null;
  let bodyTop = null;
  const topLayerMat = (() => {
    if (top) return shirtMat;
    if (sweat) return tintTex(Tex.knit(sweat.color), '#ffffff', [6, 6]);
    if (inner?.plaid) return tintTex(Tex.plaid(inner.color), '#ffffff', [5, 5]);
    if (inner) return tintTex(Tex.weave(inner.color, 'tee'), inner.color, [5, 5]);
    return std('#555');
  })();
  bodyTop = lathe(tp(1.035), topLayerMat, Spine, g, tsz, -spineY);
  if (outer && !top) {
    // layered: shirt (inner) under, sweater/tee visible at front/neck; jacket/coat over
    const mat = outer.suede ? tintTex(Tex.suede(), '#ffffff', [4, 4]) : tintTex(Tex.weave(outer.color, 'jk'), outer.color, [5, 5]);
    const k = outer.length === 'knee' ? 1.075 : 1.07;
    const body = lathe(tp(k, outer.length === 'knee' ? -0.05 : -0.1), mat, Spine, g, tsz, -spineY);
    // open front: reveal inner layer through a wedge (a box in the inner-layer material along the centre line)
    if (outer.kind === 'zip' || outer.kind === 'casual' || outer.kind === 'coat') {
      const wedge = add(Spine, new THREE.BoxGeometry(0.1 * s * g, 0.34 * s, 0.01 * s), topLayerMat, 0, 0.0 + 0.1 * s, 0.108 * s * g * tsz / 0.66 * 1.0);
      wedge.position.z = 0.168 * s * tsz * 1.06; wedge.position.y = 0.04 * s;
      // zipper / buttons line
      add(Spine, new THREE.BoxGeometry(0.008 * s, 0.34 * s, 0.006 * s), std(outer.kind === 'zip' ? '#9aa0a8' : '#1b1b1a', 0.4, { metalness: outer.kind === 'zip' ? 0.8 : 0 }), 0, 0.04 * s, 0.17 * s * tsz * 1.08);
    }
    if (outer.length === 'knee') {
      const skirt = joint('CoatSkirt', Hips, 0, 0.0, 0);
      const sh = 0.93 * s, geo = new THREE.CylinderGeometry(0.168 * s * g * 1.08, 0.255 * s * g * 1.08, sh, 28, 1, true); geo.scale(1, 1, 0.78);
      const sm = mat.clone(); sm.side = THREE.DoubleSide; add(skirt, geo, sm, 0, -sh / 2 + 0.02 * s, 0);
      const hem = add(skirt, new THREE.TorusGeometry(0.255 * s * g * 1.08, 0.006 * s, 6, 28), std('#111'), 0, -sh + 0.02 * s, 0); hem.scale.set(1, 0.78, 1); hem.rotation.x = Math.PI / 2;
      for (const sg of [1, -1]) add(skirt, new THREE.BoxGeometry(0.16 * s, 0.03 * s, 0.02 * s), std('#1a1a19'), sg * 0.14 * s, -0.32 * s, 0.22 * s * 0.85);
      // wide folded lapels
      for (const sg of [1, -1]) { const lp = add(Chest, new THREE.BoxGeometry(0.085 * s, 0.24 * s, 0.012 * s), mat, sg * 0.07 * s, 0.025 * s, 0.128 * s * g); lp.rotation.set(0, sg * 0.18, sg * -0.28); }
    }
  }
  // collars / neck details
  const neckMat = skinMat; capsule(0.044 * s, 0.1 * s, neckMat, Neck, 0.012 * s);
  if (top?.collar === 'polo') {
    for (const sg of [1, -1]) { const c = add(Neck, new THREE.BoxGeometry(0.06 * s, 0.014 * s, 0.045 * s), shirtMat, sg * 0.04 * s, -0.012 * s, 0.045 * s); c.rotation.set(0.35, sg * -0.35, sg * 0.25); }
    add(Neck, new THREE.TorusGeometry(0.052 * s, 0.01 * s, 6, 18), shirtMat, 0, -0.01 * s, -0.005 * s).rotation.x = Math.PI / 2;
    for (let i = 0; i < (top.buttons || 0); i++) add(Spine, new THREE.CylinderGeometry(0.0055 * s, 0.0055 * s, 0.004 * s, 10), std(top.buttonColor ?? '#252a32', 0.5), 0, (0.43 - i * 0.045) * s - spineY + spineY * 0, 0.1 * s * tsz / 0.66 * 1.08 + 0.002).rotation.x = Math.PI / 2;
  }
  if (top?.collar === 'uniform') for (const sg of [1, -1]) { const c = add(Neck, new THREE.BoxGeometry(0.06 * s, 0.02 * s, 0.05 * s), shirtMat, sg * 0.045 * s, -0.015 * s, 0.05 * s); c.rotation.set(0.3, sg * -0.4, 0); }
  if (sweat && !top) { add(Neck, new THREE.TorusGeometry(0.056 * s, 0.014 * s, 8, 20), tintTex(Tex.knit(sweat.color), '#fff', [4, 1]), 0, -0.012 * s, 0).rotation.x = Math.PI / 2; if (inner?.collar) for (const sg of [1, -1]) { const c = add(Neck, new THREE.BoxGeometry(0.045 * s, 0.012 * s, 0.04 * s), std(inner.color, 0.9), sg * 0.034 * s, 0.002 * s, 0.05 * s); c.rotation.set(0.3, sg * -0.3, 0); } }
  if (outer?.stand) add(Neck, new THREE.CylinderGeometry(0.056 * s, 0.062 * s, 0.045 * s, 18, 1, true), std(outer.color, 0.88, { side: THREE.DoubleSide }), 0, -0.01 * s, 0);
  // name tag
  if (O.nameTag) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 56; const x = c.getContext('2d');
    x.fillStyle = O.nameTag.bg; x.fillRect(0, 0, 128, 56); x.strokeStyle = 'rgba(0,0,0,.35)'; x.strokeRect(1, 1, 126, 54); x.fillStyle = O.nameTag.fg; x.font = 'bold 26px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(O.nameTag.text, 64, 30);
    const tag = add(Spine, new THREE.PlaneGeometry(0.062 * s, 0.027 * s), new THREE.MeshStandardMaterial({ map: toTexture(c, 1, 1, { repeat: false }), roughness: 0.6 }), 0.07 * s, 0.4 * s - spineY * 0 - 0.0, 0.108 * s * tsz / 0.66 * 1.1 + 0.001);
    tag.position.y = 0.36 * s; tag.position.z = 0.0 + 0.158 * s * tsz * Math.sqrt(1 - (0.07 / 0.162) ** 2) * 1.075 + 0.004; tag.position.y = 0.38 * s - spineY; tag.name = 'NameTag';
  }

  // ---- Arms ----
  const sleeveShort = top?.sleeves === 'short';
  const armMat = (() => {
    if (outer) return outer.suede ? tintTex(Tex.suede(), '#ffffff', [3, 3]) : tintTex(Tex.weave(outer.color, 'jk'), outer.color, [3, 3]);
    return topLayerMat;
  })();
  const sleeveInner = (() => { if (outer && sweat) return tintTex(Tex.knit(sweat.color), '#fff', [3, 3]); if (outer && inner) return inner.plaid ? tintTex(Tex.plaid(inner.color), '#fff', [3, 3]) : std(inner.color, 0.9); return null; })();
  for (const side of ['Left', 'Right']) {
    const L = limbs[side], sg = L.sg;
    add(L.arm, new THREE.SphereGeometry(0.047 * s * g, 14, 10), outer ? armMat : (top ? shirtMat : skinMat), 0, 0, 0);
    capsule(0.036 * s * g, uarm + 0.01 * s, skinMat, L.arm, 0.005 * s); capsule(0.031 * s * g, farm + 0.012 * s, skinMat, L.fore, 0.004 * s);
    if (sleeveShort) { const m = capsule(0.043 * s * g, 0.62 * uarm, shirtMat, L.arm, 0); m.position.y = -0.31 * uarm; }
    else if (outer || top) {
      const m1 = capsule(0.043 * s * g * (outer ? 1.12 : 1.04), uarm + 0.01 * s, armMat, L.arm, 0.005 * s);
      const m2 = capsule(0.036 * s * g * (outer ? 1.12 : 1.04), farm * 0.93, armMat, L.fore, 0.004 * s);
      if (outer?.kind === 'zip') add(L.fore, new THREE.CylinderGeometry(0.037 * s * g, 0.034 * s * g, 0.028 * s, 14, 1, true), tintTex(Tex.knit(outer.color), '#fff', [4, 1]), 0, -farm * 0.93 + 0.012 * s, 0);
      if (sleeveInner && outer) add(L.hand, new THREE.CylinderGeometry(0.0335 * s * g, 0.0335 * s * g, 0.02 * s, 14, 1, true), sleeveInner, 0, 0.012 * s, 0);
    }
    // hand w/ finger bones
    const palm = add(L.hand, new THREE.BoxGeometry(0.082 * s, 0.092 * s, 0.032 * s), skinMat, 0, -0.045 * s, 0); palm.scale.set(1, 1, 1);
    const fingers = [];
    for (let i = 0; i < 4; i++) { const fj = joint(`${side}Finger${i}`, L.hand, (-1.5 + i) * 0.019 * s * sg * -1, -0.092 * s, 0); capsule(0.0085 * s, 0.062 * s * (i === 1 || i === 2 ? 1.08 : 0.95), skinMat, fj); fj.rotation.x = -0.18; fingers.push(fj); }
    const thumb = joint(`${side}Thumb`, L.hand, sg * 0.046 * s, -0.03 * s, 0.006 * s); capsule(0.0095 * s, 0.052 * s, skinMat, thumb); thumb.rotation.z = sg * 0.5; thumb.rotation.x = -0.25; fingers.push(thumb);
    L.fingers = fingers;
    if (p.outfit.police?.watch && side === 'Left') add(L.fore, new THREE.CylinderGeometry(0.035 * s, 0.035 * s, 0.022 * s, 16), std('#0e0e0e', 0.4, { metalness: 0.5 }), 0, -farm + 0.024 * s, 0);
  }

  // ---- Legs & pants & shoes ----
  const pantsMat = O.pants.kind === 'jeans' ? tintTex(Tex.denim(), O.pants.color, [3, 3]) : tintTex(Tex.weave(O.pants.color, 'pants'), O.pants.color, [4, 4]);
  if (O.pants.kind === 'jeans') pantsMat.color.set('#ffffff').lerp(col(O.pants.color), 0.62);
  const hipPants = lathe([[0.001, -0.08], [0.158, -0.08], [0.158, 0.02], [0.152, 0.13], [0.142, 0.2], [0.001, 0.2]].map(([r, y]) => [r * s, y * s]), pantsMat, Hips, g, tsz);
  const shoeMat = std(O.shoes.color, 0.84); const soleMat = std(O.shoes.secondary ?? '#b8b2a7', 0.8, O.shoes.kind === 'sneaker' ? {} : {});
  for (const side of ['Left', 'Right']) {
    const L = limbs[side];
    capsule(0.07 * s * g, thigh + 0.01 * s, skinMat, L.up, 0.004 * s); capsule(0.05 * s * g, shin + 0.008 * s, skinMat, L.leg, 0.004 * s);
    capsule(0.078 * s * g, thigh + 0.012 * s, pantsMat, L.up, 0.004 * s); capsule(0.056 * s * g, shin + 0.008 * s, pantsMat, L.leg, 0.004 * s);
    // shoe
    const sh = O.shoes; const length = (sh.kind === 'boot' ? 0.285 : 0.265) * s;
    const body = add(L.foot, new THREE.SphereGeometry(1, 20, 14), shoeMat, 0, -0.035 * s, 0.065 * s); body.scale.set(0.05 * s, 0.043 * s, length / 2);
    add(L.foot, new THREE.BoxGeometry(0.095 * s, 0.022 * s, length * 0.97), soleMat, 0, -0.07 * s, 0.065 * s);
    if (sh.kind === 'boot') { capsule(0.058 * s * g, 0.2 * s, shoeMat, L.foot, 0.07 * s).position.y = 0.08 * s; }
    if (sh.kind === 'sneaker') { const toe = add(L.foot, new THREE.SphereGeometry(1, 14, 10), soleMat, 0, -0.04 * s, 0.17 * s); toe.scale.set(0.044 * s, 0.03 * s, 0.05 * s); for (let i = 0; i < 3; i++) add(L.foot, new THREE.BoxGeometry(0.05 * s, 0.003 * s, 0.006 * s), std('#e8e6df', 0.9), 0, -0.002 * s, (0.04 + i * 0.03) * s).rotation.x = -0.4; }
    if (sh.kind === 'dress') { const heel = add(L.foot, new THREE.BoxGeometry(0.06 * s, 0.025 * s, 0.05 * s), std('#1b1a18'), 0, -0.075 * s, -0.045 * s); heel.rotation.x = 0.05; }
  }
  // belt
  if (O.belt || O.police?.belt) {
    const bm = std(O.police ? '#171717' : (O.belt.color ?? '#3a2a1c'), 0.6); const bg = new THREE.CylinderGeometry(0.158 * s * g, 0.152 * s * g, 0.045 * s, 28, 1, true); bg.scale(1, 1, tsz / g * 1.0);
    const belt = add(Hips, bg, new THREE.MeshStandardMaterial({ color: bm.color, roughness: 0.55, side: THREE.DoubleSide }), 0, 0.152 * s, 0);
    add(Hips, new THREE.BoxGeometry(0.035 * s, 0.032 * s, 0.01 * s), std('#9a9a96', 0.35, { metalness: 0.85 }), 0, 0.152 * s, 0.158 * s * tsz / g * g * 1.0 + 0.004);
    if (O.police) {
      for (const [x, z, w, d, hh] of [[0.12, 0.08, 0.05, 0.035, 0.09], [-0.12, 0.09, 0.055, 0.04, 0.13], [0.06, 0.125, 0.04, 0.035, 0.08], [-0.05, 0.125, 0.04, 0.03, 0.075], [0.0, -0.11, 0.07, 0.03, 0.05]])
        add(Hips, new THREE.BoxGeometry(w * s, hh * s, d * s), std('#141414', 0.5), x * s, (0.15 + (hh - 0.045) * 0.0) * s, z * s * 0.9);
      if (O.police.holster) { const h = add(Hips, new THREE.BoxGeometry(0.052 * s, 0.17 * s, 0.045 * s), std('#101010', 0.45), -0.155 * s, 0.075 * s, 0.015 * s); h.name = 'Holster'; }
    }
  }
  // ---- Police equipment ----
  if (O.police) {
    const pol = O.police;
    if (pol.badge) { const sh = new THREE.Shape(); sh.moveTo(0, 0.02); sh.lineTo(0.016, 0.02); sh.lineTo(0.016, -0.004); sh.lineTo(0, -0.022); sh.lineTo(-0.016, -0.004); sh.lineTo(-0.016, 0.02); sh.closePath(); const bg = new THREE.ExtrudeGeometry(sh, { depth: 0.003, bevelEnabled: false }); bg.scale(s, s, s); const b = add(Spine, bg, std('#b9b8b0', 0.32, { metalness: 0.9 }), 0.075 * s, 0.345 * s - spineY, 0.158 * s * tsz * Math.sqrt(1 - (0.075 / 0.162) ** 2) * 1.075 + 0.001); b.name = 'Badge'; }
    if (pol.patch) for (const side of ['Left', 'Right']) {
      const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#26364A'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#d2a93a'; x.lineWidth = 5; x.strokeRect(4, 4, 56, 56); x.fillStyle = '#d6d2c4'; x.font = 'bold 11px sans-serif'; x.textAlign = 'center'; x.fillText('POLICE', 32, 36);
      const pm = add(limbs[side].arm, new THREE.PlaneGeometry(0.052 * s, 0.052 * s), new THREE.MeshStandardMaterial({ map: toTexture(c, 1, 1, { repeat: false }), roughness: 0.9, side: THREE.DoubleSide }), limbs[side].sg * 0.0458 * s * g, -0.1 * s, 0); pm.rotation.y = limbs[side].sg * Math.PI / 2;
    }
    if (pol.radio) { add(Chest, new THREE.BoxGeometry(0.05 * s, 0.1 * s, 0.032 * s), std('#0d0d0d', 0.5), 0.11 * s, 0.04 * s, 0.1 * s); add(Chest, new THREE.CylinderGeometry(0.004 * s, 0.004 * s, 0.14 * s, 8), std('#0d0d0d'), 0.123 * s, 0.14 * s, 0.1 * s); add(Chest, new THREE.BoxGeometry(0.03 * s, 0.04 * s, 0.02 * s), std('#101010'), 0.07 * s, 0.1 * s, 0.14 * s); }
    for (const sg of [1, -1]) add(Chest, new THREE.BoxGeometry(0.052 * s, 0.01 * s, 0.07 * s), shirtMat, sg * 0.14 * s, 0.1 * s, 0.0).rotation.z = sg * -0.3;
    for (const sg of [1, -1]) add(Spine, new THREE.BoxGeometry(0.06 * s, 0.05 * s, 0.014 * s), shirtMat, sg * 0.075 * s, 0.4 * s - spineY, 0.16 * s * 0.66 * g * 1.06);
  }

  // ---- Head ----
  const ry = 0.108 * s * p.head.elongate, rx = 0.078 * s * (1 + p.head.boxy * 0.06), rz = 0.096 * s;
  const Skull = joint('Skull', Head, 0, ry * 0.8, 0.004 * s);
  const skullGeo = new THREE.SphereGeometry(1, 56, 40); skullGeo.scale(rx, ry, rz);
  const skull = add(Skull, skullGeo, faceMat);
  // squarer jaw: lower box-ish volume that widens with jaw strength
  const jawW = rx * (0.86 + p.head.jaw * 0.12 + p.head.boxy * 0.06);
  const jawMesh = add(Skull, new THREE.SphereGeometry(1, 28, 20, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), faceMat, 0, -ry * 0.28, 0.012 * s); jawMesh.scale.set(jawW, ry * 0.76, rz * 0.9);
  jawMesh.scale.x *= 1.0; jawMesh.userData.jaw = true;
  const sz = (x, y) => rz * Math.sqrt(Math.max(0.02, 1 - (x / rx) ** 2 - (y / ry) ** 2));
  const F = {};
  // ears
  for (const sg of [1, -1]) { const e = add(Skull, new THREE.SphereGeometry(1, 12, 10), faceMat, sg * rx * 0.97, -0.02 * ry, -0.008 * s); e.scale.set(0.012 * s, 0.03 * s * (p.age > 60 ? 1.12 : 1), 0.019 * s); e.rotation.y = sg * 0.35; }
  // eyes
  const ex = 0.031 * s * (1 + p.head.boxy * 0.05), ey = ry * 0.08, er = 0.0125 * s * p.eyes.big, ez = sz(ex, ey) - er * 0.8;
  const irisMat = std(p.eyes.color, 0.35), scleraMat = std('#e6e1d8', 0.32), pupilMat = new THREE.MeshBasicMaterial({ color: 0x050403 });
  const glintMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, transparent: true, opacity: 0.16, clearcoat: 1, depthWrite: false });
  for (const [side, sg] of [['L', 1], ['R', -1]]) {
    const eye = joint('Eye' + side, Skull, sg * ex, ey, ez); F['eye' + side] = eye;
    add(eye, new THREE.SphereGeometry(er, 20, 16), scleraMat);
    const iris = add(eye, new THREE.SphereGeometry(er * 1.006, 20, 10, 0, Math.PI * 2, 0, 0.52), irisMat); iris.geometry.rotateX(Math.PI / 2);
    const pupil = add(eye, new THREE.SphereGeometry(er * 1.012, 14, 8, 0, Math.PI * 2, 0, 0.2), pupilMat); pupil.geometry.rotateX(Math.PI / 2);
    add(eye, new THREE.SphereGeometry(er * 1.03, 16, 12), glintMat);
    const lid = joint('Lid' + side, Skull, sg * ex, ey, ez); F['lid' + side] = lid;
    const lg = new THREE.SphereGeometry(er * 1.14, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2 + 0.35); add(lid, lg, faceMat);
    if (p.eyes.heavy || p.age > 60) { const hl = add(lid, new THREE.SphereGeometry(er * 1.16, 16, 8, 0, Math.PI * 2, 0, 0.9), faceMat); hl.rotation.x = 0.1; }
    // brows
    const by = ey + ry * 0.2 + (p.eyes.deepSet ? 0.0 : 0.002 * s), bz = sz(ex * 1.05, by) + 0.0015 * s;
    const brow = joint('Brow' + side, Skull, sg * ex * 1.08, by, bz); brow.userData = { y0: by, x0: sg * ex * 1.08, s, rz0: 0 }; F['brow' + side] = brow;
    const bm = add(brow, new THREE.BoxGeometry(0.048 * s, 0.0075 * s * p.brows.thick * 1.25, 0.007 * s), std(p.brows.color, 0.9)); bm.rotation.y = -sg * 0.55;
  }
  // nose
  const nz0 = sz(0, ey), ns = p.head.noseSize, tipY = -ry * 0.22, tipZ = sz(0, tipY) + 0.024 * s * ns;
  const bridgeLen = Math.hypot(ey - tipY, tipZ - nz0);
  const bridge = add(Skull, new THREE.CapsuleGeometry(0.0085 * s * ns, bridgeLen, 4, 8), faceMat, 0, (ey + tipY) / 2, (nz0 + tipZ) / 2 - 0.004 * s);
  bridge.rotation.x = Math.atan2(nz0 - tipZ, ey - tipY);
  add(Skull, new THREE.SphereGeometry(0.0125 * s * ns, 14, 10), faceMat, 0, tipY, tipZ);
  for (const sg of [1, -1]) add(Skull, new THREE.SphereGeometry(0.0095 * s * ns, 10, 8), faceMat, sg * 0.0125 * s * ns, tipY - 0.001 * s, tipZ - 0.012 * s);
  // mouth
  const my = -ry * 0.4, mz = sz(0, my);
  const upper = add(Skull, new THREE.CapsuleGeometry(0.0058 * s, 0.038 * s, 4, 8), lipMat, 0, my + 0.0035 * s, mz + 0.0015 * s); upper.rotation.z = Math.PI / 2; upper.userData = { y0: my + 0.0035 * s, s }; F.lipU = upper;
  const jaw = joint('Jaw', Skull, 0, -ry * 0.05, -0.03 * s); F.jaw = jaw;
  const lower = add(jaw, new THREE.CapsuleGeometry(0.0068 * s, 0.034 * s, 4, 8), lipMat, 0, my - 0.0045 * s + ry * 0.05, mz + 0.0 + 0.03 * s); lower.rotation.z = Math.PI / 2; lower.userData = { y0: lower.position.y, s }; F.lipL = lower;
  const gap = add(Skull, new THREE.PlaneGeometry(0.036 * s, 0.01 * s), mouthDark, 0, my - 0.001 * s, mz - 0.0008 * s); F.mouthGap = gap; gap.visible = false; gap.userData = {}; gap.scale.y = 0.2;
  add(Skull, new THREE.BoxGeometry(0.03 * s, 0.006 * s, 0.004 * s), teethMat, 0, my - 0.0005 * s, mz - 0.003 * s);
  for (const [name, sg] of [['cornerL', 1], ['cornerR', -1]]) { const cn = add(Skull, new THREE.SphereGeometry(0.0052 * s, 8, 6), lipMat, sg * 0.0215 * s, my - 0.001 * s, mz - 0.002 * s); cn.userData = { y0: cn.position.y, x0: cn.position.x, s }; F[name] = cn; }
  add(Skull, new THREE.SphereGeometry(1, 12, 8), faceMat, 0, my + ry * 0.2 - 0.002 * s, sz(0, my + ry * 0.2) - 0.004 * s).scale.set(0.02 * s, 0.006 * s, 0.006 * s); // philtrum
  // cheekbones (subtle volume)
  for (const sg of [1, -1]) add(Skull, new THREE.SphereGeometry(1, 14, 10), faceMat, sg * rx * 0.5, -ry * 0.12, sz(rx * 0.5, -ry * 0.12) - 0.012 * s).scale.set(0.03 * s * (1 + p.head.cheek * 0.2), 0.022 * s, 0.016 * s);
  if (p.head.cheek < 0) for (const sg of [1, -1]) { const h = add(Skull, new THREE.SphereGeometry(1, 12, 8), faceMat, sg * rx * 0.55, -ry * 0.34, sz(rx * 0.55, -ry * 0.34) - 0.015 * s); h.scale.set(0.02 * s, 0.02 * s, 0.006 * s); }

  // ---- Facial hair geometry ----
  const hairMatFor = (c) => new THREE.MeshPhysicalMaterial({ map: toTexture(Tex.strand(c), 2, 2), color: col('#ffffff'), roughness: 0.78, metalness: 0, sheen: 0.4, sheenColor: col(c) });
  if (p.facialHair.type === 'mustache') {
    const hm = hairMatFor(p.facialHair.color), my2 = -ry * 0.285, mz2 = sz(0, my2);
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.031 * s, my2 - 0.006 * s, mz2 - 0.004 * s), new THREE.Vector3(-0.018 * s, my2 + 0.0, mz2 + 0.008 * s), new THREE.Vector3(0, my2 + 0.001 * s, mz2 + 0.011 * s), new THREE.Vector3(0.018 * s, my2 + 0.0, mz2 + 0.008 * s), new THREE.Vector3(0.031 * s, my2 - 0.006 * s, mz2 - 0.004 * s)]);
    add(Skull, new THREE.TubeGeometry(curve, 24, 0.0075 * s, 8, false), hm);
    for (let i = 0; i < 40; i++) { const t = i / 39; const pt = curve.getPoint(t); const st = add(Skull, new THREE.CapsuleGeometry(0.0007 * s, 0.01 * s, 2, 4), hm, pt.x, pt.y - 0.004 * s, pt.z + 0.002 * s); st.rotation.set(0.3 + rnd() * 0.3, 0, (t - 0.5) * 1.4 + (rnd() - 0.5) * 0.3); }
  }

  // ---- Hair ----
  const hair = p.hair, hm = hairMatFor(hair.color);
  const pony = [];
  if (!hair.bald) {
    const tilt = hair.style === 'combed' ? 0.62 : hair.style === 'thinning' ? 0.35 : 0.5;
    let thetaStart = 0, thetaLen = hair.style === 'combed' ? 1.5 : hair.style === 'ponytail' ? 1.55 : 1.45;
    if (hair.style === 'thinning') { thetaStart = 1.05; thetaLen = 0.95; }
    const cap = new THREE.SphereGeometry(1.05, 40, 24, 0, Math.PI * 2, thetaStart, thetaLen); cap.rotateX(-tilt);
    const hc = add(Skull, cap, hm, 0, 0.004 * s, -0.004 * s); hc.scale.set(rx * 1.02, ry * 1.04, rz * 1.04);
    const nClumps = hair.style === 'thinning' ? 14 : hair.style === 'combed' ? 22 : 34;
    for (let i = 0; i < nClumps; i++) {
      const th = (hair.style === 'thinning' ? 1.1 + rnd() * 0.9 : 0.3 + rnd() * 1.1), ph = rnd() * Math.PI * 2;
      const nx = Math.sin(th) * Math.cos(ph), ny = Math.cos(th), nz = Math.sin(th) * Math.sin(ph);
      const px = nx * rx * 1.04, py = ny * ry * 1.05, pz = nz * rz * 1.04;
      if (pz > rz * 0.35 && py < ry * 0.55 && hair.style !== 'messy') continue;
      const len = (0.05 + rnd() * 0.04) * s * (hair.long ? 1.2 : 1);
      const cl = add(Skull, new THREE.CapsuleGeometry(0.0085 * s, len, 3, 6), hm, px, py, pz); cl.lookAt(new THREE.Vector3(px * 2, py * 2, pz * 2).add(new THREE.Vector3(rnd() - 0.5, -0.4 - rnd() * 0.4, rnd() - 0.5).multiplyScalar(0.05 * s))); cl.rotateX(Math.PI / 2); cl.scale.set(1, 1, 1.4);
    }
    if (hair.fringe || hair.style === 'messy') {
      for (let i = 0; i < 9; i++) { const ph = Math.PI / 2 + (i - 4) * 0.2, th = 0.78 + rnd() * 0.12; const px = Math.cos(ph) * Math.sin(th) * rx * 1.02, py = Math.cos(th) * ry * 1.02, pz = Math.sin(ph) * Math.sin(th) * rz * 1.05;
        const cl = add(Skull, new THREE.CapsuleGeometry(0.0075 * s, 0.045 * s * (0.8 + rnd() * 0.6), 3, 6), hm, -px, py - 0.015 * s, pz); cl.rotation.set(0.55 + rnd() * 0.5, 0, (rnd() - 0.5) * 0.7); }
    }
    if (hair.style === 'ponytail') {
      const base = joint('HairPony0', Skull, 0, ry * 0.62, -rz * 1.0); pony.push(base); add(base, new THREE.SphereGeometry(0.022 * s, 12, 10), hm);
      add(base, new THREE.TorusGeometry(0.02 * s, 0.004 * s, 6, 12), std('#202020'), 0, 0, -0.004 * s);
      let parent = base; const segs = 4;
      for (let i = 1; i <= segs; i++) { const j = joint('HairPony' + i, parent, 0, i === 1 ? 0 : -0.065 * s, 0); const rr = (0.024 - i * 0.003) * s; if (i === 1) { j.position.set(0, -0.01 * s, -0.025 * s); j.rotation.x = 0.45; }
        const seg = add(j, new THREE.CapsuleGeometry(rr, 0.075 * s, 4, 8), hm, 0, -0.04 * s, 0); seg.scale.z = 1.3; pony.push(j); parent = j; }
      for (const sg of [-1, 1]) for (let i = 0; i < 3; i++) { const l = add(Skull, new THREE.CapsuleGeometry(0.0028 * s, 0.085 * s, 2, 4), hm, sg * (rx * (0.78 + i * 0.05)), ry * (0.1 - i * 0.12), sz(rx * 0.8, ry * 0.1) * (0.55 + i * 0.04)); l.rotation.set(0.1, 0, sg * (0.12 + i * 0.05)); }
      for (let i = 0; i < 6; i++) { const l = add(Skull, new THREE.CapsuleGeometry(0.0022 * s, 0.07 * s, 2, 4), hm, (rnd() - 0.5) * rx * 1.6, ry * (0.25 + rnd() * 0.3), sz(0.01, ry * 0.45) * 0.9); l.rotation.set(0.4 + rnd() * 0.3, 0, (rnd() - 0.5) * 0.6); }
    }
  }

  // ---- Props sockets ----
  const sockets = { RightHand: joint('SocketRightHand', limbs.Right.hand, 0, -0.07 * s, 0.03 * s), LeftHand: joint('SocketLeftHand', limbs.Left.hand, 0, -0.07 * s, 0.03 * s) };

  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.userData.keep = true; } });
  Hips.userData.y0 = hipY;
  return { root, joints: J, face: F, limbs, parts: { torso, bodyTop, pony, skirt: J.CoatSkirt || null, sockets, nameTag: root.getObjectByName('NameTag') }, profile: p, height: H, scale: s };
}
