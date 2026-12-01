import { $ } from '../game/utils.js';
import { hint } from '../systems/Platform.js';

export class HUD {
  constructor(game) {
    this.game = game; this.root = $('#hud'); this.prompt = $('#prompt'); this.cross = $('#crosshair'); this.obj = $('#objective'); this.clock = $('#clock'); this.toastEl = $('#toast'); this.notifyEl = $('#phone-notify');
    this._toastT = null; this._notifyT = null; this.lastPrompt = null;
  }
  show(on) { this.root.classList.toggle('on', on); }
  setPrompt(text) {
    if (text === this.lastPrompt) return; this.lastPrompt = text;
    if (text) { this.prompt.innerHTML = `<b>E</b>${text}`; this.prompt.classList.add('on'); this.cross.classList.add('active'); } else { this.prompt.classList.remove('on'); this.cross.classList.remove('active'); }
  }
  setObjective(text) { if (text) { this.obj.textContent = text; this.obj.classList.add('on'); } else this.obj.classList.remove('on'); this.currentObjective = text || ''; }
  setClock(str) { this.clock.textContent = str; this.clock.classList.toggle('on', !!str); }
  toast(text, sec = 3) { text = hint(text); this.toastEl.textContent = text; this.toastEl.classList.add('on'); clearTimeout(this._toastT); this._toastT = setTimeout(() => this.toastEl.classList.remove('on'), sec * 1000); this.lastToast = text; }
  notify(text, sec = 6) { this.notifyEl.textContent = text; this.notifyEl.classList.add('on'); clearTimeout(this._notifyT); if (sec > 0) this._notifyT = setTimeout(() => this.notifyEl.classList.remove('on'), sec * 1000); }
  hideNotify() { this.notifyEl.classList.remove('on'); }
}
