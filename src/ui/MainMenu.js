import { I18n } from '../i18n/I18n.js';
import { $, el } from '../game/utils.js';
import { Credits } from './Credits.js';

export const RIGHTS_FA = 'تمام حقوق و منافع این بازی متعلق به آقایان رضا علیمحمدی و مهرشاد جمشیدی می‌باشد.';
export const RIGHTS_EN = 'All rights and benefits of this game belong to Reza Alimohammadi and Mehrshad Jamshidi.';

/** Main menu, settings sheet, credits sheet, end card. Pause menu lives in PauseMenu.js and shares the settings sheet. */
export class MainMenu {
  constructor(game) {
    this.game = game; this.root = $('#menu-root');
    this.main = el('div', 'menu menu-main'); const panel = el('div', 'menu-panel');
    panel.appendChild(el('div', 'menu-logo', 'NIGHT SHIFT')); panel.appendChild(el('div', 'menu-sub', "Dale's Stop · Millbrook, Ohio · October 14, 2019"));
    const btn = (t, fn, id) => { const b = el('button', 'menu-btn', t); if (id) b.id = id; b.onclick = () => { game.audio.init(); game.audio.play('click'); fn(); }; panel.appendChild(b); return b; };
    this.newBtn = btn('New Game', () => game.newGame(), 'btn-new'); this.contBtn = btn('Continue', () => game.continueGame(), 'btn-continue'); btn('How to Play', () => this.showHelp(), 'btn-help'); btn('Settings', () => this.showSettings(), 'btn-settings'); btn('Credits', () => this.showCredits(), 'btn-credits'); btn('Exit', () => { window.close(); this.showCredits('You may now close this tab.'); }, 'btn-exit');
    panel.appendChild(el('div', 'menu-warn', 'Content warning: horror, a fatal road accident, police scenes, flashing lights and loud sounds.'));
    this.main.appendChild(panel);
    const foot = el('div', 'menu-foot'); foot.appendChild(el('div', 'rights-fa', RIGHTS_FA)); foot.appendChild(el('div', 'rights-en', RIGHTS_EN)); this.main.appendChild(foot); this.main.appendChild(el('div', 'menu-ver', 'v1.0'));
    this.root.appendChild(this.main);
    this.settings = this.buildSettings(); this.credits = this.buildCredits(); this.help = this.buildHelp(); this.endCard = el('div', 'end-card'); document.getElementById('app').appendChild(this.endCard);
    this.root.append(this.settings, this.credits, this.help); this.roll = new Credits(game);
  }
  refresh() { this.contBtn.disabled = !this.game.saves.has(); }
  show() { this.refresh(); this.main.classList.add('on'); this.game.hud.show(false); }
  hide() { this.main.classList.remove('on'); }
  buildSettings() {
    const s = this.game.settings, sheet = el('div', 'sheet'), inner = el('div', 'sheet-inner'); inner.appendChild(el('h2', null, 'Settings')); const g = this.game;
    const row = (label, ctl, val) => { const r = el('div', 'row'); r.appendChild(el('label', null, label)); r.appendChild(ctl); if (val) r.appendChild(val); inner.appendChild(r); };
    const range = (key, min, max, step, fmt, on) => { const i = el('input'); i.type = 'range'; i.min = min; i.max = max; i.step = step; i.value = s[key]; i.id = 'set-' + key; const v = el('span', 'val', fmt(s[key])); i.oninput = () => { s[key] = Number(i.value); v.textContent = fmt(s[key]); g.saveSettings(); on?.(s[key]); }; return [i, v]; };
    const R = (label, key, min, max, step, fmt, on) => { const [i, v] = range(key, min, max, step, fmt, on); row(label, i, v); };
    R('Mouse sensitivity', 'sensitivity', 0.2, 3, 0.05, (v) => v.toFixed(2)); inner.lastChild.classList.add('desktop-only'); R('Field of view', 'fov', 60, 100, 1, (v) => v + '°', (v) => g.renderer.setFov(v));
    R('Master volume', 'master', 0, 1, 0.01, (v) => Math.round(v * 100) + '%', (v) => g.audio.setVolume('master', v)); R('Music volume', 'music', 0, 1, 0.01, (v) => Math.round(v * 100) + '%', (v) => g.audio.setVolume('music', v)); R('SFX volume', 'sfx', 0, 1, 0.01, (v) => Math.round(v * 100) + '%', (v) => g.audio.setVolume('sfx', v));
    const sel = (id, opts, val, fn) => { const x = el('select'); x.id = id; for (const [v, n] of opts) { const o = el('option', null, n); o.value = v; x.appendChild(o); } x.value = val; x.onchange = () => fn(x.value); return x; };
    row('Graphics quality', sel('set-quality', [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']], s.qualityMode, (v) => { s.qualityMode = v; const q2 = g.perf.resolveInitial(); g.perf.setDyn(1); g.saveSettings(); g.renderer.applyQuality(q2); }));
R('Resolution scaling', 'resScale', 0.5, 1, 0.05, (v) => Math.round(v * 100) + '%', () => g.renderer.resize());
    row('Frame rate', sel('set-fpscap', [['auto', 'Auto'], ['30', '30 FPS'], ['60', '60 FPS']], s.fpsCap, (v) => { s.fpsCap = v; g.saveSettings(); }));
    row('Shadow quality', sel('set-shadows', [['auto', 'Auto'], ['off', 'Off'], ['low', 'Low'], ['high', 'High']], s.shadowQuality, (v) => { s.shadowQuality = v; g.saveSettings(); g.renderer.applyQuality(g.settings.quality); }));
    const gr = el('input'); gr.type = 'checkbox'; gr.id = 'set-grain'; gr.checked = s.grain !== false; gr.onchange = () => { s.grain = gr.checked; g.saveSettings(); g.applyDisplaySettings(); }; row('Film grain', gr);
    const fs = el('input'); fs.type = 'checkbox'; fs.id = 'set-fullscreen'; fs.onchange = () => { if (fs.checked) document.documentElement.requestFullscreen?.(); else document.exitFullscreen?.(); }; document.addEventListener('fullscreenchange', () => { fs.checked = !!document.fullscreenElement; }); row('Fullscreen', fs);
    const inv = el('input'); inv.type = 'checkbox'; inv.id = 'set-invert'; inv.checked = s.invertY; inv.onchange = () => { s.invertY = inv.checked; g.saveSettings(); }; row('Invert mouse (Y)', inv);
    // three independent language choices
    const lang = (label, kind, key) => { const sel = el('select'); sel.id = 'set-' + key; for (const [v, n] of [['en', 'English'], ['fa', 'فارسی']]) { const o = el('option', null, n); o.value = v; sel.appendChild(o); } sel.value = s[key] || 'en'; sel.onchange = () => { I18n.set(kind, sel.value); s[key] = sel.value; g.saveSettings(); if (kind === 'voice') g.audio.stopVoices?.(); }; row(label, sel); };
    lang('Game language', 'ui', 'uiLang'); lang('Subtitle language', 'sub', 'subLang'); lang('Voice language', 'voice', 'voiceLang');
    const ib = el('input'); ib.type = 'checkbox'; ib.id = 'set-intro'; ib.checked = s.introOn !== false; ib.onchange = () => { s.introOn = ib.checked; g.saveSettings(); }; row('Intro animation', ib);
    row('Subtitle size', sel('set-subsize', [['0.85', 'Small'], ['1', 'Normal'], ['1.2', 'Large'], ['1.4', 'Extra large']], String(s.subSize ?? 1), (v) => { s.subSize = Number(v); g.saveSettings(); g.applyDisplaySettings(); }));
    row('Control mode', sel('set-platform', [['windows', 'Windows (keyboard & mouse)'], ['mobile', 'Mobile (touch)']], g.platform.mode || g.platform.suggest(), (v) => { g.platform.set(v); g.mobileControls?.refresh(); g.hud.toast('Control mode changed'); }));
    const kb = el('button', 'menu-btn small', 'Keyboard instructions'); kb.onclick = () => this.showHelp(); row('Controls', kb); inner.lastChild.classList.add('desktop-only');
    // mobile controls section (touch mode only)
    const mh = el('h4', 'mobile-only', 'MOBILE CONTROLS'); inner.appendChild(mh);
    const mrow = (label, ctl, val) => { row(label, ctl, val); inner.lastChild.classList.add('mobile-only'); };
    const mrange = (label, key, min, max, step, fmt) => { const i = el('input'); i.type = 'range'; i.min = min; i.max = max; i.step = step; i.value = s.mobile[key]; i.id = 'set-m-' + key; const v = el('span', 'val', fmt(s.mobile[key])); i.oninput = () => { s.mobile[key] = Number(i.value); v.textContent = fmt(s.mobile[key]); g.saveSettings(); g.mobileControls?.refresh(); }; mrow(label, i, v); };
    const cl = el('button', 'menu-btn small', 'Customize Layout'); cl.id = 'btn-customize'; cl.onclick = () => g.mobileControls?.edit(); mrow('Layout', cl);
    mrow('Layout preset', sel('set-m-preset', [['standard', 'Standard'], ['left', 'Left-handed'], ['compact', 'Compact'], ['custom', 'Custom']], s.mobile.layout ? 'custom' : s.mobile.preset, (v) => { if (v !== 'custom') g.mobileControls?.setPreset(v); }));
    mrange('Joystick sensitivity', 'joySens', 0.6, 1.6, 0.05, (v) => v.toFixed(2)); mrange('Camera sensitivity', 'lookSens', 0.4, 2.5, 0.05, (v) => v.toFixed(2));
    mrange('Button size', 'size', 0.7, 1.5, 0.05, (v) => Math.round(v * 100) + '%'); mrange('Button opacity', 'opacity', 0.3, 1, 0.05, (v) => Math.round(v * 100) + '%');
    const rs = el('button', 'menu-btn small', 'Reset to Default'); rs.onclick = () => { g.mobileControls?.reset(); for (const k of ['joySens', 'lookSens', 'size', 'opacity']) { const i = document.getElementById('set-m-' + k); if (i) { i.value = s.mobile[k]; i.dispatchEvent(new Event('input')); } } const ps = document.getElementById('set-m-preset'); if (ps) ps.value = 'standard'; }; mrow('Controls', rs);
    // (browser text-to-speech option removed: all voices are the supplied recordings; lines without a recording are subtitle-only)
    const back = el('button', 'menu-btn', 'Back'); back.onclick = () => this.hideSettings(); inner.appendChild(back); sheet.appendChild(inner); return sheet;
  }
  showSettings() { this.settings.classList.add('on'); }
  hideSettings() { this.settings.classList.remove('on'); }
  /** In-game user guide (bilingual). Describes controls and systems only; no story content. */
  buildHelp() {
    const sheet = el('div', 'sheet'), inner = el('div', 'sheet-inner help-body'); inner.id = 'help-body'; inner.appendChild(el('h2', null, 'How to Play'));
    const sec = (title, rows) => { inner.appendChild(el('h4', null, title)); for (const [k, v] of rows) { const r = el('div', 'hrow'); r.appendChild(el('span', 'hk', k)); r.appendChild(el('span', 'hv', v)); inner.appendChild(r); } };
    sec('Controls', [['W A S D / Arrows', 'Move'], ['Mouse', 'Look (click the game once to capture the mouse)'], ['Shift', 'Run (while moving forward)'], ['C / Left Ctrl', 'Crouch'], ['E', 'Interact / inspect / close a screen'], ['F', 'Flashlight'], ['Q', 'Check the phone when it buzzes'], ['Esc', 'Pause (settings, restart checkpoint, main menu)'], ['Space / Enter', 'Skip a cutscene']]);
    sec('Goal', [['Objective', 'Work the night shift at the store and follow the objective shown at the top-left. The clock shows the time of night.'], ['Prompts', 'When you look at something you can use, a prompt appears at the centre of the screen.']]);
    sec('Optional activities', [['Coffee, register, shelves, delivery check, spill, telephone', 'Short mini-games you start with E. They are optional, show on-screen instructions, and can be closed with Esc or E.']]);
    sec('Score, win and lose', [['Score', 'There is no numeric score. Completed optional activities are recorded only as progress flags.'], ['Win / lose', 'There is no player death. The game ends when the night ends. If you quit, use Continue to resume from the last checkpoint.']]);
    sec('Accessibility and performance', [['Subtitles', 'Dialogue and important sounds are always captioned.'], ['Voices', 'Voices are the supplied recordings; subtitles, game language and voice language can be changed in Settings.'], ['Slow computer?', 'Settings: Graphics quality Low, lower Resolution scaling.']]);
    const fa = el('div', 'fa help-fa'); fa.innerHTML = '<h4>راهنمای فارسی</h4><p>حرکت: W A S D یا کلیدهای جهت‌دار · نگاه: ماوس (یک بار روی بازی کلیک کنید) · دویدن: Shift · خمیدن: C · تعامل: E · چراغ‌قوه: F · تلفن: Q · توقف: Esc · رد کردن سینمایی: Space.</p><p>هدف: شیفت شب را در پمپ‌بنزین تمام کنید و هدف بالا-چپ صفحه را دنبال کنید. فعالیت‌های کوچک (قهوه، صندوق، قفسه‌ها، بررسی بار، تمیز کردن، تلفن) اختیاری‌اند.</p><p>امتیاز عددی وجود ندارد و بازیکن نمی‌میرد؛ بازی با پایان شب تمام می‌شود. زیرنویس همیشه نمایش داده می‌شود.</p><p>هشدار محتوا: ترس، صحنه تصادف مرگبار جاده‌ای، صحنه‌های پلیسی، نور چشمک‌زن و صدای بلند.</p>'; inner.appendChild(fa);
    const back = el('button', 'menu-btn', 'Back'); back.onclick = () => sheet.classList.remove('on'); inner.appendChild(back); sheet.appendChild(inner); return sheet;
  }
  showHelp() { this.help.classList.add('on'); }
  buildCredits() {
    const sheet = el('div', 'sheet'), inner = el('div', 'sheet-inner credits-body'); inner.appendChild(el('h3', null, 'NIGHT SHIFT'));
    inner.appendChild(el('div', null, "A psychological horror game set at Dale's Stop, Millbrook, Ohio")); inner.appendChild(el('div', 'fa', RIGHTS_FA)); inner.appendChild(el('div', null, RIGHTS_EN));
    inner.appendChild(el('div', null, 'Engine: Three.js · Vite. Environment, textures and ambient sounds are procedural; voices are the supplied recordings; characters are supplied FBX models. Code and technical work were produced with AI assistance (Claude, Anthropic); the story and concept belong to the owners. Full disclosure: docs/AI_USAGE.md')); const note = el('div', 'credits-note'); inner.appendChild(note); this.creditNote = note;
    const pl = el('button', 'menu-btn', 'Watch the credits'); pl.id = 'btn-play-credits'; pl.onclick = () => { sheet.classList.remove('on'); this.roll.play(); }; inner.appendChild(pl);
    const back = el('button', 'menu-btn', 'Back'); back.onclick = () => sheet.classList.remove('on'); inner.appendChild(back); sheet.appendChild(inner); return sheet;
  }
  showCredits(note = '') { this.creditNote.textContent = note; this.credits.classList.add('on'); }
  /** Ending: the title + copyright card (unchanged), then — after a calm pause or on tap — the rolling credits, then the same card with a Main menu button. */
  showEnd(title, lines, onDone) {
    const c = this.endCard; c.innerHTML = '';
    const build = (final) => {
      c.innerHTML = ''; c.appendChild(el('div', 'small', "Dale's Stop · October 14, 2019")); c.appendChild(el('div', 'big', title)); for (const l of lines) c.appendChild(el('div', 'small', l));
      c.appendChild(el('div', 'fa', RIGHTS_FA)); c.appendChild(el('div', 'small', RIGHTS_EN));
      const row = el('div', 'end-actions'); row.style.marginTop = '30px';
      if (!final) { const cb = el('button', 'menu-btn', 'Credits ›'); cb.id = 'btn-end-credits'; cb.onclick = () => go(); row.appendChild(cb); }
      const b = el('button', 'menu-btn', 'Main menu'); b.id = 'btn-end-menu'; b.onclick = () => { clearTimeout(timer); c.classList.remove('on'); onDone?.(); }; row.appendChild(b); c.appendChild(row);
    };
    let timer = 0, started = false;
    const go = async () => { if (started) return; started = true; clearTimeout(timer); try { await this.roll.play(); } catch (e) { this.game.errors.push('credits: ' + e); } build(true); };
    build(false); c.classList.add('on');
    if (!this.game.fast) timer = setTimeout(go, 9000);
  }
}
