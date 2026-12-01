import { Builder } from './Build.js';
import { buildInterior } from './Interior.js';
import { buildExterior } from './Exterior.js';
import { buildExteriorDetail } from './ExteriorDetail.js';
import { buildAtmosphere } from './Atmosphere.js';
import * as THREE from 'three';

/** Composes the Dale's Stop environment (interior + exterior). */
export function buildGasStation(game, world) {
  const B = new Builder(game, game.renderer.scene);
  world.builder = B;
  world.lighting.buildRoomTubes(B);
  buildInterior(game, B, world);
  buildExterior(game, B, world);
  world.atmosphere = buildAtmosphere(game, world);
  const XG = new THREE.Group(); XG.name = 'ExteriorDetail'; game.renderer.scene.add(XG); B.parent = XG;
  buildExteriorDetail(game, B, world, XG, world.atmosphere.env);
}
