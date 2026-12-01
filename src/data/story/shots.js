/**
 * Camera direction for the ending. Shots are attached to existing dialogue lines by index (wording is never touched).
 * Language: held, motivated, mostly slow pushes (small fov change over several seconds), reverse shots for confrontation, a low angle for authority,
 * no handheld shake. Staging (store coordinates): Daniel at the register mark (3.7, 1.5) facing +Z; Ruiz (1.8, 3.3); Officer 2 (3.4, 3.95); Walter at (-2.4, 3.2).
 * Every camera position is inside the store, behind the counter (x<2.5 or z<2.2) or on the customer side, and never inside a solid.
 */
export const SHOT = {
  // Walter at the counter (2.0, 3.6) facing Daniel. Slow, closer and closer, never rushed.
  wWide: { pos: [4.5, 1.62, 1.0], look: [2.3, 1.5, 3.6], fov: 50 },
  wMid: { pos: [3.95, 1.6, 1.7], look: [2.05, 1.55, 3.6], fov: 36 },
  wClose: { pos: [3.55, 1.58, 2.0], look: [2.0, 1.58, 3.6], fov: 28 },
  wProfile: { pos: [0.2, 1.15, 3.0], look: [2.0, 1.6, 3.6], fov: 45 },
  // Ruiz / Officer 2
  rWide: { pos: [4.6, 1.6, 1.1], look: [2.6, 1.45, 3.7], fov: 48 },
  rOff: { pos: [4.3, 1.6, 1.8], look: [3.4, 1.55, 3.95], fov: 34 },
  rMid: { pos: [4.0, 1.62, 1.6], look: [1.85, 1.58, 3.4], fov: 32 },
  rClose: { pos: [3.7, 1.6, 2.0], look: [1.85, 1.6, 3.4], fov: 26 },
  rReaction: { pos: [1.2, 1.5, 2.4], look: [-2.4, 1.5, 3.2], fov: 35 },
  bag: { pos: [4.4, 1.75, 1.4], look: [4.3, 1.1, 2.8], fov: 40 },
  evidence: { pos: [4.3, 1.55, 2.15], look: [4.7, 1.12, 2.75], fov: 30 },
  // Arrest: first time Daniel is seen from outside
  aReveal: { pos: [2.6, 1.55, 3.5], look: [3.7, 1.35, 1.5], fov: 42 },
  aTwo: { pos: [5.3, 1.55, 3.3], look: [4.1, 1.3, 1.4], fov: 40 },
  aDaniel: { pos: [3.9, 1.5, 3.2], look: [3.7, 1.5, 1.5], fov: 24 },
  aRuizLow: { pos: [0.5, 1.35, 1.9], look: [1.71, 1.45, 3.3], fov: 36 },
  aCuffs: { pos: [2.2, 1.3, 1.9], look: [3.8, 1.2, 1.5], fov: 32 },
  windowTalk: { pos: [1.2, 1.65, 1.2], look: [-1.9, 1.4, 3.3], fov: 50 }
};
/** scene id -> shot name (or [name, seconds]) per top-level line index; null keeps the current shot. */
export const SHOT_LIST = {
  walter_return: { 0: ['wWide', 1.6], 1: ['wMid', 5], 2: ['wClose', 7], 5: ['wProfile', 4.5] },
  ruiz_enter: { 0: ['rWide', 1.4], 1: ['rOff', 1.0], 2: ['rMid', 1.2], 4: ['rClose', 3.5], 5: ['rReaction', 1.6] },
  ruiz_investigate: { 0: ['bag', 1.2], 2: ['rMid', 1.2], 3: ['evidence', 1.0], 5: ['rClose', 3], 8: ['rClose', 4] },
  ruiz_arrest: { 0: ['aReveal', 1.0], 1: ['aTwo', 1.0], 2: ['aDaniel', 3.5], 3: ['aRuizLow', 1.2], 4: ['aDaniel', 3.0] },
  ruiz_out: { 0: ['windowTalk', 1.0] }
};
export function applyShots(DIALOGUE) {
  for (const [id, map] of Object.entries(SHOT_LIST)) {
    const sc = DIALOGUE[id]; if (!sc) continue;
    sc.lines.forEach((l, i) => { const s = map[i]; if (!s || l.choices) return; const [name, dur] = Array.isArray(s) ? s : [s, 1.2]; if (SHOT[name]) l.camera = { pose: SHOT[name], dur }; });
  }
}
