# Event Triggers

Source: `src/data/story/events.js` (ordered `EVENTS`, `AMBIENT`), runner in `src/systems/StoryManager.js`, flags in `src/systems/EventManager.js`.

## Mechanics
- Each event waits on a ramp of the story clock (`gap` seconds, only while the player is free), then runs its scripted body, then autosaves.
- Every wait that depends on the player has a **timeout** so the story can never deadlock: waiting for the player to ring up a customer (25 s), inspect the receipt (45 s), answer the phone (3 rings, then auto-answer), check messages (14 s, then the phone opens itself), inspect the bag (90 s).
- NPC walks have a watchdog; stuck NPCs are teleported to their destination after a timeout.

## Flags used
tara_gone, truck_parked, receipt_seen, receipt_inspected, truck_inspected, cctv_seen, walter_seen, customer_waiting, rung_up, phone_ringing, phone_answered, call1_done, call2_done, found_gap, walter_identified, miller_done, phone_notify_pending, phone_checked, bag_on_counter, bag_inspected, bag_fully_inspected, walter_returning, denied/apologized/silent (choice at 02:00), return_done, arrested, item_* (inventory).

## Interactions that drive the story
register (ring up customer), phone (answer), receipt, bag, truck, records, cross, monitor, Q (phone). All others (coffee, microwave, shelves, trash, switches, coolers, doors) are optional world interactions with real effects (audio, light, door state, thought lines).
