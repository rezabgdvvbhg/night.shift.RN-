import { launch } from './lib.mjs';
const { b, p, logs, shot, ev } = await launch();
await ev(() => { __game.manual = true; __game.world.cams.update = () => {}; });
await p.click('#btn-new'); await p.waitForFunction(() => __game.state === 'playing' || __game.state === 'cutscene', null, { timeout: 120000 });
await ev(async () => { const g = __game; g.story.runToken++; g.story.running = false; for (const k of ['tara','walter','miller','ruiz','officer2','daniel']) g.characters.despawn(k);
  g.setState('playing'); g.hud.show(true); g.cam.release(0.01); g.cinematicActive = false;
  const { EVENTS } = await import('/src/data/story/events.js'); for (const e of EVENTS) { if (e.id === 'police') break; g.story.done.add(e.id); } g.story.ambientDone ??= new Set();
  g.events.setFlag('bag_on_counter', true); g.world.props.bag && (g.world.props.bag.visible = true);
  const w = g.characters.spawn ? null : null; });
await ev(async () => { const g = __game; const s = g.story.s; const w = s.spawn('walter', 'front_w', Math.PI * 0.8); g.story.minutes = 1450; g.story.start(); });
const rows = []; let guard = 0; let lastEv = '';
while (guard++ < 1100) {
  const r = await ev(async () => { await __game.simulate(0.25, 0.05, false); const g = __game; const o = {}; for (const [k, n] of g.characters.npcs) if (n.visible) o[k] = [+n.pos.x.toFixed(2), +n.pos.z.toFixed(2), +n.yaw.toFixed(2), n.state]; const c = g.world.vehicles.cruiser; return { t: +g.clockT?.toFixed?.(1) || 0, ev: g.story.currentId, subs: document.querySelector('#subtitle-root').innerText.slice(0, 40), npcs: o, car: c.group.visible ? [+c.group.position.x.toFixed(2), +c.group.position.z.toFixed(2), +c.group.rotation.y.toFixed(2)] : null, fin: g.story.finished, err: g.errors.slice(0, 3), st: g.state }; });
  rows.push(r); if (r.err.length) { console.log('ERR', r.err); break; }
  if (guard % 4 === 0 && ['police'].includes(r.ev)) { if (guard % 12 === 0) { await ev(() => __game.simulate(0.15, 0.05, true)); await shot('t29_' + guard); } }
  if (r.ev === 'final') break;
  { await ev(() => { if (document.querySelector('#inspect-root')?.classList.contains('on')) __game.inspect.close(); }); }
}
let minPair = 9, minAt = '', jumps = [];
rows.forEach((r, i) => { const ks = Object.keys(r.npcs); for (let a = 0; a < ks.length; a++) for (let c = a + 1; c < ks.length; c++) { const A = r.npcs[ks[a]], B = r.npcs[ks[c]], d = Math.hypot(A[0] - B[0], A[1] - B[1]); if (d < minPair) { minPair = d; minAt = i + ' ' + ks[a] + '/' + ks[c] + ' ' + r.subs; } if (d < 0.55) console.log('CLOSE', i, ks[a], ks[c], d.toFixed(2), JSON.stringify(A), JSON.stringify(B), r.subs); }
  if (i) for (const k of ks) { const q = rows[i - 1].npcs[k]; if (q && Math.hypot(r.npcs[k][0] - q[0], r.npcs[k][1] - q[1]) > 1.0) jumps.push(i + ' ' + k + ' ' + JSON.stringify(q) + '->' + JSON.stringify(r.npcs[k])); } });
console.log('minPair', minPair.toFixed(2), minAt); console.log('jumps', jumps.join('\n')); console.log('rows', rows.length, logs.slice(0, 5));
require_fs: { const fs = await import('fs'); fs.writeFileSync('/tmp/t29_rows.json', JSON.stringify(rows)); }
await b.close();
