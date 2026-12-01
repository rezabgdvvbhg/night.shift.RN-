import { launch } from './lib.mjs';
const { b, p, logs, ev } = await launch();
p.evaluate(() => document.querySelector('#btn-new').click()); await p.waitForFunction(() => __game.state === 'playing' || __game.state === 'cutscene', null, { timeout: 120000 });
const labels = await ev(() => { const g = __game; const out = new Set(); for (const d of g.interactions.defs.values()) { try { const l = typeof d.label === 'function' ? d.label(g) : d.label; if (l) out.add(l); } catch (e) { out.add('ERR ' + d.id); } } return [...out]; });
const fa = await ev((L) => { __i18n.set('ui', 'fa'); return L.filter((l) => __i18n.lookup(l) === l); }, labels);
// objectives / toasts from the story
const story = await ev(() => { const out = []; const g = __game; const s = JSON.stringify(Object.keys(g.story.constructor.prototype)); return s; });
console.log('UNTRANSLATED LABELS', JSON.stringify(fa)); console.log(logs); await b.close();
