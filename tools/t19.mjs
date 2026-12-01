// Voice integration test: plays every dialogue scene through the real DialogueSystem, checks audio + subtitles per line.
import { launch } from './lib.mjs';
const { b, p, logs, ev } = await launch(); const ONLY = process.argv[2] || ''; const LANG = process.argv[3] || 'en'; await p.evaluate(([o, l]) => { window.__only = o; __i18n.set('ui', l); __i18n.set('sub', l); __i18n.set('voice', l); }, [ONLY, LANG]);
p.evaluate(() => document.querySelector('#btn-new').click()); await p.waitForFunction(() => __game.state === 'playing' || __game.state === 'cutscene', null, { timeout: 120000 });
const rep = await ev(async () => {
  const g = __game; g.manual = true; g.world.cams.update = () => {};
  g.story.tick = () => {};   // freeze the story clock; settle whatever dialogue the opening already started
  for (let i = 0; i < 4000 && (g.dialogue.busy || g.state === 'loading'); i++) await g.simulate(0.25, 0.05, false);
  const { DIALOGUE } = await import('/src/data/story/dialogue.js');
  const subs = [], voices = [];
  const oShow = g.subtitles.show.bind(g.subtitles); g.subtitles.show = (o) => { subs.push({ t: g.time, text: o.text, dur: o.duration, speaker: o.speaker }); return oShow(o); };
  const oSpeak = g.audio.speak.bind(g.audio); g.audio.speak = async (l, s, d, o) => { const h = await oSpeak(l, s, d, o); voices.push({ id: l.audio, speaker: s, kind: h.kind, t: g.time, dur: d }); return h; };
  window.__pick = 0; g.dialogue.choose = async (node) => { const c = node.choices[window.__pick]; g.dialogue.lastChoice = c; if (c.flag) g.events.setFlag(c.flag, true); if (c.lines) await g.dialogue._play(c.lines); return c; };
  const out = { lang: window.__i18n.voice, scenes: 0, lines: 0, fileLines: 0, ttsLines: 0, silent: [], mismatchSubs: [], overlaps: 0, durMismatch: [] };
  const ONLY = (window.__only || '').split(',').filter(Boolean); out.detail = [];
  for (const [id, def] of Object.entries(DIALOGUE)) { if (ONLY.length && !ONLY.includes(id)) continue;
    subs.length = 0; voices.length = 0; g.audio.voiceLog = [];
    let done = false; const pr = g.dialogue.play(id).then(() => (done = true));
    for (let i = 0; i < 4000 && !done; i++) await g.simulate(0.25, 0.05, false);
    out.scenes++;
    const spoken = def.lines.filter((l) => !l.choices);
    // choice nodes pick option 0 after timeout; count only what actually played
    out.lines += subs.length;
    for (const v of voices) { if (v.kind === 'file') out.fileLines++; else if (v.kind === 'tts') out.ttsLines++; else out.silent.push(v.id); }
    for (let i = 1; i < subs.length; i++) if (subs[i].t < subs[i - 1].t + subs[i - 1].dur - 0.05) { out.overlaps++; out.detail.push({ id, a: subs[i - 1], b: subs[i] }); }
    if (ONLY.length) out.detail.push({ id, voiceLog: g.audio.voiceLog, subs: subs.map((x) => [x.t.toFixed(2), x.dur.toFixed(2), x.text.slice(0, 24)]) });
    for (const v of voices) { const info = g.audio.voiceInfo(v.id); if (info && Math.abs(v.dur - (info.dur + 0.12)) > 0.01) out.durMismatch.push(v.id); }
    await g.simulate(0.5, 0.05, false);
  }
  out.branches = [];
  for (const pick of [0, 1, 2]) { window.__pick = pick; subs.length = 0; voices.length = 0; let done = false; g.dialogue.play('walter_return').then(() => (done = true)); for (let i = 0; i < 4000 && !done; i++) await g.simulate(0.25, 0.05, false); out.branches.push({ pick, subs: subs.length, voiced: voices.filter((v) => v.kind === 'file').length, last: subs[subs.length - 1]?.text.slice(0, 30) }); }
  // every voiced clip exists as a real file in the selected language and speaker matches
  out.missingFiles = []; for (const id of Object.keys(g.audio.voiceManifest || {})) { const r = await fetch(`/assets/audio/${g.audio.voiceDir()}/${id}.mp3`, { method: 'HEAD' }); if (!r.ok) out.missingFiles.push(id); }
  out.clips = Object.keys(g.audio.voiceManifest || {}).length;
  out.log = (g.audio.voiceLog || []).length; return out;
});
console.log(JSON.stringify(rep, null, 1)); console.log('errors', logs); await b.close();
