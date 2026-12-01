import { launch } from './lib.mjs';
const { b, p, ev } = await launch();
await p.evaluate(() => document.querySelector('#btn-new').click()); await p.waitForFunction(() => __game.state === 'playing' || __game.state === 'cutscene', null, { timeout: 60000 });
const r = await ev(async () => { const g = __game; g.manual = true; await g.simulate(1, 0.05, true); g.player.teleport(0, 12, 0); await g.simulate(1, 0.05, true);
  const sc = g.renderer.scene; const out = []; const lights = []; sc.traverse(o => { if (o.isLight && o.castShadow) lights.push(o.type + ' ' + o.name); });
  const cnt = (o) => { let m = 0, t = 0, c = 0, inst = 0; o.traverse(x => { if (x.isMesh) { m++; if (x.castShadow) c++; if (x.isInstancedMesh) inst++; const gm = x.geometry; t += (gm.index ? gm.index.count : gm.attributes.position.count) / 3 * (x.isInstancedMesh ? x.count : 1); } if (x.isPoints) { m++; } }); return { m, c, t: Math.round(t), inst }; };
  for (const ch of sc.children) { const k = cnt(ch); if (k.m > 3) out.push([ch.name || ch.type, ch.children.length, k]); }
  out.sort((a, b) => b[2].t - a[2].t); return { lights, top: out.slice(0, 14) }; });
console.log(JSON.stringify(r, null, 0)); await b.close();
