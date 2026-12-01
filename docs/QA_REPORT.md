# QA Report (final build)

Environment: headless Chromium (Playwright) with **software WebGL (SwiftShader)**, Linux container. No real GPU, no human playtest, no audio output device, no gamepad/touch. Frame-rate claims cannot be made from this environment.

Method: tests drive the real game (`window.__game`) with deterministic stepping (`game.manual = true`, `await __game.simulate(sec, dt, render)`). Where noted, the CCTV render-target update was switched off for speed (`world.cams.update = noop`).

## Tests actually run (this build)

| # | Test (script) | Result |
|---|---|---|
| 1 | **Full story, start to ending** (`tools/t3.mjs`): New Game → every event 22:02 → 02:51 in normal (non-fast) mode, answering phone, inspecting receipt/bag, ringing up customers, Walter choice, police scene, arrest, final sequence, Tara's message, end card. | Reached the end card ("NOBODY CAME IN.", rights lines). 0 page errors, 0 console errors. Screenshots reviewed: Ruiz entrance, deer line, arrest, Walter's return, end card. |
| 2 | **Canon dialogue on screen**: subtitles for the Route 9 / deer lines and the arrest were observed in the full run. | Pass. |
| 3 | **Final crash + siren** (`tools/t15.mjs`): jumped to the `final` event; recorded subtitles and sound calls. | Captions `[Tires skid…]`, `[A heavy impact. Glass.]`, `[…police siren.]` shown in order; sounds `skid`, `crash`, `siren` triggered; Tara's phone sequence follows. Sound *quality* not judged (no audio device). |
| 4 | **All six FBX characters** in the store (`tools/t9.mjs`) | All spawn as `fbx` (not fallback), no errors; screenshots reviewed (faces clean, hair visible, navy uniforms, hat OK). |
| 5 | **Face morph fix**: each morph shape tested alone on a character, then talking with expressions | No corruption after the FBXLoader fix. |
| 6 | **Poses** (`tools/t13.mjs`): Ruiz radio, Daniel cuffed, Miller sit, Walter holding cup, Tara fear, Walter walking, Tara talking | Visually inspected. Cuffed, cup, fear, walk, talk look acceptable; radio is approximate (hand rises beside the head rather than to the shoulder mic); sitting was only viewed from the front without a chair. |
| 7 | **Optional activities through the real UI** (`tools/t12.mjs`): coffee (placing cup, roast, timed pour), register (typed total), shelves (click item then shelf, wrong-shelf feedback), delivery inspection (OK/MISMATCH submit), spill cleaning (mouse wipe), telephone | Each completed and set its `mg_*` flag; Esc/E closes and restores gameplay; 0 errors. Failure paths checked: wrong-shelf message, "pick a product first". Retry paths for coffee/register exist but were not exhaustively exercised. |
| 10 | **Map redesign visual audit** (`tools/t17.mjs`): counter, aisle, cooler, front, bathroom, storage, office, forecourt, road | Screenshots reviewed; fixed black vents, black mirror, striped shelf texture. Exterior is intentionally very dark. |
| 8 | **Room audit** (`tools/t16.mjs`): screenshots of bathroom, storage, office, back area, forecourt, road | All exist and are reachable (lights off in those shots). See limitations. |
| 9 | **Welding/memory**: vertex counts before/after | ~146k → ~27k vertices per body mesh; look unchanged. JS heap after spawning all six ≈ 435 MB (software renderer, high texture tier). |

## Not tested / not claimed
- Real-GPU performance, frame rate, thermal behaviour on "modest Windows PCs". Mitigations exist (welded meshes, texture downscale per quality tier, Low/Medium/High setting, resolution scale) but are unmeasured.
- Audio quality/mix in real browsers/speakers.
- A human full playthrough, pacing/length (design target ≈ 30 min).
- Gamepad/touch, Firefox/Safari, mobile.
- Failure states beyond what the story has: there is no player-death/"game over" in this game; the story always ends at the arrest/final message. Restart/Continue from checkpoints exist (`SaveSystem`) and were tested in phase 1 only, not re-run in this build.
- Collision/stuck-NPC audit by exhaustive walking: only what the full run exercised (NPC watchdog teleports prevented any stall; none was needed to avoid a deadlock in the run, but the log does not count teleports).
- Pointer-lock behaviour of the optional activities on every browser.

