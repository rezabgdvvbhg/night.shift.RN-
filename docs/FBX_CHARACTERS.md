# FBX characters

The six supplied models live in `public/assets/characters/fbx/` and are loaded by `src/characters/FbxCharacter.js`
(FBXLoader → SkeletonUtils.clone → Mixamo-named skeleton, shared Idle/Walk/Run clips). If a file is missing or fails to load,
the game falls back to the older procedural character for that role (the QA report shows `model: fbx` vs `procedural-fallback`).

| Story role | File | Config key | Notes |
|---|---|---|---|
| Daniel | daniel.fbx (Athletic_man) | `daniel` | blue shirt, jeans |
| Tara | tara.fbx (Athletic_man1) | `tara` | the model wears **denim shorts**, not long trousers; legs are part of the mesh so this cannot be recolored away |
| Mr. Miller | miller.fbx (Athletic_man 2) | `miller` | **MISMATCH**: the model is a thobe + keffiyeh figure, not the elderly American regular in the story. Kept as supplied (sunglasses hidden). To replace: drop a new FBX over `miller.fbx` (or add a `file:` entry in `FBX_CONFIG.miller`), adjust `hide:` for any accessory materials. Voice, dialogue and behaviour come from `src/data/characters/elderly_man_01.json` and do not depend on the model. |
| Walter (Emily's father) | walter.fbx (Athletic_man3) | `walter` | grey fedora and dark suit/tie; the story's "worn grey coat" is approximated |
| First officer | ruiz.fbx (The American Sheriff) | `ruiz` | uniform re-colored navy; sheriff hat re-colored dark navy, hat band/badge hidden; **no hair and no mustache** (the model has neither; the hat covers most of the head) |
| Second officer | officer2.fbx (Character) | `officer2` | uniform re-colored navy; hat, sunglasses hidden; goatee comes from the model |

## What `FbxCharacter.js` does
- Per-character config (`FBX_CONFIG`): hidden materials, flat re-colored uniform materials, hat tint.
- Uniform: the supplied officer outfits are tan/teal. The story uses navy uniforms, so uniform fabric materials get a flat navy colour (texture and noisy normal map dropped). The dark oval chest patches were the untextured pocket-flap material and now match the shirt.
- Hat: the supplied hat has broken vertex normals (striped brim); it uses flat shading and a solid colour.
- Hair/brows/lashes: alpha-tested, double-sided; brows/lashes use polygon offset to avoid z-fighting. "Skin details" overlay material stays hidden (it only added scribble-like detail; hiding it does not change the face visibly).
- Meshes are welded into indexed geometry at load (~150k → ~28k vertices per body, same look) to keep memory and GPU load modest. Textures are downscaled per graphics quality tier.
- Animation: Mixamo-style Idle/Walk/Run clips (root motion stripped), walk speed matched to `REF_WALK = 1.25 m/s` to limit foot sliding, plus world-space bone overlays for: sit, cuffed (hands behind back), radio (right hand to shoulder), holding a cup, fear/hunched, talking gestures, head/eye look-at.
- Faces: ARKit-style morph targets (blink, brows, smile, jaw, mouth) and Oculus visemes for lip-sync. Each mesh uses its own morph dictionary.

## `src/vendor/FBXLoader.js`
Copy of three r160's FBXLoader with one fix. Stock loader triangulates polygons larger than triangles with earcut using the *current* geometry's positions; for morph targets those are sparse deltas, so the morph mesh was triangulated differently from the base mesh and any active mouth/eye shape corrupted the face (black speckles). The patch (`triangulationPositions`) triangulates morph targets from the base positions.

## Verified visually (headless Chromium, software rendering)
All six faces and outfits in-store; walking (Walter), talking with smile and lip movement (Tara), radio (Ruiz), cuffed (Daniel), holding a cup (Walter), fear (Tara), sitting (Miller, only legs-bent overlay and body lowering were checked from the front, no chair interaction was verified). See `docs/QA_REPORT.md`.

## Known character limitations
- Miller does not match the described character (see above). Tara wears shorts. Ruiz has no hair/mustache.
- Pose overlays are procedural bone rotations, not authored animation clips: the radio pose raises the hand but is approximate, and sitting lowers the body and bends the legs without a dedicated sit clip.
- Facial animation is limited to what the supplied morph targets provide; there is no tongue/teeth articulation beyond that.
