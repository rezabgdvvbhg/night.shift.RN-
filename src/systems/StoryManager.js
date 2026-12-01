import { parseClock, formatClock, lerp, $, el } from '../game/utils.js';
import { EVENTS, AMBIENT, START_TIME } from '../data/story/events.js';
import { counterPhotoCanvas } from '../data/story/Evidence.js';

/** Scripting helper handed to every event: small, awaitable building blocks. */
export class Script {
  constructor(game) { this.g = game; }
  get fast() { return this.g.fast; }
  wait(s) { return this.g.wait(s); }
  say(id) { return this.g.dialogue.play(id); }
  think(text) { return this.g.dialogue.thought(text); }
  npc(key) { return this.g.characters.get(key); }
  spawn(key, at, yaw = 0, o = {}) { return this.g.characters.spawn(key, { at, yaw, ...o }); }
  despawn(key) { this.g.characters.despawn(key); }
  /** Walk an NPC and wait for arrival (teleports in fast mode). A watchdog guarantees the story can never deadlock on a stuck NPC. */
  async walk(key, dest, o = {}) {
    const n = this.npc(key); if (!n) return;
    if (this.g.fast) { n.teleportTo(dest); if (o.finalYaw != null) n.faceTarget = { yaw: o.finalYaw }; return; }
    let done = false; const p = n.walkTo(dest, o).then(() => { done = true; });
    const guard = this.g.wait(o.timeout ?? 45).then(() => { if (!done) n.teleportTo(dest); });
    await Promise.race([p, guard]);
  }
  walkNoWait(key, dest, o = {}) { const n = this.npc(key); if (!n) return Promise.resolve(); return this.g.fast ? (n.teleportTo(dest), Promise.resolve()) : n.walkTo(dest, o); }
  /** Cinematic block: bars, frozen player control, skippable with Space/Enter. */
  async cine(fn) { this.g.beginCinematic(); try { await fn(); } finally { await this.g.endCinematic(); } }
  cam(pose, dur) { return this.g.cam.moveTo(pose, dur); }
  objective(t) { this.g.hud.setObjective(t); }
  /** Wait until the player stands within r of (x,z); gives up after max seconds so the story never stalls. */
  async waitNear(x, z, r = 3, max = 25) {
    const g = this.g; let t = 0; while (t < max && !g.fast) { if (Math.hypot(g.player.pos.x - x, g.player.pos.z - z) < r) return true; await g.wait(0.25); t += 0.25; } return false;
  }
  /** Wait until an NPC stands within r of (x,z); gives up after max seconds. */
  async waitNpcNear(key, x, z, r = 1.2, max = 25) {
    const g = this.g; let t = 0; while (t < max && !g.fast) { const n = g.characters.get(key); if (n && Math.hypot(n.pos.x - x, n.pos.z - z) < r) return true; await g.wait(0.25); t += 0.25; } return false;
  }
  /** Wait for a flag, but never longer than max seconds. Returns whether the flag was set. */
  async waitFlag(k, max = 40) {
    const g = this.g; if (g.events.flag(k)) return true; if (g.fast) return false;
    return Promise.race([g.events.waitFlag(k), g.wait(max).then(() => false)]);
  }
  flag(k, v = true) { this.g.events.setFlag(k, v); }
  sfx(name, o) { this.g.audio.play(name, o); }
  async fade(on, dur = 1) { $('#fade').classList.toggle('on', on); if (!this.g.fast) await this.g.wait(dur); }
  async ring(label = 'Answer the phone') {
    const g = this.g; g.hud.setObjective(label);
    for (let i = 0; i < 3 && !g.events.flag('phone_answered'); i++) {
      g.events.setFlag('phone_ringing', true); g.audio.startRing({ x: 5.35, y: 1.1, z: 2.62 });
      if (await this.waitFlag('phone_answered', 22)) break; g.audio.stopRing(); g.events.setFlag('phone_ringing', false); if (!g.fast) await g.wait(5);
    }
    if (!g.events.flag('phone_answered')) { g.audio.stopRing(); g.events.setFlag('phone_ringing', false); g.audio.play('phone_pickup'); g.events.setFlag('phone_answered'); g.hud.toast('You pick up the phone.'); }
    g.hud.setObjective(null);
  }
  hangup() { this.g.audio.play('phone_hangup'); this.g.events.setFlag('phone_answered', false); }
  async titleCard(main, sub, { photo = null, hold = 3.5 } = {}) {
    const tc = $('#title-card'); tc.innerHTML = ''; if (main) tc.appendChild(el('div', 'tc-main', main)); if (sub) tc.appendChild(el('div', 'tc-sub', sub));
    if (photo) { const c = photo; c.className = 'tc-photo'; c.style.cssText = 'width:min(420px,60vw);margin-top:26px;box-shadow:0 8px 40px #000'; tc.appendChild(c); }
    tc.classList.add('on'); await this.g.wait(0.1); tc.classList.add('show'); await this.g.wait(hold); tc.classList.remove('show'); await this.g.wait(1.2); tc.classList.remove('on');
  }
  photoCard(opts) { return counterPhotoCanvas(opts); }
}

