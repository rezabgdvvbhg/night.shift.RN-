/**
 * NIGHT SHIFT dialogue data.
 *
 * Dialogue wording: the project brief gives the story beats, not the lines. Every line below is written to carry the specified canon
 * (Route 9 hit-and-run, the deer lie, the reveal order). Wording is the project's own; replace freely. See docs/story/complete_dialogue_script.md.
 *
 * Line format: { speaker, text, emotion, audio, duration?, act?, pause?, inner?, look?, camera?, sfx?, setFlag? }
 *   audio    id of an authored voice file (public/assets/audio/voice/<audio>.mp3). If absent, the placeholder TTS voice is used.
 *   duration seconds on screen; auto-estimated from the text when omitted.
 *   choices  node form: { choices:[{text, flag?, lines?:[...]}], timeout? }
 */
import { applyShots } from './shots.js';
const mk = (id, items) => ({ id, lines: items.map((l, i) => (l.choices ? l : { audio: `${id}_${String(i + 1).padStart(2, '0')}`, emotion: 'neutral', ...l })) });
const D = (speaker, text, emotion = 'neutral', o = {}) => ({ speaker, text, emotion, ...o });
const T = (text, o = {}) => D('daniel', text, 'neutral', { inner: true, ...o });

export const DIALOGUE = {};
const add = (id, items) => { DIALOGUE[id] = mk(id, items); };

// ───────────────────────── 22:02 — Tara's departure ─────────────────────────
add('tara_handoff', [
  D('tara', "Okay, that's the register counted. Drawer's a dollar over, so, you know. Good luck with that.", 'happy'),
  D('daniel', "A dollar over. I'll live.", 'tired'),
  D('tara', "Cooler two is doing the thing again. The door doesn't latch unless you lean on it.", 'neutral'),
  D('daniel', 'I know. I leaned on it all last week.', 'tired'),
  D('tara', "Fresh coffee's on you, by the way. I'm not touching that machine ever again.", 'happy'),
  D('daniel', 'Go home, Tara.', 'neutral'),
  D('tara', "Going. Text me if it gets weird out here, okay? It's always a little weird out here.", 'concerned'),
  D('daniel', "It's a gas station. It's never weird.", 'neutral')
]);
add('tara_goodbye', [
  D('tara', "See you tomorrow night. Lock up behind me, yeah?", 'happy'),
  D('daniel', "Yeah. Drive safe.", 'neutral')
]);
add('tara_back_door', [T("Quiet. Just the fridges and the lights.")]);

// ───────────────────────── 22:15 — receipt & truck ─────────────────────────
add('receipt_found', [T("There's a receipt on the counter. I didn't put that there.")]);
add('receipt_inspected', [
  T("Thermal paper, almost gone. Dale's Stop. The date says 10/14... and then a '13'."),
  T("Six years ago. Today.")
]);
add('truck_seen', [T("That gray truck again. Third time this week. Engine off, lights off.")]);
add('truck_cctv', [T("Nobody's getting out. Just sitting there.")]);

// ───────────────────────── 22:30 — man in the gray coat ─────────────────────────
add('walter_enter', [
  D('walter', "Evening.", 'neutral', { duration: 1.6 }),
  D('daniel', "Evening. Let me know if you need anything.", 'neutral')
]);
add('walter_counter', [
  D('walter', "Just the coffee.", 'neutral'),
  D('daniel', "Dollar twenty-nine. Fresh pot's about ten minutes old.", 'neutral'),
  D('walter', "That's fine.", 'neutral'),
  D('walter', "Quiet night.", 'neutral'),
  D('daniel', "They usually are, this time of year.", 'tired'),
  D('walter', "Have you worked here long?", 'focused'),
  D('daniel', "A while. A few years.", 'neutral'),
  D('walter', "A few years.", 'neutral', { duration: 2.4, pause: 0.8 }),
  D('walter', "Keep the change.", 'neutral')
]);
add('walter_leave', [
  D('walter', "Take care of yourself, son.", 'sad'),
  D('daniel', "...You too.", 'neutral')
]);

// ───────────────────────── 23:00 — first phone call ─────────────────────────
add('call1', [
  D('daniel', "Dale's Stop, this is Daniel.", 'neutral'),
  D('caller', "...", 'neutral', { text: '(line noise)', duration: 2.2 }),
  D('daniel', "Hello? Anyone there?", 'neutral'),
  D('caller', "Did a man in a gray coat come in tonight?", 'neutral'),
  D('daniel', "Who is this?", 'suspicious'),
  D('caller', "Did he talk to you?", 'neutral'),
  D('daniel', "He bought a coffee. What is this about?", 'suspicious'),
  D('caller', "Write down the time. Ten thirty. You'll want it later.", 'neutral'),
  D('daniel', "Sir, I'm going to hang up.", 'worried'),
  D('caller', "Look at the receipt again, Daniel.", 'neutral', { pause: 0.6 })
]);
add('call1_after', [T("He knew my name. It's on the tag, but he knew it over the phone."), T("Who calls a gas station to ask that?")]);

