import { launch } from './lib.mjs';
const { b, p, logs, shot, ev } = await launch();
await p.click('#btn-help'); await new Promise(r => setTimeout(r, 400)); await shot('t18_help');
console.log('help visible', await ev(() => !!document.querySelector('#help-body') && getComputedStyle(document.querySelector('#help-body').parentElement).display));
await p.click('#help-body ~ *', { timeout: 2000 }).catch(() => {});
await p.evaluate(() => document.querySelector('#help-body .menu-btn').click());
await p.click('#btn-new'); await ev(async () => { __game.manual = true; await __game.simulate(3, 0.1, true); __game.pause(); });
await p.click('#btn-pause-help'); await new Promise(r => setTimeout(r, 300)); await shot('t18_pausehelp');
console.log(logs, await ev(() => __game.errors)); await b.close();
