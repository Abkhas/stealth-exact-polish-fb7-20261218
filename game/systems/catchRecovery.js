// Catch and recovery: carried charters go back to their desks, banked money stays,
// the Quill respawns at the stair with a short grace period and every warden returns to rounds.
import { TUNE } from '../data/tuning.js';
import { clamp, fmtMoney } from '../src/math.js';
import { enterOnRounds } from './mind.js';
import { returnCarried, refreshGate } from './ledgers.js';
import { pickSpeech } from './speech.js';
import { addToast } from './fx.js';
import { PAL } from '../data/palette.js';

export function catchPlayer(S, w) {
  const p = S.player;
  const had = p.carrying;
  const lost = had * TUNE.carryValue;
  returnCarried(S);
  p.grace = TUNE.catchGrace;
  p.x = S.start.x; p.y = S.start.y; p.cx = S.start.cx; p.cy = S.start.cy;
  p.stepT = 0; p.inShade = false; p.inLee = false; p.lit = false; p.hidden = false; p.sneak = false;
  S.alarm = clamp(S.alarm + 20, 0, 100);
  S.caughtCount = (S.caughtCount || 0) + 1;
  S.flags.everCaught = true;
  S.flash = { t: 0.55, color: PAL.red };
  S.pickHold = 0;
  if (w) { w.speech = pickSpeech('CAUGHT', S.speechSeq++); w.speechT = 2.4; }
  addToast(S, `CAUGHT by ${w ? w.name : 'a warden'} — ${had ? `lost ${fmtMoney(lost)} carried` : 'sent back to the stair'}`, PAL.red, 2.6);
  for (const o of S.wardens) enterOnRounds(S, o, true);
  refreshGate(S);
}
