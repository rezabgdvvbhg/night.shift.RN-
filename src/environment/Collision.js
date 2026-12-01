// 2D (XZ plane) AABB collision with a uniform-grid broadphase. Boxes can be toggled (doors).
export class CollisionWorld {
  constructor() {
    this.boxes = []; this.cell = 2; this.grid = new Map();
    this.bounds = { minX: -22, maxX: 22, minZ: -9, maxZ: 21 };
  }
  add(minX, minZ, maxX, maxZ, id = '') {
    const b = { minX, minZ, maxX, maxZ, id, enabled: true };
    this.boxes.push(b);
    this._register(b);
    return b;
  }
  _register(b) {
    const c = this.cell; b.cells = [];
    for (let i = Math.floor(b.minX / c); i <= Math.floor(b.maxX / c); i++)
      for (let j = Math.floor(b.minZ / c); j <= Math.floor(b.maxZ / c); j++) {
        const k = i + ',' + j; if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(b); b.cells.push(k);
      }
  }
  _unregister(b) { for (const k of b.cells || []) { const l = this.grid.get(k); if (l) { const i = l.indexOf(b); if (i >= 0) l.splice(i, 1); } } b.cells = []; }
  /** Oriented (rotated) rectangle, half sizes hw (local X) and hd (local Z), rotated by yaw like an object3D.rotation.y. Used for parked vehicles. */
  addOriented(cx, cz, hw, hd, yaw = 0, id = '') {
    const b = { minX: 0, minZ: 0, maxX: 0, maxZ: 0, id, enabled: true, obb: { cx, cz, hw, hd, c: 1, s: 0 } };
    this.boxes.push(b); this.moveOriented(b, cx, cz, yaw); return b;
  }
  moveOriented(b, cx, cz, yaw) {
    const o = b.obb; o.cx = cx; o.cz = cz; o.c = Math.cos(yaw); o.s = Math.sin(yaw);
    const ex = Math.abs(o.c) * o.hw + Math.abs(o.s) * o.hd, ez = Math.abs(o.s) * o.hw + Math.abs(o.c) * o.hd;
    this._unregister(b); b.minX = cx - ex; b.maxX = cx + ex; b.minZ = cz - ez; b.maxZ = cz + ez; this._register(b);
  }
  /** Closest point of box b to (x,z) plus whether (x,z) is inside; works for plain and oriented boxes. Returns {px,pz,inside}. */
  _closest(b, x, z) {
    const o = b.obb; if (!o) return { px: Math.min(Math.max(x, b.minX), b.maxX), pz: Math.min(Math.max(z, b.minZ), b.maxZ) };
    // yaw rotation maps local (lx,lz) to world: wx = c*lx + s*lz ; wz = -s*lx + c*lz
    const dx = x - o.cx, dz = z - o.cz, lx = o.c * dx - o.s * dz, lz = o.s * dx + o.c * dz;
    const qx = Math.min(Math.max(lx, -o.hw), o.hw), qz = Math.min(Math.max(lz, -o.hd), o.hd);
    return { px: o.cx + o.c * qx + o.s * qz, pz: o.cz - o.s * qx + o.c * qz, lx, lz };
  }
  addCenter(cx, cz, w, d, id = '') { return this.add(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, id); }
  near(x, z, r) {
    const c = this.cell, out = new Set();
    for (let i = Math.floor((x - r) / c); i <= Math.floor((x + r) / c); i++)
      for (let j = Math.floor((z - r) / c); j <= Math.floor((z + r) / c); j++) {
        const l = this.grid.get(i + ',' + j); if (l) for (const b of l) out.add(b);
      }
    return out;
  }
  /** Push a circle (pos.x/pos.z) out of every enabled box. Returns true if moved. */
  resolve(pos, r) {
    let moved = false;
    for (let it = 0; it < 3; it++) {
      for (const b of this.near(pos.x, pos.z, r + 0.1)) {
        if (!b.enabled) continue;
        const q = this._closest(b, pos.x, pos.z), cx = q.px, cz = q.pz;
        const dx = pos.x - cx, dz = pos.z - cz, d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        moved = true;
        if (d2 > 1e-9) { const d = Math.sqrt(d2), p = r - d; pos.x += dx / d * p; pos.z += dz / d * p; }
        else if (b.obb) {   // centre inside an oriented box: leave through the nearest local face
          const o = b.obb, ox = o.hw - Math.abs(q.lx), oz = o.hd - Math.abs(q.lz); let nx, nz;
          if (ox < oz) { nx = Math.sign(q.lx || 1) * (o.hw + r); nz = q.lz; } else { nx = q.lx; nz = Math.sign(q.lz || 1) * (o.hd + r); }
          pos.x = o.cx + o.c * nx + o.s * nz; pos.z = o.cz - o.s * nx + o.c * nz;
        } else {
          const l = pos.x - b.minX, rr = b.maxX - pos.x, t = pos.z - b.minZ, bt = b.maxZ - pos.z, m = Math.min(l, rr, t, bt);
          if (m === l) pos.x = b.minX - r; else if (m === rr) pos.x = b.maxX + r; else if (m === t) pos.z = b.minZ - r; else pos.z = b.maxZ + r;
        }
      }
    }
    const B = this.bounds;
    if (pos.x < B.minX + r) pos.x = B.minX + r; if (pos.x > B.maxX - r) pos.x = B.maxX - r;
    if (pos.z < B.minZ + r) pos.z = B.minZ + r; if (pos.z > B.maxZ - r) pos.z = B.maxZ - r;
    return moved;
  }
  blocked(x, z, r = 0.2) {
    for (const b of this.near(x, z, r)) {
      if (!b.enabled) continue;
      const q = this._closest(b, x, z);
      if ((x - q.px) ** 2 + (z - q.pz) ** 2 < r * r) return true;
    }
    return false;
  }
  byId(id) { return this.boxes.filter((b) => b.id === id); }
}
