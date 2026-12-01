import { launch } from './lib.mjs';
const { b, p, logs, shot, ev } = await launch(); const out = {};
await p.evaluate(() => document.querySelector('#btn-new').click()); await p.waitForFunction(() => __game.state === 'playing' || __game.state === 'cutscene', null, { timeout: 60000 });
await ev(async () => { const g = __game; g.manual = true; g.story.tick = () => {}; g.cam.release(0.01); g.cinematicActive = false; g.setState('playing'); g.player.teleport(4.3, 1.0, Math.PI); await g.simulate(0.3, 0.05, false); });
// keyboard: W moves forward, mouse look via mousemove needs pointer lock (not available headless) -> check keys + Shift run + E interact path
const pos = () => ev(() => ({ x: __game.player.pos.x, z: __game.player.pos.z, running: __game.player.running }));
const a = await pos(); await p.keyboard.down('KeyW'); await ev(async () => { await __game.simulate(0.8, 0.05, false); }); const m = await pos(); await p.keyboard.down('ShiftLeft'); await ev(async () => { await __game.simulate(0.3, 0.05, false); }); const r = await pos(); await p.keyboard.up('KeyW'); await p.keyboard.up('ShiftLeft');
out.keyboard = { moved: Math.hypot(m.x - a.x, m.z - a.z).toFixed(2), runningFlag: r.running, analogZero: await ev(() => ({ ...__game.input.move })) };
await p.keyboard.press('Escape'); out.escPauses = await ev(() => __game.state); await p.keyboard.press('Escape'); out.escResumes = await ev(() => __game.state);
// render cost by tier: calls/tris/casters
const cost = (q) => ev(async (q) => { const g = __game; g.settings.qualityMode = q; g.perf.resolveInitial(); g.renderer.applyQuality(g.settings.quality); g.player.teleport(4.3, 1.0, Math.PI); await g.simulate(0.2, 0.05, true); g.renderer.renderer.info.autoReset = true; g.renderer.render(); const i = g.renderer.renderer.info; let casters = 0; g.renderer.scene.traverse((o) => { if (o.isMesh && o.castShadow) casters++; }); return { q: g.settings.quality, calls: i.render.calls, tris: i.render.triangles, casters }; }, q);
out.cost = { low: await cost('low'), medium: await cost('medium'), high: await cost('high') };
// quality can come back up: high restores shadow casters
out.dynRes = await ev(() => { const g = __game; g.perf.setDyn(0.7); const lo = g.renderer.renderer.getPixelRatio(); g.perf.setDyn(1); return { atDyn07: +lo.toFixed(3), atDyn1: +g.renderer.renderer.getPixelRatio().toFixed(3), cssW: g.renderer.renderer.domElement.style.width }; });
// fps cap logic
out.capMs = await ev(() => { const g = __game, r = []; for (const c of ['auto', '30', '60']) { g.settings.fpsCap = c; r.push(c + ':' + g.perf.capMs.toFixed(1)); } g.settings.fpsCap = 'auto'; return r; });
console.log(JSON.stringify(out, null, 1)); console.log('ERR', logs.slice(0, 5)); await b.close();
