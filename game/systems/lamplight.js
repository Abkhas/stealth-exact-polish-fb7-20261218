// Signal lamps: snuffed lamps go dark for a timer, then relight; lamp-lighter wardens relight them sooner.
import { TUNE } from '../data/tuning.js';
import { dist } from '../src/math.js';
import { addRing } from './rings.js';
import { addToast } from './fx.js';
import { pickSpeech } from './speech.js';
import { PAL } from '../data/palette.js';

export function snuffLamp(S, lamp, dur) {
  if (!lamp.lit) return false;
  lamp.lit = false;
  lamp.snuffT = dur;
  lamp.flick = 1;
  S.flags.everLamp = true;
  S.flags.lampSnuffs = (S.flags.lampSnuffs || 0) + 1;
  addRing(S, lamp.x, lamp.y, 34, 'amber', 0.45);
  addToast(S, `Lamp snuffed — dark for ${Math.round(dur)}s`, PAL.amber, 1.6);
  return true;
}

export function relightLamp(S, lamp, w) {
  if (lamp.lit) return false;
  lamp.lit = true;
  lamp.snuffT = 0;
  lamp.flick = 0.6;
  if (w) {
    S.flags.lampRelights = (S.flags.lampRelights || 0) + 1;
    if (w.speechT <= 0) { w.speech = pickSpeech('RELIGHT', S.speechSeq++); w.speechT = 2.0; }
    addToast(S, `${w.name} relit a signal lamp`, PAL.amber, 1.6);
  }
  return true;
}

export function updateLamps(S, dt) {
  for (const lamp of S.lamps) {
    if (lamp.flick > 0) lamp.flick = Math.max(0, lamp.flick - dt * 2.2);
    if (lamp.lit) continue;
    if (lamp.snuffT > 0) {
      lamp.snuffT -= dt;
      if (lamp.snuffT <= 0) { lamp.snuffT = 0; relightLamp(S, lamp, null); continue; }
    }
    for (const w of S.wardens) {
      if (!w.lampLighter || w.state !== 'ON_ROUNDS') continue;
      if (dist(w.x, w.y, lamp.x, lamp.y) <= TUNE.lampLighterRange) { relightLamp(S, lamp, w); break; }
    }
  }
}
