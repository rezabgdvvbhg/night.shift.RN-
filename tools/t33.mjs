// Cross-platform startup + touch test. Desktop (fresh profile) then Android-like touch device (landscape, hasTouch).
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)(process.env.PW_PATH || 'playwright');
const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'];
const b = await chromium.launch({ args }); const out = {}; const errs = [];
const mkpage = async (opts) => { const c = await b.newContext(opts); const p = await c.newPage(); p.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); return { c, p }; };
const shot = (p, n) => p.screenshot({ path: `shots/${n}.png`, timeout: 120000 });
// ---------- A: desktop ----------
{
  const { c, p } = await mkpage({ viewport: { width: 1280, height: 720 } });
  await p.goto('http://localhost:5173/'); await p.waitForSelector('#intro'); await p.waitForTimeout(2200); await shot(p, 't33_intro_mid'); await p.waitForTimeout(1200);
  out.skipVisible = await p.evaluate(() => document.querySelector('.in-skip')?.classList.contains('on') ?? 'gone');
  if (await p.$('.in-skip')) await p.click('.in-skip', { timeout: 3000 }).catch(() => {}); await p.waitForFunction(() => !document.querySelector('#intro'), null, { timeout: 5000 }); out.introSkipped = true;
  await p.waitForSelector('#platform-screen', { timeout: 120000 }); await shot(p, 't33_platform_en');
  await p.click('.ps-lang button[data-l="fa"]'); await p.waitForTimeout(500); await shot(p, 't33_platform_fa');
  out.faTitle = await p.evaluate(() => document.querySelector('.ps-title').textContent); out.faCards = await p.evaluate(() => [...document.querySelectorAll('.ps-name')].map((e) => e.textContent));
  await p.click('.ps-card[data-p="windows"]'); await p.waitForFunction(() => __game.state === 'menu' && document.querySelector('.menu-main.on'), null, { timeout: 10000 });
  out.saved = await p.evaluate(() => JSON.parse(localStorage.getItem('nightshift.settings.v1')).platform); out.bodyMode = await p.evaluate(() => document.body.className);
  out.noTouchUi = await p.evaluate(() => getComputedStyle(document.getElementById('mc')).display);
  out.tier = await p.evaluate(() => [__game.settings.qualityMode, __game.settings.quality, __game.perf.maxTier, __game.perf.dev.gpu]);
  await p.reload(); await p.waitForFunction(() => window.__game && __game.state === 'menu', null, { timeout: 120000 }); out.noAskAfterReload = await p.evaluate(() => !document.querySelector('#platform-screen') && !document.querySelector('#intro'));
  await p.evaluate(() => document.querySelector('#btn-settings').click()); await p.waitForTimeout(400); await shot(p, 't33_settings_desktop');
  out.settingsDesktopVisible = await p.evaluate(() => [...document.querySelectorAll('.sheet-inner .row')].filter((r) => r.offsetParent).map((r) => r.firstChild.textContent));
  await c.close();
}
console.log('A', JSON.stringify(out));
// ---------- B: Android-like ----------
{
  const { c, p } = await mkpage({ viewport: { width: 915, height: 412 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36' });
  await p.goto('http://localhost:5173/'); await p.waitForSelector('#intro'); await p.waitForTimeout(2000); if (await p.$('.in-skip')) await p.tap('.in-skip', { timeout: 3000 }).catch(() => {}); await p.waitForSelector('#platform-screen', { timeout: 120000 });
  out.suggested = await p.evaluate(() => document.querySelector('.ps-tag')?.parentElement.dataset.p); await shot(p, 't33_platform_mobile');
  await p.tap('.ps-card[data-p="mobile"]'); await p.waitForFunction(() => __game.state === 'menu' && document.querySelector('.menu-main.on'), null, { timeout: 10000 });
  out.mobileTier = await p.evaluate(() => [__game.settings.quality, __game.perf.maxTier, __game.renderer.renderer.getPixelRatio()]);
  await shot(p, 't33_menu_mobile');
  await p.tap('#btn-new'); await p.waitForFunction(() => __game.state === 'playing' || __game.state === 'cutscene', null, { timeout: 60000 });
  await p.evaluate(async () => { const g = __game; g.manual = true; g.story.tick = () => {}; g.cam.release(0.01); g.cinematicActive = false; g.setState('playing'); g.player.teleport(4.3, 1.0, Math.PI); await g.simulate(0.5, 0.05, true); });
  await p.waitForTimeout(400); out.ctx = await p.evaluate(() => document.getElementById('mc').dataset.ctx); await shot(p, 't33_play_mobile');
  const cdp = await p.context().newCDPSession(p); const rect = (sel) => p.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }; }, sel);
  const jr = await rect('.mc-joy'); const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  out.visible = await p.evaluate(() => [...document.querySelectorAll('.mc-el')].filter((e) => !e.classList.contains('hide')).map((e) => e.dataset.id));
  // two simultaneous touches: joystick forward (id 1) + camera drag on the right (id 2)
  const pl = () => p.evaluate(() => ({ x: __game.player.pos.x, z: __game.player.pos.z, yaw: __game.player.yaw, mv: { ...__game.input.move } }));
  const p0 = await pl();
  await touch('touchStart', [{ x: jr.x, y: jr.y, id: 1 }, { x: 600, y: 200, id: 2 }]);
  await touch('touchMove', [{ x: jr.x, y: jr.y - jr.w * 0.3, id: 1 }, { x: 600, y: 200, id: 2 }]);
  await touch('touchMove', [{ x: jr.x, y: jr.y - jr.w * 0.3, id: 1 }, { x: 680, y: 200, id: 2 }]);
  await p.evaluate(async () => { await __game.simulate(1.0, 0.05, false); });
  const p1 = await pl(); await shot(p, 't33_touch_move');
  await touch('touchEnd', []); await p.evaluate(async () => { await __game.simulate(0.3, 0.05, false); }); const p2 = await pl();
  out.multitouch = { start: p0, during: p1, after: p2, moved: Math.hypot(p1.x - p0.x, p1.z - p0.z).toFixed(2), yawChanged: +(p1.yaw - p0.yaw).toFixed(3) };
  // interact button + pause + settings editor
  out.interactBtn = await p.evaluate(() => getComputedStyle(document.querySelector('.mc-interact')).display);
  const ir = await rect('.mc-pause'); await touch('touchStart', [{ x: ir.x, y: ir.y, id: 3 }]); await touch('touchEnd', []); await p.waitForTimeout(500); out.pausedByButton = await p.evaluate(() => __game.state);
  await p.evaluate(() => { document.querySelector('#btn-pause-settings').click(); }); await p.waitForTimeout(300); await shot(p, 't33_settings_mobile');
  await p.evaluate(() => document.querySelector('#btn-customize').click()); await p.waitForTimeout(400); await shot(p, 't33_editor');
  const er = await rect('.mc-phone'); await touch('touchStart', [{ x: er.x, y: er.y, id: 4 }]); await touch('touchMove', [{ x: er.x, y: er.y - 28, id: 4 }]); await touch('touchEnd', []);
  await p.waitForTimeout(200); await p.evaluate(() => document.querySelector('.me-save').click()); await p.waitForTimeout(300);
  out.saved = await p.evaluate(() => JSON.parse(localStorage.getItem('nightshift.settings.v1')).mobile); out.editorClosed = await p.evaluate(() => !document.querySelector('.mc-edit.on'));
  await p.reload(); await p.waitForFunction(() => window.__game && __game.state === 'menu', null, { timeout: 120000 });
  out.afterReload = await p.evaluate(() => ({ plat: __game.settings.platform, layoutKept: !!__game.settings.mobile.layout, interact: __game.settings.mobile.layout?.interact }));
  // portrait
  await p.setViewportSize({ width: 412, height: 915 }); await p.waitForTimeout(500); out.portraitGuide = await p.evaluate(() => document.getElementById('orient').classList.contains('on')); await shot(p, 't33_portrait');
  await c.close();
}
console.log(JSON.stringify(out, null, 1)); console.log('ERRORS', errs.slice(0, 8)); await b.close();
