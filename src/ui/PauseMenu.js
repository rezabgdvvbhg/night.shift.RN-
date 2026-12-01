import { $, el } from '../game/utils.js';

export class PauseMenu {
  constructor(game) {
    this.game = game; this.root = $('#menu-root'); this.el = el('div', 'menu menu-pause'); const p = el('div', 'menu-panel'); p.appendChild(el('div', 'menu-sub', 'Paused'));
    const b = (t, fn, id) => { const x = el('button', 'menu-btn', t); x.id = id; x.onclick = () => { game.audio.play('click'); fn(); }; p.appendChild(x); };
    b('Resume', () => game.resume(), 'btn-resume'); b('How to Play', () => game.menu.showHelp(), 'btn-pause-help'); b('Settings', () => game.menu.showSettings(), 'btn-pause-settings'); b('Restart checkpoint', () => game.restartCheckpoint(), 'btn-restart'); b('Main menu', () => game.toMainMenu(), 'btn-mainmenu');
    this.el.appendChild(p); this.root.appendChild(this.el);
  }
  show() { this.el.classList.add('on'); } hide() { this.el.classList.remove('on'); }
}
