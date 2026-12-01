import { launch } from './lib.mjs';
const { b, p, logs, shot, ev } = await launch();
await ev(() => { __game.manual = true; __game.world.cams.update = () => {}; });
await p.click('#btn-new');
await ev(async () => { const g = __game; g.fast = true; for (let i = 0; i < 400 && !g.events.flag('tara_gone'); i++) await g.simulate(0.5, 0.1, false); g.fast = false; });
const poses = [['ruiz', 'radio', 1], ['daniel', 'cuffed', 1], ['officer2', 'cuffed', 0], ['miller', 'sit', 1], ['walter', 'cup', 1], ['tara', 'fear', 1]];
for (const [k, pose, v] of poses) {
  await ev(async ([k, pose, v]) => { const g = __game; for (const n of ['ruiz','daniel','officer2','miller','walter','tara']) g.characters.despawn(n);
    g.setState('playing'); g.cinematicActive = false; g.hud.show(false);
    const n = g.characters.spawn(k, { at: [1.0, 2.9], yaw: Math.PI * 0.5 }); if (pose === 'cup') n.hold('cup'); else n.pose(pose, v);
    if (pose === 'sit') n.sit({ x: 1.0, z: 2.9 });
    g.cam.moveTo({ pos: [3.4, 1.3, 2.9], look: [1.0, 1.1, 2.9], fov: 40 }, 0.01); await g.simulate(2.5, 0.05, true); }, [k, pose, v]);
  await shot(`t13_${k}_${pose}`);
}
// walking + talking
await ev(async () => { const g = __game; for (const n of ['ruiz','daniel','officer2','miller','walter','tara']) g.characters.despawn(n); const n = g.characters.spawn('walter', { at: [-3, 3.5], yaw: Math.PI * 0.5 }); n.walkTo([1.5, 3.5]); g.cam.moveTo({ pos: [0, 1.4, 6], look: [-1, 1.0, 3.5], fov: 48 }, 0.01); await g.simulate(1.7, 0.05, true); });
await shot('t13_walk');
await ev(async () => { const g = __game; for (const n of ['walter']) g.characters.despawn(n); const n = g.characters.spawn('tara', { at: [1.0, 2.9], yaw: Math.PI * 0.5 }); n.say({ text: 'Evening. Quiet night, isn\'t it?', emotion: 'happy' }, 6); g.cam.moveTo({ pos: [2.2, 1.55, 2.9], look: [1.0, 1.5, 2.9], fov: 28 }, 0.01); await g.simulate(2.2, 0.05, true); });
await shot('t13_talk'); console.log('errors', logs, await ev(() => __game.errors)); await b.close();
