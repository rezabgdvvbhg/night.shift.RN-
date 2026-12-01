import { launch } from './lib.mjs';
const { b, p, logs, ev } = await launch();
p.evaluate(() => document.querySelector('#btn-new').click()); await p.waitForFunction(() => __game.state === 'playing' || __game.state === 'cutscene', null, { timeout: 120000 });
const r = await ev(async () => { const g = __game; g.manual = true; g.story.tick = () => {}; document.querySelector('#title-card').style.display = 'none'; g.cinematicActive = false; if (g.state !== 'playing') g.setState('playing'); g.player.teleport(5.6, 1.9, 0);
  const out = []; const y = () => +g.player.yaw.toFixed(3);
  await g.simulate(0.3, 0.1, false); out.push(['base', y()]);
  g.inspect.openCCTV(); await g.simulate(0.3, 0.1, false); out.push(['open', y()]);
  g.inspect.close(); out.push(['closed', y()]); await g.simulate(0.3, 0.1, false); out.push(['after', y()]); await g.simulate(0.3, 0.1, false); out.push(['after2', y()]); return out; });
console.log(JSON.stringify(r), logs); await b.close();
