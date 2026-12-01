import * as THREE from 'three';

export const QUALITY = {
  low: { pr: 0.75, shadows: false, shadowSize: 0, rain: 500, lambert: true, spot: 0 },
  medium: { pr: 1.0, shadows: true, shadowSize: 512, rain: 1100, lambert: false, spot: 1 },
  high: { pr: 1.5, shadows: true, shadowSize: 1024, rain: 1800, lambert: false, spot: 1 }
};

export class RendererSystem {
  constructor(game) {
    this.game = game;
    const root = document.getElementById('game-root');
    const q = game.settings.quality;
    this.dyn = 1; this.renderer = new THREE.WebGLRenderer({ antialias: q !== 'low' && !game.platform?.isMobile, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    root.appendChild(this.renderer.domElement);
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x04060a);
    this.scene.fog = new THREE.FogExp2(0x070a0f, 0.017);
    this.camera = new THREE.PerspectiveCamera(game.settings.fov, 1, 0.05, 260);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);
    this.camera.layers.set(0);
    this.altMats = new WeakMap();
    window.addEventListener('resize', () => this.resize());
    this.applyQuality(q); this.resize();
  }
  get preset() { return QUALITY[this.game.settings.quality] || QUALITY.medium; }
  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    const cap = this.game.platform?.isMobile ? Math.min(this.preset.pr, 1.25) : this.preset.pr; const pr = Math.min(window.devicePixelRatio || 1, cap) * this.game.settings.resScale * this.dyn;
    this.renderer.setPixelRatio(Math.max(0.35, pr)); this.renderer.setSize(w, h, false);
    this.renderer.domElement.style.width = '100%'; this.renderer.domElement.style.height = '100%';
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }
  applyQuality(name) {
    const p = QUALITY[name] || QUALITY.medium;
    this.renderer.shadowMap.enabled = p.shadows;
    this.resize();
    this.tierize(this.scene);
    this.game.world?.lighting?.setQuality?.(name); this.applyShadowSettings(name);
    this.game.world?.weather?.setQuality?.(p.rain);
  }
  /**
   * Shadow cost control. Tiny props (a candy bar, a pen) cast a shadow smaller than a shadow-map texel, so dropping them from the shadow pass is
   * invisible but removes hundreds of draw calls. The limit grows on lower tiers. Every mesh remembers its original flag, so quality can go back up.
   * The Shadow Quality setting (auto/off/low/high) overrides the tier for the main shadow-casting light only.
   */
  applyShadowSettings(name) {
    const lim = { low: 0.16, medium: 0.07, high: 0 }[name] ?? 0.07, sq = this.game.settings.shadowQuality || 'auto';
    this.scene.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh) return;
      if (o.userData.shadowOrig === undefined) o.userData.shadowOrig = o.castShadow;
      if (!o.userData.shadowOrig) return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const r = o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z, 0.001);
      o.castShadow = o.userData.keep || r >= lim;
    });
    const L = this.game.world?.lighting?.spot;
    if (L && sq !== 'auto') { this.renderer.shadowMap.enabled = sq !== 'off'; L.castShadow = sq !== 'off'; if (sq !== 'off') { const sz = sq === 'high' ? 1024 : 512; if (L.shadow.mapSize.x !== sz) { L.shadow.mapSize.set(sz, sz); L.shadow.map?.dispose(); L.shadow.map = null; } } }
  }
  /** Swap MeshStandard/Physical -> MeshLambert on Low (cheaper on Intel HD class GPUs). Character meshes (userData.keep) are never swapped. */
  tierize(root) {
    const lambert = this.preset.lambert;
    root.traverse((o) => {
      if (!o.isMesh || o.userData.keep) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const out = mats.map((m) => {
        if (lambert && (m.isMeshStandardMaterial)) {
          let a = this.altMats.get(m);
          if (!a) {
            a = new THREE.MeshLambertMaterial({ color: m.color, map: m.map, emissive: m.emissive, emissiveMap: m.emissiveMap, emissiveIntensity: m.emissiveIntensity, transparent: m.transparent, opacity: m.opacity, side: m.side, alphaMap: m.alphaMap, vertexColors: m.vertexColors, fog: true });
            a.userData.orig = m; this.altMats.set(m, a);
          }
          return a;
        }
        if (!lambert && m.userData?.orig) return m.userData.orig;
        return m;
      });
      o.material = Array.isArray(o.material) ? out : out[0];
    });
  }
  setFov(f) { this.camera.fov = f; this.camera.updateProjectionMatrix(); }
  render() { this.renderer.render(this.scene, this.camera); }
}
