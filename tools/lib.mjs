import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW_PATH || 'playwright');
export async function launch(url = 'http://localhost:5173/?nointro') {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }); await ctx.addInitScript(() => { try { if (!localStorage.getItem('nightshift.settings.v1')) localStorage.setItem('nightshift.settings.v1', JSON.stringify({ platform: 'windows', qualityMode: 'medium' })); } catch (e) { /* ignore */ } }); const p = await ctx.newPage();
  const logs = []; p.on('console', (m) => { if (m.type() === 'error') logs.push(m.text()); }); p.on('pageerror', (e) => logs.push('PAGEERROR: ' + e.stack));
  await p.goto(url); await p.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 90000 });
  return { b, p, logs, shot: (n) => p.screenshot({ path: `shots/${n}.png`, timeout: 180000 }), ev: (f, a) => p.evaluate(f, a) };
}
