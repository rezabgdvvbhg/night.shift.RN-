import { launch } from './lib.mjs';
const { b, p, logs, shot, ev } = await launch();
await ev(() => { __game.manual = true; __game.world.cams.update = () => {}; });
await shot('t8_menu'); await p.click('#btn-settings'); await p.waitForTimeout(400); await shot('t8_settings');
await p.fill('#set-sensitivity', '1.5').catch(() => {}); await p.selectOption('#set-quality', 'low'); await p.evaluate(() => document.querySelector('.sheet.on .menu-btn').click());
await p.click('#btn-credits'); await p.waitForTimeout(300); await shot('t8_credits'); await p.evaluate(() => document.querySelector('.sheet.on .menu-btn').click());
await p.click('#btn-new'); await ev(() => __game.simulate(9, 0.05, false));
await p.keyboard.press('Escape'); await p.waitForTimeout(300); console.log('after Esc', await ev(() => __game.state)); await shot('t8_pause');
await p.click('#btn-resume'); console.log('after resume', await ev(() => __game.state));
console.log('settings', await ev(() => JSON.stringify({ q: __game.settings.quality, s: __game.settings.sensitivity, ls: localStorage.getItem('nightshift.settings.v1') })));
// flashlight + sprint + crouch keys
await ev(() => { __game.player.keys.add('ShiftLeft'); __game.player.keys.add('KeyW'); return __game.simulate(2, 0.05, false); });
await p.keyboard.press('KeyF'); console.log('flashlight', await ev(() => __game.player.flashlightOn));
console.log('errors', await ev(() => __game.errors), logs); await b.close();
