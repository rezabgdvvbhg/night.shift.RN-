import { launch } from './lib.mjs';
const { b, p, logs, shot, ev } = await launch();
const LANG = process.argv[2] || 'en'; await ev((L) => { __i18n.set('ui', L); __i18n.set('sub', L); __i18n.set('voice', L); }, LANG);
await ev(() => { __game.manual = true; __game.world.cams.update = () => {}; });
await ev(() => {
  const M = window.__mon = { pairMin: 9, pairAt: '', jumps: [], carHits: [], inCar: [], last: {}, samples: 0, shots: {} };
  window.__monStep = () => { const g = __game, w = g.world, col = w.collision; M.samples++; const list = [...g.characters.npcs.entries()].filter(([k, n]) => n.visible);
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = list[i][1].pos, b = list[j][1].pos, d = Math.hypot(a.x - b.x, a.z - b.z); if (d < M.pairMin) { M.pairMin = d; M.pairAt = list[i][0] + '/' + list[j][0] + '@' + g.story.currentId; } }
    for (const [k, n] of list) { const l = M.last[k]; if (l && Math.hypot(n.pos.x - l.x, n.pos.z - l.z) > 1.0) M.jumps.push(k + ' ' + Math.hypot(n.pos.x - l.x, n.pos.z - l.z).toFixed(2) + '@' + g.story.currentId); M.last[k] = { x: n.pos.x, z: n.pos.z };
      for (const b of col.near(n.pos.x, n.pos.z, 0.4)) if (b.enabled && b.id?.startsWith('vehicle_') && col.blocked(n.pos.x, n.pos.z, 0.2)) { M.inCar.push(k + '@' + n.pos.x.toFixed(1) + ',' + n.pos.z.toFixed(1)); break; } }
    for (const k of list.map((x) => x[0])) if (!list.find((x) => x[0] === k)) delete M.last[k];
    for (const [vk, v] of Object.entries(w.vehicles)) { if (!v.group.visible || !v.run || !v.b.collider) continue; const c = v.b.collider, y = v.group.rotation.y, cs = Math.cos(y), sn = Math.sin(y), p = v.group.position;
      for (const [lx, lz] of [[0, 0], [c.hw, c.hd], [-c.hw, c.hd], [c.hw, -c.hd], [-c.hw, -c.hd], [c.hw, 0], [-c.hw, 0], [0, c.hd], [0, -c.hd]]) { const x = p.x + lx * cs + lz * sn, z = p.z - lx * sn + lz * cs; if (col.blocked(x, z, 0.05)) { M.carHits.push(vk + '@' + x.toFixed(1) + ',' + z.toFixed(1) + ' ' + g.story.currentId); break; } } } };
});
await p.click('#btn-new');
const keys = [['Tara', 'tara'], ['Just the coffee', 'walter_counter'], ['Dale\'s Stop, this is Daniel', 'call'], ['I walk by here', 'miller'], ['I didn\'t want to come in', 'walter_return'], ['Officer Ruiz', 'ruiz'], ['bag on the counter. Yours', 'ruiz_bag'], ['under arrest', 'arrest'], ['take it from here', 'ruiz_out'], ['Tires skid', 'crash1'], ['police siren', 'siren'], ['You thought it was a deer', 'deer']];
const shotDone = new Set(); let guard = 0;
while (guard++ < 1500) {
  for (let q = 0; q < 10; q++) { await ev(() => __game.simulate(0.2, 0.05, false)); await ev(() => __monStep()); }
  const s = await ev(() => { const g = __game; const subs = document.querySelector('#subtitle-root').innerText;
    return { subs, fl: g.events.flags, insp: document.querySelector('#inspect-root').classList.contains('on'), phone: document.querySelector('#phone-root').classList.contains('on'), fin: g.story.finished, ev: g.story.currentId, err: g.errors.slice(0, 5), st: g.state, min: g.story.clockString(), obj: document.querySelector('#objective').innerText }; });
  for (const [k, n] of keys) if (s.subs.includes(k) && !shotDone.has(n)) { shotDone.add(n); await ev(() => __game.simulate(1.2, 0.05, true)); await ev(() => __game.renderer.render()); await shot('t28_' + n); }
  if (s.err.length) { console.log('ERR', s.err); break; }
  if (s.fl.customer_waiting && !s.fl.rung_up) ev(() => __game.interactions.activate('register'));
  if (s.fl.phone_ringing) { if (!shotDone.has('ring')) { shotDone.add('ring'); await ev(() => __game.renderer.render()); await shot('t3fa_ring'); } ev(() => __game.interactions.activate('phone')); }
  if (/receipt on the counter/.test(s.obj) && !s.fl.receipt_inspected && !s.insp) { ev(() => __game.interactions.activate('receipt')); }
  if (s.fl.bag_on_counter && !s.fl.bag_inspected && !s.insp) { await ev(() => __game.simulate(1.5, 0.05, true)); await ev(() => __game.renderer.render()); await shot('t3fa_bag_counter'); ev(() => __game.interactions.activate('bag')); }
  if (s.insp) { await ev(() => __game.simulate(0.5, 0.05, true)); if (!shotDone.has('insp' + s.ev)) { shotDone.add('insp' + s.ev); await shot('t3fa_insp_' + s.ev); } await ev(() => __game.inspect.close()); }
  if (s.phone && s.st === 'phone') { await ev(() => __game.simulate(2, 0.05, true)); if (!shotDone.has('ph1') ) { shotDone.add('ph1'); await shot('t3fa_phone'); } await ev(() => { __game.phoneUI.forceClose?.(); }); }
  if (s.fl.phone_notify_pending && !s.fl.phone_checked) ev(() => __game.checkPhone());
  if (s.ev === 'final' && !shotDone.has('final')) { shotDone.add('final'); await ev(() => __game.simulate(18, 0.05, true)); await shot('t3fa_final'); }
  if (guard % 20 == 0) console.log(s.min, s.ev, s.st, s.obj, JSON.stringify(s.subs).slice(0, 60));
  if (s.fin) { await ev(() => __game.simulate(2, 0.05, true)); await shot('t3fa_end'); break; }
}
console.log('MON', JSON.stringify(await ev(() => ({ ...__mon, last: undefined, carHits: [...new Set(__mon.carHits)].slice(0, 10), inCar: [...new Set(__mon.inCar)].slice(0, 10), jumps: __mon.jumps.slice(0, 15) }))));
console.log('MISSES', JSON.stringify(await ev(() => [...__i18n.misses]))); console.log('done', guard, logs.slice(0, 10), await ev(() => __game.errors)); await b.close();
