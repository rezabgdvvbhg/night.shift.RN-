import { launch } from './lib.mjs';
const { b, p, logs, shot, ev } = await launch();
await ev(() => { __game.manual = true; });
await p.click('#btn-new'); 
const st = () => ev(() => ({ st: __game.state, min: __game.story.clockString(), ev: __game.story.currentId, err: __game.errors.slice(0,5), subs: document.querySelector('#subtitle-root').innerText, objective: document.querySelector('#objective').innerText, flags: Object.keys(__game.events.flags).join(',') }));
for (let i = 0; i < 8; i++) { await ev(() => __game.simulate(5)); console.log(JSON.stringify(await st())); if (i == 1) await shot('t1_a'); }
await shot('t1_b'); console.log(logs.slice(0, 20)); await b.close();
