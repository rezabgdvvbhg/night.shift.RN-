// Normalizes the supplied character JSON files (two different schemas) into one appearance/behaviour profile.
// JSON files are authoritative: nothing here overrides a value they specify; fallbacks only fill what a file leaves open.

const TOKEN = {
  dark_brown: '#2e1f15', dark_chestnut_brown: '#3d2518', hazel_brown: '#6b4a2a', silver_grey: '#a9abab', silver_white: '#d8dadb',
  grey_salt_and_pepper: '#8a8a87', black: '#121212', dark_weathered_brown: '#4b3625', brown_gray_and_muted_beige: '#756a58'
};
const SKIN = { light_medium_neutral: '#c8a085', light_warm_neutral: '#d6ac90', light_neutral_aged: '#cca68b', light_fair: '#dcbba4', light_medium: '#c9a084' };

export function hexOf(v, fb = '#333333') {
  if (!v) return fb; if (typeof v !== 'string') return fb; if (v[0] === '#') return v; if (TOKEN[v]) return TOKEN[v];
  if (v.includes('navy')) return '#172333'; if (v.includes('black')) return '#151515';
  if (v.includes('grey') || v.includes('gray')) return '#7b7d7d'; if (v.includes('brown')) return '#3b2a1c'; return fb;
}
const has = (s, ...k) => typeof s === 'string' && k.some((x) => s.includes(x));

export function normalizeCharacter(raw) {
  const c = raw.character ?? raw;
  const id = c.id, flat = !raw.character;
  const age = c.age ?? c.identity?.age ?? 30;
  const height = c.body?.height_cm ? c.body.height_cm / 100 : (c.identity?.height ?? 1.75);
  const bodyType = c.body?.body_type ?? c.identity?.body_type ?? '';
  const weight = c.body?.weight_kg ?? (has(bodyType, 'muscular') ? 92 : has(bodyType, 'slim') ? 62 : 75);
  const bmi = weight / (height * height);
  const girth = Math.min(1.25, Math.max(0.8, bmi / 22.5));
  const face = c.face ?? {}; const head = c.head ?? {};
  const hairSrc = face.hair ?? {};
  const eyes = face.eyes ?? {};
  const headShape = head.shape ?? face.head_shape ?? '';
  const jawTok = head.jaw ?? face.jaw ?? '';
  const skinTok = face.skin_tone ?? c.identity?.skin_tone ?? 'light_medium_neutral';
  const hs = (hairSrc.style ?? '') + ' ' + (hairSrc.length ?? '');
  const bald = has(hs, 'shaved', 'bald') || hairSrc.color === 'none';
  const fh = face.facial_hair ?? (typeof hairSrc.facial_hair === 'string' ? { type: hairSrc.facial_hair } : {});
  let facialHair = { type: 'none', color: '#2e1f15', density: 0 };
  if (has(fh.type, 'mustache')) facialHair = { type: 'mustache', color: hexOf(fh.color, '#2e1f15'), density: 1 };
  else if (has(fh.type, 'stubble')) facialHair = { type: 'stubble', color: hexOf(fh.color, '#555'), density: 0.6 };
  else if (has(fh.stubble, 'subtle')) facialHair = { type: 'stubble', color: '#2e1f15', density: 0.12 };
  const broadTok = [headShape, c.body?.shoulders, c.body_details?.shoulders, bodyType].join(' ');

  const outfit = outfitOf(c, c.name);
  const expressions = c.facial_expressions && !Array.isArray(c.facial_expressions) ? c.facial_expressions : {};
  const exprNames = Array.isArray(c.facial_animations) ? c.facial_animations : Object.keys(expressions);
  const walkSpeedMul = c.animations?.walking?.speed ?? (age > 70 ? 0.6 : (c.animations?.walking?.heavy_natural_steps ? 0.85 : 1));
  const wrinkles = c.head?.wrinkles?.intensity ?? (age > 70 ? 1 : age > 50 ? 0.6 : age > 38 ? 0.3 : 0.08);

  return {
    id, name: c.name, role: c.role, age, gender: c.gender ?? c.identity?.gender, flat,
    height, weight, girth,
    broad: has(broadTok, 'broad', 'muscular', 'athletic') ? 1.12 : has(broadTok, 'narrow') ? 0.9 : 1.0,
    skin: SKIN[skinTok] ?? '#c9a084',
    head: {
      boxy: has(headShape, 'square', 'broad', 'rectangular') ? (has(headShape, 'square') ? 0.9 : 0.65) : has(headShape, 'angular') ? 0.35 : 0.05,
      elongate: has(headShape, 'long') ? 1.1 : 1.0,
      jaw: has(jawTok, 'strong') ? 0.85 : has(jawTok, 'defined') ? 0.55 : 0.15,
      cheek: has(face.cheeks ?? head.cheekbones, 'hollow') ? -1 : has(head.cheekbones, 'visible') ? 0.6 : 0.3,
      noseSize: has(JSON.stringify(head.nose ?? face.nose ?? ''), 'prominent') ? 1.3 : has(JSON.stringify(head.nose ?? ''), 'small') ? 0.85 : 1.0
    },
    eyes: { color: hexOf(eyes.color, '#2a1a10'), deepSet: has(eyes.shape, 'deep') ? 1 : 0, heavy: has(eyes.eyelids, 'heavy') ? 1 : 0, big: has(eyes.size, 'large') ? 1.1 : 1 },
    brows: { color: has(eyes.eyebrows ?? face.eyebrows, 'grey', 'gray') ? '#85847f' : '#2a1b12', thick: has(eyes.eyebrows ?? face.eyebrows, 'thick') ? 1 : has(eyes.eyebrows ?? face.eyebrows, 'thin') ? 0.5 : 0.8 },
    hair: {
      bald, color: bald ? '#000' : hexOf(hairSrc.color, '#2e1f15'),
      style: bald ? 'bald' : has(hs, 'ponytail') ? 'ponytail' : has(hs, 'thinning') ? 'thinning' : has(hs, 'combed_back') ? 'combed' : 'messy',
      long: has(hs, 'long'), curl: has(hs, 'wavy', 'curl'), fringe: has(hairSrc.front, 'forehead')
    },
    facialHair, wrinkles, freckles: !!(face.skin_details?.subtle_freckles), ageSpots: age > 50, eyeBags: age > 45 || !!face.skin_details?.under_eye_bags || !!face.skin_details?.under_eye_details,
    outfit, expressions, exprNames,
    animations: c.animations ?? {}, gameplay: c.gameplay ?? {}, rig: c.rig ?? {}, boneNames: c.rig?.bone_names ?? {},
    walkSpeed: 1.35 * walkSpeedMul * (age > 70 ? 0.8 : 1), stoop: has(c.body_details?.posture, 'hunched') ? 0.12 : has(c.body?.posture, 'tired') ? 0.08 : 0,
    voice: c.audio?.voice_profile ?? null, referenceImage: c.reference_image, assetFiles: c.asset_files ?? {}, raw
  };
}

