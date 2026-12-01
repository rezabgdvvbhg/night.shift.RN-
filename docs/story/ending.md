# Ending

After the arrest and the cruiser's departure the screen fades to black. Rain softens. Daniel's phone shows messages from Tara (see complete_dialogue_script.md, "final_messages"), including the photograph stamped **10/14/2019 10:01 PM**, taken one minute before she left. A figure stands in the doorway behind Daniel. Tara says nobody came in.

The same photograph opened the game with the figure almost invisible. The game never states who the figure is and never explains how a 2019 photograph could contain her. Emily Hayes died in 2013. No supernatural explanation is offered and there is no resolution.

The end card shows: "NIGHT SHIFT", "10:01 PM · 10/14/2019", "Nobody came in.", then the rights line in Persian and English (Reza Alimohammadi and Mehrshad Jamshidi), and a Main menu button.

**Draft status:** the message wording and the photograph's composition are drafts (the original text was not supplied).

## Final crash and siren
After the cruiser leaves, the store falls quiet. Lights flicker; far out on the highway tires skid on wet asphalt, there is a heavy impact with breaking glass, then a police siren rises and recedes. Captions: `[Tires skid on wet asphalt, far off.]`, `[A heavy impact. Glass.]`, `[Rain. Then, rising from the highway: a police siren.]`. It is never explained (no new supernatural explanation; it mirrors Route 9 without stating a link). Then fade to Tara's last message. Implementation: `final` event in `src/data/story/events.js`, sounds `skid`/`crash`/`siren` in `AudioManager.js`.
