import { launch } from './lib.mjs';
const { b, p, logs, shot, ev } = await launch();
p.evaluate(() => document.querySelector('#btn-new').click()); await p.waitForFunction(() => __game.state === 'playing' || __game.state === 'cutscene', null, { timeout: 120000 });
await ev(async () => { const g = __game; g.manual = true; g.story.tick = () => {}; g.fast = false; if (g.state !== 'playing') g.setState('playing'); g.cinematicActive = false; g.player.teleport(5.6, 1.9, 0); await g.simulate(0.5, 0.05, false); });
await ev(() => { const t=document.querySelector('#title-card'); if(t) t.style.display='none'; });
const before = await ev(() => { const g = __game; return { x: g.player.pos.x, z: g.player.pos.z, yaw: g.player.yaw, st: g.state }; });
await ev(() => { window.__p = __game.inspect.openCCTV(); });
await ev(async () => { await __game.simulate(1.2, 0.1, true); });
const open = await ev(() => ({ st: __game.state, disp: getComputedStyle(document.querySelector('.cctv-panel')).display }));
await shot('t22_all');
const y1 = await ev(() => __game.player.yaw); await p.mouse.move(300, 300); await p.mouse.move(500, 200);   // mouse must not rotate the player
const y2 = await ev(() => __game.player.yaw); await p.click('.cctv-cam:nth-child(2)'); await ev(async () => { await __game.simulate(1.0, 0.1, true); }); await shot('t22_cam2');
await p.click('.cctv-cam:nth-child(4)'); await ev(async () => { await __game.simulate(1.0, 0.1, true); }); await shot('t22_cam4');
await p.keyboard.press('Digit0'); await ev(async () => { await __game.simulate(0.3, 0.1, true); });
const sel0 = await ev(() => __game.inspect.camSel);
await p.click('.cctv-close'); await ev(async () => { await __game.simulate(0.3, 0.1, true); });
const after = await ev(() => { const g = __game; return { x: g.player.pos.x, z: g.player.pos.z, yaw: g.player.yaw, st: g.state, disp: getComputedStyle(document.querySelector('.cctv-panel')).display, active: g.world.cams.active }; });
// reopen + close via E
await ev(() => { window.__p = __game.inspect.openCCTV(); }); await p.keyboard.press('KeyE'); await ev(async () => { await __game.simulate(0.2, 0.1, true); });
const again = await ev(() => __game.state);
console.log(JSON.stringify({ y1, y2, before, open, sel0, after, again, errors: logs }, null, 1)); await b.close();
