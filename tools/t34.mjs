import { launch } from './lib.mjs';
const { b, p, logs, shot, ev } = await launch(); const out = {};
for (const lang of ['en', 'fa']) {
  await ev((l) => { __game.settings.master = 0.8; const I = window.__I18N; }, lang);
  if (lang === 'fa') { await p.evaluate(() => { const s = document.getElementById('set-uiLang'); s.value = 'fa'; s.dispatchEvent(new Event('change')); }); await p.waitForTimeout(500); }
  await ev(() => { const g = __game; g.manual = false; g.menu.hide(); g.menu.showEnd('NIGHT SHIFT', ['10:01 PM  ·  10/14/2019', 'Nobody came in.'], () => {}); });
  await shot('t34_end_' + lang);
  await p.waitForSelector('#credits-roll', { timeout: 30000 }); out.autoStart = true; await p.waitForTimeout(3500); await shot('t34_c1_' + lang);
  out['skipShown_' + lang] = await p.evaluate(() => document.querySelector('.cr-skip').classList.contains('on'));
  await p.waitForTimeout(6000); await shot('t34_c2_' + lang);
  out['audio_' + lang] = await p.evaluate(() => { const a = [...document.querySelectorAll('audio')]; return { master: __game.settings.master, roll: !!document.getElementById('credits-roll') }; });
  out['names_' + lang] = await p.evaluate(() => [...document.querySelectorAll('.cr-name')].map((e) => e.textContent));
  out['roles_' + lang] = await p.evaluate(() => [...document.querySelectorAll('.cr-role')].slice(0, 4).map((e) => e.textContent));
  await p.click('.cr-skip'); await p.waitForFunction(() => !document.getElementById('credits-roll'), null, { timeout: 8000 }); out['afterSkip_' + lang] = await p.evaluate(() => ({ menuBtn: !!document.querySelector('#btn-end-menu'), creditsBtn: !!document.querySelector('#btn-end-credits'), endOn: document.querySelector('.end-card').classList.contains('on') }));
  await shot('t34_after_' + lang); await ev(() => document.querySelector('.end-card').classList.remove('on'));
}
console.log(JSON.stringify(out, null, 1)); console.log('ERR', logs.slice(0, 5)); await b.close();
