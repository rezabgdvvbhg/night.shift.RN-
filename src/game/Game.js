import { I18n } from '../i18n/I18n.js';
import { MiniGames } from '../systems/MiniGames.js';
import { loadVehicleModels } from '../environment/VehicleModels.js';
import * as THREE from 'three';
import { RendererSystem } from './Renderer.js';
import { CameraDirector } from './Camera.js';
import { PlayerController } from './PlayerController.js';
import { World } from './World.js';
import { Timers, $ } from './utils.js';
import { EventManager } from '../systems/EventManager.js';
import { AudioManager } from '../systems/AudioManager.js';
import { InteractionSystem } from '../systems/InteractionSystem.js';
import { DialogueSystem } from '../systems/DialogueSystem.js';
import { InventorySystem } from '../systems/InventorySystem.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import { StoryManager } from '../systems/StoryManager.js';
import { Handlers } from '../systems/Interactions.js';
import { CharacterManager } from '../characters/CharacterManager.js';
import { HUD } from '../ui/HUD.js';
import { SubtitleUI } from '../ui/SubtitleUI.js';
import { InspectUI } from '../ui/InspectUI.js';
import { PhoneUI } from '../ui/PhoneUI.js';
import { PlatformManager } from '../systems/Platform.js';
import { PerformanceManager } from '../systems/Performance.js';
import { InputManager } from '../systems/InputManager.js';
import { PlatformScreen } from '../ui/PlatformScreen.js';
import { initMobileControls } from '../ui/MobileControls.js';
import { MainMenu } from '../ui/MainMenu.js';
import { PauseMenu } from '../ui/PauseMenu.js';
import { counterPhotoCanvas } from '../data/story/Evidence.js';

const SETTINGS_KEY = 'nightshift.settings.v1';
const DEFAULTS = { sensitivity: 1, fov: 75, master: 0.8, music: 0.6, sfx: 0.9, quality: 'medium', resScale: 1, invertY: false, tts: false, uiLang: 'en', subLang: 'en', voiceLang: 'en',
  settingsVersion: 2, qualityMode: 'auto', fpsCap: 'auto', shadowQuality: 'auto', grain: true, introOn: true, platform: null, subSize: 1,
  mobile: { v: 1, preset: 'standard', joySens: 1, lookSens: 1, size: 1, opacity: 0.8, layout: null } };
const MENU_POSE = { pos: [-8.5, 1.9, 19.5], look: [2.5, 1.7, 5.5], fov: 55 };