// ───────────────────────── 00:15 — second phone call ─────────────────────────
add('call2', [
  D('daniel', "Dale's Stop.", 'tired'),
  D('caller', "You looked at it.", 'neutral'),
  D('daniel', "Look, I don't know who you are, but I'm calling the police if this keeps up.", 'angry'),
  D('caller', "Do. That's what I'd do, in your place.", 'neutral', { pause: 0.8 }),
  D('caller', "October fourteenth. A rainy night on Route 9. A car that didn't stop.", 'neutral'),
  D('daniel', "I don't know what you're talking about.", 'worried'),
  D('caller', "That's all right. Someone does.", 'neutral'),
  D('caller', "The one who drove it said it was a deer.", 'neutral', { pause: 0.9 }),
  D('caller', "She was sixteen.", 'neutral', { pause: 1.0 })
]);
add('call2_after', [T("My hands are shaking. Why are my hands shaking?"), T("It's just a prank. It has to be a prank.")]);

// ───────────────────────── 01:00 — Mr. Miller ─────────────────────────
add('miller_enter', [
  D('miller', "Oh, don't mind me, young man. Just in out of the wet.", 'gentle_smile'),
  D('daniel', "Take your time. Coffee's fresh.", 'neutral')
]);
add('miller_counter', [
  D('miller', "I walk by here most nights. Can't sleep, you see. Seventy-six years old and the bed's too big.", 'gentle_smile'),
  D('daniel', "Hard to sleep when it's raining.", 'neutral'),
  D('miller', "Oh, it's not the rain.", 'sad', { pause: 0.5 }),
  D('miller', "You've been on the night shift a good while, haven't you? I remember the boy before you. Different boy.", 'neutral'),
  D('daniel', "I took over a few years back.", 'tired'),
  D('miller', "Mm. There's that little cross out where Route 9 bends, past the pumps. You've seen it?", 'concerned'),
  D('daniel', "Yeah. I've seen it.", 'neutral'),
  D('miller', "Her daddy puts fresh flowers on it every October. Hayes, the name was. Walter Hayes. Good man. Sits in that gray truck of his and just... looks.", 'sad'),
  D('daniel', "...The truck out front. That's his?", 'worried', { setFlag: 'walter_identified' }),
  D('miller', "Is it out front tonight? Poor man. Emily would've been twenty-two this year.", 'sad'),
  D('miller', "Well. I've kept you. You're a kind young man. Mind the cold.", 'gentle_smile')
]);

// ───────────────────────── 01:30 — messages & bag ─────────────────────────
add('bag_found', [T("There's a bag on the counter. Clear plastic, red seal."), T("Nobody came in. I was right here.")]);
add('bag_inspected', [
  T("A hair clip. Pink, shaped like a star."),
  T("And a photograph. And a note with my name on it.")
]);

// ───────────────────────── 02:00 — the return ─────────────────────────
add('walter_return', [
  D('walter', "I didn't want to come in this time.", 'neutral', { duration: 3.0 }),
  D('walter', "She'd have been twenty-two.", 'sad'),
  D('walter', "Six years. I've sat in that truck every October fourteenth and I've asked myself what I'd say if I ever saw him.", 'sad'),
  { choices: [
    { text: "I don't know what you're talking about.", flag: 'denied', lines: [D('walter', "No. I thought you'd say that.", 'sad', { audio: 'walter_return_deny' })] },
    { text: "...I'm sorry.", flag: 'apologized', lines: [D('walter', "Sorry.", 'sad', { audio: 'walter_return_sorry', duration: 2.0 }), D('walter', "Say it again when they get here.", 'neutral', { audio: 'walter_return_sorry2' })] },
    { text: '(Say nothing.)', flag: 'silent', lines: [D('walter', "That's what I thought.", 'neutral', { audio: 'walter_return_silent' })] }
  ] },
  D('walter', "I called them an hour ago. I'm not going to hurt you, Daniel. I just wanted you to hear it from me, here, where it happened.", 'neutral'),
  D('walter', "They're almost here.", 'sad')
]);

