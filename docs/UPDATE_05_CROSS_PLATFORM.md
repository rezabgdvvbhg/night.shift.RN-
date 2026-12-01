# Update 05 — cross-platform, performance, intro, credits

## Run
`npm install` then `npm start` (Vite, http://localhost:5173). `npm run build` creates `dist/`. For a phone on the same Wi-Fi open `http://<computer-ip>:5173` (Vite prints the Network URL). Use `?debug` to show the performance monitor (F3 toggles), `?nointro` to skip the intro.

## Startup order
1. Intro (≈7 s, skippable after 1.4 s, off in Settings; once per browser session). Only the network is busy during the intro (heavy models are prefetched), so the animation does not stutter.
2. Main loading screen. 3. Platform question («از چه دستگاهی استفاده می‌کنید؟») — first run only, bilingual with EN/فارسی toggle. 4. Main menu.
The choice is stored in the single settings object (`nightshift.settings.v1`, version 2). Settings → *Control mode* changes it without a restart.

## Windows mode
Unchanged: keyboard + pointer-lock mouse, existing prompts and menus. Mouse sensitivity/keyboard help appear only in this mode.

## Android / touch mode
Joystick (analog, dead zone, multi-touch), free look by dragging anywhere else, context buttons (USE glows when something is interactable, RUN hold, CROUCH toggle, LIGHT, PHONE only when a message arrived, SKIP only in cutscenes, ✕ only in inspect/phone/mini-games, pause). Portrait shows a "rotate your device" screen and pauses the game; the layout respects safe areas. Inspect objects: one finger rotates, two fingers pinch-zoom. Cleaning mini-game uses pointer events.
Customize: Settings → MOBILE CONTROLS → Customize Layout. Drag controls, tap to select and resize, opacity, presets (Standard / Left-handed / Compact / Custom), overlap is refused, Save / Cancel / Reset. Joystick/camera sensitivity, button size and opacity sliders. Stored as `settings.mobile` with `v: 1`; an unknown version falls back to defaults.
Architecture: `systems/InputManager.js` (logical actions → the same events/analog values the game already reads), `ui/MobileControls.js`, `systems/Platform.js`.

## Performance
`systems/Performance.js`: tier detection (GPU string, cores, memory, touch) → Low/Medium/High; Settings → Graphics quality Auto/Low/Medium/High, Resolution scaling, Frame rate (Auto/30/60), Shadow quality, Film grain. Auto mode uses dynamic resolution first (steps of 0.1 down to 0.65, 0.55 on mobile, cooldowns), only then lowers the tier (20 s cooldown); it raises quality at most once per session after a long stable period. Only render settings change — simulation, dialogue, story timing and audio never do.
Optimisations: tiny props leave the shadow pass (radius limit 0.16 / 0.07 / 0 m on Low / Medium / High; measured casters 488 / 530 / 555, restored when quality goes up — a modest gain), mobile pixel-ratio cap 1.25, no MSAA on mobile, heavy model prefetch during the intro. Nothing was removed from the scene.
Baseline measured with headless software rendering (draw calls are meaningful, FPS is not): menu 429 calls, store 369, forecourt 947 calls / 431 k triangles; 555 shadow casters. See QA_REPORT for after-numbers.

## Credits
`ui/Credits.js`, content in `data/credits.js`. Director REZA ALIMOHAMMADY, writer MEHRSHAD JAMSHIDI (names never translated); other roles carry truthful descriptions, not invented people — add names in `data/credits.js`. Starts 9 s after the ending card (or on tap/click), scrolls for the length of "The Quiet After 3AM", fades the music, Skip button, then returns to the ending card with *Main menu*. Also in Credits → *Watch the credits*.
