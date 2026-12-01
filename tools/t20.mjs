// Vehicle probe: each GLB vehicle at yaw 0 (front should face +Z = toward camera in shot "front"), plus collision report.
import { launch } from './lib.mjs';
const { b, p, logs, shot, ev } = await launch();
p.evaluate(() => document.querySelector('#btn-new').click()); await p.waitForFunction(() => __game.state === 'playing' || __game.state === 'cutscene', null, { timeout: 120000 });
await ev(async () => { const g = __game; g.manual = true; g.world.cams.update = () => {}; g.story.tick = () => {}; for (let i = 0; i < 2000 && g.dialogue.busy; i++) await g.simulate(0.25, 0.05, false); g.fast = true; await g.simulate(2, 0.1, false); g.setState('playing'); g.hud.show?.(false); });
const info = await ev(() => Object.fromEntries(Object.entries(__game.world.vehicles).map(([k, v]) => [k, { glb: !!v.b.glb, collider: v.b.collider && { hw: +v.b.collider.hw.toFixed(2), hd: +v.b.collider.hd.toFixed(2), scale: +v.b.collider.scale.toFixed(3), size: v.b.collider.size.map((x) => +x.toFixed(2)) } }])));
console.log(JSON.stringify(info));
const only = process.argv[2] ? process.argv[2].split(',') : null;
for (const k of Object.keys(info)) { if (only && !only.includes(k)) continue;
  for (const [tag, cam] of [['front', [3.6, 2.4, 20.5]], ['rear', [-3.6, 2.4, 7.5]], ['side', [8, 2.0, 14]]]) {
    await ev(async ([k, cam]) => { const g = __game; for (const v of Object.values(g.world.vehicles)) { v.run = null; v.hide(); } g.world.vehicles[k].place(0, 14, 0); g.world.lighting.headlights?.(false); g.cam.moveTo({ pos: cam, look: [0, 0.9, 14], fov: 60 }, 0.01); await g.simulate(0.4, 0.05, true); }, [k, cam]);
    await shot(`t20_${k}_${tag}`); } }
console.log(logs); await b.close();
