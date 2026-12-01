# Languages (English / فارسی)

Settings contain three independent choices — **Game language** (menus, HUD, objectives, prompts, inventory, mini-games, CCTV interface), **Subtitle language** and **Voice language**. Each is English or Persian and is stored in the browser (`nightshift.settings.v1`). Any combination works (e.g. Persian voice with English subtitles).

## How it works
* `src/i18n/I18n.js` – the three language states; a DOM translator (exact-string lookup, then a few patterns) for UI text; subtitle lookup by dialogue-line id.
* `src/i18n/fa_dialogue.js` – Persian subtitle text per line id. Source: the owners' Persian script (115 spoken lines); the two stage notes `(line noise)`/`(no answer)` and the three SFX captions are translations of the existing English notes.
* `src/i18n/fa_ui.js` – Persian UI strings keyed by the English source string. A missing entry simply stays English (never an error).
* Voices: `public/assets/audio/voice/` (EN) and `public/assets/audio/voice_fa/` (FA), each with a `manifest.json` (real clip durations, speaker, loudness gain). The subtitle timing always follows the clip of the selected *voice* language.
* Persian uses the project's bundled Persian fonts (FedraAR / Hamrah) and bidirectional text; subtitles are right-to-left.

## Known limits
* Text painted onto in-world textures (shop signs, the receipt, the handwritten note, price boards, CCTV overlays) is part of the 3D art and stays English.
* The rights line and the Persian "How to Play" section are fixed bilingual text and are never translated or removed.