// ───────────────────────── 02:10–02:40 — police ─────────────────────────
add('ruiz_enter', [
  D('ruiz', "Evening. Officer Ruiz, Millbrook P.D. This is my partner.", 'neutral'),
  D('officer2', "Sir.", 'focused'),
  D('ruiz', "We got a call about a disturbance at this location. You Daniel Ruiz?", 'focused'),
  D('daniel', "Yes, sir. Nobody's disturbed anything. A man came in, that's all.", 'worried'),
  D('ruiz', "The man who called says he's the father of Emily Hayes.", 'neutral', { pause: 0.5 }),
  D('daniel', "...", 'worried', { text: '(no answer)', duration: 1.8 })
]);
add('ruiz_investigate', [
  D('ruiz', "That bag on the counter. Yours?", 'focused'),
  D('daniel', "It was there when I looked. I didn't see who left it.", 'worried'),
  D('ruiz', "Bag it and log it. Daniel, I need you to step out from behind the counter.", 'neutral'),
  D('officer2', "Pink hair clip. Photograph, handwritten note.", 'focused'),
  D('officer2', "Note has his name on it.", 'focused'),
  D('ruiz', "Route 9, October fourteenth, 2013. A sixteen-year-old girl, and a driver who never called it in.", 'suspicious'),
  D('ruiz', "A car came into a body shop in Millbrook the next morning. Front end, windshield, one headlight. The work order says deer.", 'neutral', { pause: 0.7 }),
  D('daniel', "It was dark. It was raining. I thought...", 'worried', { pause: 0.9 }),
  D('ruiz', "You thought it was a deer.", 'neutral', { pause: 0.6 }),
  D('daniel', "I was eighteen.", 'worried', { pause: 0.8 }),
  D('ruiz', "I know how old you were.", 'neutral')
]);
add('ruiz_arrest', [
  D('ruiz', "Daniel Ruiz, you're under arrest in connection with the death of Emily Hayes. You have the right to remain silent.", 'neutral'),
  D('officer2', "Hands behind your back.", 'focused'),
  D('daniel', "I told myself it was a deer. For six years I told myself that.", 'worried', { pause: 0.8 }),
  D('ruiz', "Anything you say can be used against you. Do you understand these rights?", 'neutral'),
  D('daniel', "Yes.", 'sad')
]);
add('ruiz_out', [
  D('ruiz', "Walter. We'll take it from here.", 'neutral'),
  D('walter', "Thank you, Officer.", 'sad')
]);

// ───────────────────────── Final crash and siren (sound captions; no speech) ─────────────────────────
const S = (text, o = {}) => D('sound', text, 'neutral', { inner: true, ...o });
add('final_crash', [
  S('[Tires skid on wet asphalt, far off.]', { duration: 2.4 }),
  S('[A heavy impact. Glass.]', { duration: 2.6, pause: 1.2 }),
  S('[Rain. Then, rising from the highway: a police siren.]', { duration: 3.4 })
]);

// ───────────────────────── Optional interaction thoughts ─────────────────────────
add('thought_register', [T("Drawer's a dollar over. Tara was right.")]);
add('thought_coffee_done', [T("Fresh pot. Smells burnt already.")]);
add('thought_microwave', [T("Nothing to heat up. Just the hum.")]);
add('thought_trash', [T("Cups. Napkins. Somebody threw out half a sandwich.")]);
add('thought_shelf', [T("Straightened it. It'll be crooked again in an hour.")]);
add('thought_cooler', [T("Cooler two. Leaning on it again.")]);
add('thought_records', [T("Old register tapes. Cash totals, dates. Nothing from October 2013 that I can find.")]);
add('thought_records_oct', [T("There's a gap in the tapes. October 2013 is missing.")]);
add('thought_cross', [T("Plastic flowers. Some fresh ones tied on, still wet. A name's scratched into the wood: EMILY.")]);
add('thought_locked', [T("Locked. I don't have a key.")]);
add('thought_phone_silent', [T("No dial tone. Just breathing in the line.")]);
add('thought_back', [T("Storage. Mops, boxes, a space heater.")]);
add('thought_monitor', [T("Four cameras. Store, pumps, lot, rear.")]);
add('thought_bathroom', [T("Cold tile. Dripping tap.")]);
add('thought_window', [T("The rain's getting heavier.")]);

// ───────────────────────── Final ─────────────────────────
export const FINAL_MESSAGES = [
  { from: 'Tara', time: '2:51 AM', text: "Daniel, are you awake? I just heard what happened. I'm so sorry." },
  { from: 'Tara', time: '2:52 AM', text: "I wasn't going to send this, but I was going through the lot camera backup from tonight, the one before I left." },
  { from: 'Tara', time: '2:52 AM', text: "This was taken at 10:01 PM. Right before I clocked out. Look at the doorway behind you." },
  { from: 'Tara', time: '2:53 AM', image: 'counterPhoto' },
  { from: 'Tara', time: '2:54 AM', text: "That's not a customer. I was standing right there and nobody came in. I swear nobody came in." },
  { from: 'Tara', time: '2:55 AM', text: "Daniel, who is she?" }
];
applyShots(DIALOGUE);