## Known limitations (honest)
1. **Map: surface/atmosphere redesign, not a new layout.** The store/forecourt layout, collision and NPC waypoints are unchanged (so the story and activities are unaffected). What changed: all main surfaces were re-authored (worn chipped lino with dirty grout, mop marks and glossy wet patches; painted walls with chair rail, rubber base, water streaks, mildew, peeling and nicotine haze; stained drop ceiling with T-bar; cracked, patched, oil-stained wet asphalt with a roughness map; rain-streaked glass; rusty steel shelves). New dressing: entrance mat and wet footprints, ceiling vents/conduit/water stains, taped notices, an Oct-2013 calendar in the office (14th circled, earlier days crossed out), counter clutter, fallen products, wet-floor sign, mop bucket, extinguisher, convex mirror, cracked bathroom mirror, stacked cartons in storage, puddles with baked sky reflections, drains, skid marks, hoses, hazard bollards, road signs (ROUTE 9, MILLBROOK), overhead power lines, a painted night-sky dome, light halos, a street-lamp light cone and slow ground mist. Everything is procedural and still low-poly/boxy; it is atmospheric, not photoreal, and was judged only from software-rendered screenshots.
2. **Characters**: Miller's model is not the elderly American described in the story (documented, replaceable); Tara wears shorts; Ruiz has no hair/mustache; pose overlays are procedural bone rotations, not authored clips. See `docs/FBX_CHARACTERS.md`.
3. **Voices** are the supplied recordings (EN + FA); lines without a recording (two stage-note lines) are subtitle-only.
4. **Dialogue wording** is this project's own writing built on the supplied beats/canon directive; no verbatim authored script was supplied. The final crash/siren is an interpretation: an unexplained crash heard far off on the highway, then a siren (no new supernatural explanation).
5. CCTV is the existing four-feed monitor, not a scored mini-game. Activities are optional and do not alter the story (only set `mg_*` flags).
6. Horror: rain, fog, flickering/blackouts, silence/ambience, final crash and siren, procedural spatial audio exist from phase 1; no additional new scripted scares were added in this pass.
7. Memory is high (~435 MB heap with all six characters at the highest texture tier); use Low/Medium graphics on weak machines.


## Major update (audio / vehicles / environment / CCTV)
| Test | Result |
|---|---|
| `tools/t19.mjs` voice playback + subtitle timing | see final report |
| `tools/t21.mjs` vehicle oriented-collision | 0 samples inside any vehicle, closest approach 0.28 m |
| `tools/t17.mjs` environment views (gum, coolers, aisle, pumps, nozzle, signs) | inspected visually, no floating/intersecting objects seen in the checked views |
| `tools/t22.mjs` CCTV: open, select cam 2/4, ALL, close button, E close | state returns to `playing`, mouse did not rotate the player while open, no console errors |


## Persian dubbing / language update
| Test | Result |
|---|---|
| `tools/t19.mjs "" en` / `"" fa` – every dialogue scene incl. all 3 choice branches | both: 39 scenes, 127 subtitle lines, 122 voiced, 0 TTS, 0 overlaps, 0 duration mismatches, 0 missing files, 115 clips per language |
| `tools/t3fa.mjs` – full story to the end card with game/subtitle/voice = Persian | completed, no console errors; untranslated UI strings found were added to the dictionary |
| `tools/t12.mjs` mini-games, `t15` crash/siren, `t21` vehicle collision, `t22` CCTV | pass (run after the language change) |
| `tools/t25.mjs` – every interaction label | all have a Persian string |
| Visual checks (`t17`, `t24`) | OPEN/WE CARD readable from outside and inside; office desk set rotated 180° as one group; poster slot test (temporary test image, then removed); Persian menus and RTL subtitles |


## Update 05 — cross-platform / performance / intro / credits
| Test | Result |
|---|---|
| `tools/t33.mjs` desktop: intro plays, Skip works, platform screen EN and FA, choice saved, not asked again after reload | pass |
| `tools/t33.mjs` Android-like device (Chromium mobile emulation, real touch events through CDP, 915×412): platform suggests Mobile, mobile UI appears, joystick + camera drag at the same time (moved 1.05 m, yaw −0.34 rad), pause button, layout editor drag/save, layout survives reload, portrait guide | pass |
| `tools/t34.mjs` credits EN + FA: auto-start after the end card, names exactly `REZA ALIMOHAMMADY` / `MEHRSHAD JAMSHIDI`, Skip returns to the end card with Main menu, master volume restored | pass |
| `tools/t35.mjs` credits layout at several scroll positions (screenshots) | readable, final logo last |
| `tools/t36.mjs` Windows regression: W / Shift / Esc keyboard path, analog input stays zero, quality tiers (casters 488 / 530 / 555), dynamic resolution (pixel ratio follows, CSS size unchanged), FPS-cap values | pass |
| `tools/t28.mjs en` full story to the end, NPC/vehicle monitors | reached `final`, no script errors, no NPC inside a vehicle, no car-vs-world hit, closest NPC pair 0.62 m; two officer2 position jumps (1.5–1.7 m between samples) reported at the police scene (not seen in the finer `t29` run) |
| `tools/t28.mjs fa` full story in Persian (game/subtitle/voice) | reached `final`, no script errors, no car-vs-world hit, no NPC in a vehicle, no position jumps at the police scene (only the existing hidden Tara exit); untranslated: English rights line (intentional), key names in the help sheet |
| Not tested | real Android hardware or browser, real touch latency, real low-end GPUs, fullscreen/orientation lock on devices, audio autoplay on real phones |