/** Story clock + sequential event runner. Events are blocking and ordered; between them the clock ramps to the next event time
 *  over `gap` real seconds (the story is 4h40m long, the play session about 30 minutes), while ambient beats fire as the clock passes them. */
export class StoryManager {
  constructor(game) {
    this.game = game; this.s = new Script(game); this.minutes = parseClock(START_TIME); this.done = new Set(); this.ambientDone = new Set(); this.ramp = null;
    this.running = false; this.currentId = null; this.skipWait = false; this.runToken = 0; this.finished = false; this.log = [];
  }
  clockString() { return formatClock(this.minutes); }
  reset() { this.runToken++; this.minutes = parseClock(START_TIME); this.done = new Set(); this.ambientDone = new Set(); this.ramp = null; this.ambQ = []; this.running = false; this.currentId = null; this.finished = false; this.log = []; this.skipWait = false; }
  restore(save) { this.minutes = save.minutes; this.done = new Set(save.done); this.ambientDone = new Set(save.ambient || []); }
  next() { return EVENTS.find((e) => !this.done.has(e.id)); }
  /** The ramp is driven by tick() while the player is free; it resolves the wait for the next event. */
  waitRamp(to, dur) {
    const from = this.minutes;
    if (this.skipWait || this.game.fast || dur <= 0) { this.minutes = to; return Promise.resolve(); }
    return new Promise((res) => { this.ramp = { from, to, t: 0, dur, res }; });
  }
  /** Night progress 0..1 (10 PM to 2:51 AM) for sky / lighting / audio atmosphere. Derived from the one authoritative clock. */
  get nightProgress() { const a = parseClock(START_TIME), b = parseClock('02:51'); return Math.max(0, Math.min(1, (this.minutes - a) / (b - a))); }
  /** The ONLY way activities move the clock: adds in-game minutes during the free-roaming wait before the next story event.
   *  Never negative, never past (next event time - 0.5 min), ignored when no wait is running, so events can neither be skipped, reordered nor duplicated. */
  advance(min, reason = '') {
    const r = this.ramp; if (!this.running || !r || !(min > 0) || !Number.isFinite(min)) return 0;
    const cur = this.minutes, add = Math.max(0, Math.min(min, r.to - 0.5 - cur)); if (add <= 0) return 0;
    this.minutes = cur + add; r.t = r.dur * Math.min(1, (this.minutes - r.from) / Math.max(1e-6, r.to - r.from));
    this.log.push({ id: 'advance:' + reason, at: this.clockString(), add }); this.game.events.emit('clock:advance', add, reason); return add;
  }
  _runAmbient() { const q = this.ambQ; if (!q?.length || this._ambCool > 0) return; const a = q.shift(); this._ambCool = 2.5; Promise.resolve(a.run(this.s, this.game)).catch((e) => console.error('[ambient]', a.id, e)); }
  tick(dt) {
    const r = this.ramp; this._ambCool = Math.max(0, (this._ambCool || 0) - dt); this.ambQ ||= [];
    if (r && this.game.state === 'playing' && !this.game.dialogue.busy) {
      r.t += this.skipWait ? 1e6 : dt; const k = Math.min(1, r.t / r.dur); this.minutes = lerp(r.from, r.to, k);
      for (const a of AMBIENT) if (!this.ambientDone.has(a.id) && this.minutes >= parseClock(a.at) && this.minutes < r.to) { this.ambientDone.add(a.id); this.ambQ.push(a); }
      if (k >= 1) { this.ramp = null; r.res(); }
    }
    if (this.game.state === 'playing' && !this.game.dialogue.busy) this._runAmbient();
    this.game.hud.setClock(this.running ? this.clockString() : '');
  }
  async start(fromSave = false) {
    const token = ++this.runToken; this.running = true; const g = this.game;
    try {
      for (const ev of EVENTS) {
        if (token !== this.runToken) return; if (this.done.has(ev.id)) continue;
        this.currentId = ev.id; g.events.emit('story:wait', ev.id);
        if (ev.pre) await ev.pre(this.s, g);
        await this.waitRamp(parseClock(ev.time), ev.gap ?? 0);
        if (token !== this.runToken) return;
        this.minutes = parseClock(ev.time); g.events.emit('story:event', ev.id); this.log.push({ id: ev.id, at: this.clockString() });
        await ev.run(this.s, g); if (token !== this.runToken) return;
        this.done.add(ev.id); g.events.emit('story:done', ev.id); if (ev.checkpoint !== false && !g.fast) g.saves.save(ev.id);
      }
      this.finished = true; this.running = false; g.events.emit('story:end');
    } catch (e) { console.error('[story] event failed', this.currentId, e); g.events.emit('story:error', this.currentId, e); throw e; }
  }
}
