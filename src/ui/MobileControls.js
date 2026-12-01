/**
 * Touch interface: analog joystick, free-look drag, context-sensitive buttons, layout editor with presets. Everything is stored in game.settings.mobile
 * (the single versioned settings object) and routed through InputManager, so game systems cannot tell touch from keyboard.
 * Positions are fractions of the safe-area box, so layouts survive rotation, different phones and notches.
 */
const P = (x, y, s = 1) => ({ x, y, s });
export const PRESETS = {
  standard: { joy: P(0.13, 0.7, 1.05), interact: P(0.89, 0.66, 1.2), run: P(0.76, 0.84, 0.9), crouch: P(0.65, 0.84, 0.8), flash: P(0.8, 0.46, 0.8), phone: P(0.92, 0.4, 0.8), skip: P(0.92, 0.2, 0.9), close: P(0.92, 0.2, 0.95), pause: P(0.96, 0.07, 0.7) },
  left: { joy: P(0.87, 0.7, 1.05), interact: P(0.11, 0.66, 1.2), run: P(0.24, 0.84, 0.9), crouch: P(0.35, 0.84, 0.8), flash: P(0.2, 0.46, 0.8), phone: P(0.08, 0.4, 0.8), skip: P(0.08, 0.2, 0.9), close: P(0.08, 0.2, 0.95), pause: P(0.04, 0.07, 0.7) },
  compact: { joy: P(0.11, 0.74, 0.8), interact: P(0.9, 0.7, 0.95), run: P(0.79, 0.86, 0.7), crouch: P(0.7, 0.86, 0.65), flash: P(0.82, 0.5, 0.65), phone: P(0.93, 0.44, 0.65), skip: P(0.93, 0.22, 0.75), close: P(0.93, 0.22, 0.8), pause: P(0.965, 0.07, 0.6) }
};
const DEFS = {
  joy: { label: 'MOVE', edit: 'Joystick' }, interact: { label: 'USE', edit: 'Interact' }, run: { label: 'RUN', edit: 'Run' }, crouch: { label: 'CROUCH', edit: 'Crouch' }, flash: { label: 'LIGHT', edit: 'Flashlight' },
  phone: { label: 'PHONE', edit: 'Phone' }, skip: { label: 'SKIP ›', edit: 'Skip cutscene / Close' }, close: { label: '✕', edit: 'Close' }, pause: { label: 'II', edit: 'Pause' }
};
const BASE = 74;   // px diameter of a button at scale 1

