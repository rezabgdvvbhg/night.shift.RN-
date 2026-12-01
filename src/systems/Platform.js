import { detectDevice } from './Performance.js';
/**
 * PlatformManager. The player's explicit choice always wins; detection only supplies the initial suggestion
 * (touch capability + pointer type + screen size — never the user-agent alone, because touch laptops and phones with a mouse exist).
 */
export class PlatformManager {
  constructor(game) { this.game = game; this.mode = game.settings.platform || null; this.listeners = []; this.apply(); }
  get isMobile() { return (this.mode || this.suggest()) === 'mobile'; }
  suggest() {
    const d = detectDevice(), coarse = matchMedia('(pointer:coarse)').matches, noHover = matchMedia('(hover:none)').matches, small = Math.min(screen.width, screen.height) < 820;
    return (coarse && noHover && (small || d.mobile)) ? 'mobile' : 'windows';
  }
  set(mode) { this.mode = mode; this.game.settings.platform = mode; this.game.saveSettings(); this.apply(); this.listeners.forEach((f) => f(mode)); }
  onChange(f) { this.listeners.push(f); }
  apply() { const m = this.mode || this.suggest(); document.body.classList.toggle('mode-mobile', m === 'mobile'); document.body.classList.toggle('mode-desktop', m !== 'mobile'); }
}
/** Text that names keys is adapted on touch: "E / Esc: close" -> "✕: close". */
export function hint(s) {
  if (!document.body.classList.contains('mode-mobile') || typeof s !== 'string') return s;
  return s.replace(/E \/ Esc/g, '✕').replace(/Esc \/ E/g, '✕').replace(/Mouse: rotate · Wheel: zoom · R: flip · Tab: next/g, 'Drag: rotate · Pinch: zoom').replace(/Space: skip/g, 'Tap SKIP to skip').replace(/Esc:?/g, '✕');
}
