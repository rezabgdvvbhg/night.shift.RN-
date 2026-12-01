# Complete Timeline

Story clock starts 9:58 PM. Between events the clock ramps over a *real-time gap* (in seconds) while the player is free and ambient beats fire. Event bodies are blocking and ordered. Design runtime is about 30 minutes (gaps total about 9.5 minutes; scripted scenes, dialogue, optional tasks and the player's own pace make up the rest). The full figure has **not** been measured with a human player; see the QA report.

| Order | Clock | Real-time gap | Event id | What happens |
|---|---|---|---|---|
| 0 | 9:58 PM | – | (title card) | 2019 photograph, location card |
| 1 | 10:02 PM | 0 | tara | Shift handoff, goodbye, Tara walks out, her car leaves |
| 2 | 10:15 PM | 70 s | receipt_truck | Receipt on the counter; gray pickup arrives and parks |
| 3 | 10:30 PM | 75 s | walter_first | Man in gray coat: coffee, ring-up, short conversation, leaves to the truck |
| 4 | 11:00 PM | 80 s | call1 | Phone rings, first call |
| 5 | 12:15 AM | 90 s | call2 | Rain rises, flicker, second call, register tapes |
| 6 | 1:00 AM | 85 s | miller | Mr. Miller: coffee, conversation, names Walter and Emily |
| 7 | 1:30 AM | 70 s | messages_bag | Messages (Q), evidence bag appears; inspect |
| 8 | 2:00 AM | 80 s | return | Blackout, thunder, Walter waits outside the glass, enters, quiet confrontation (choice) |
| 9 | 2:10–2:40 AM | 18 s | police | Cruiser arrives, officers enter, bag review, arrest, departure |
| 10 | 2:51 AM | 0 | final | Fade to black, Tara's messages, end card |

Ambient beats (see `AMBIENT` in events.js): flickers, far car passes, wind, fridge noise, thump in storage, creak in the back room, thunder.

Checkpoints are saved to localStorage after every event except the last.
