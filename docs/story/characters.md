# Characters

All six characters are driven by the supplied JSON files in `src/data/characters/` (auto-registered by `CharacterManager` through `import.meta.glob`; dropping a new JSON in registers a new character). Story keys map to JSON ids in `src/data/story/cast.js`.

| Story key | JSON id | Role | Notes |
|---|---|---|---|
| daniel | daniel_ruiz | Protagonist (player). Seen in third person only in the arrest cutscene | |
| tara | tara | Coworker, leaves at 22:02, final message | |
| walter | walter_hayes | Emily's father, "the man in the gray coat" | Charcoal overcoat per JSON. Called "the man in the gray coat" in-game until Mr. Miller names him |
| ruiz | officer_ruiz | Lead officer | mustache, navy uniform |
| officer2 | police_officer_bald_02 | Second, bald officer (JSON supplied in the second message) | |
| miller | elderly_man_01 | Mr. Miller, elderly customer | |

**Emily Hayes** is never a living NPC. She appears only as a photograph/portrait (procedural placeholder: the supplied reference image was not found in the workspace) and as the ambiguous figure in the 10:01 PM photograph.

## Speech patterns (as implemented)
Daniel: short, tired, reserved. Tara: casual, friendly. Walter: restrained, exhausted, controlled. Ruiz: professional, direct. Second officer: quiet, procedural. Miller: gentle, slow, conversational.

## Model status
No GLB/FBX models were supplied. Every character is built at runtime by `src/characters/CharacterBuilder.js` from its JSON (height, build, skin, hair, clothing colors, rig bone names). See `docs/ASSET_STATUS.md`. The look is stylised-procedural, not photoreal.
