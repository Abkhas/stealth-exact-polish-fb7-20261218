// Warden speech lines, chosen by a rotating sequence so the same line never repeats twice in a row.
export const SPEECH = {
  WARY: ["What was that?", "Who's there?", "I heard something.", "Hm? Light's moving.", "Did the door creak?"],
  SEEN: ['There you are!', 'Stop, thief!', 'Tidewatch! Halt!', 'I see you!'],
  SEARCHING: ['Come out, come out...', 'They were just here.', 'Check the shadows.'],
  CORK: ['What was that clatter?', 'Something fell — over there.', 'A cork? Over here.'],
  BELL: ['The desk bell! Who rang it?', 'Bell at the desk!', "Who's at the ledger desk?", 'Desk bell — I\'m coming.'],
  EYE: ['The brass eye is awake!', "Eye's turned — look sharp!", 'The eye saw something!'],
  RELIGHT: ["Lamp's gone out. There.", "Let's have some light.", "Wick's lit again."],
  CAUGHT: ['Caught! Back to the quay.', 'Got you, tide-clerk.', "That's the ledger back."],
};

export function pickSpeech(kind, seq = 0) {
  const a = SPEECH[kind] || SPEECH.WARY;
  return a[((seq % a.length) + a.length) % a.length];
}
