import { launch } from './lib.mjs';
const { b, p, logs, shot, ev } = await launch();
await ev(() => { __game.manual = true; __game.world.cams.update = () => {}; });
console.log(await ev(() => JSON.stringify(__game.characters.report)));
await p.click('#btn-new'); await ev(() => __game.simulate(9, 0.05, false));
await ev(() => { const g = __game; g.characters.despawn('tara'); g.subtitles.clear(); g.cinematicActive = false; g.cam.mode = 'player'; g.setState('playing'); });
for (const k of ['daniel', 'tara', 'miller', 'walter', 'ruiz', 'officer2']) {
  await ev(async (k) => { const g = __game; for (const o of ['daniel','tara','miller','walter','ruiz','officer2']) g.characters.despawn(o); const n = g.characters.spawn(k, { at: [4.3, 2.9], yaw: Math.PI }); n.faceToward('player'); g.player.teleport(4.3, 1.5, Math.PI); g.player.pitch = 0.0; n.say({ text: 'Evening. Quiet night, isn\'t it?', emotion: 'happy' }, 3); await g.simulate(1.2, 0.05, true); }, k);
  await shot('t9_' + k);
}
console.log('errors', await ev(() => __game.errors), logs.slice(0, 8)); await b.close();
