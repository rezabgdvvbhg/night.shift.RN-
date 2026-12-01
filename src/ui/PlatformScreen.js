import { I18n } from '../i18n/I18n.js';
/** First-run device question (after loading, before the main menu). The player's choice is saved and always wins over detection. */
const ICON_PC = '<svg viewBox="0 0 64 64" width="64" height="64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="9" width="52" height="34" rx="3"/><path d="M22 54h20M32 43v11"/><path d="M15 17h18M15 24h26" opacity=".5"/></svg>';
const ICON_PHONE = '<svg viewBox="0 0 64 64" width="64" height="64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="17" y="5" width="30" height="54" rx="5"/><path d="M28 52h8"/><circle cx="32" cy="29" r="7" opacity=".5"/></svg>';
export class PlatformScreen {
  constructor(game) { this.game = game; }
  ask() {
    const g = this.game, suggest = g.platform.suggest();
    return new Promise((resolve) => {
      const r = document.createElement('div'); r.id = 'platform-screen';
      r.innerHTML = `<div class="ps-lang"><button type="button" data-l="en">EN</button><button type="button" data-l="fa">فارسی</button></div>
        <div class="ps-title">Which device are you using?</div>
        <div class="ps-cards">
          <button type="button" class="ps-card" data-p="windows">${ICON_PC}<div class="ps-name">Windows PC</div><div class="ps-desc">Keyboard & mouse</div>${suggest === 'windows' ? '<div class="ps-tag">Suggested</div>' : ''}</button>
          <button type="button" class="ps-card" data-p="mobile">${ICON_PHONE}<div class="ps-name">Mobile / Android</div><div class="ps-desc">Touchscreen controls</div>${suggest === 'mobile' ? '<div class="ps-tag">Suggested</div>' : ''}</button>
        </div><div class="ps-foot">You can change this later in Settings.</div>`;
      document.getElementById('app').appendChild(r); I18n.rescan?.();
      for (const b of r.querySelectorAll('.ps-lang button')) b.onclick = () => { I18n.set('ui', b.dataset.l); I18n.set('sub', b.dataset.l); g.saveSettings(); r.classList.toggle('fa', b.dataset.l === 'fa'); };
      r.classList.toggle('fa', I18n.ui === 'fa');
      for (const b of r.querySelectorAll('.ps-card')) b.onclick = () => { g.platform.set(b.dataset.p); r.classList.add('out'); setTimeout(() => { r.remove(); resolve(b.dataset.p); }, 350); g.mobileControls?.refresh(); if (b.dataset.p === 'mobile') g.requestFullscreenSafe?.(); };
    });
  }
}
