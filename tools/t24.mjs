import { launch } from './lib.mjs';
const { b, p, logs, shot, ev } = await launch();
await ev(() => { __i18n.set('ui', 'fa'); __i18n.set('sub', 'fa'); __i18n.set('voice', 'fa'); });
await shot('t24_menu');
await ev(() => document.querySelector('#btn-settings')?.click() || [...document.querySelectorAll('.menu-btn')].find((x) => /تنظیمات|Settings/.test(x.textContent))?.click());
await shot('t24_settings');
await ev(() => { document.querySelectorAll('.sheet.on').forEach((s) => s.classList.remove('on')); document.querySelector('#btn-help')?.click(); });
await shot('t24_help');
await ev(() => { document.querySelectorAll('.sheet.on').forEach((s) => s.classList.remove('on')); });
p.evaluate(() => document.querySelector('#btn-new').click()); await p.waitForFunction(() => __game.state === 'playing' || __game.state === 'cutscene', null, { timeout: 120000 });
await ev(async () => { const g = __game; g.manual = true; document.querySelector('#title-card') && (document.querySelector('#title-card').style.display = 'none'); await g.simulate(8, 0.1, false); });
await shot('t24_play');
await ev(() => { __game.audio.ready = __game.audio.ready; });
await ev(async () => { __game.dialogue.play([{ speaker: 'tara', text: 'x', audio: 'tara_handoff_01', emotion: 'happy' }]); await __game.simulate(2, 0.1, true); });
await shot('t24_sub');
console.log(JSON.stringify({ misses: [...__i18n_misses()] }));
function __i18n_misses() { return []; }
const misses = await ev(() => [...__i18n.misses]); console.log(JSON.stringify(misses, null, 0)); console.log(logs); await b.close();
