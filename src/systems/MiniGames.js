import { hint as mobHint } from './Platform.js';
import { el } from '../game/utils.js';

/**
 * Night-shift work activities ("stations"). Framework: register({id, title, instructions, minutes, station?, build(ctx)}) then start(id).
 *  - Each activity moves the camera to a close-up of the real 3D object (microwave, coffee machine, register, spill) and drives that object's
 *    parts (door, turntable, display, cup, liquid, spill size); the UI is only a slim work dock at the bottom of the screen, never a modal.
 *  - Completing an activity advances the ONE authoritative story clock by def.minutes through StoryManager.advance(), exactly once per run,
 *    clamped so story events can never be skipped. Closing early advances nothing.
 *  - Opening is refused during dialogue, ringing phone, cutscenes and customers at the counter. Esc / E always closes and restores the 3D props.
 */
const CSS = `
#mg-root{position:fixed;inset:0;z-index:60;display:none;pointer-events:none;font-family:inherit;color:#d9d6cc}
#mg-root.on{display:block}
.mg-dock{pointer-events:auto;position:absolute;left:50%;bottom:22px;transform:translateX(-50%);width:min(760px,94vw);max-height:46vh;overflow:auto;background:rgba(9,12,15,.92);border:1px solid rgba(255,255,255,.14);border-top:2px solid var(--accent,#b79a5a);border-radius:4px;padding:12px 18px 10px;box-shadow:0 10px 50px #000a}
.mg-dock.full{top:50%;bottom:auto;transform:translate(-50%,-50%);max-height:80vh;width:min(640px,94vw)}
.mg-head{display:flex;justify-content:space-between;align-items:baseline;gap:12px}
.mg-title{font-family:'ChineseRocks','DigiCraft',sans-serif;letter-spacing:.2em;font-size:16px}
.mg-time{font-size:11px;letter-spacing:.12em;color:#b79a5a;white-space:nowrap}
.mg-steps{display:flex;gap:6px;margin:8px 0 6px;flex-wrap:wrap}
.mg-step{font-size:11px;letter-spacing:.06em;padding:2px 8px;border:1px solid rgba(255,255,255,.18);border-radius:10px;color:#777}
.mg-step.on{color:#e9e2cf;border-color:var(--accent,#b79a5a);background:#2a2619}.mg-step.ok{color:#8fc48f;border-color:#4d6e4d}
.mg-help{font-size:12.5px;color:#a3a39a;line-height:1.5;margin:4px 0 8px}
.mg-body{min-height:70px}
.mg-msg{margin-top:8px;min-height:18px;font-size:13px;letter-spacing:.04em}
.mg-msg.ok{color:#8fc48f}.mg-msg.bad{color:#d98b7a}
.mg-foot{display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-size:11px;color:#777}
.mg-btn{background:#1a2026;border:1px solid rgba(255,255,255,.18);color:#d9d6cc;padding:7px 14px;margin:3px 4px 3px 0;border-radius:3px;cursor:pointer;font:inherit;font-size:13px;letter-spacing:.05em}
.mg-btn:hover{background:#252d35}.mg-btn.sel{border-color:var(--accent,#b79a5a);background:#2a2619}.mg-btn:disabled{opacity:.35;cursor:default}
.mg-btn.go{border-color:#4d8a5a;background:#18281d}.mg-btn.stop{border-color:#8a4d4d;background:#2a1a1a}
.mg-row{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin:6px 0}
.mg-bar{height:16px;background:#1a2026;border:1px solid rgba(255,255,255,.2);position:relative;margin:8px 0}
.mg-bar i{position:absolute;left:0;top:0;bottom:0;background:#7d8b99;width:0}
.mg-bar b{position:absolute;top:-2px;bottom:-2px;background:rgba(120,200,120,.35);border:1px solid #8fc48f}
.mg-tile{display:inline-block;padding:7px 12px;margin:3px;border:1px solid rgba(255,255,255,.2);background:#1a2026;cursor:pointer;border-radius:3px;font-size:13px;user-select:none}
.mg-tile:hover{background:#232b33}.mg-tile.sel{border-color:var(--accent,#b79a5a);background:#2a2619}.mg-tile.done{opacity:.4;cursor:default}.mg-tile.warn{border-color:#d98b7a}
.mg-shelves{display:flex;gap:8px;margin-top:8px}.mg-shelf{flex:1;border:1px solid rgba(255,255,255,.22);background:#10151a;padding:8px;min-height:84px;font-size:12px}
.mg-shelf h4{margin:0 0 4px;font-size:11px;letter-spacing:.15em;color:#b79a5a;font-weight:normal;cursor:pointer}
.mg-keys{display:grid;grid-template-columns:repeat(3,52px);gap:5px;margin:6px 0}
.mg-disp{font-family:monospace;font-size:20px;background:#05080a;border:1px solid #2a3138;padding:6px 10px;min-height:32px;letter-spacing:.12em}
.mg-slip{background:#e9e3cf;color:#222;padding:8px 12px;font-family:monospace;font-size:12.5px;line-height:1.5;border-radius:2px;transform:rotate(-.4deg);box-shadow:0 2px 8px #0008;display:inline-block;min-width:200px}
.mg-cols{display:flex;gap:14px;flex-wrap:wrap;align-items:flex-start}
.mg-cv{display:block;width:100%;max-width:520px;height:auto;background:#3a3b36;border:1px solid #333;cursor:crosshair;touch-action:none}
.mg-count{display:inline-flex;align-items:center;gap:6px}.mg-count b{min-width:26px;text-align:center;font-family:monospace}
`;

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (arr) => arr[rnd(0, arr.length - 1)];
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const money = (v) => '$' + v.toFixed(2);

