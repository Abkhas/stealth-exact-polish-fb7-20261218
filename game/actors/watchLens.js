// Watch lens: a sweeping wall-mounted lens that builds a charge while it sees the Quill.
import { TUNE } from '../data/tuning.js';
import { TAU } from '../src/config.js';
import { angleTo, angleDiff, dist } from '../src/math.js';
import { hasLOS } from '../world/collision.js';
import { addSuspicion } from '../systems/mind.js';
import { addRing } from '../systems/rings.js';
import { addToast } from '../systems/fx.js';
import { pickSpeech } from '../systems/speech.js';
import { PAL } from '../data/palette.js';

export function makeWatchLens(def, phase) {
  return {
    x: def.x, y: def.y, cx: def.cx, cy: def.cy, base: def.base, phase,
    angle: def.base, charge: 0, cooldown: 0, sees: false, roomId: def.roomId,
  };
}

export function watchLensRange(S) {
  return TUNE.eyeRange * (S.weather.rain.active ? TUNE.coneRangeRain : 1);
}

export function watchLensSees(S, eye) {
  const p = S.player;
  const d = dist(eye.x, eye.y, p.x, p.y);
  if (p.grace > 0 || d > watchLensRange(S)) return false;
  if (d > 4 && angleDiff(angleTo(eye.x, eye.y, p.x, p.y), eye.angle) > TUNE.eyeHalf) return false;
  if (p.inShade && d > (S.weather.shade.active ? 14 : 26)) return false;
  if (p.inLee && d > 22) return false;
  return hasLOS(S.grid, eye.x, eye.y, p.x, p.y);
}

export function updateWatchLens(S, eye, dt) {
  eye.angle = eye.base + Math.sin((S.time + eye.phase) * (TAU / TUNE.eyePeriod)) * TUNE.eyeSweep;
  if (eye.cooldown > 0) eye.cooldown = Math.max(0, eye.cooldown - dt);
  const sees = watchLensSees(S, eye);
  eye.sees = sees;
  if (!sees) {
    eye.charge = Math.max(0, eye.charge - TUNE.eyeDecay * dt);
    return;
  }
  eye.charge = Math.min(1, eye.charge + TUNE.eyeRate * dt);
  if (eye.charge < 1 || eye.cooldown > 0) return;
  eye.cooldown = TUNE.eyeCooldown;
  eye.charge = 0.25;
  S.alarm = Math.min(100, S.alarm + TUNE.eyeAlarm);
  S.eyeFlash = 1.0;
  S.flags.everEye = true;
  addRing(S, eye.x, eye.y, 62, 'red', 0.5);
  addToast(S, `WATCH LENS — alarm +${TUNE.eyeAlarm}, wardens alerted`, PAL.red, 2.2);
  const p = S.player;
  let nearest = null, nd = Infinity;
  for (const w of S.wardens) {
    addSuspicion(S, w, TUNE.eyeSus, p.x, p.y, 2.8, eye.roomId);
    const d = dist(w.x, w.y, p.x, p.y);
    if (d < nd) { nd = d; nearest = w; }
  }
  if (nearest) { nearest.speech = pickSpeech('EYE', S.speechSeq++); nearest.speechT = 2.4; }
}
