import { Emitter } from '../game/utils.js';

/** Event bus + story flags. Everything (story, interactions, UI) talks through here. */
export class EventManager extends Emitter {
  constructor(game) { super(); this.game = game; this.flags = {}; this.waiters = []; this.history = []; }
  setFlag(k, v = true) { if (this.flags[k] === v) return; this.flags[k] = v; this.history.push({ k, v, t: this.game.story?.minutes }); this.emit('flag', k, v); this.emit('flag:' + k, v); this._poke(); }
  flag(k) { return !!this.flags[k]; }
  reset() { this.flags = {}; this.history = []; this.waiters.forEach((w) => w.res(false)); this.waiters = []; }
  load(f) { this.flags = { ...f }; }
  /** Resolve when a flag becomes true (immediately if it already is). */
  waitFlag(k) { if (this.flags[k]) return Promise.resolve(true); return new Promise((res) => this.waiters.push({ k, res })); }
  _poke() { this.waiters = this.waiters.filter((w) => { if (this.flags[w.k]) { w.res(true); return false; } return true; }); }
  /** Resolve on the next emission of an event name. */
  once(ev) { return new Promise((res) => { const off = this.on(ev, (...a) => { off(); res(a); }); }); }
}
