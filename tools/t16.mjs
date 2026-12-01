import { launch } from './lib.mjs';
const { b, p, logs, shot, ev } = await launch();
await ev(() => { __game.manual = true; __game.world.cams.update = () => {}; });
await p.click('#btn-new');
await ev(async () => { const g = __game; g.fast = true; for (let i = 0; i < 400 && !g.events.flag('tara_gone'); i++) await g.simulate(0.5, 0.1, false); g.fast = false; for (const n of ['tara','walter','miller','ruiz','officer2','daniel']) g.characters.despawn(n); g.setState('playing'); g.hud.show(false); });
const views = { bath: [[-6.0, 1.6, -3.0], [-6.2, 0.8, -4.7]], stor: [[-1.5, 1.6, -2.7], [-2.6, 0.6, -4.5]], office: [[2.0, 1.6, -2.6], [1.8, 0.9, -4.6]], back: [[5.0, 1.6, -0.5], [5.5, 0.9, 1.0]], out: [[-8, 1.7, 9], [0, 1.2, 15]], road: [[-2, 1.7, 19], [-14, 1.5, 26]] };
for (const [k, [pos, look]] of Object.entries(views)) { await ev(async ([pos, look]) => { const g = __game; g.cam.moveTo({ pos, look, fov: 70 }, 0.01); await g.simulate(0.6, 0.05, true); }, [pos, look]); await shot('t16_' + k); }
console.log(logs); await b.close();
