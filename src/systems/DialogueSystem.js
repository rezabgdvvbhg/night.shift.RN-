import { I18n } from '../i18n/I18n.js';
import { DIALOGUE } from '../data/story/dialogue.js';
import { DISPLAY_NAME } from '../data/story/cast.js';
import { $, el } from '../game/utils.js';

/** Data-driven dialogue: speaker, text, emotion, audio id, duration, animation, camera, pauses, choices. Subtitles for every spoken line. */
export class DialogueSystem {
  constructor(game) { this.game = game; this.busy = false; this.depth = 0; this.choiceRoot = $('#choice-root'); this.log = []; this.current = null; this.pendingChoice = null; this.lastChoice = null; this.queue = Promise.resolve(); }
  nameOf(key) {
    const g = this.game;
    if (key === 'walter' && !g.events.flags.walter_identified) return 'Man in the gray coat';
    return DISPLAY_NAME[key] ?? key;
  }
  estimate(text) { const words = text.trim().split(/\s+/).length; const pauses = (text.match(/[.!?…]/g) || []).length * 0.35 + (text.match(/[,;:—]/g) || []).length * 0.18; return Math.max(1.5, 0.45 + words * 0.36 + pauses); }
  wait(s) { return this.game.wait(s); }
  /** Public entry: dialogues are queued so two scenes (two voices) can never run at the same time. */
  play(idOrLines) { const run = this.queue.then(() => this._play(idOrLines)); this.queue = run.catch(() => {}); return run; }
  async _play(idOrLines) {
    const def = typeof idOrLines === 'string' ? DIALOGUE[idOrLines] : { lines: idOrLines };
    if (!def) { console.warn('[dialogue] missing', idOrLines); return; }
    await this.game.audio.loadVoiceManifest();
    this.game.audio.preloadVoices((def.lines || []).flatMap((n) => (n.choices ? [] : [n.audio])));
    this.depth++; this.busy = true; this.game.events.emit('dialogue:start', idOrLines);
    try { for (const node of def.lines) { if (node.choices) await this.choose(node); else await this.line(node); } }
    finally { this.depth--; if (this.depth <= 0) { this.busy = false; this.depth = 0; } this.game.events.emit('dialogue:end', idOrLines); }
  }
  /** One-off inner thought of Daniel. */
  thought(text) { return this.play([{ speaker: 'daniel', text, inner: true }]); }
  async line(l) {
    const g = this.game, clip = g.audio.voiceDur(l.audio), dur = clip != null ? clip + 0.12 : (l.duration ?? this.estimate(l.text));   // real recording length drives subtitle + lip-sync timing
    if (l.setFlag) g.events.setFlag(l.setFlag, true);
    const npc = g.characters.get(l.speaker);
    const visibleNpc = npc && npc.visible && l.speaker !== 'daniel' && l.speaker !== 'caller' ? npc : null;
    this.current = l; this.log.push({ speaker: l.speaker, text: l.text, t: g.story?.minutes });
    if (!g.fast) {
      g.subtitles.show({ speaker: I18n.speaker(this.nameOf(l.speaker)), text: I18n.line(l), duration: dur, thought: !!l.inner });
      if (visibleNpc) { visibleNpc.say(l, dur); if (!visibleNpc.path.length && l.look !== false && !visibleNpc.sitSpot) visibleNpc.faceToward('player'); }
      if (l.speaker === 'caller' || l.inner) { /* phone voice / thought: no lip sync */ }
      if (l.camera) g.cam.moveTo(l.camera.pose, l.camera.dur ?? 1);
      // inner thoughts are voiced too when a recording exists
      if (!l.inner || g.audio.voiceInfo(l.audio)) g.audio.speak(l, l.speaker, dur, { phone: l.speaker === 'caller', pos: visibleNpc ? { x: visibleNpc.root.position.x, y: 1.5, z: visibleNpc.root.position.z } : null });
      if (l.sfx) g.audio.play(l.sfx);
      if (l.act) await this.act(l.act, npc);
    }
    await this.wait(dur);
    if (!g.fast) { g.subtitles.clear(); visibleNpc?.stopSay(); if (visibleNpc && l.emotion && l.emotion !== 'neutral') visibleNpc.face.set(visibleNpc.face.baseName || 'neutral', { speed: 4 }); }
    this.current = null; await this.wait(l.pause ?? 0.22);
  }
  async act(a, npc) { if (a.sfx) this.game.audio.play(a.sfx); if (npc && a.pose) npc.pose(a.pose[0], a.pose[1]); if (a.flag) this.game.events.setFlag(a.flag, true); }
  choose(node) {
    const g = this.game; const box = this.choiceRoot; box.innerHTML = ''; g.events.emit('dialogue:choice', node);
    return new Promise((resolve) => {
      const pick = async (i) => { cleanup(); const c = node.choices[i]; this.lastChoice = c; if (c.flag) g.events.setFlag(c.flag, true); g.events.emit('dialogue:picked', c); if (c.lines) await this._play(c.lines); resolve(c); };
      const onKey = (e) => { const n = Number(e.key); if (n >= 1 && n <= node.choices.length) pick(n - 1); };
      const cleanup = () => { window.removeEventListener('keydown', onKey); box.innerHTML = ''; clearTimeout(timer); };
      node.choices.forEach((c, i) => { const d = el('div', 'choice', `<b>${i + 1}</b>${I18n.choice(c.text)}`); d.onclick = () => pick(i); box.appendChild(d); });
      window.addEventListener('keydown', onKey);
      const timer = setTimeout(() => pick(0), (g.fast ? 0 : (node.timeout ?? 25) * 1000));  // never block the story forever
      if (g.fast) pick(0);
    });
  }
}
