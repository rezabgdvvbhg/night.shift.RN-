/**
 * Input abstraction. Gameplay systems only react to logical actions; the keyboard/mouse path and the touch path both end here.
 * Keyboard events remain the single transport the existing systems listen to (so Windows behaviour is untouched); the touch UI calls press/hold/move/look.
 */
export const ACTIONS = {
  MOVE_FORWARD: 'KeyW', MOVE_BACKWARD: 'KeyS', MOVE_LEFT: 'KeyA', MOVE_RIGHT: 'KeyD', RUN: 'ShiftLeft', CROUCH: 'KeyC', INTERACT: 'KeyE', FLASHLIGHT: 'KeyF',
  PHONE: 'KeyQ', PAUSE: 'Escape', CANCEL: 'Escape', CONFIRM: 'Enter', SKIP_CUTSCENE: 'Space'
};
export class InputManager {
  constructor(game) { this.game = game; this.held = new Set(); this.move = { x: 0, y: 0 }; }
  _key(code, down) { window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true })); }
  press(action) { const c = ACTIONS[action]; if (!c) return; this._key(c, true); setTimeout(() => this._key(c, false), 60); }
  hold(action, on) { const c = ACTIONS[action]; if (!c) return; if (on && !this.held.has(c)) { this.held.add(c); this._key(c, true); } else if (!on && this.held.has(c)) { this.held.delete(c); this._key(c, false); } }
  /** Analog movement, x = strafe (-1..1), y = forward (-1..1, up on the stick = forward is -y). */
  setMove(x, y) { this.move.x = x; this.move.y = y; }
  /** Camera look in pixels; sensitivity comes from the mobile settings. */
  look(dx, dy, sens = 1) {
    const p = this.game.player; if (!p || !this.game.canControl()) return; const s = (this.game.settings.mobile?.lookSens ?? 1) * sens * 0.0042;
    p.yaw -= dx * s; p.pitch = Math.max(-1.45, Math.min(1.45, p.pitch - dy * s * (this.game.settings.invertY ? -1 : 1)));
  }
  releaseAll() { for (const c of [...this.held]) this._key(c, false); this.held.clear(); this.setMove(0, 0); }
}
