import { launch } from './lib.mjs';
const { b, p, logs, shot, ev } = await launch();
await ev(() => { __game.manual = true; __game.world.cams.update = () => {}; });
await p.click('#btn-new');
const r = await ev(async () => {
  const g = __game; const subs = []; const sfx = [];
  const orig = g.audio.play.bind(g.audio); g.audio.play = (n, o) => { sfx.push(n); return orig(n, o); };
  new MutationObserver(() => { const t = document.querySelector('#subtitle-root')?.innerText; if (t && subs[subs.length - 1] !== t) subs.push(t); }).observe(document.querySelector('#subtitle-root') || document.body, { childList: true, subtree: true, characterData: true });
  g.story.reset(); const { EVENTS } = await import('/src/data/story/events.js'); g.story.done = new Set(EVENTS.filter((e) => e.id !== 'final').map((e) => e.id));
  g.events.setFlag('tara_gone'); g.fast = false; g.story.start();
  for (let i = 0; i < 200 && !g.story.finished; i++) { if (g.state === 'phone') g.closePhone?.() ; await g.simulate(0.5, 0.1, false); }
  return { finished: g.story.finished, subs, sfx: [...new Set(sfx)], state: g.state, end: !!document.querySelector('#end-card.on, #end-card.show, #endcard.on') };
});
console.log(JSON.stringify(r)); console.log(logs, await ev(() => __game.errors)); await b.close();