/** Top-level game object: owns every system, the state machine and the main loop. */
export class Game {
  constructor() {
    this.settings = this.loadSettings(); I18n.init(this.settings); this.platform = new PlatformManager(this); this.perf = new PerformanceManager(this); this.perf.resolveInitial(); this.input = new InputManager(this); this.events = new EventManager(this); this.timers = new Timers();
    this.fast = false; this.state = 'loading'; this.prevState = 'menu'; this.cinematicActive = false; this.returnState = 'playing'; this.errors = []; this.time = 0; this.frames = 0;
  }
  loadSettings() {
    try {
      const st = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') };
      st.mobile = { ...DEFAULTS.mobile, ...(st.mobile || {}) };
      if (st.mobile.v !== 1) st.mobile = { ...DEFAULTS.mobile };                   // unknown layout version: fall back to the default instead of using corrupt data
      if (!['auto', 'low', 'medium', 'high'].includes(st.qualityMode)) st.qualityMode = 'auto';
      st.settingsVersion = 2; return st;
    } catch (e) { return { ...DEFAULTS, mobile: { ...DEFAULTS.mobile } }; }
  }
  saveSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings)); } catch (e) { /* storage blocked */ } }
  progress(p, text) { const f = $('#loading-fill'); if (f) f.style.width = Math.round(p * 100) + '%'; const t = $('#loading-text'); if (t && text) t.textContent = text; return new Promise((r) => setTimeout(r, 0)); }

  async init() {
    await this.progress(0.05, 'Renderer');
    this.renderer = new RendererSystem(this); this.audio = new AudioManager(this); this.audio.loadVoiceManifest(); this.hud = new HUD(this); this.subtitles = new SubtitleUI(this); this.interactions = new InteractionSystem(this);
    this.cam = new CameraDirector(this); this.player = new PlayerController(this); this.characters = new CharacterManager(this); this.dialogue = new DialogueSystem(this);
    this.inventory = new InventorySystem(this); this.saves = new SaveSystem(this); this.story = new StoryManager(this); this.handlers = new Handlers(this); this.minigames = new MiniGames(this);
    this.inspect = new InspectUI(this); this.phoneUI = new PhoneUI(this);
    // fast mode (cutscene skip / automated tests) must never wait on UI
    const io = this.inspect.open.bind(this.inspect), ic = this.inspect.openCCTV.bind(this.inspect), po = this.phoneUI.open.bind(this.phoneUI);
    this.inspect.open = (cfg) => (this.fast ? Promise.resolve(new Set(cfg.items.map((i) => i.id))) : io(cfg));
    this.inspect.openCCTV = () => { this.events.emit('cctv:open'); this.events.setFlag('cctv_seen'); return this.fast ? Promise.resolve(new Set()) : ic(); };
    this.phoneUI.open = (m, o) => (this.fast ? Promise.resolve() : po(m, o));
    await this.progress(0.2, 'Building the gas station');
    this.vehicleModels = await loadVehicleModels(); this.world = new World(this); this.world.build(); this.handlers.registerExtras();
    await this.progress(0.6, 'Characters');
    await this.characters.preload(this.settings.quality, (k, n) => this.progress(0.6 + 0.25 * k, 'Characters: ' + n));
    for (const [k, at, yaw] of [['daniel', null, 0], ['tara', [5.0, 1.9], Math.PI * 1.15], ['walter', null, 0], ['ruiz', null, 0], ['officer2', null, 0], ['miller', null, 0]]) { this.characters.spawn(k, { at, yaw, visible: k === 'tara' }); }
    this.characters.despawn('daniel'); this.characters.despawn('walter'); this.characters.despawn('ruiz'); this.characters.despawn('officer2'); this.characters.despawn('miller');
    await this.progress(0.85, 'Menus');
    this.menu = new MainMenu(this); this.pauseMenu = new PauseMenu(this); this.bindGlobal(); this.startGrain();
    this.renderer.tierize(this.renderer.scene);
    this.cam.cut(MENU_POSE);
    await this.progress(1, 'Ready');
    this.settings.tts = false; this.audio.ttsOn = false;   // no text-to-speech anywhere: recordings only
    $('#loading').style.display = 'none'; this.setState('menu');
    initMobileControls(this); this.applyDisplaySettings();
    if (!this.settings.platform && !sessionStorage.getItem('nightshift.autostart')) await new PlatformScreen(this).ask();
    this.menu.show();
    const auto = sessionStorage.getItem('nightshift.autostart'); sessionStorage.removeItem('nightshift.autostart');
    if (auto) this.armAutostart(auto);
    this.last = performance.now(); requestAnimationFrame((t) => this.loop(t));
  }

  // ───────────────────────── state machine ─────────────────────────
  setState(s) {
    if (s === 'playing' && this.cinematicActive) s = 'cutscene';
    if (this.state === s) return; this.prevState = this.state; this.state = s; this.events.emit('state', s);
    document.body.dataset.state = s;
    if (s !== 'playing' && s !== 'cutscene') this.interactions.current = null;
    if (s === 'playing' || s === 'cutscene') this.hud.show(true);
  }
  canControl() { return this.state === 'playing' && !this.cinematicActive; }
  wait(s) { return this.fast || s <= 0 ? Promise.resolve() : this.timers.wait(s); }
  async beginCinematic() {
    this.cinematicActive = true; this.setState('cutscene'); $('#cine-bars').classList.add('on'); this.hud.setPrompt(null); this.hud.toast('Space: skip', 2.4);
  }
  async endCinematic() {
    this.fast = this.testFast || false; this.subtitles.clear(); $('#cine-bars').classList.remove('on'); await this.cam.release(1.2); this.cinematicActive = false;
    if (this.state === 'cutscene') this.setState('playing');
  }

  // ───────────────────────── flow ─────────────────────────
  lock() { if (this.platform?.isMobile) return; try { const c = this.renderer.renderer.domElement; if (document.pointerLockElement !== c) c.requestPointerLock?.()?.catch?.(() => {}); } catch (e) { /* headless */ } }
  armAutostart(kind) {
    const p = document.createElement('div'); p.style.cssText = 'position:absolute;inset:0;z-index:90;background:#000c;display:flex;align-items:center;justify-content:center;color:#ddd;letter-spacing:.3em;font-size:14px;cursor:pointer;text-transform:uppercase';
    p.textContent = 'Click to ' + (kind === 'new' ? 'begin' : 'resume'); document.body.appendChild(p);
    p.onclick = () => { p.remove(); this.audio.init(); kind === 'new' ? this.newGame() : this.continueGame(); };
  }
  reloadInto(kind) { try { sessionStorage.setItem('nightshift.autostart', kind); } catch (e) { /* ignore */ } location.reload(); }
  async newGame() {
    if (this.platform.isMobile) this.requestFullscreenSafe();
    this.saves.clear(); this.audio.init(); this.menu.hide(); this.lock(); this.beginPlay(false);
    this.world.setRain(0.1, 0.25); this.audio.setWeather(0.1, 0.25);
    await this.fadeIn();
    await this.story.s.titleCard("DALE'S STOP", 'MILLBROOK, OHIO · OCTOBER 14, 2019', { photo: counterPhotoCanvas({ figureAlpha: 0.05 }), hold: this.fast ? 0 : 4 });
    this.story.start().catch((e) => this.errors.push(String(e)));
  }
  async continueGame() {
    const save = this.saves.read(); if (!save) return this.newGame();
    this.audio.init(); this.menu.hide(); this.lock(); this.beginPlay(true);
    this.story.restore(save); this.events.load(save.flags); this.inventory.load(save.inventory); this.applySavedWorld(save);
    this.player.teleport(save.player.x, save.player.z, save.player.yaw);
    $('#fade').classList.remove('on'); this.hud.toast('Checkpoint loaded', 3);
    this.story.start(true).catch((e) => this.errors.push(String(e)));
  }
  beginPlay() {
    this.story.reset(); this.events.reset(); this.inventory.clear(); this.cinematicActive = false; this.cam.mode = 'player'; this.cam.target = null; this.cam.tween = null;
    this.player.teleport(4.3, 1.0, Math.PI); this.player.pitch = 0; this.player.flashlightEnabled = true; this.inventory.add('flashlight'); this.hud.show(true); this.setState('playing');
    this.world.props.receipt.visible = false; this.world.props.bag.visible = false;
  }
  fadeIn() { const f = $('#fade'); f.classList.add('on'); return this.wait(0.2).then(() => { f.classList.remove('on'); return this.wait(1); }); }
  applySavedWorld(save) {
    const done = new Set(save.done), W = this.world, V = W.vehicles;
    if (done.has('tara')) { this.characters.despawn('tara'); } else { /* Tara stays at the register */ }
    if (done.has('receipt_truck')) { W.props.receipt.visible = true; V.truck.place(14.6, 17.8, Math.PI); }
    if (done.has('walter_first')) { /* Walter is in his truck */ }
    const rain = done.has('return') ? 1 : done.has('call2') ? 0.75 : done.has('walter_first') ? 0.15 : 0.1; W.setRain(rain, rain); this.audio.setWeather(rain, rain);
    if (this.events.flag('bag_on_counter') && !this.events.flag('bag_taken')) W.props.bag.visible = true;
    if (save.lights) for (const [k, v] of Object.entries(save.lights)) W.lighting.setRoom(k, v);
  }
  pause() { if (this.state !== 'playing' && this.state !== 'cutscene') return; this.pausedFrom = this.state; this.setState('paused'); this.pauseMenu.show(); this.audio.pauseVoices(); this.audio.ctx?.suspend?.(); if (document.pointerLockElement) document.exitPointerLock?.(); }
  resume() { if (this.state !== 'paused') return; this.pauseMenu.hide(); this.menu.hideSettings(); this.audio.ctx?.resume?.(); this.audio.resumeVoices(); this.state = this.pausedFrom || 'playing'; document.body.dataset.state = this.state; this.lock(); }
  restartCheckpoint() { this.reloadInto(this.saves.has() ? 'continue' : 'new'); }
  toMainMenu() { this.reloadInto(''); }
  /** Phone check (Q): the 01:30 messages. */
  async checkPhone() {
    if (this.events.flag('phone_checked')) return; this.events.setFlag('phone_checked'); this.hud.hideNotify();
    const msgs = [
      { from: 'Unknown number', time: '1:28 AM', text: 'Did you look at the receipt?' },
      { from: 'Unknown number', time: '1:29 AM', text: "Check the counter. I didn't want to leave it in your hands." },
      { from: 'Tara', time: '1:31 AM', text: 'u ok? you were quiet earlier' },
      { from: 'Daniel', time: '1:31 AM', text: "Fine. Weird night. Someone's messing with me.", me: true }
    ];
    await this.phoneUI.open(msgs, { header: 'Messages', footer: 'E / Esc: close', canClose: true, reveal: 0 });
  }

  // ───────────────────────── input / global ─────────────────────────
  bindGlobal() {
    const first = () => this.audio.init(); window.addEventListener('pointerdown', first, { once: true }); window.addEventListener('keydown', first, { once: true });
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      if (e.code === 'KeyQ' && this.canControl() && this.events.flag('phone_notify_pending') && !this.events.flag('phone_checked')) this.checkPhone();
      if ((e.code === 'Space' || e.code === 'Enter') && this.state === 'cutscene' && !this.fast) { this.fast = true; this.audio.stopVoices(); this.hud.toast('Skipping...', 1.2); }
      if (e.code === 'Escape' && (this.state === 'playing' || this.state === 'cutscene')) this.pause();
      else if (e.code === 'Escape' && this.state === 'paused') this.resume();
    });
    document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && this.state === 'playing' && !this.fast) this.pause(); });
    this.renderer.renderer.domElement.addEventListener('click', () => { if (this.state === 'playing' || this.state === 'cutscene') this.lock(); });
    window.addEventListener('error', (e) => this.errors.push(e.message)); window.addEventListener('unhandledrejection', (e) => this.errors.push(String(e.reason)));
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === 'playing') this.pause(); });
  }
  /** Fullscreen + landscape lock are best-effort: unsupported or refused requests are ignored. Must be called from a user gesture. */
  requestFullscreenSafe() { try { const d = document.documentElement; (d.requestFullscreen?.() || Promise.resolve()).catch(() => {}).then(() => screen.orientation?.lock?.('landscape')).catch(() => {}); } catch (e) { /* ignore */ } }
  applyDisplaySettings() {
    document.documentElement.style.setProperty('--sub-scale', String(this.settings.subSize || 1)); document.body.classList.toggle('no-grain', this.settings.grain === false);
  }
  startGrain() {
    const c = $('#fx-grain'); if (!c) return; c.width = 160; c.height = 90; const x = c.getContext('2d'), img = x.createImageData(160, 90);
    setInterval(() => { if (this.state === 'loading' || this.state === 'paused' || this.settings.grain === false) return; const d = img.data; for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } x.putImageData(img, 0, 0); }, 90);
  }

  // ───────────────────────── loop ─────────────────────────
  loop(now) {
    requestAnimationFrame((t) => this.loop(t));
    if (this.manual) { this.last = now; return; }
    const cap = this.perf.capMs; if (cap && now - this.last < cap - 2) return;           // frame-rate preference: skip the whole frame, simulation uses the real dt
    this.perf.frame(now - this.last);
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.frames++;
    try { this.update(dt); this.renderer.render(); } catch (e) { if (this.errors.length < 40) this.errors.push('loop: ' + (e.stack || e)); console.error(e); }
  }
  /** Test hook: advance the simulation deterministically (used with game.manual = true by tools/*.mjs). */
  async simulate(sec, dt = 0.05, render = true) { const n = Math.round(sec / dt); for (let i = 0; i < n; i++) { this.update(dt); await new Promise((r) => setTimeout(r, 0)); } if (render) this.renderer.render(); }
  update(dt) {
    this.time += dt; const s = this.state;
    if (s === 'paused') return;
    if (s !== 'loading') { this.timers.update(dt); }
    const live = s === 'playing' || s === 'cutscene' || s === 'inspect' || s === 'phone';
    this.world.update(dt, this.time);
    if (live) { this.player.update(dt); this.characters.update(dt, this.time); this.story.tick(dt); this.interactions.update(); this.subtitles.update(dt); this.inspect.update(dt); this.audio.tickAmbience(dt); } else { this.characters.update(dt, this.time); }
    this.cam.update(dt, this.time);
    const c = this.renderer.camera; if (this.audio.ready) { const e = new THREE.Euler().setFromQuaternion(c.quaternion, 'YXZ'); this.audio.setListener(c.position, e.y); this.audio.indoor = this.world.zoneAt(this.player.pos.x, this.player.pos.z) === 'outside' ? 0 : 1; }
  }
}
