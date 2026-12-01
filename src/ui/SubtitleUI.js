import { $, el } from '../game/utils.js';

/** Subtitles: speaker name, per-word reveal synchronized to the line's duration (punctuation adds pause weight), cleared when the line ends. */
export class SubtitleUI {
  constructor(game) { this.game = game; this.root = $('#subtitle-root'); this.cur = null; this.history = []; }
  show({ speaker, text, duration, thought = false }) {
    this.clear();
    const box = el('div', 'subtitle' + (thought ? ' thought' : '')); if (speaker) box.appendChild(el('span', 'spk' + (thought ? ' inner' : ''), speaker));
    const words = text.split(/(\s+)/); const spans = []; let weightTotal = 0; const weights = [];
    for (const w of words) { if (/^\s+$/.test(w) || !w) { box.appendChild(document.createTextNode(w)); continue; } const s = el('span', 'w', w); box.appendChild(s); spans.push(s); const wt = Math.max(1, w.replace(/[^\w']/g, '').length) + (/[.!?…]$/.test(w) ? 5 : /[,;:—-]$/.test(w) ? 2.5 : 0); weights.push(wt); weightTotal += wt; }
    this.root.appendChild(box); let acc = 0; const times = weights.map((wt) => { const t = acc / weightTotal; acc += wt; return t * 0.92; });
    this.cur = { box, spans, times, t: 0, duration }; this.history.push({ speaker, text }); if (this.history.length > 200) this.history.shift();
    this.lastText = text; this.lastSpeaker = speaker;
  }
  update(dt) {
    const c = this.cur; if (!c) return; c.t += dt; const k = c.t / c.duration;
    for (let i = 0; i < c.spans.length; i++) if (k >= c.times[i]) c.spans[i].classList.add('on');
  }
  clear() { if (this.cur) { this.cur.box.remove(); this.cur = null; } }
}
