// Small shared helpers
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));
export const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const TAU = Math.PI * 2;

export function wrapAngle(a) { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; }
export function dampAngle(a, b, lambda, dt) { return a + wrapAngle(b - a) * (1 - Math.exp(-lambda * dt)); }

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Emitter {
  constructor() { this._h = new Map(); }
  on(ev, fn) { if (!this._h.has(ev)) this._h.set(ev, new Set()); this._h.get(ev).add(fn); return () => this.off(ev, fn); }
  off(ev, fn) { this._h.get(ev)?.delete(fn); }
  emit(ev, ...a) { this._h.get(ev)?.forEach((fn) => fn(...a)); }
}

/** Story clock helpers. Minutes are counted from 00:00 of Oct 14; hours < 12 are treated as "after midnight" (+24h). */
export function parseClock(str) {
  const [h, m] = str.split(':').map(Number);
  return (h < 12 ? h + 24 : h) * 60 + m;
}
export function formatClock(minutes) {
  const m = Math.floor(minutes) % 1440;
  let h = Math.floor(m / 60); const mm = m % 60;
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12; if (h === 0) h = 12;
  return `${h}:${String(mm).padStart(2, '0')} ${ap}`;
}

/** Game-time timers: promises that only advance while the game is running (not paused). */
export class Timers {
  constructor() { this.list = []; }
  wait(seconds) { return new Promise((res) => this.list.push({ t: seconds, res })); }
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const it = this.list[i]; it.t -= dt;
      if (it.t <= 0) { this.list.splice(i, 1); it.res(); }
    }
  }
  clear() { this.list.forEach((i) => i.res()); this.list = []; }
}

export const $ = (sel, root = document) => root.querySelector(sel);
export function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
