// Vehicle collision test: walk the player into every parked vehicle from 8 directions holding W / diagonal; verify the player never ends up inside the footprint.
import { launch } from './lib.mjs';
const { b, p, logs, ev } = await launch();
p.evaluate(() => document.querySelector('#btn-new').click()); await p.waitForFunction(() => __game.state === 'playing' || __game.state === 'cutscene', null, { timeout: 120000 });
const res = await ev(async () => {
  const g = __game; g.manual = true; g.world.cams.update = () => {}; g.story.tick = () => {}; for (let i = 0; i < 2000 && g.dialogue.busy; i++) await g.simulate(0.25, 0.05, false);
  g.fast = true; await g.simulate(1, 0.1, false); g.setState('playing');
  const V = g.world.vehicles, out = {}, C = g.world.collision;
  for (const v of Object.values(V)) { v.run = null; v.hide(); }
  const spots = { tara: [-5, 14, 1.0], truck: [3.5, 15, 3.5], cruiser: [-3, 16, -0.6], miller: [8, 13, 2.2], danielCar: [-8, 18, 0.4] };
  for (const [k, [x, z, yaw]] of Object.entries(spots)) {
    const v = V[k]; v.place(x, z, yaw); const cs = v.b.collider; let inside = 0, tries = 0, minDist = 99; const o = v.box.obb;
    for (let a = 0; a < 16; a++) {
      const ang = a / 16 * Math.PI * 2, R = Math.max(cs.hw, cs.hd) + 3;
      g.player.teleport(x + Math.sin(ang) * R, z + Math.cos(ang) * R, Math.atan2(-(x - (x + Math.sin(ang) * R)), -(z - (z + Math.cos(ang) * R))));
      g.player.keys.add('KeyW');
      for (let i = 0; i < 60; i++) {
        await g.simulate(0.1, 0.05, false); tries++;
        const dx = g.player.pos.x - o.cx, dz = g.player.pos.z - o.cz, lx = o.c * dx - o.s * dz, lz = o.s * dx + o.c * dz;
        if (Math.abs(lx) < o.hw && Math.abs(lz) < o.hd) inside++;
        const ex = Math.max(Math.abs(lx) - o.hw, 0), ez = Math.max(Math.abs(lz) - o.hd, 0); minDist = Math.min(minDist, Math.hypot(ex, ez));
      }
      g.player.keys.delete('KeyW');
    }
    // visible footprint vs collider
    const sz = { x: cs.size[0], z: cs.size[2] };   // measured with Box3 on the loaded GLB at build time
    out[k] = { samples: tries, insideSamples: inside, closestApproach: +minDist.toFixed(2), colliderSize: [+(cs.hw * 2).toFixed(2), +(cs.hd * 2).toFixed(2)], visibleSize: [+sz.x.toFixed(2), +sz.z.toFixed(2)], yaw };
    v.hide();
  }
  return out;
});
console.log(JSON.stringify(res, null, 1)); console.log(logs); await b.close();
