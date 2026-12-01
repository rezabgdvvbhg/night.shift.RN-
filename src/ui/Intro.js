/**
 * Opening brand animation (≈7 s). Original NIGHT SHIFT emblem — a dusk-gradient rounded plate with a gas-station canopy, pines and moon,
 * a cracked monogram, neon rim light, drifting smoke and film grain — drawn once to offscreen layers (separate background / foreground for parallax)
 * and composited with a cheap 2D canvas. Style reference: the supplied studio-ident image; no third-party logo or lettering is reproduced.
 * It runs on top of the loading screen: skipping never touches asset loading. Not replayed on reload within a session or when disabled in Settings.
 */
const DUR = 7.2, SKIP_AT = 1.4, W = 960, H = 540;
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function buildLayers(font) {
  const S = 360, mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
  const bg = mk(), fg = mk(), b = bg.getContext('2d'), f = fg.getContext('2d'), R = rng(7);
  // plate: dusk gradient (violet -> sodium orange -> teal), clipped to a rounded square
  rr(b, 18, 18, S - 36, S - 36, 46); b.save(); b.clip();
  const g = b.createLinearGradient(40, 20, S - 40, S - 20); g.addColorStop(0, '#5b2a78'); g.addColorStop(0.4, '#c4533a'); g.addColorStop(0.62, '#d9892f'); g.addColorStop(0.82, '#7a3e7e'); g.addColorStop(1, '#2d8fa0'); b.fillStyle = g; b.fillRect(0, 0, S, S);
  const v = b.createRadialGradient(S / 2, S / 2, 40, S / 2, S / 2, S * 0.75); v.addColorStop(0, '#0000'); v.addColorStop(1, '#000a'); b.fillStyle = v; b.fillRect(0, 0, S, S);
  b.fillStyle = '#ffe9c4'; b.beginPath(); b.arc(268, 92, 22, 0, 7); b.fill(); b.fillStyle = '#d9892f'; b.beginPath(); b.arc(276, 86, 20, 0, 7); b.fill(); // moon (crescent by overlap)
  b.restore();
  // foreground: pines, canopy, pump (silhouettes)
  rr(f, 18, 18, S - 36, S - 36, 46); f.save(); f.clip(); f.fillStyle = '#10081a';
  const pine = (x, base, h, w) => { f.beginPath(); for (let k = 0; k < 4; k++) { const y0 = base - h * (k / 4), y1 = base - h * ((k + 1.25) / 4), ww = w * (1 - k * 0.2); f.moveTo(x - ww, y0); f.lineTo(x, y1); f.lineTo(x + ww, y0); } f.closePath(); f.fill(); f.fillRect(x - 3, base - 2, 6, 14); };
  pine(60, 330, 210, 34); pine(120, 340, 150, 26); pine(S - 62, 330, 230, 36); pine(S - 118, 340, 140, 24);
  f.fillRect(60, 282, 240, 8); f.fillRect(66, 290, 8, 50); f.fillRect(286, 290, 8, 50); f.fillRect(18, 336, S, 30);              // canopy + posts + ground
  f.fillRect(172, 304, 16, 32); f.fillRect(168, 300, 24, 6);                                                                      // pump
  f.restore();
  // monogram NS: thick white slanted letters, heavy black outline, procedural cracks
  f.save(); f.translate(S / 2, 156); f.transform(1, 0, -0.2, 1, 0, 0); f.font = `900 150px ${font}, Impact, sans-serif`; f.textAlign = 'center'; f.textBaseline = 'middle';
  f.lineJoin = 'round'; f.lineWidth = 20; f.strokeStyle = '#05030a'; f.strokeText('NS', 0, 0); f.fillStyle = '#f4efe4'; f.fillText('NS', 0, 0);
  f.globalCompositeOperation = 'source-atop'; f.strokeStyle = '#2a1d1a'; f.lineWidth = 1.4;
  for (let i = 0; i < 7; i++) { let x = -70 + R() * 140, y = -60 + R() * 20; f.beginPath(); f.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (R() - 0.5) * 26; y += 12 + R() * 10; f.lineTo(x, y); } f.stroke(); }
  f.restore();
  // grime scratches on the plate
  b.save(); rr(b, 18, 18, S - 36, S - 36, 46); b.clip(); b.strokeStyle = '#ffffff14'; b.lineWidth = 1; for (let i = 0; i < 26; i++) { const x = R() * S, y = R() * S; b.beginPath(); b.moveTo(x, y); b.lineTo(x + (R() - 0.5) * 60, y + (R() - 0.5) * 20); b.stroke(); } b.restore();
  return { bg, fg, S };
}

