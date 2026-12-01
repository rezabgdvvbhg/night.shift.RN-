import { launch } from './lib.mjs';
const { b, p, logs, shot, ev } = await launch();
p.evaluate(() => document.querySelector('#btn-new').click()); await p.waitForFunction(() => __game.state === 'playing' || __game.state === 'cutscene', null, { timeout: 60000 });
await ev(async () => { const g = __game; g.manual = true; g.world.cams.update = () => {}; g.story.tick = () => {}; });
for (const id of ['register','shelves','delivery','cleaning','telephone']) {
  const r = await ev(async (id) => { const g = __game, s = g.story; g.cam.release(0.01); g.cinematicActive = false; g.setState('playing'); s.running = true; s.minutes = 1330; s.ramp = { from: 1320, to: 1380, t: 0, dur: 600, res() {} };
    try { g.minigames.start(id); } catch (e) { return 'ERR ' + e.message; }
    await g.simulate(1.5, 0.05, true); const btn = document.querySelectorAll('#mg-root button').length; return { btn }; }, id);
  await shot('t30_' + id); const d = await ev(() => { const m0 = __game.story.minutes; __game.minigames.close(); return m0; });
  await ev(async () => { await __game.simulate(1, 0.05, true); });
  console.log(id, JSON.stringify(r), 'delta', await ev((d) => __game.story.minutes - d, d), 'state', await ev(() => __game.state));
}
console.log('errors', logs.filter((l) => /error|exception/i.test(l)).slice(0, 5));
await b.close();
