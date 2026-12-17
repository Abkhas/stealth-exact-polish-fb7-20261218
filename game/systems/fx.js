// Toasts, speech timers, status overrides and badge clocks.
import { PAL } from '../data/palette.js';
import { updateBadges } from './badges.js';
import { updateRings } from './rings.js';

export function addToast(S, text, color = PAL.cream, dur = 1.8) {
  S.toasts.push({ text, color, t: 0, dur });
  if (S.toasts.length > 4) S.toasts.shift();
}

export function updateFx(S, dt) {
  updateRings(S, dt);
  for (const t of S.toasts) t.t += dt;
  if (S.toasts.length) S.toasts = S.toasts.filter((t) => t.t < t.dur);
  for (const w of S.wardens) {
    if (w.speechT > 0) {
      w.speechT -= dt;
      if (w.speechT <= 0) { w.speechT = 0; w.speech = null; }
    }
  }
  if (S.flash) {
    S.flash.t -= dt;
    if (S.flash.t <= 0) S.flash = null;
  }
  if (S.statusOverride) {
    S.statusOverride.t -= dt;
    if (S.statusOverride.t <= 0) S.statusOverride = null;
  }
  if (S.bellFlash > 0) S.bellFlash = Math.max(0, S.bellFlash - dt);
  updateBadges(S, dt);
}