export function playIntro(settings) {
  let seen = false; try { seen = sessionStorage.getItem('nightshift.introSeen') === '1'; } catch (_) { /* ignore */ }
  if (settings.introOn === false || seen || /[?&]nointro\b/.test(location.search)) return Promise.resolve('skipped');
  return new Promise((resolve) => {
    const root = document.createElement('div'); root.id = 'intro'; root.innerHTML = '<canvas></canvas><div class="in-title">NIGHT SHIFT</div><div class="in-sub">Reza Alimohammady · Mehrshad Jamshidi</div><button class="in-skip" type="button" aria-label="Skip intro">SKIP ›</button>';
    document.getElementById('app').appendChild(root);
    const cv = root.querySelector('canvas'), ctx = cv.getContext('2d'); cv.width = W; cv.height = H;
    const title = root.querySelector('.in-title'), sub = root.querySelector('.in-sub'), skip = root.querySelector('.in-skip');
    let layers = null, done = false, t0 = null, raf = 0, audio = null;
    const smoke = Array.from({ length: 14 }, (_, i) => ({ x: (i * 197) % W, y: 120 + ((i * 91) % 360), r: 120 + (i % 5) * 40, v: 6 + (i % 4) * 3, a: 0.05 + (i % 3) * 0.02 }));
    const blob = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#9fb0c4'); g.addColorStop(1, '#9fb0c400'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c; })();
    const grain = document.createElement('canvas'); grain.width = 128; grain.height = 72; const gx = grain.getContext('2d'), gi = gx.createImageData(128, 72);
    // sound: soft sub swell, a low hit as the emblem lights, a faint shimmer; silently skipped if the browser blocks audio before a gesture
    try {
      const AC = window.AudioContext || window.webkitAudioContext, a = new AC(), m = a.createGain(), vol = (settings.master ?? 0.8) * 0.5; m.gain.value = 0; m.connect(a.destination);
      const o1 = a.createOscillator(), o2 = a.createOscillator(), lp = a.createBiquadFilter(); o1.type = 'sine'; o1.frequency.value = 55; o2.type = 'triangle'; o2.frequency.value = 82.5; lp.type = 'lowpass'; lp.frequency.value = 300; o1.connect(lp); o2.connect(lp); lp.connect(m); o1.start(); o2.start();
      const now = a.currentTime; m.gain.setValueAtTime(0, now); m.gain.linearRampToValueAtTime(vol, now + 3); m.gain.setValueAtTime(vol, now + 5.6); m.gain.linearRampToValueAtTime(0, now + 7.1);
      const hit = a.createOscillator(), hg = a.createGain(); hit.frequency.setValueAtTime(70, now + 2.7); hit.frequency.exponentialRampToValueAtTime(32, now + 3.5); hg.gain.setValueAtTime(0, now); hg.gain.setValueAtTime(vol * 0.9, now + 2.7); hg.gain.exponentialRampToValueAtTime(0.001, now + 3.9); hit.connect(hg); hg.connect(a.destination); hit.start(now + 2.7); hit.stop(now + 4);
      audio = { a, m }; const wake = () => { try { if (a.state === 'suspended') a.resume().catch(() => {}); } catch (_) { /* closed */ } }; window.addEventListener('pointerdown', wake, { once: true }); a.resume?.().catch(() => {});
    } catch (_) { audio = null; }
    const finish = (why) => {
      if (done) return; done = true; cancelAnimationFrame(raf); try { sessionStorage.setItem('nightshift.introSeen', '1'); } catch (_) { /* ignore */ }
      try { if (audio) { audio.m.gain.cancelScheduledValues(audio.a.currentTime); audio.m.gain.setTargetAtTime(0, audio.a.currentTime, 0.08); setTimeout(() => audio.a.close?.(), 600); } } catch (_) { /* ignore */ }
      window.removeEventListener('keydown', onKey); root.classList.add('out'); setTimeout(() => { root.remove(); resolve(why); }, 450);
    };
    const canSkip = () => performance.now() - (t0 ?? performance.now()) > SKIP_AT * 1000;
    const onKey = (e) => { if ((e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter') && canSkip()) finish('skipped'); };
    window.addEventListener('keydown', onKey); skip.addEventListener('click', () => finish('skipped')); root.addEventListener('pointerdown', () => { if (canSkip()) finish('skipped'); });
    const ease = (x) => x * x * (3 - 2 * x), clamp = (x) => Math.max(0, Math.min(1, x));
    const frame = (now) => {
      raf = requestAnimationFrame(frame); if (t0 === null) t0 = now; const t = (now - t0) / 1000; if (t > DUR) return finish('done');
      skip.classList.toggle('on', t > SKIP_AT);
      ctx.fillStyle = '#030408'; ctx.fillRect(0, 0, W, H);
      const fadeIn = ease(clamp((t - 0.9) / 1.6)), fadeOut = 1 - ease(clamp((t - 6.4) / 0.8));
      ctx.globalCompositeOperation = 'lighter';
      for (const s of smoke) { const x = ((s.x + t * s.v) % (W + 300)) - 150; ctx.globalAlpha = s.a * Math.min(1, t / 1.2) * fadeOut * (0.7 + 0.3 * Math.sin(t * 0.6 + s.r)); ctx.drawImage(blob, x - s.r, s.y - s.r * 0.7 + Math.sin(t * 0.3 + s.r) * 10, s.r * 2, s.r * 1.4); }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      if (layers) {
        const push = 1.1 - 0.1 * ease(clamp(t / DUR)), size = 360 * 1.0 * push, cx = W / 2, cy = H / 2 - 24, px = Math.sin(t * 0.35) * 5, flick = t > 2.6 && t < 3.3 ? (Math.sin(t * 60) > 0.2 ? 1 : 0.35) : 1;
        // neon rim: wide soft stroke behind the plate, pulsing
        const glow = (0.55 + 0.15 * Math.sin(t * 2)) * fadeIn * flick * fadeOut; ctx.save(); ctx.globalAlpha = glow; ctx.shadowColor = '#ff3d8f'; ctx.shadowBlur = 40; ctx.strokeStyle = '#ff4d94'; ctx.lineWidth = 5; rr(ctx, cx - size * 0.46 - 2, cy - size * 0.46, size * 0.92, size * 0.92, 40 * push); ctx.stroke();
        ctx.shadowColor = '#2bd6e6'; ctx.strokeStyle = '#2bd6e6'; ctx.beginPath(); ctx.rect(cx + 40, cy - size * 0.4, size * 0.46 - 40, size * 0.84); ctx.save(); ctx.clip(); rr(ctx, cx - size * 0.46 - 2, cy - size * 0.46, size * 0.92, size * 0.92, 40 * push); ctx.stroke(); ctx.restore(); ctx.restore();
        ctx.globalAlpha = fadeIn * fadeOut * (flick < 1 ? 0.8 : 1);
        ctx.drawImage(layers.bg, cx - size / 2 - px * 0.4, cy - size / 2, size, size); ctx.drawImage(layers.fg, cx - size / 2 + px, cy - size / 2 + Math.sin(t * 0.5) * 1.5, size, size);
        // light sweep across the plate
        const sw = clamp((t - 3.5) / 1.8); if (sw > 0 && sw < 1) { ctx.save(); rr(ctx, cx - size * 0.46, cy - size * 0.46, size * 0.92, size * 0.92, 40 * push); ctx.clip(); const x = cx - size * 0.6 + sw * size * 1.2, g = ctx.createLinearGradient(x - 60, 0, x + 60, 0); g.addColorStop(0, '#fff0'); g.addColorStop(0.5, '#ffffff38'); g.addColorStop(1, '#fff0'); ctx.globalAlpha = fadeOut; ctx.fillStyle = g; ctx.fillRect(x - 60, cy - size / 2, 120, size); ctx.restore(); }
        ctx.globalAlpha = 1;
      }
      const d = gi.data; for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } gx.putImageData(gi, 0, 0);
      ctx.globalAlpha = 0.07; ctx.globalCompositeOperation = 'overlay'; ctx.drawImage(grain, 0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.85); vg.addColorStop(0, '#0000'); vg.addColorStop(1, '#000d'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
      title.style.opacity = ease(clamp((t - 4.0) / 1.2)) * fadeOut; title.style.letterSpacing = (0.3 + 0.06 * clamp((t - 4) / 3)) + 'em'; sub.style.opacity = 0.7 * ease(clamp((t - 4.8) / 1.2)) * fadeOut;
    };
    (document.fonts?.load ? Promise.race([document.fonts.load("900 40px ChineseRocks"), new Promise((r) => setTimeout(r, 1200))]) : Promise.resolve()).catch(() => {}).then(() => { layers = buildLayers('ChineseRocks'); });
    raf = requestAnimationFrame(frame);
  });
}
