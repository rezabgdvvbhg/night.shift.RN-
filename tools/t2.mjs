import { launch } from './lib.mjs';
const { b, p, logs, shot, ev } = await launch();
await ev(() => { __game.manual = true; __game.testFast = true; });
await p.click('#btn-new');
await ev(() => { __game.fast = true; __game.story.skipWait = true; });
for (let i = 0; i < 40; i++) {
  await ev(() => __game.simulate(3));
  const s = await ev(() => ({ st: __game.state, min: __game.story.clockString(), ev: __game.story.currentId, done: [...__game.story.done].join(','), fin: __game.story.finished, err: __game.errors.slice(0, 5) }));
  if (i % 3 == 0 || s.fin || s.err.length) console.log(JSON.stringify(s));
  if (s.fin || s.err.length) break;
}
await shot('t2_end'); console.log(JSON.stringify(await ev(() => ({ flags: __game.events.flags, inv: __game.inventory.toJSON(), endcard: document.querySelector('.end-card').className })))); console.log(logs.slice(0, 20)); await b.close();
