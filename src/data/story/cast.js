// Stable story-key -> character JSON id. Character IDs come from the supplied JSON files and must never change.
export const CAST = {
  daniel: 'daniel_ruiz',
  tara: 'tara',
  walter: 'walter_hayes',
  ruiz: 'officer_ruiz',
  officer2: 'police_officer_bald_02',
  miller: 'elderly_man_01'
};

export const DISPLAY_NAME = {
  daniel: 'Daniel', tara: 'Tara', walter: 'Walter Hayes', ruiz: 'Officer Ruiz',
  officer2: 'Officer', miller: 'Mr. Miller', caller: 'Caller', phone: 'Phone', sound: ''
};

// Placeholder TTS voice shaping only. Replace by real recordings in public/assets/audio/voice/<audio id>.mp3
export const VOICE = {
  daniel: { pitch: 0.95, rate: 1.0 }, tara: { pitch: 1.35, rate: 1.05 }, walter: { pitch: 0.55, rate: 0.85 },
  ruiz: { pitch: 0.7, rate: 0.95 }, officer2: { pitch: 0.85, rate: 0.95 }, miller: { pitch: 0.8, rate: 0.8 },
  caller: { pitch: 0.45, rate: 0.85 }
};
