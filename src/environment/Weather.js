import * as THREE from 'three';

/** Rain curtain outside the store (rain streaks only exist in front of the glass), plus wind level hook. Story drives level 0..1. */
export class Weather {
  constructor(game, scene) {
    this.game = game; this.level = 0; this.wind = 0.25; this.count = 1100;
    this.mat = new THREE.LineBasicMaterial({ color: 0xa8b8cc, transparent: true, opacity: 0, fog: true, depthWrite: false });
    this.lines = null; scene.add(this.root = new THREE.Group());
    this.build(game.renderer.preset.rain);
  }
  build(n) {
    if (this.lines) { this.root.remove(this.lines); this.lines.geometry.dispose(); }
    this.count = n; const pos = new Float32Array(n * 6); this.seed = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { this.seed[i * 3] = -26 + Math.random() * 52; this.seed[i * 3 + 1] = Math.random() * 14; this.seed[i * 3 + 2] = 5.5 + Math.random() * 24; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.lines = new THREE.LineSegments(g, this.mat); this.lines.frustumCulled = false; this.root.add(this.lines); this.update(0);
  }
  setQuality(n) { if (n !== this.count) this.build(n); }
  set(level, wind) { this.level = level; if (wind !== undefined) this.wind = wind; this.game.audio.setWeather(level, this.wind); }
  update(dt) {
    this.mat.opacity += (this.level * 0.32 - this.mat.opacity) * Math.min(1, dt * 1.5);
    this.lines.visible = this.mat.opacity > 0.01; if (!this.lines.visible) return;
    const p = this.lines.geometry.attributes.position.array, s = this.seed, n = this.count, sp = 14 + this.level * 6, slant = 0.12 + this.wind * 0.2;
    for (let i = 0; i < n; i++) {
      s[i * 3 + 1] -= sp * dt; if (s[i * 3 + 1] < 0) { s[i * 3 + 1] += 14; s[i * 3] = -26 + Math.random() * 52; }
      const x = s[i * 3], y = s[i * 3 + 1], z = s[i * 3 + 2], o = i * 6;
      p[o] = x; p[o + 1] = y; p[o + 2] = z; p[o + 3] = x + slant * 0.5; p[o + 4] = y + 0.45; p[o + 5] = z;
    }
    this.lines.geometry.attributes.position.needsUpdate = true;
  }
}