export class MiniGames {
  constructor(game) {
    this.game = game; this.defs = new Map(); this.active = null; this.done = new Set(); this.runs = {};
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    this.root = el('div'); this.root.id = 'mg-root'; document.body.appendChild(this.root);
    window.addEventListener('keydown', (e) => { if (this.active && (e.code === 'Escape' || (e.code === 'KeyE' && !e.target?.matches?.('input')))) { e.preventDefault(); e.stopPropagation(); this.close(); } }, true);
    defaults.forEach((d) => this.register(d));
  }
  register(def) { this.defs.set(def.id, def); }
  /** Refuse while a story beat could be running. */
  blocked() {
    const g = this.game, f = g.events.flags;
    return this.active || g.state !== 'playing' || g.dialogue.busy || f.phone_ringing || f.customer_waiting || f.walter_returning || f.arrested || g.cinematicActive;
  }
  start(id) {
    const g = this.game, d = this.defs.get(id); if (!d || g.fast) return Promise.resolve(false);
    if (this.blocked()) { g.hud.toast('Not now.'); return Promise.resolve(false); }
    if (document.pointerLockElement) document.exitPointerLock?.();
    this.root.innerHTML = ''; const dock = el('div', 'mg-dock' + (d.station ? '' : ' full'));
    const head = el('div', 'mg-head', `<span class="mg-title">${d.title}</span><span class="mg-time">+${d.minutes} MIN</span>`);
    const steps = el('div', 'mg-steps'), help = el('div', 'mg-help', d.instructions), body = el('div', 'mg-body'), msg = el('div', 'mg-msg');
    const foot = el('div', 'mg-foot', '<span>Optional work — closing early costs no time.</span><span>' + mobHint('E / Esc: step away') + '</span>');
    dock.append(head, steps, help, body, msg, foot); this.root.appendChild(dock); this.root.classList.add('on');
    g.setState('inspect'); g.audio.play('click');
    if (d.station) g.cam.moveTo(typeof d.station === 'function' ? d.station(g) : d.station, 0.9);
    return new Promise((resolve) => {
      const run = { id: d.id, resolve, timers: [], off: [], won: false, cleanup: null };
      const ctx = {
        body, msg, game: g, world: g.world, off: run.off, timers: run.timers,
        say: (t, cls = '') => { msg.textContent = t; msg.className = 'mg-msg ' + cls; },
        steps: (labels) => { steps.innerHTML = ''; ctx._steps = labels.map((l) => steps.appendChild(el('span', 'mg-step', l))); },
        step: (i) => ctx._steps?.forEach((s, k) => { s.classList.toggle('ok', k < i); s.classList.toggle('on', k === i); }),
        help: (t) => { help.innerHTML = t; },
        win: (t) => {
          if (run.won) return; run.won = true; this.done.add(d.id); g.events.setFlag('mg_' + d.id, true);
          const add = g.story.advance(d.minutes, d.id);   // authoritative clock; 0 when no wait is running (e.g. during an event)
          ctx.say((t || 'Done.') + (add > 0 ? `  ·  ${Math.round(add)} min pass (${g.story.clockString()})` : ''), 'ok'); ctx.step(ctx._steps?.length ?? 0);
          g.audio.play('beep'); g.events.emit('minigame:done', d.id, add);
        },
        fail: (t) => { ctx.say(t || 'Try again.', 'bad'); g.audio.play('thud', { volume: 0.4 }); },
        close: () => this.close(), on: (t, ev, fn, o) => { t.addEventListener(ev, fn, o); run.off.push(() => t.removeEventListener(ev, fn, o)); },
        every: (fn, ms) => { const t = setInterval(fn, ms); run.timers.push(t); return t; }, after: (fn, ms) => { const t = setTimeout(fn, ms); run.timers.push(t); return t; },
        btn: (label, fn, cls = '') => { const b = el('button', 'mg-btn ' + cls, label); b.onclick = fn; return b; },
        onClose: (fn) => { run.cleanup = fn; }
      };
      run.ctx = ctx; this.active = run;
      try { d.build(ctx); } catch (e) { console.error('[minigame]', d.id, e); this.close(); }
    });
  }
  close() {
    const a = this.active; if (!a) return; this.active = null; a.off.forEach((f) => f()); a.timers.forEach((t) => { clearInterval(t); clearTimeout(t); });
    try { a.cleanup?.(); } catch (e) { console.error('[minigame cleanup]', e); }
    this.root.classList.remove('on'); this.root.innerHTML = '';
    const g = this.game; g.cam.release(0.8); g.setState('playing'); g.lock?.(); a.resolve(a.won);
  }
}

