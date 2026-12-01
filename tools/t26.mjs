import { launch } from './lib.mjs';
const { b, p, logs, shot, ev } = await launch();
p.evaluate(() => document.querySelector('#btn-new').click()); await p.waitForFunction(() => __game.state === 'playing' || __game.state === 'cutscene', null, { timeout: 120000 });
await ev(async () => { const g = __game; g.manual = true; g.world.cams.update = () => {}; g.story.tick = () => {}; for (const v of Object.values(g.world.vehicles)) { v.run = null; v.hide(); } g.fast = true; await g.simulate(1, 0.1, false); g.fast = false; for (const n of ['tara','walter','miller','ruiz','officer2','daniel']) g.characters.despawn(n); g.setState('playing'); g.hud.show(false); g.events.flags.customer_waiting = false; g.events.flags.phone_ringing = false; g.cinematicActive = false; });
const view = async (name, pos, look, fov = 70) => { await ev(async ([pos, look, fov]) => { const g = __game; g.cam.moveTo({ pos, look, fov }, 0.01); await g.simulate(0.5, 0.05, true); }, [pos, look, fov]); await shot('t26_' + name); };
const only = process.argv[2];
if (!only || only === 'sky') {
  await view('sky_a', [0, 1.7, 12], [0, 20, -20]); await view('sky_b', [0, 1.7, 12], [-60, 14, 40]); await view('sky_c', [-8, 1.7, 20], [30, 5, 40]); await view('sky_d', [0, 1.7, 14], [0, 3, 60]);
}
if (only === 'rooms') {
  await view('r_break', [3.9, 1.6, -2.7], [6.0, 0.9, -4.2], 75); await view('r_break2', [6.6, 1.6, -2.7], [4.2, 1.0, -4.5], 80);
  await view('r_stor', [-2.4, 1.6, -2.7], [-2.4, 0.9, -4.6], 85); await view('r_stor2', [-1.4, 1.6, -2.7], [-3.6, 0.8, -4.0], 85);
  await view('r_bath', [-5.5, 1.6, -2.7], [-5.6, 0.9, -4.6], 85); await view('r_bath2', [-4.4, 1.6, -2.7], [-6.2, 0.9, -4.3], 85);
  await view('r_off', [1.1, 1.6, -2.7], [1.5, 1.0, -4.6], 85); await view('r_off2', [2.6, 1.6, -2.7], [0.0, 1.0, -4.5], 85);
}
if (!only || only === 'app') { await view('app_cm', [-5.92, 1.5, 3.55], [-6.04, 1.22, 4.62], 55); await view('app_mw', [-4.86, 1.5, 3.6], [-4.86, 1.13, 4.62], 55); await view('app_wide', [-3.5, 1.6, 2.2], [-5.4, 1.1, 4.62], 70);
  await ev(async () => { const m = __game.world.props.microwave; m.setDoor(true); m.setLight(true); m.showItem(true); await __game.simulate(1, 0.05, true); }); await shot('t26_app_mw_open'); }
if (!only || only === 'clock') { const r = await ev(() => { const s = __game.story; s.running = true; s.minutes = 1320; s.ramp = { from: 1318, to: 1335, t: 0, dur: 60, res() {} }; const a = s.advance(3, 'x'), b2 = s.advance(-5, 'y'), c = s.advance(50, 'z'); const m = s.minutes; s.ramp = null; const d = s.advance(5, 'q'); return { a, b2, c, m, d }; }); console.log('advance', JSON.stringify(r)); }
if (!only || only === 'mg') {
  for (const id of ['coffee', 'microwave', 'register', 'cleaning', 'shelves', 'delivery']) {
    await ev(async (id) => { const g = __game; g.cam.release(0.01); g.cinematicActive = false; g.setState('playing'); __game.world.props.spill.visible = true; const r = g.minigames.start(id); await g.simulate(1.2, 0.05, true); }, id); await shot('t26_mg_' + id);
    await ev(() => __game.minigames.close()); await ev(async () => { await __game.simulate(1.2, 0.05, false); });
  }
}
console.log(logs); await b.close();
