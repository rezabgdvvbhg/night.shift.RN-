/**
 * Warms the HTTP cache with the heavy model files while the intro plays (network only — no main-thread work, so the intro animation stays smooth).
 * The real loaders then hit the cache. Failures are ignored: these files are loaded again, properly, by the game.
 */
const FILES = ['characters/fbx/daniel.fbx', 'characters/fbx/tara.fbx', 'characters/fbx/walter.fbx', 'characters/fbx/ruiz.fbx', 'characters/fbx/officer2.fbx', 'characters/fbx/miller.fbx',
  'vehicles/pickup.glb', 'vehicles/police-car.glb', 'vehicles/matiz.glb', 'vehicles/citroen.glb', 'vehicles/mercedes-old.glb'];
export async function prefetchAssets(stop = () => false) {
  for (const f of FILES) { if (stop()) return; try { const r = await fetch('/assets/' + f, { cache: 'force-cache' }); await r.arrayBuffer(); } catch (_) { /* ignore */ } }
}
