import { launch } from './lib.mjs';
const { b, p, logs, shot, ev } = await launch();
p.evaluate(() => document.querySelector('#btn-new').click()); await p.waitForFunction(() => __game.state === 'playing' || __game.state === 'cutscene', null, { timeout: 120000 });
await ev(async () => { const g = __game; g.manual = true; g.world.cams.update = () => {}; g.story.tick = () => {}; for (const v of Object.values(g.world.vehicles)) { v.run = null; v.hide(); } g.fast = true; await g.simulate(1, 0.1, false); g.fast = false; for (const n of ['tara','walter','miller','ruiz','officer2','daniel']) g.characters.despawn(n); g.setState('playing'); g.hud.show(false); const f = g.events.flags; f.customer_waiting = false; f.phone_ringing = false; g.cinematicActive = false; });
const clickText = (t) => ev((t) => { const bs = [...document.querySelectorAll('#mg-root button, #mg-root .mg-tile')]; const x = bs.find((e) => e.textContent.trim() === t && !e.disabled); if (!x) return false; x.click(); return true; }, t);
const sim = (s) => ev(async (s) => { await __game.simulate(s, 0.05, true); }, s);
const state = () => ev(() => { const s = __game.story; return { min: s.minutes, clock: s.clockString(), msg: document.querySelector('#mg-root .mg-msg')?.textContent, flag: __game.events.flags.mg_coffee, mw: __game.events.flags.mg_microwave, reg: __game.events.flags.mg_register }; });
const arm = () => ev(() => { const s = __game.story; s.running = true; s.minutes = 1330; s.ramp = { from: 1320, to: 1380, t: 0, dur: 600, res() {} }; });
const start = async (id) => { await ev(async (id) => { const g = __game; g.cam.release(0.01); g.cinematicActive = false; g.setState('playing'); g.minigames.start(id); await g.simulate(1, 0.05, true); }, id); };
// COFFEE
await arm(); await start('coffee');
const slip = await ev(() => document.querySelector('.mg-slip').textContent); console.log('slip', slip);
const size = /Small/.test(slip) ? 'Small cup' : 'Medium cup'; const roast = /Regular/.test(slip) ? 'Regular' : /Dark/.test(slip) ? 'Dark' : 'Decaf';
console.log(await clickText('Small cup' === size ? 'Medium cup' : 'Small cup'), await clickText('Place cup under nozzle'), 'wrongcup->', (await state()).msg);
await clickText(size); await clickText('Place cup under nozzle'); await clickText(roast); await clickText('START'); await sim(2.2);
await shot('t27_coffee_brew'); 
// stop in band: wait until level between 62..78 (band lo 60-70 .. +20) -> use bar fill
await p.waitForFunction(() => { const f = document.querySelector('.mg-bar i'), band = document.querySelector('.mg-bar b'); const lo = parseFloat(band.style.left), hi = lo + parseFloat(band.style.width), v = parseFloat(f.style.width) || 0; return v >= lo + 5 && v <= hi - 3; }, null, { timeout: 30000, polling: 20 });
await clickText('STOP'); await sim(0.3); await shot('t27_coffee_done'); console.log('afterstop', (await state()).msg); await clickText('Collect cup'); await sim(0.3); console.log('coffee', JSON.stringify(await state()));
await ev(() => __game.minigames.close()); await sim(1);
// closing early advances nothing
await arm(); await start('microwave'); const m0 = (await state()).min; await ev(() => __game.minigames.close()); await sim(1); console.log('earlyclose delta', (await state()).min - m0);
// MICROWAVE
await arm(); await start('microwave');
const slip2 = await ev(() => document.querySelector('.mg-slip').textContent); console.log('slip2', slip2);
const item = /Breakfast burrito/.test(slip2) ? 'Breakfast burrito' : /Mac/.test(slip2) ? 'Mac & cheese cup' : 'Soup bowl'; const tm = slip2.match(/heat (\d+):(\d+)/); const digits = String(parseInt(tm[1]) * 100 + parseInt(tm[2]));
console.log('foil->', await clickText('Foil-wrapped pie'), (await state()).msg);
await clickText(item); await clickText('Open door'); await sim(1.0); await shot('t27_mw_open'); await clickText('Place item on plate'); await sim(0.4); await clickText('Close door'); await sim(0.6);
for (const d of digits) await clickText(d); await sim(0.3); await shot('t27_mw_set'); await clickText('START'); await sim(1.0); await shot('t27_mw_run'); await p.waitForTimeout(7000); await sim(0.5);
console.log('mw take', await clickText('Open door & take item')); await sim(2.2); await shot('t27_mw_end'); console.log('mw', JSON.stringify(await state()));
await ev(() => __game.minigames.close()); await sim(1);
console.log(logs); await b.close();
