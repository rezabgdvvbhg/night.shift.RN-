# Asset Status (honest)

| Category | Status |
|---|---|
| 3D characters | Six supplied FBX models (see `docs/FBX_CHARACTERS.md`); procedural characters remain only as an automatic fallback if an FBX fails to load. Miller's model does not match the described character; Tara wears shorts; Ruiz has no hair. |
| Environment | 100% procedural Three.js geometry with canvas-generated textures (TexturesV2: worn tile, painted walls, wet asphalt with roughness maps, glass streaks) plus baked reflections, sky dome, halos and mist. No imported meshes. Shapes are simple/boxy in places (vehicles, props). |
| Audio | 100% procedural WebAudio (ambience, SFX, rain, engines, phone, footsteps by surface, spatial panning). **No music files.** |
| Voices | Supplied recordings: English (`public/assets/audio/voice/`) and Persian (`public/assets/audio/voice_fa/`), selectable in Settings. No TTS. |
| Emily's portrait / reference | Not supplied; drawn procedurally as a placeholder. |
| Fonts | Supplied DigiCraft, FedraAR, Hamrah (Persian) and ChineseRocks (logo, loading title, title cards) in `public/assets/fonts`. |
| Story text | Written for this project to the supplied story beats and canon directive (no verbatim authored script was supplied). Replaceable in `src/data/story/dialogue.js`. |


## Update: audio, vehicles, environment fixes, CCTV
* **Voice**: 14 supplied recordings → 107 clips (see `docs/VOICE_INTEGRATION.md`). Miller: none.
* **Vehicles** (GLB, `public/assets/vehicles/`): police-car (cruiser), matiz (Tara), pickup (truck), citroen (Daniel's car), mercedes-old (Miller). Per-vehicle config in `src/environment/VehicleModels.js` (length, yaw, clearance); procedural vehicles remain as fallback if a GLB fails to load. Collision uses oriented rectangles (`Collision.addOriented`), not oversized boxes.
* **Environment fixes**: hollow coolers with visible stock, new product library (`Products.js`: lathe cans/bottles, bag shapes, invented brands), gum stand, cigarette wall (collision was registered at the origin – fixed), fuel nozzles with hoses, facade sign and roadside sign repositioned (no intersection with slab/poles).
* **CCTV**: press E at the monitor → interface with 4 camera thumbnails, enlarged view, ALL grid, close button; feeds are genuinely re-rendered from the in-scene cameras (~0.35 s refresh), not static images.
