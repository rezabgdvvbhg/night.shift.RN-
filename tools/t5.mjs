import { launch } from './lib.mjs';
const { b, p, logs, shot, ev } = await launch();
await ev(() => { __game.manual = true; __game.world.cams.update = () => {};
  localStorage.setItem('nightshift.save.v1', JSON.stringify({ v: 1, minutes: 25 * 60 + 25, done: ['tara','receipt_truck','walter_first','call1','call2','miller','messages_bag'], ambient: [], flags: { call1_done: true, call2_done: true, tara_gone: true, truck_parked: true, walter_seen: true, receipt_inspected: true, found_gap: true, miller_done: true, walter_identified: true, phone_checked: true, phone_notify_pending: true, bag_on_counter: true, bag_inspected: true }, inventory: ['receipt','hair_clip','note','photograph','evidence_bag'], player: { x: 4.3, z: 1.0, yaw: Math.PI }, lights: {} })); __game.menu.refresh(); });
await p.click('#btn-continue');
const keys = [['Tara', 'tara'], ['Just the coffee', 'walter_counter'], ['Dale\'s Stop, this is Daniel', 'call'], ['I walk by here', 'miller'], ['I didn\'t want to come in', 'walter_return'], ['Officer Ruiz', 'ruiz'], ['bag on the counter. Yours', 'ruiz_bag'], ['under arrest', 'arrest'], ['take it from here', 'ruiz_out']];
const shotDone = new Set(); let guard = 0;
while (guard++ < 1500) {
  await ev(() => __game.simulate(1, 0.05, false));
  const s = await ev(() => { const g = __game; const subs = document.querySelector('#subtitle-root').innerText;
    return { subs, fl: g.events.flags, insp: document.querySelector('#inspect-root').classList.contains('on'), phone: document.querySelector('#phone-root').classList.contains('on'), fin: g.story.finished, ev: g.story.currentId, err: g.errors.slice(0, 5), st: g.state, min: g.story.clockString(), obj: document.querySelector('#objective').innerText }; });
  for (const [k, n] of keys) if (s.subs.includes(k) && !shotDone.has(n)) { shotDone.add(n); await ev(() => __game.simulate(1.2, 0.05, true)); await ev(() => __game.renderer.render()); await shot('t3_' + n); }
  if (s.err.length) { console.log('ERR', s.err); break; }
  if (s.fl.customer_waiting && !s.fl.rung_up) ev(() => __game.interactions.activate('register'));
  if (s.fl.phone_ringing) { if (!shotDone.has('ring')) { shotDone.add('ring'); await ev(() => __game.renderer.render()); await shot('t3_ring'); } ev(() => __game.interactions.activate('phone')); }
  if (/receipt on the counter/.test(s.obj) && !s.fl.receipt_inspected && !s.insp) { ev(() => __game.interactions.activate('receipt')); }
  if (s.fl.bag_on_counter && !s.fl.bag_inspected && !s.insp) { await ev(() => __game.simulate(1.5, 0.05, true)); await ev(() => __game.renderer.render()); await shot('t3_bag_counter'); ev(() => __game.interactions.activate('bag')); }
  if (s.insp) { await ev(() => __game.simulate(0.5, 0.05, true)); if (!shotDone.has('insp' + s.ev)) { shotDone.add('insp' + s.ev); await shot('t3_insp_' + s.ev); } await ev(() => __game.inspect.close()); }
  if (s.phone && s.st === 'phone') { await ev(() => __game.simulate(2, 0.05, true)); if (!shotDone.has('ph1') ) { shotDone.add('ph1'); await shot('t3_phone'); } await ev(() => { __game.phoneUI.forceClose?.(); }); }
  if (s.fl.phone_notify_pending && !s.fl.phone_checked) ev(() => __game.checkPhone());
  if (s.ev === 'final' && !shotDone.has('final')) { shotDone.add('final'); await ev(() => __game.simulate(18, 0.05, true)); await shot('t3_final'); }
  if (guard % 20 == 0) console.log(s.min, s.ev, s.st, s.obj, JSON.stringify(s.subs).slice(0, 60));
  if (s.fin) { await ev(() => __game.simulate(2, 0.05, true)); await shot('t3_end'); break; }
}
console.log('done', guard, logs.slice(0, 10), await ev(() => __game.errors)); await b.close();
