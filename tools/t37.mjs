import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)(process.env.PW_PATH || 'playwright');
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const c = await b.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36' });
await c.addInitScript(() => { try { localStorage.setItem('nightshift.settings.v1', JSON.stringify({ platform: 'mobile' })); } catch (e) {} });
const p = await c.newPage(); await p.goto('http://localhost:5173/?nointro'); await p.waitForFunction(() => window.__game && __game.state === 'menu', null, { timeout: 120000 }); await p.waitForTimeout(800);
console.log(await p.evaluate(() => ({ mcOn: document.getElementById('mc').classList.contains('on'), vis: [...document.querySelectorAll('.mc-el')].filter((e) => e.offsetParent).map((e) => e.dataset.id), bodyMode: document.body.className, introEl: !!document.querySelector('#intro'), skipTexts: [...document.querySelectorAll('*')].filter((e) => e.children.length === 0 && /SKIP/.test(e.textContent) && e.offsetParent).map((e) => e.className + '|' + e.textContent) })));
await b.close();