const COFFEE_POSE = { pos: [-5.92, 1.42, 3.5], look: [-6.04, 0.86, 4.62] };
const MW_POSE = { pos: [-4.86, 1.42, 3.55], look: [-4.86, 0.84, 4.62] };

const defaults = [
  // ───────── 1. Coffee machine: cup → place → choose → start → stop in the band → collect ─────────
  {
    id: 'coffee', title: 'COFFEE MACHINE', minutes: 3, station: COFFEE_POSE,
    instructions: 'Read the order slip. Pick the cup, set it on the platform, choose the coffee, press START, then press STOP while the level is inside the green band.',
    build(c) {
      const cm = c.world.props.coffee; const roast = pick(['Regular', 'Dark', 'Decaf']), size = pick(['S', 'M']), SZ = { S: 'Small', M: 'Medium' };
      let cup = false, sel = null, stage = 'cup', level = 0, brewing = false, pickedSize = null; const lo = rnd(60, 70), hi = lo + 20;
      c.steps(['Cup', 'Place', 'Choose', 'Start', 'Collect']); c.step(0);
      cm.setCup(false); cm.setLevel(0); cm.pick(-1); cm.setDisplay('READY', 'Choose coffee', false); cm.setPour(false);
      const slip = el('div', 'mg-slip', `ORDER SLIP<br>${SZ[size]} · <b>${roast}</b><br>no sugar`); const bar = el('div', 'mg-bar'); const band = el('b'); band.style.left = lo + '%'; band.style.width = hi - lo + '%'; const fill = el('i'); bar.append(band, fill);
      const row = el('div', 'mg-row'); const act = el('div', 'mg-row');
      const sizes = ['S', 'M'].map((s) => { const b = c.btn(`${SZ[s]} cup`, () => { if (stage !== 'cup') return; pickedSize = s; sizes.forEach((x) => x.classList.toggle('sel', x === b)); c.game.audio.play('cup_set'); cm.setSize(s); c.say(`${SZ[s]} cup in hand.`); place.disabled = false; }); return b; });
      const place = c.btn('Place cup under nozzle', () => {
        if (pickedSize !== size) { c.fail(pickedSize ? 'That is not the cup size on the slip.' : 'Pick a cup first.'); return; }
        cup = true; stage = 'choose'; cm.setCup(true); c.game.audio.play('cup_set'); c.say('Cup is on the platform.'); c.step(2); place.disabled = true; roastBtns.forEach((b) => (b.disabled = false)); sizes.forEach((b) => (b.disabled = true));
      }); place.disabled = true;
      const roastBtns = ['Regular', 'Dark', 'Decaf'].map((r, i) => { const b = c.btn(r, () => { if (stage !== 'choose' && stage !== 'ready') return; sel = r; stage = 'ready'; cm.pick(i); cm.setDisplay(r.toUpperCase(), 'Press START', true); c.game.audio.play('click'); roastBtns.forEach((x) => x.classList.toggle('sel', x === b)); startB.disabled = false; c.step(3); }); b.disabled = true; return b; });
      const startB = c.btn('START', () => {
        if (stage !== 'ready') return; if (sel !== roast) { c.fail(`The slip says ${roast}, not ${sel}. Choose again.`); return; }
        stage = 'grind'; startB.disabled = true; roastBtns.forEach((b) => (b.disabled = true)); cm.setDisplay('GRINDING', '', true); c.game.audio.play('grind'); c.say('Grinding…');
        c.after(() => { stage = 'brew'; brewing = true; cm.setPour(true); cm.setDisplay('BREWING', 'Press STOP', true); c.game.audio.play('pour'); stopB.disabled = false; c.say('Brewing — watch the level.'); }, 1700);
      }, 'go'); startB.disabled = true;
      const stopB = c.btn('STOP', () => { if (stage !== 'brew') return; finish(); }, 'stop'); stopB.disabled = true;
      const collect = c.btn('Collect cup', () => { if (stage !== 'done') return; cm.setCup(false); cm.setLevel(0); cm.setDisplay('READY', 'Enjoy', false); c.game.audio.play('cup_set'); collect.disabled = true; c.win('Coffee served.'); });
      collect.disabled = true;
      const again = c.btn('Empty cup & retry', () => { cm.setLevel(0); level = 0; fill.style.width = '0'; stage = 'choose'; sel = null; cm.pick(-1); cm.setDisplay('READY', 'Choose coffee', false); roastBtns.forEach((b) => { b.disabled = false; b.classList.remove('sel'); }); startB.disabled = true; again.style.display = 'none'; c.step(2); c.say(''); }); again.style.display = 'none';
      function finish() {
        brewing = false; cm.setPour(false); stopB.disabled = true; c.game.audio.play('click');
        if (level < lo) { stage = 'fail'; cm.setDisplay('LOW', 'Underfilled', false); c.fail('Underfilled — dump it and brew again.'); again.style.display = ''; }
        else if (level > hi) { stage = 'fail'; cm.setDisplay('OVERFLOW', '', false); c.fail('It overflowed the cup — dump it and brew again.'); again.style.display = ''; }
        else { stage = 'done'; cm.setDisplay('DONE', 'Take your cup', true); c.game.audio.play('beep'); c.say('Perfect fill.', 'ok'); collect.disabled = false; c.step(4); }
      }
      c.every(() => { if (!brewing) return; level = Math.min(100, level + 1.15); fill.style.width = level + '%'; cm.setLevel(level / 100 * 0.95); if (level >= 100) finish(); }, 40);
      c.onClose(() => { cm.setPour(false); cm.setCup(false); cm.setLevel(0); cm.pick(-1); cm.setDisplay('READY', 'Choose coffee', false); });
      row.append(...sizes, place); act.append(...roastBtns, startB, stopB, collect, again);
      c.body.append(el('div', 'mg-cols', ''), bar); c.body.firstChild.append(slip, el('div', '')); c.body.firstChild.lastChild.append(row, act);
    }
  },
  // ───────── 2. Microwave: choose item → open → place → close → set time → start → take out ─────────
  {
    id: 'microwave', title: 'MICROWAVE', minutes: 5, station: MW_POSE,
    instructions: 'Customer wants a hot snack. Pick the right item (never foil!), open the door, put it in, close it, key in the time printed on the pack and press START.',
    build(c) {
      const mw = c.world.props.microwave; const menu = [['Breakfast burrito', 45, 0xb9843c, false], ['Mac & cheese cup', 90, 0xe0b24a, false], ['Foil-wrapped pie', 0, 0x9aa0a6, true], ['Soup bowl', 120, 0xb0502c, false]];
      const order = pick(menu.filter((m) => !m[3])); let chosen = null, stage = 'pick', digits = '', door = false, hasItem = false;
      c.steps(['Item', 'Load', 'Time', 'Heat', 'Serve']); c.step(0);
      mw.setDoor(false); mw.showItem(false); mw.setLight(false); mw.setRunning(false); mw.setDisplay('0:00', false);
      const slip = el('div', 'mg-slip', `ORDER<br><b>${order[0]}</b><br>pack: heat ${Math.floor(order[1] / 60)}:${String(order[1] % 60).padStart(2, '0')}`);
      const items = el('div', 'mg-row'), ctl = el('div', 'mg-row'), keys = el('div', 'mg-keys');
      const tiles = menu.map((m) => { const t = el('span', 'mg-tile', m[0]); t.onclick = () => { if (stage !== 'pick') return; if (m[3]) { t.classList.add('warn'); c.fail('Metal foil in a microwave — sparks. Not that one.'); c.game.audio.play('mw_key'); return; } chosen = m; tiles.forEach((x) => x.classList.toggle('sel', x === t)); c.game.audio.play('click'); c.say(`${m[0]} chosen.`); open.disabled = false; }; items.appendChild(t); return t; });
      const fmt = () => { const d = digits.padStart(4, '0'); return d.slice(0, 2) + ':' + d.slice(2); };
      const show = () => mw.setDisplay(digits ? fmt().replace(/^0/, '') : '0:00', true);
      const open = c.btn('Open door', () => { if (!door) { if (!chosen) return; door = true; mw.setDoor(true); mw.setLight(true); c.game.audio.play('mw_door_open'); open.textContent = 'Close door'; if (stage === 'pick') { stage = 'load'; place.disabled = false; c.step(1); } }
        else { if (stage === 'load' && !hasItem) { c.say('Put the item in first.'); return; } door = false; mw.setDoor(false); mw.setLight(false); c.game.audio.play('mw_door_close'); open.textContent = 'Open door'; if (stage === 'load' || stage === 'unload') { if (stage === 'load') { stage = 'time'; c.step(2); setKeys(true); c.say('Key in the heating time.'); } else { stage = 'end'; c.win('Served hot.'); } } } });
      open.disabled = true;
      const place = c.btn('Place item on plate', () => { if (stage !== 'load' || !door || hasItem) return; hasItem = true; mw.showItem(true, chosen[2]); c.game.audio.play('cup_set'); place.disabled = true; c.say('Item on the turntable.'); }); place.disabled = true;
      const setKeys = (on) => keys.querySelectorAll('button').forEach((b) => (b.disabled = !on));
      for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫']) keys.appendChild(c.btn(k, () => { if (stage !== 'time') return; c.game.audio.play('mw_key'); if (k === 'C') digits = ''; else if (k === '⌫') digits = digits.slice(0, -1); else if (digits.length < 4) digits += k; show(); }));
      setKeys(false);
      const secs = () => { const d = digits.padStart(4, '0'); return parseInt(d.slice(0, 2), 10) * 60 + parseInt(d.slice(2), 10); };
      const start = c.btn('START', () => {
        if (stage !== 'time') return; const want = order[1], got = secs(); if (!got) { c.say('Enter a time first.'); return; }
        stage = 'heat'; c.step(3); setKeys(false); start.disabled = true; open.disabled = true; mw.setLight(true); mw.setRunning(true); c.game.audio.play('mw_hum'); const hum = c.every(() => c.game.audio.play('mw_hum', { volume: 0.7 }), 1050);
        let left = got; const real = Math.min(6, Math.max(2.5, got / 12)); const t0 = performance.now();
        const tick = c.every(() => { const k = Math.min(1, (performance.now() - t0) / 1000 / real); const rem = Math.ceil(got * (1 - k)); mw.setDisplay(`${Math.floor(rem / 60)}:${String(rem % 60).padStart(2, '0')}`, true);
          if (k >= 1) { clearInterval(tick); clearInterval(hum); mw.setRunning(false); mw.setLight(false); mw.setDisplay('END', true); c.game.audio.play('beep');
            if (got < want * 0.8) { c.fail('Still cold in the middle. Let it run a bit longer next time — serving it anyway.'); } else if (got > want * 1.3) { c.fail('Overheated — the edges are burnt. Customer will cope.'); } else c.say('Perfect — piping hot.', 'ok');
            stage = 'unload'; open.disabled = true; door = false; step5(); } }, 80);
      }, 'go');
      function step5() { c.step(4); takeBtn.disabled = false; }
      const takeBtn = c.btn('Open door & take item', () => { if (stage !== 'unload') return; mw.setDoor(true); mw.setLight(true); c.game.audio.play('mw_door_open'); mw.showItem(false); c.after(() => { mw.setDoor(false); mw.setLight(false); c.game.audio.play('mw_door_close'); c.win('Served hot.'); }, 900); takeBtn.disabled = true; }); takeBtn.disabled = true;
      c.onClose(() => { mw.setDoor(false); mw.showItem(false); mw.setLight(false); mw.setRunning(false); mw.setDisplay('0:00', false); });
      ctl.append(open, place, start, takeBtn); c.body.append(el('div', 'mg-cols'), ctl); const cols = c.body.firstChild; cols.append(slip, items, keys);
    }
  },
  // ───────── 3. Cash register: scan items, total, take payment, give change ─────────
  {
    id: 'register', title: 'CASH REGISTER', minutes: 2,
    station: { pos: [3.55, 1.62, 1.15], look: [3.55, 1.0, 2.62] },
    instructions: 'Scan every item in the customer\'s basket, press TOTAL, then key in the change due from the cash they hand over and press OK.',
    build(c) {
      const catalog = [['Coffee', 1.29], ['Chips', 2.49], ['Water', 1.19], ['Gum', 0.99], ['Candy bar', 1.59], ['Soda', 1.89], ['Jerky', 4.29], ['Batteries', 5.49], ['Lighter', 1.79]];
      let basket, scanned, total, paid, buf, stage;
      const bask = el('div', 'mg-row'), rec = el('div', 'mg-slip'), disp = el('div', 'mg-disp'); const keys = el('div', 'mg-keys'); const ctl = el('div', 'mg-row');
      c.steps(['Scan', 'Total', 'Change']);
      const draw = () => { rec.innerHTML = 'RECEIPT<br>' + (scanned.length ? scanned.map((i) => `${i[0].padEnd(12, '.')} ${money(i[1])}`).join('<br>') : '—') + (stage !== 'scan' ? `<br><b>TOTAL ${money(total)}</b><br>CASH ${money(paid)}` : ''); disp.textContent = stage === 'change' ? '$ ' + buf : money(scanned.reduce((s, i) => s + i[1], 0)); };
      const fresh = () => { basket = shuffle(catalog.slice()).slice(0, rnd(3, 4)).map((i) => ({ i, done: false })); scanned = []; total = Math.round(basket.reduce((s, b) => s + b.i[1], 0) * 100) / 100; paid = Math.ceil(total / 5) * 5 + (Math.random() < 0.4 ? 5 : 0); buf = ''; stage = 'scan'; c.step(0); bask.innerHTML = '';
        basket.forEach((b) => { const t = el('span', 'mg-tile', `${b.i[0]}`); t.onclick = () => { if (stage !== 'scan' || b.done) return; b.done = true; scanned.push(b.i); t.classList.add('done'); c.game.audio.play('scan_beep'); draw(); }; bask.appendChild(t); }); draw(); c.say(''); };
      const totalB = c.btn('TOTAL', () => { if (stage !== 'scan') return; if (basket.some((b) => !b.done)) { c.fail('There are still items in the basket.'); return; } stage = 'change'; c.step(2); c.game.audio.play('register_open'); c.say(`Customer pays ${money(paid)} in cash. Change due?`); draw(); keys.querySelectorAll('button').forEach((b) => (b.disabled = false)); }, 'go');
      for (const k of ['7', '8', '9', '4', '5', '6', '1', '2', '3', '.', '0', '⌫']) { const b = c.btn(k, () => { if (stage !== 'change') return; c.game.audio.play('mw_key'); if (k === '⌫') buf = buf.slice(0, -1); else if (buf.length < 6 && !(k === '.' && buf.includes('.'))) buf += k; draw(); }); b.disabled = true; keys.appendChild(b); }
      const ok = c.btn('OK', () => { if (stage !== 'change') return; const v = parseFloat(buf); if (isNaN(v)) return; const due = Math.round((paid - total) * 100) / 100; if (Math.abs(v - due) < 0.005) { c.game.audio.play('register'); c.win(`Change ${money(due)} counted out.`); stage = 'end'; } else { c.fail('That change is not right. New customer.'); fresh(); keys.querySelectorAll('button').forEach((b) => (b.disabled = true)); } });
      c.on(window, 'keydown', (e) => { if (stage !== 'change') return; if (/^[0-9.]$/.test(e.key) && buf.length < 6 && !(e.key === '.' && buf.includes('.'))) { buf += e.key; draw(); } else if (e.key === 'Backspace') { buf = buf.slice(0, -1); draw(); } else if (e.key === 'Enter') ok.click(); });
      ctl.append(totalB, ok, c.btn('New customer', () => { fresh(); keys.querySelectorAll('button').forEach((b) => (b.disabled = true)); }));
      const cols = el('div', 'mg-cols'); const left = el('div'); left.append(bask, disp, ctl); cols.append(left, rec, keys); c.body.append(cols); fresh();
    }
  },
  // ───────── 4. Shelf organization: spot the misplaced product, put it on the right shelf ─────────
  {
    id: 'shelves', title: 'RESTOCK THE SHELVES', minutes: 8,
    instructions: 'Some products were left on the wrong shelf. Click a product that does not belong to pick it up, then click the shelf it belongs on.',
    build(c) {
      const types = { SNACKS: ['Chips', 'Pretzels', 'Candy bar', 'Crackers'], DRINKS: ['Cola', 'Water', 'Iced tea', 'Juice'], HOUSEHOLD: ['Batteries', 'Tape', 'Napkins', 'Soap'] }; const keys = Object.keys(types);
      const shelves = {}; keys.forEach((k) => (shelves[k] = types[k].slice(0, 3).map((n) => ({ n, home: k }))));
      const bad = shuffle(keys.slice()).slice(0, 3).length; const stray = []; keys.forEach((k, i) => { const other = keys[(i + 1) % keys.length]; if (i < 2 || Math.random() < 0.5) { const it = shelves[other].shift(); it.misplaced = true; shelves[k].splice(rnd(0, 2), 0, it); } });
      let held = null, left = Object.values(shelves).flat().filter((i) => i.misplaced).length; c.steps(['Spot', 'Move']); c.step(0);
      const wrap = el('div', 'mg-shelves'); const hold = el('div', 'mg-help', 'In hand: nothing'); const draw = () => {
        wrap.innerHTML = ''; keys.forEach((k) => { const sh = el('div', 'mg-shelf', `<h4>${k}</h4>`); sh.querySelector('h4').onclick = () => drop(k);
          shelves[k].forEach((it) => { const t = el('span', 'mg-tile', it.n); t.onclick = (e) => { e.stopPropagation(); pickUp(k, it); }; sh.appendChild(t); }); sh.onclick = () => drop(k); wrap.appendChild(sh); }); hold.textContent = 'In hand: ' + (held ? held.it.n : 'nothing'); };
      const pickUp = (k, it) => { if (held) return; if (it.home === k) { c.say(`${it.n} belongs on ${k}. Leave it.`); c.game.audio.play('click'); return; } held = { k, it }; shelves[k].splice(shelves[k].indexOf(it), 1); c.game.audio.play('rustle'); c.step(1); c.say(`${it.n} is in the wrong place — where does it go?`); draw(); };
      const drop = (k) => { if (!held) return; if (held.it.home !== k) { c.fail(`${held.it.n} does not go on ${k}.`); return; } shelves[k].push(held.it); held.it.misplaced = false; held = null; left--; c.game.audio.play('cup_set'); c.say(left ? `${left} still out of place.` : ''); c.step(0); draw(); if (!left) c.win('Every shelf is straight.'); };
      c.body.append(hold, wrap); draw();
    }
  },
  // ───────── 5. Delivery: count the box and compare with the delivery note ─────────
  {
    id: 'delivery', title: 'CHECK THE DELIVERY', minutes: 10,
    instructions: 'Open the box and count each product with + / −. Compare with the delivery note, then sign for it or report the difference.',
    build(c) {
      const goods = [['Cola 12-pack', 4], ['Chips cartons', 6], ['Napkin bundles', 10], ['Coffee filters', 8], ['Batteries AA', 12]];
      const lines = goods.map(([n, q]) => ({ n, note: q, real: Math.random() < 0.4 ? q + pick([-2, -1, 1, 2]) : q, count: 0, shown: false }));
      if (lines.every((l) => l.real === l.note)) lines[rnd(0, lines.length - 1)].real += pick([-1, 1]);
      c.steps(['Open', 'Count', 'Report']); c.step(0); let opened = false;
      const note = el('div', 'mg-slip', 'DELIVERY NOTE<br>' + lines.map((l) => `${l.n}: <b>${l.note}</b>`).join('<br>')); const tbl = el('div');
      const draw = () => { tbl.innerHTML = ''; lines.forEach((l) => { const r = el('div', 'mg-row'); const cnt = el('span', 'mg-count'); const m = c.btn('−', () => { if (!opened) return; l.count = Math.max(0, l.count - 1); c.game.audio.play('click'); draw(); }), p = c.btn('+', () => { if (!opened) return; l.count = Math.min(l.real, l.count + 1); c.game.audio.play('click'); draw(); }); m.style.margin = p.style.margin = '0'; cnt.append(m, el('b', '', String(l.count)), p);
        const st = el('span', 'mg-help', l.count >= l.real ? '  all counted' : `  ${l.real - l.count} left in box`); st.style.margin = '0'; r.append(el('span', '', l.n), cnt, st); r.firstChild.style.cssText = 'width:140px'; tbl.appendChild(r); }); };
      const openB = c.btn('Cut tape & open box', () => { if (opened) return; opened = true; c.game.audio.play('box_open'); openB.disabled = true; c.step(1); c.say('Count what is actually in the box.'); sign.disabled = rep.disabled = false; draw(); }, 'go');
      const verdict = (matches) => { if (lines.some((l) => l.count !== l.real)) { c.fail('Finish counting the box first.'); return; } const real = lines.every((l) => l.real === l.note); if (matches === real) { c.win(real ? 'Signed — the delivery is complete.' : 'Discrepancy reported to the supplier.'); } else c.fail(real ? 'The box matches the note — there is nothing to report.' : 'Counts differ from the note — do not sign. Report it.'); };
      const sign = c.btn('Sign for delivery', () => verdict(true)), rep = c.btn('Report discrepancy', () => verdict(false), 'stop'); sign.disabled = rep.disabled = true;
      const cols = el('div', 'mg-cols'); const right = el('div'); right.append(tbl, el('div', 'mg-row')); right.lastChild.append(openB, sign, rep); cols.append(note, right); c.body.append(cols); draw();
    }
  },
  // ───────── 6. Cleaning: wet-floor sign, mop the spill (the 3D puddle shrinks as you work), rinse ─────────
  {
    id: 'cleaning', title: 'CLEAN THE SPILL', minutes: 6,
    station: { pos: [-3.7, 1.9, 2.3], look: [-3.7, 0.0, 0.85] },
    instructions: 'Set out the wet-floor sign, then hold the mouse button and mop back and forth over the spill. Wring out the mop when it gets dirty.',
    build(c) {
      const spill = c.world.props.spill; const cv = el('canvas', 'mg-cv'); cv.width = 520; cv.height = 200; const x = cv.getContext('2d'); let sign = false;
      c.steps(['Sign', 'Mop', 'Wring', 'Done']); c.step(0); const sp0 = spill.scale.x;
      const paintDirt = () => { x.fillStyle = '#4a4b45'; x.fillRect(0, 0, 520, 200); for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(70,52,30,.9)'; x.beginPath(); x.ellipse(rnd(120, 400), rnd(60, 140), rnd(50, 90), rnd(26, 50), Math.random() * 3, 0, 7); x.fill(); } };
      paintDirt(); const dirtyPx = () => { const d = x.getImageData(0, 0, 520, 200).data; let n = 0; for (let i = 0; i < d.length; i += 40) if (d[i] > 55 && d[i] < 90 && d[i + 2] < 50) n++; return n; }; const total0 = Math.max(1, dirtyPx());
      let down = false, strokes = 0, won = false, mopDirt = 0; const bar = el('div', 'mg-bar'); const fill = el('i'); bar.appendChild(fill);
      const row = el('div', 'mg-row'); const sB = c.btn('Place wet-floor sign', () => { sign = true; sB.disabled = true; c.game.audio.play('cup_set'); c.step(1); c.say('Sign is out. Start mopping.'); }); const wB = c.btn('Wring out mop', () => { mopDirt = 0; c.game.audio.play('scrub'); c.say('Mop is clean again.'); c.step(1); }); row.append(sB, wB);
      const wipe = (e) => { if (!down || won) return; if (!sign) { c.say('Put the wet-floor sign out first.'); return; } if (mopDirt > 30) { c.say('The mop is soaked with dirt — wring it out.'); c.step(2); return; }
        const r = cv.getBoundingClientRect(), px = (e.clientX - r.left) * 520 / r.width, py = (e.clientY - r.top) * 200 / r.height; x.fillStyle = '#4a4b45'; x.beginPath(); x.arc(px, py, 24, 0, 7); x.fill(); mopDirt += 0.4;
        if ((strokes++ % 9) === 0) { c.game.audio.play('scrub'); const left = dirtyPx() / total0; fill.style.width = (100 - left * 100) + '%'; spill.material.opacity = 0.15 + 0.7 * left; spill.scale.setScalar(Math.max(0.15, sp0 * (0.25 + 0.75 * left)));
          if (left < 0.08) { won = true; fill.style.width = '100%'; spill.visible = false; c.game.audio.play('rustle'); c.win('The floor is clean and dry.'); } } };
      cv.style.touchAction = 'none'; cv.onpointerdown = (e) => { down = true; try { cv.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ } wipe(e); }; c.on(window, 'pointerup', () => { down = false; }); c.on(window, 'pointercancel', () => { down = false; }); cv.onpointermove = wipe;
      c.onClose(() => { if (!won) { spill.material.opacity = 0.85; spill.scale.setScalar(sp0); } });
      c.body.append(row, cv, bar);
    }
  },
  // ───────── 7. Telephone ─────────
  {
    id: 'telephone', title: 'STORE TELEPHONE', minutes: 1,
    instructions: 'Non-critical line functions only. Pick an option, or key in a pump-board price.',
    build(c) {
      const out = el('div', 'mg-disp'); out.style.minHeight = '70px'; out.style.fontSize = '13px'; out.style.letterSpacing = '.04em'; out.textContent = 'Line idle.';
      let used = false; const show = (t) => { out.textContent = t; c.game.audio.play('click'); if (!used) { used = true; c.win('Line checked.'); } };
      const row = el('div', 'mg-row'); row.append(
        c.btn('Check line', () => show('Handset to ear… no dial tone. Just a soft hiss.')),
        c.btn('Store recording', () => show('"Dale\'s Stop, Millbrook. Open twenty-four hours. Fuel, snacks and coffee."')),
        c.btn('Voicemail', () => show('Voicemail box: 0 new messages, 0 saved.')),
        c.btn('Reset board', () => show('Pump price board reset to posted prices.')));
      c.body.append(row, out);
    }
  }
];
