import { $, el } from '../game/utils.js';
import { hint as mobHint } from '../systems/Platform.js';

/** Smartphone message screen (story messages + final message from Tara). messages: [{from, text, me?, image?:canvas, time}] */
export class PhoneUI {
  constructor(game) {
    this.game = game; this.root = $('#phone-root'); this.open_ = false; this.res = null; this.canClose = true;
    window.addEventListener('keydown', (e) => { if (this.open_ && this.canClose && ['Escape', 'KeyE', 'KeyQ', 'Space', 'Enter'].includes(e.code)) { e.preventDefault(); this.close(); } });
  }
  open(messages, { header = 'Messages', footer = 'E / Esc: close', canClose = true, reveal = 0 } = {}) {
    this.root.innerHTML = ''; const ph = el('div', 'phone'); ph.appendChild(el('div', 'ph-top', header)); const body = el('div', 'ph-body'); ph.appendChild(body); this.foot = el('div', 'ph-foot', mobHint(footer)); ph.appendChild(this.foot); this.root.appendChild(ph);
    this.body = body; this.canClose = canClose; this.root.classList.add('on'); this.open_ = true; this.game.setState('phone'); this.game.audio.play('click');
    const add = (m) => { const d = el('div', 'msg' + (m.me ? ' me' : '')); if (m.from) d.appendChild(el('span', 'from', `${m.from}${m.time ? ' · ' + m.time : ''}`)); if (m.text) d.appendChild(document.createTextNode(m.text)); if (m.image) { const c = document.createElement('canvas'); c.width = m.image.width; c.height = m.image.height; c.getContext('2d').drawImage(m.image, 0, 0); d.appendChild(c); } body.appendChild(d); body.scrollTop = 1e6; this.game.audio.play('text_buzz', { volume: 0.2 }); };
    return new Promise((res) => { this.res = res; if (reveal > 0) { let i = 0; const next = () => { if (!this.open_ || i >= messages.length) return; add(messages[i++]); setTimeout(next, reveal * 1000); }; next(); } else messages.forEach(add); });
  }
  close() { if (!this.open_) return; this.open_ = false; this.root.classList.remove('on'); const r = this.res; this.res = null; this.game.setState(this.game.returnState || 'playing'); r?.(); }
  forceClose() { this.canClose = true; this.close(); }
}
