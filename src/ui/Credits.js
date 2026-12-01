import { I18n } from '../i18n/I18n.js';
import { CREDITS, CREDITS_UI } from '../data/credits.js';
import { RIGHTS_FA, RIGHTS_EN } from './MainMenu.js';

/**
 * Cinematic rolling end credits. Slow constant-speed scroll timed to the ending track (~3 min), soft fade-in/out of the music,
 * a small Skip button (touch + keyboard) and a clean hand-back to the end card. Skipping fades audio out first, so nothing is cut abruptly.
 */
const MUSIC = '/assets/music/the_quiet_after_3am.mp3';
export class Credits {
  constructor(game) { this.game = game; this.running = false; }
  play() {
    if (this.running) return Promise.resolve(); this.running = true;
    const g = this.game, fa = I18n.ui === 'fa', ui = CREDITS_UI[fa ? 'fa' : 'en'];
    const root = document.createElement('div'); root.id = 'credits-roll'; root.className = fa ? 'fa' : ''; document.getElementById('app').appendChild(root);
    const col = document.createElement('div'); col.className = 'cr-col'; root.appendChild(col);
    const add = (cls, html) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; col.appendChild(d); return d; };
    add('cr-logo', 'NIGHT SHIFT'); add('cr-small', ui.present);
    for (const c of CREDITS) { const sec = add('cr-sec', `<div class="cr-role">${fa ? c.fa : c.en}</div>` + (c.names ? c.names.map((n) => `<div class="cr-name">${n}</div>`).join('') : '') + (c.note ? `<div class="cr-note">${c.note[fa ? 'fa' : 'en']}</div>` : '')); if (c.names) sec.classList.add('cr-main'); }
    add('cr-small cr-rights fa-text', RIGHTS_FA); add('cr-small cr-rights', RIGHTS_EN); add('cr-small', ui.thanks); add('cr-logo cr-final', 'NIGHT SHIFT');
    const skip = document.createElement('button'); skip.type = 'button'; skip.className = 'cr-skip'; skip.textContent = ui.skip; skip.setAttribute('aria-label', 'Skip credits'); root.appendChild(skip);
    const music = new Audio(MUSIC); music.preload = 'auto'; music.loop = false; const base = Math.max(0, Math.min(1, (g.settings.music ?? 0.6) * (g.settings.master ?? 0.8) * 0.9));
    const savedMaster = g.settings.master; try { g.audio.setVolume?.('master', Math.max(0.05, savedMaster * 0.3)); } catch (_) { /* ignore */ }
    return new Promise((resolve) => {
      let done = false, raf = 0, y = 0, last = null, total = 170;
      const vol = (v) => { try { music.volume = Math.max(0, Math.min(1, v)); } catch (_) { /* ignore */ } };
      vol(0); music.play().catch(() => { /* blocked: credits still roll silently */ });
      const H = () => root.clientHeight, travel = () => col.scrollHeight + H() * 0.2;
      y = H() * 0.42; col.style.transform = `translateY(${y}px)`; let t = 0, fadeStart = 0;
      const finish = (instant) => {
        if (done) return; done = true; cancelAnimationFrame(raf); window.removeEventListener('keydown', onKey); skip.disabled = true;
        const end = () => { try { music.pause(); music.src = ''; } catch (_) { /* ignore */ } try { g.audio.setVolume?.('master', savedMaster); } catch (_) { /* ignore */ } root.classList.add('out'); setTimeout(() => { root.remove(); this.running = false; resolve(); }, 700); };
        if (instant || music.paused) return end();
        const v0 = music.volume, t0 = performance.now(); const fade = () => { const k = Math.min(1, (performance.now() - t0) / 900); vol(v0 * (1 - k)); k < 1 ? requestAnimationFrame(fade) : end(); }; fade();
      };
      const onKey = (e) => { if (t > 2 && (e.code === 'Escape' || e.code === 'Space')) finish(false); };
      window.addEventListener('keydown', onKey); skip.addEventListener('click', () => finish(false));
      const tick = (now) => {
        raf = requestAnimationFrame(tick); if (last === null) last = now; const dt = Math.min(0.1, (now - last) / 1000); last = now; if (document.hidden) { try { music.pause(); } catch (_) { /* ignore */ } return; } if (music.paused && !done && music.currentTime > 0 && !music.ended) music.play().catch(() => {});
        t += dt; skip.classList.toggle('on', t > 2);
        const dur = isFinite(music.duration) && music.duration > 30 ? music.duration : total; total = dur;
        const speed = (travel() + H()) / (dur - 4);                            // finish the roll just before the track ends
        y -= speed * dt; col.style.transform = `translateY(${y}px)`;
        const fin = col.querySelector('.cr-final'); const rect = fin.getBoundingClientRect(); const mid = rect.top + rect.height / 2;
        if (mid < H() * 0.5) { y += (H() * 0.5 - mid) * 0; }                    // hold: the final logo stops at the middle of the screen
        if (t < 4) vol(base * (t / 4)); else vol(base);
        if (mid <= H() * 0.5 + 1) { if (!fadeStart) fadeStart = t; y += speed * dt; const k = Math.min(1, (t - fadeStart) / 5); vol(base * (1 - k)); if (t - fadeStart > 5.5) finish(true); }
      };
      raf = requestAnimationFrame(tick);
    });
  }
}