export function initMobileControls(game) {
  const root = document.createElement('div'); root.id = 'mc'; document.getElementById('app').appendChild(root);
  const look = document.createElement('div'); look.className = 'mc-look'; document.getElementById('app').appendChild(look);   // separate layer: sits under subtitles/choices, controls sit above
  const els = {}, st = game.settings, M = () => st.mobile;
  const layout = () => ({ ...PRESETS[M().preset] || PRESETS.standard, ...(M().layout || {}) });
  let editing = null, selected = null, lastCtx = '';

  // ── elements ──
  for (const [id, d] of Object.entries(DEFS)) {
    const e = document.createElement('div'); e.className = 'mc-el mc-' + id; e.dataset.id = id; e.setAttribute('role', 'button'); e.setAttribute('aria-label', d.edit);
    if (id === 'joy') e.innerHTML = '<div class="mc-ring"></div><div class="mc-knob"></div>'; else e.innerHTML = `<span>${d.label}</span>`;
    root.appendChild(e); els[id] = e;
  }
  const place = () => {
    const L = layout(); L.close = L.skip; const sz = M().size ?? 1;   // Close takes the place of Skip (never visible together)
     root.style.setProperty('--mc-op', String(M().opacity ?? 0.8));
    for (const id in els) { const l = L[id] || PRESETS.standard[id], px = BASE * l.s * sz * (id === 'joy' ? 1.7 : 1); const e = els[id]; e.style.left = l.x * 100 + '%'; e.style.top = l.y * 100 + '%'; e.style.width = e.style.height = px + 'px'; e.style.fontSize = Math.max(10, px * 0.2) + 'px'; }
  };
  place();

  // ── look (drag anywhere that is not a control) ──
  let lid = null, lx = 0, ly = 0;
  look.addEventListener('pointerdown', (e) => { if (editing || lid !== null) return; lid = e.pointerId; try { look.setPointerCapture(lid); } catch (_) { /* ignore */ } lx = e.clientX; ly = e.clientY; });
  look.addEventListener('pointermove', (e) => { if (e.pointerId !== lid) return; const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; game.input.look(dx, dy); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) look.addEventListener(t, (e) => { if (e.pointerId === lid) lid = null; });

  // ── joystick ──
  const joy = els.joy, knob = joy.querySelector('.mc-knob'); let jid = null;
  const jmove = (e) => {
    const r = joy.getBoundingClientRect(), R = r.width / 2, cx = r.left + R, cy = r.top + R; let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy), max = R * 0.62;
    if (d > max) { dx *= max / d; dy *= max / d; } knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    let nx = dx / max, ny = dy / max; const m = Math.hypot(nx, ny), dead = 0.14;
    if (m < dead) { nx = ny = 0; } else { const k = Math.min(1, (m - dead) / (1 - dead)) / m; nx *= k; ny *= k; const sens = M().joySens ?? 1; nx = Math.max(-1, Math.min(1, nx * sens)); ny = Math.max(-1, Math.min(1, ny * sens)); }
    game.input.setMove(nx, ny);
  };
  const jrel = () => { jid = null; knob.style.transform = 'translate(-50%,-50%)'; game.input.setMove(0, 0); };
  joy.addEventListener('pointerdown', (e) => { if (editing || jid !== null) return; e.preventDefault(); jid = e.pointerId; try { joy.setPointerCapture(jid); } catch (_) { /* ignore */ } jmove(e); });
  joy.addEventListener('pointermove', (e) => { if (e.pointerId === jid) jmove(e); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) joy.addEventListener(t, (e) => { if (e.pointerId === jid) jrel(); });

  // ── buttons ──
  const bind = (id, down, up) => { const e = els[id]; e.addEventListener('pointerdown', (ev) => { if (editing) return; ev.preventDefault(); e.classList.add('down'); try { e.setPointerCapture(ev.pointerId); } catch (_) { /* ignore */ } down(); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(t, () => { if (e.classList.contains('down')) { e.classList.remove('down'); up?.(); } }); };
  bind('interact', () => game.input.press('INTERACT')); bind('flash', () => game.input.press('FLASHLIGHT')); bind('phone', () => game.input.press('PHONE')); bind('skip', () => game.input.press('SKIP_CUTSCENE'));
  bind('pause', () => game.input.press('PAUSE')); bind('close', () => game.input.press('CANCEL'));
  bind('run', () => game.input.hold('RUN', true), () => game.input.hold('RUN', false));
  let crouchOn = false; bind('crouch', () => { crouchOn = !crouchOn; els.crouch.classList.toggle('on', crouchOn); game.input.hold('CROUCH', crouchOn); });

  // ── context: which controls make sense right now ──
  const context = () => {
    const s = game.state, ev = game.events;
    if (s === 'playing' && !game.cinematicActive && !game.minigames?.active) return 'play';
    if (s === 'playing' && game.minigames?.active) return 'overlay';
    if (s === 'cutscene' || (s === 'playing' && game.cinematicActive)) return 'cutscene';
    if (s === 'inspect' || s === 'phone') return 'overlay';
    return 'none';
  };
  const show = (id, on) => els[id].classList.toggle('hide', !on);
  const refresh = () => {
    if (editing) { for (const id in els) show(id, id !== 'close'); return; }
    const c = context(); const ev = game.events;
    if (c !== lastCtx) { lastCtx = c; if (c !== 'play') { jrel(); game.input.hold('RUN', false); } }
    look.style.display = c === 'play' || c === 'cutscene' ? 'block' : 'none';
    show('joy', c === 'play'); show('interact', c === 'play'); show('run', c === 'play'); show('crouch', c === 'play');
    show('flash', c === 'play' && !!game.player?.flashlightEnabled); show('phone', c === 'play' && !!ev?.flag('phone_notify_pending') && !ev?.flag('phone_checked'));
    show('skip', c === 'cutscene' && !game.fast); show('close', c === 'overlay'); show('pause', c === 'play' || c === 'cutscene');
    els.interact.classList.toggle('ready', c === 'play' && !!game.interactions?.current);
    root.dataset.ctx = c; root.classList.toggle('on', game.platform.isMobile);
  };
  setInterval(refresh, 120); game.platform.onChange(() => { place(); refresh(); }); refresh();

  // ── orientation guidance ──
  const orient = document.createElement('div'); orient.id = 'orient'; orient.innerHTML = '<div class="o-ico">⟳</div><div class="o-t">Rotate your device</div><div class="o-s">NIGHT SHIFT is played in landscape.</div>'; document.getElementById('app').appendChild(orient);
  const checkOrient = () => { const portrait = game.platform.isMobile && window.innerHeight > window.innerWidth * 1.05; orient.classList.toggle('on', portrait); if (portrait && game.state === 'playing') game.pause(); };
  window.addEventListener('resize', checkOrient); window.addEventListener('orientationchange', checkOrient); game.platform.onChange(checkOrient); checkOrient();
  // browser behaviour: no context menu, no pinch-zoom/gesture, no text selection while playing
  for (const t of ['contextmenu', 'gesturestart', 'gesturechange']) document.addEventListener(t, (e) => { if (game.platform.isMobile && e.target.closest?.('#app')) e.preventDefault(); }, { passive: false });
  document.addEventListener('touchmove', (e) => { if (game.platform.isMobile && e.touches.length > 1 && !e.target.closest?.('.sheet-inner')) e.preventDefault(); }, { passive: false });

  // ── layout editor ──
  const panel = document.createElement('div'); panel.className = 'mc-edit'; panel.innerHTML = `
    <div class="me-title">EDIT CONTROLS</div><div class="me-hint">Drag a control to move it. Tap one to select it and change its size.</div>
    <div class="me-row"><label>Selected</label><b class="me-sel">—</b><input type="range" class="me-size" min="0.6" max="1.6" step="0.05"></div>
    <div class="me-row"><label>Opacity</label><input type="range" class="me-op" min="0.3" max="1" step="0.05"><label>Preset</label><select class="me-pre"><option value="standard">Standard</option><option value="left">Left-handed</option><option value="compact">Compact</option><option value="custom">Custom</option></select></div>
    <div class="me-row me-btns"><button type="button" class="me-reset">Reset to Default</button><button type="button" class="me-cancel">Cancel</button><button type="button" class="me-save">Save Layout</button></div>`;
  root.appendChild(panel);
  const q = (c) => panel.querySelector(c), selLbl = q('.me-sel'), sizeIn = q('.me-size'), opIn = q('.me-op'), preSel = q('.me-pre');
  const clampPos = (id, x, y) => { const l = editing.layout[id], half = (BASE * l.s * (M().size ?? 1) * (id === 'joy' ? 1.7 : 1)) / 2, W = root.clientWidth || 1, H = root.clientHeight || 1; return [Math.max(half / W, Math.min(1 - half / W, x)), Math.max(half / H, Math.min(1 - half / H, y))]; };
  const overlaps = (id) => { const L = editing.layout, a = L[id], W = root.clientWidth, H = root.clientHeight, ra = BASE * a.s * (M().size ?? 1) * (id === 'joy' ? 0.85 : 0.5);
    for (const o in L) { if (o === id || o === 'close' || o === 'skip') continue; const b = L[o], rb = BASE * b.s * (M().size ?? 1) * (o === 'joy' ? 0.85 : 0.5); if (Math.hypot((a.x - b.x) * W, (a.y - b.y) * H) < (ra + rb) * 0.9) return true; } return false; };
  const select = (id) => { selected = id; selLbl.textContent = DEFS[id].edit; sizeIn.value = editing.layout[id].s; sizeIn.disabled = false; for (const k in els) els[k].classList.toggle('sel', k === id); };
  const applyEdit = () => { const keep = M().layout; M().layout = editing.layout; place(); M().layout = keep; };
  for (const id in els) {
    const e = els[id]; let drag = null;
    e.addEventListener('pointerdown', (ev) => { if (!editing) return; ev.preventDefault(); ev.stopPropagation(); try { e.setPointerCapture(ev.pointerId); } catch (_) { /* ignore */ } const l = editing.layout[id]; drag = { pid: ev.pointerId, sx: ev.clientX, sy: ev.clientY, ox: l.x, oy: l.y }; select(id); });
    e.addEventListener('pointermove', (ev) => { if (!editing || !drag || ev.pointerId !== drag.pid) return; const W = root.clientWidth, H = root.clientHeight; const [x, y] = clampPos(id, drag.ox + (ev.clientX - drag.sx) / W, drag.oy + (ev.clientY - drag.sy) / H); const l = editing.layout[id]; l.x = x; l.y = y; e.style.left = x * 100 + '%'; e.style.top = y * 100 + '%'; e.classList.toggle('bad', overlaps(id)); });
    const end = (ev) => { if (!drag || ev.pointerId !== drag.pid) return; const l = editing.layout[id]; if (overlaps(id)) { l.x = drag.ox; l.y = drag.oy; e.style.left = l.x * 100 + '%'; e.style.top = l.y * 100 + '%'; panel.querySelector('.me-hint').textContent = 'Controls cannot overlap — moved back.'; } else { editing.preset = 'custom'; preSel.value = 'custom'; } e.classList.remove('bad'); drag = null; };
    for (const t of ['pointerup', 'pointercancel']) e.addEventListener(t, end);
  }
  sizeIn.addEventListener('input', () => { if (!editing || !selected) return; editing.layout[selected].s = Number(sizeIn.value); editing.preset = 'custom'; preSel.value = 'custom'; applyEdit(); });
  opIn.addEventListener('input', () => { if (!editing) return; editing.opacity = Number(opIn.value); root.style.setProperty('--mc-op', String(editing.opacity)); });
  preSel.addEventListener('change', () => { if (!editing || preSel.value === 'custom') return; editing.preset = preSel.value; editing.layout = JSON.parse(JSON.stringify(PRESETS[preSel.value])); applyEdit(); });
  q('.me-reset').addEventListener('click', () => { if (!editing) return; editing.preset = 'standard'; preSel.value = 'standard'; editing.layout = JSON.parse(JSON.stringify(PRESETS.standard)); editing.opacity = 0.8; opIn.value = 0.8; root.style.setProperty('--mc-op', '0.8'); applyEdit(); });
  const leave = () => { editing = null; selected = null; document.body.classList.remove('editing-controls'); root.classList.remove('editing'); panel.classList.remove('on'); for (const k in els) els[k].classList.remove('sel', 'bad'); place(); game.menu?.settings?.classList.remove('hidden-edit'); refresh(); };
  q('.me-cancel').addEventListener('click', leave);
  q('.me-save').addEventListener('click', () => { if (!editing) return; M().layout = editing.preset === 'custom' ? editing.layout : null; M().preset = editing.preset === 'custom' ? (M().preset === 'custom' ? 'custom' : 'custom') : editing.preset; M().opacity = editing.opacity; game.saveSettings(); leave(); game.hud.toast('Layout saved'); });
  const api = {
    edit() {
      editing = { layout: JSON.parse(JSON.stringify(layout())), preset: M().layout ? 'custom' : M().preset, opacity: M().opacity ?? 0.8 };
      for (const k in DEFS) if (!editing.layout[k]) editing.layout[k] = { ...PRESETS.standard[k] };
      opIn.value = editing.opacity; preSel.value = editing.preset; sizeIn.disabled = true; selLbl.textContent = '—'; panel.querySelector('.me-hint').textContent = 'Drag a control to move it. Tap one to select it and change its size.';
      document.body.classList.add('editing-controls'); root.classList.add('editing', 'on'); panel.classList.add('on'); game.menu?.settings?.classList.add('hidden-edit'); applyEdit(); refresh();
    },
    setPreset(name) { M().preset = name; M().layout = null; game.saveSettings(); place(); },
    reset() { M().preset = 'standard'; M().layout = null; M().size = 1; M().opacity = 0.8; M().joySens = 1; M().lookSens = 1; game.saveSettings(); place(); },
    refresh: () => { place(); refresh(); }
  };
  game.mobileControls = api; return api;
}
