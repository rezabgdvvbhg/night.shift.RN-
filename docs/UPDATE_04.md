# Update 04 — summary

- **Mini-games**: coffee (3 min), microwave (5), register (2), shelves (8), delivery (10), cleaning (6), telephone (1). Close-up camera + dock UI, animated 3D appliances. `StoryManager.advance(min, reason)` is the only clock mutator: ignores non-positive/non-finite values and calls with no running ramp, is capped at ramp end − 0.5 min so no story event is skipped, and is called once per successful run (closing early advances nothing).
- **Sky**: `src/environment/Sky.js` world-space dome (replaces the flat screen-space background that looked glued to the camera). Night progress affects stars, clouds, moon glow, fog and traffic frequency.
- **Rooms**: `src/environment/Rooms.js` rebuilds break room, storage, restroom and office extras; `Appliances.js` has the new microwave and coffee machine.
- **Finale**: per-line camera shots in `src/data/story/shots.js` (wording untouched); police car uses a fixed path and parking spot (0, 12.6) between pump islands, NPCs use fixed marks, NPC separation and vehicle guard in `NPCController`.
- **Easter eggs** (optional, original props, one-line toast on E): chart with two circled elements (office), taped crate (storage), teacup (break room). FA translations in `fa_ui.js`.

## Test status (honest)
Tested by script: sky visuals, clock `advance` unit cases, coffee and microwave end-to-end, early close = 0 min, police sequence (no car-vs-world hits, no NPC overlap < 0.62 m, no teleports). Only smoke-tested (dock renders, close works, no errors): register, shelves, delivery, cleaning, telephone. Not re-run after the final changes: full EN/FA playthrough and the voice-sync test. A native Persian listener should confirm dubbing takes.
