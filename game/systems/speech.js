// Warden speech lines, chosen by a rotating sequence so the same line never repeats twice in a row.
export const SPEECH = {
  WARY: ['What was that?', "Who's there?", 'I heard something.', "Hm? Light's moving.", 'Did the stair creak?'],
  SEEN: ['There you are!', 'Stop, Quill!', 'Emberwharf! Halt!', 'I see you!'],
  SEARCHING: ['Come out, come out...', 'They were just here.', 'Check the shadows.'],
  CORK: ['What was that clatter?', 'Something fell — over there.', 'A chalk? Over here.'],
  BELL: ['The desk bell! Who rang it?', 'Bell at the desk!', "Who's at the charter desk?", "Desk bell — I'm coming."],
  EYE: ['The watch lens is awake!', "Lens has turned — look sharp!", 'The lens saw something!'],
  RELIGHT: ["Lamp's gone out. There.", "Let's have some light.", "Wick's lit again."],
  CAUGHT: ['Caught! Back to the stair.', 'Got you, Quill.', "That's the charter back."],
};

export function pickSpeech(kind, seq = 0) {
  const a = SPEECH[kind] || SPEECH.WARY;
  return a[((seq % a.length) + a.length) % a.length];
}
