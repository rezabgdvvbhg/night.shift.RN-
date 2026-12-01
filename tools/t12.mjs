import { launch } from './lib.mjs';
const { b, p, logs, shot, ev } = await launch();
await ev(() => { __game.manual = true; __game.world.cams.update = () => {}; });
await p.click('#btn-new');
await ev(async () => { const g = __game; g.fast = true; for (let i = 0; i < 400 && !g.events.flag('tara_gone'); i++) await g.simulate(0.5, 0.1, false); g.fast = false; await g.simulate(1, 0.1, false); });
const st = () => ev(() => ({ s: __game.state, flags: Object.keys(__game.events.flags).filter((k) => k.startsWith('mg_')), busy: __game.dialogue.busy, ob: !!document.querySelector('#mg-root.on') }));
console.log('ready', await st());
const T = async (n) => { await ev(async () => { await __game.simulate(8, 0.2, false); }); await ev((n) => { __game.interactions.activate(n); }, n); };
const wait = (ms = 200) => p.waitForTimeout(ms);
const msg = () => ev(() => document.querySelector('.mg-msg')?.textContent);
// 1 coffee
console.log('A'); await T('coffee'); console.log('B', await st()); await wait(); await shot('mg_coffee0');
const slip = await ev(() => document.querySelector('.mg-help b').textContent);
await p.click('text=1 · Place cup'); await p.click(`.mg-row >> text="${slip}"`);
const band = await ev(() => { const b = document.querySelector('.mg-bar b'); return [parseFloat(b.style.left), parseFloat(b.style.width)]; });
const pour = p.locator('text=3 · Hold to POUR'); const bx = await pour.boundingBox(); await p.mouse.move(bx.x + 10, bx.y + 8); await p.mouse.down();
const target = band[0] + band[1] / 2; // level rises 1.6 per 40ms
await p.waitForFunction((t) => parseFloat(document.querySelector('.mg-bar i').style.width) >= t, target, { timeout: 20000 }); await p.mouse.up(); await wait();
console.log('coffee:', await msg()); await shot('mg_coffee1'); await p.keyboard.press('Escape'); await wait();
console.log('after coffee', await st());
// 2 register
await ev(() => { __game.handlers.counts.register = 1; }); await T('register'); await wait();
const sum = await ev(() => { const rows = [...document.querySelectorAll('.mg-body .mg-help')].map((e) => parseFloat(e.textContent.split('$')[1])); return Math.round(rows.reduce((a, b) => a + b, 0) * 100) / 100; });
await p.keyboard.type(String(sum)); await p.keyboard.press('Enter'); await wait(); console.log('register total', sum, '->', await msg()); await shot('mg_register'); await p.keyboard.press('Escape'); await wait();
// 3 shelves
await ev(() => { __game.handlers.counts.shelf = 1; }); await T('shelf_a'); await wait();
const map = { Chips: 'SNACKS', Pretzels: 'SNACKS', Cola: 'DRINKS', Water: 'DRINKS', Tape: 'HOUSEHOLD', Batteries: 'HOUSEHOLD', Napkins: 'HOUSEHOLD', Soap: 'HOUSEHOLD', 'Candy bar': 'SNACKS', Crackers: 'SNACKS', 'Iced tea': 'DRINKS', Juice: 'DRINKS' };
const names = await ev(() => [...document.querySelectorAll('.mg-body .mg-tile')].map((e) => e.textContent));
await p.click('.mg-shelf >> nth=0'); console.log('no-pick msg:', await msg());
for (const n of names) { await p.click(`.mg-tile >> text="${n}"`); await p.click(`.mg-shelf:has(h4:text-is("${map[n]}"))`); }
console.log('shelves:', await msg()); await shot('mg_shelves'); await p.keyboard.press('Escape'); await wait();
// 4 delivery
await T('delivery'); await wait();
const rows = await ev(() => [...document.querySelectorAll('.mg-body .mg-row')].map((r) => { const t = r.textContent; const n = +t.match(/note: (\d+)/)[1], bx = +t.match(/box: (\d+)/)[1]; return n === bx; }));
for (let i = 0; i < rows.length; i++) await p.locator('.mg-body .mg-row').nth(i).locator(rows[i] ? 'text=OK' : 'text=MISMATCH').click();
await p.click('text=Submit report'); console.log('delivery:', await msg()); await shot('mg_delivery'); await p.keyboard.press('Escape'); await wait();
// 6 cleaning (spill appears after receipt_truck; force visible)
await ev(() => { __game.world.props.spill.visible = true; }); await T('spill'); await wait();
const cv = await p.locator('canvas.mg-cv').boundingBox();
await p.mouse.move(cv.x + 5, cv.y + 5); await p.mouse.down();
for (let y = 0; y < 14; y++) { await p.mouse.move(cv.x + 5, cv.y + 10 + y * 18, { steps: 2 }); await p.mouse.move(cv.x + cv.width - 5, cv.y + 10 + y * 18, { steps: 18 }); }
await p.mouse.up(); await wait(); console.log('cleaning:', await msg()); await shot('mg_clean'); await p.keyboard.press('Escape'); await wait();
console.log('spill visible after', await ev(() => __game.world.props.spill.visible));
// 7 telephone
await ev(() => { __game.handlers.counts.phone_silent = 1; }); await T('phone'); await wait(); await p.click('text=Store recording'); console.log('phone:', await msg(), await ev(() => document.querySelector('.mg-disp').textContent)); await shot('mg_phone'); await p.keyboard.press('Escape'); await wait();
console.log('final', await st(), 'errors', logs, await ev(() => __game.errors));
await b.close();
