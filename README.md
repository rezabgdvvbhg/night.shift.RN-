# NIGHT SHIFT

First-person psychological horror. Dale's Stop, Millbrook, Ohio, October 14, 2019. Roughly 30 minutes (design target; not timed with a human player).

All rights and benefits of this game belong to Reza Alimohammadi and Mehrshad Jamshidi.
تمام حقوق و منافع این بازی متعلق به آقایان رضا علیمحمدی و مهرشاد جمشیدی می‌باشد.

## Install and run
Requires Node.js 18+ and a browser with WebGL2 (current Chrome/Edge/Firefox).

The release is delivered as numbered ZIP parts (the supplied FBX characters make it larger than the 30 MiB upload limit).
Extract **all parts into the same empty folder** (merge when asked), then in that folder:
```
npm install
npm start        # vite --host 0.0.0.0  → http://localhost:5173
npm run build    # optional production bundle in dist/ (npm run preview to serve it)
```
`npm start` and `npm run build` first run `scripts/check-install.mjs`, which stops with a clear message if any of the six FBX files is missing.

## Platforms
Windows (keyboard + mouse) and Android (touch) — chosen on first start, changeable in Settings → Control mode. See docs/UPDATE_05_CROSS_PLATFORM.md (mobile controls, customization, graphics quality, `?debug` monitor).

## Controls
WASD move · Mouse look · Shift sprint · C crouch · E interact · F flashlight · Q check phone (when notified) · Space/Enter skip cutscene · Esc pause · 1–3 dialogue choices · in inspect view: drag to rotate, R flip, Tab/←→ switch item, Esc/E close · in optional activities: mouse/keyboard as shown on screen, E/Esc closes.

## Settings
Mouse sensitivity, FOV, master/music/SFX volume, graphics Low/Medium/High (also controls character texture size), resolution scale, fullscreen, mouse inversion, placeholder-voice toggle. Saved to localStorage. Checkpoints save after every story event (Continue / Restart checkpoint).

## Structure
```
src/main.js, src/game/      Game (state machine, loop), Renderer, Camera director, Player, World, utils
src/systems/                Events/flags, Story (clock, events), Dialogue, Interactions (registry + handlers), MiniGames, Inventory, Save, Audio
src/characters/             FbxCharacter (supplied FBX models, morph faces, pose overlays), NPC controller + pathfinding, procedural fallback
src/vendor/FBXLoader.js     three r160 FBXLoader with a morph-target triangulation fix (see docs/FBX_CHARACTERS.md)
src/environment/            Interior, InteriorDetail, Exterior, ExteriorDetail, Atmosphere, Lighting, Weather, Vehicles, CCTV, Doors, Collision, Textures, TexturesV2
src/data/characters/*.json  Character data (heights, voices, behaviour)
src/data/story/             dialogue.js, events.js, cast.js, Evidence.js
src/ui/                     HUD (objective panel top-left), subtitles, menus, inspect, phone
public/assets/              fonts (incl. ChineseRocks.otf), characters/fbx/*.fbx
docs/                       FBX_CHARACTERS.md, QA_REPORT.md, ASSET_STATUS.md, story/*.md
tools/                      Playwright test scripts used for QA (t3 = full-story run, t12 = activities)
```

## What is in the game
- Story: 22:02 → 02:51 at Dale's Stop; Tara, Walter (Emily's father), the receipt, the phone calls, Mr. Miller, the sealed bag, Officer Ruiz and the arrest (Route 9 hit-and-run, the "deer" repair order), then a final crash and police siren heard from the highway, and Tara's last message. Details: `docs/story/`.
- Six supplied FBX characters (see `docs/FBX_CHARACTERS.md`), lip-sync/expressions through morph targets, pose overlays (walk, sit, cuffed, radio, cup, fear, talking gestures).
- Contextual "[E]" prompts (range- and line-of-sight-checked), top-left objective panel, subtitles with speaker names and sound captions, inspectable evidence, inventory, checkpoints.
- Optional night-shift activities (do not change the story): coffee machine, cash register, shelf sorting, delivery check, spill cleaning, telephone, CCTV monitor.
- Rain, fog, flickering lights, blackouts, procedural spatial audio.

## Known limitations
See `docs/QA_REPORT.md` (honest list of what was and was not tested) and `docs/FBX_CHARACTERS.md`.


## Documentation for the festival jury
- `docs/GAME_PROFILE.md` — game profile (5 phases)
- `docs/AI_USAGE.md` — AI usage table
- `docs/USER_GUIDE.md` — user guide (FA/EN); also in-game: Main menu → How to Play
- `docs/GDD.md` — game design document


## Languages (English / فارسی)
Settings → **Game language**, **Subtitle language**, **Voice language** (each English or Persian, independent). English and Persian voice packs are in `public/assets/audio/voice/` and `voice_fa/`. See `docs/LANGUAGES.md` and `docs/VOICE_INTEGRATION.md`.

## Posters
Drop your own images into `public/assets/posters/` and list them in `manifest.json` (slots `east_a`, `east_b`). The four Red Dead / Netflix-branded poster images that were sent are **not** bundled (third-party characters and logos); see `docs/QA_REPORT.md`.