function outfitOf(c, name) {
  const cl = c.clothing ?? {}, o = {
    top: null, outer: null, sweater: null, innerShirt: null, nameTag: null,
    pants: { color: '#222222', kind: 'trousers' }, shoes: { color: '#222222', kind: 'sneaker' }, police: null, belt: null
  };
  if (cl.upper_body) {
    const u = cl.upper_body;
    o.top = { color: hexOf(u.color, '#202631'), sleeves: has(u.type, 'short') ? 'short' : 'long', collar: 'polo', buttons: u.buttons?.count ?? 0, buttonColor: hexOf(u.buttons?.color, '#252a32') };
    if (u.name_tag?.enabled) o.nameTag = { text: u.name_tag.text ?? name, bg: u.name_tag.background ?? '#E5E2DA', fg: u.name_tag.text_color ?? '#252525' };
  }
  if (cl.uniform) {
    const u = cl.uniform; const shirtTok = typeof u.shirt === 'string' ? u.shirt : (u.type ?? '');
    o.top = { color: hexOf(typeof u.color === 'string' ? u.color : shirtTok, '#172333'), sleeves: has(shirtTok, 'short') ? 'short' : 'long', collar: 'uniform' };
    const equip = Array.isArray(cl.equipment) ? cl.equipment.join(' ') : '';
    o.police = {
      badge: !!(u.badge?.enabled ?? has(equip, 'badge')), patch: !!(u.shoulder_patch?.enabled ?? has(equip, 'patch')),
      radio: !!(u.radio?.enabled ?? has(equip, 'radio')), belt: !!(cl.utility_belt?.enabled ?? (u.belt || has(equip, 'holster'))),
      holster: !!(has(equip, 'holster') || cl.utility_belt?.items?.includes('holster')), cuffs: has(equip, 'handcuff') || !!cl.utility_belt?.items?.includes('handcuff_pouch'),
      watch: !!(cl.accessories?.wristwatch?.enabled || has(equip, 'wristwatch'))
    };
    o.pants = { color: hexOf(u.pants ?? cl.pants?.color, '#172333'), kind: 'trousers' };
    o.shoes = { color: hexOf(cl.shoes?.color ?? u.boots, '#151515'), kind: 'boot' };
  }
  if (cl.jacket) {
    const j = cl.jacket;
    o.outer = { color: hexOf(j.color, '#343c4c'), length: 'hip', sleeves: 'long', kind: has(j.type, 'zip') ? 'zip' : 'casual', stand: has(j.collar, 'standing'), suede: has(j.material, 'suede', 'canvas') };
    if (j.name_tag?.enabled) o.nameTag = { text: name, bg: j.name_tag.color ?? '#D8D7D0', fg: '#252525' };
  }
  if (cl.overcoat) { const j = cl.overcoat; o.outer = { color: hexOf(j.color, '#292927'), length: 'knee', sleeves: 'long', kind: 'coat', lapel: true }; }
  if (cl.sweater) o.sweater = { color: hexOf(cl.sweater.color, '#292a29') };
  if (cl.shirt && typeof cl.shirt === 'object') o.innerShirt = { color: hexOf(cl.shirt.color, '#777'), plaid: has(cl.shirt.type, 'plaid') || has(cl.shirt.pattern, 'check'), collar: has(cl.shirt.type, 'button') };
  const p = cl.pants ?? cl.lower_body;
  if (p && typeof p === 'object') o.pants = { color: hexOf(p.color, '#242426'), kind: has(p.type, 'jeans') ? 'jeans' : 'trousers' };
  const s = cl.shoes;
  if (s && typeof s === 'object') o.shoes = { color: hexOf(s.main_color ?? s.color, '#444'), kind: has(s.type, 'sneaker') ? 'sneaker' : has(s.type, 'boot') ? 'boot' : 'dress', secondary: hexOf(s.secondary_color, '#d1ccc1') };
  if (cl.belt && typeof cl.belt === 'object') o.belt = { color: hexOf(cl.belt.color, '#3a2a1c') };
  return o;
}
