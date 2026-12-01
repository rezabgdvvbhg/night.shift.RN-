# Voice integration (supplied recordings, English + Persian)

All speech comes from recordings supplied by the owners. **No text-to-speech, no generated or replacement voices.**

| | English | Persian |
|---|---|---|
| Recordings | 14 + Mr. Miller = 15 | 7 (Daniel, Tara, Walter, Officer Ruiz, Second officer, Caller, Mr. Miller) |
| Clips | 115 | 115 |

Clips per speaker (both languages): Daniel 58, Walter 18, Ruiz 12, Caller 10, Miller 8, Tara 5, Second officer 4.
Two stage-note lines (`call1_02` "(line noise)", `ruiz_enter_06` "(no answer)") are intentionally silent; the three SFX captions are sound effects.

## Method (identity is never decided from filenames)
1. Offline speech recognition (Whisper small via sherpa-onnx; `.en` for English, multilingual `fa` for Persian) identified each recording by content.
2. Each recording was split on pauses; the pauses were grouped into lines by dynamic programming over (speech duration vs. expected length of the script line, pause size and — for Daniel — recognised text similarity). Lines follow the owners' script order per character.
3. Clips were cut at the pause midpoints with 8 ms fades (mp3 V0, no filtering of the stored audio).
4. Verification: each clip was re-recognised and compared against *all* lines of the same speaker. English Miller 8/8 correct (mean similarity 0.97); Persian: Tara, Ruiz 100 %, Walter 17/18, Caller 9/10, Daniel 55/58, Officer 3/4, Miller 7/8 — every mismatch is a one-word or laugh-like clip that the small model cannot transcribe (checked neighbours/boundaries by duration).
5. A loudness `gain` per clip (target RMS ≈ −19 dBFS, peak-limited) is stored in each manifest and applied at playback.

## Runtime
* `AudioManager.speak()` – plays one voice at a time, ignores duplicates, checks that the clip's speaker matches the speaking character, phone band-pass for the caller, 3D position for visible NPCs. Missing files degrade to subtitle-only.
* Daniel's inner thoughts are voiced too (his recordings include them).
* `DialogueSystem` sets subtitle duration = real clip duration + 0.12 s.

## Known limits
* Persian transcription accuracy of the small model is limited; a native listener should confirm the Persian takes once.
* One Daniel take (`tara_goodbye_02`) is recorded with slightly different wording from the script ("مراقب خودت باش"); the subtitle follows the supplied script.
