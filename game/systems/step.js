// One simulation tick. Order: clock -> weather + harbor bell -> gangway -> lamps -> player ->
// projectiles -> interactions -> wardens -> watch lens -> alarm -> fx -> cover -> gate -> escape -> status.
import { TUNE } from '../data/tuning.js';
import { clamp, dist } from '../src/math.js';
import { weatherAt } from './weather.js';
import { onBellRing } from './harborBell.js';
import { updateGangway } from '../world/gangway.js';
import { updateLamps } from './lamplight.js';
import { updatePlayer } from '../actors/player.js';
import { updateProjectiles } from './throwables.js';
import { handleInteractions } from './interactions.js';
import { updateWarden } from '../actors/warden.js';
import { updateWatchLens } from '../actors/watchLens.js';
import { updateFx } from './fx.js';
import { updateHush } from './badges.js';
import { refreshGate } from './ledgers.js';
import { computeStatus } from './status.js';
import { medalsFor, medalCount } from './medals.js';

export function checkEscape(S) {
  if (S.finished || !S.gateOpen) return;
  const p = S.player;
  if (dist(p.x, p.y, S.gate.x, S.gate.y) > TUNE.gateRadius) return;
  const medals = medalsFor(S);
  S.finished = {
    won: true, time: S.time, banked: S.banked,
    carried: p.carrying, carryValue: p.carrying * TUNE.carryValue,
    score: S.banked + p.carrying * TUNE.carryValue,
    medals, medalCount: medalCount(medals),
    caught: S.caughtCount || 0, seen: S.seenCount || 0,
  };
}

export function step(S, input, dt) {
  if (S.finished) return S;
  if (!input) input = {};
  S.time += dt;

  S.weather = weatherAt(S, S.time);
  if (S.weather.bell.active && !S.prevBellActive) onBellRing(S);
  S.prevBellActive = S.weather.bell.active;

  updateGangway(S);
  updateLamps(S, dt);
  updatePlayer(S, input, dt);
  updateProjectiles(S, dt);
  handleInteractions(S, input, dt);
  for (const w of S.wardens) updateWarden(S, w, dt);
  if (S.eye) updateWatchLens(S, S.eye, dt);

  let rate = 0;
  for (const w of S.wardens) {
    if (w.state === 'SEEN') rate += TUNE.seenAlarmRate;
    else if (w.state === 'WARY' || w.state === 'SEARCHING') rate += TUNE.waryAlarmRate;
  }
  S.alarm = clamp(S.alarm + (rate - TUNE.alarmDecay) * dt, 0, 100);

  updateFx(S, dt);
  if (S.eyeFlash > 0) S.eyeFlash = Math.max(0, S.eyeFlash - dt * 2);
  if (S.gateFlash > 0) S.gateFlash = Math.max(0, S.gateFlash - dt);
  updateHush(S);
  refreshGate(S);
  checkEscape(S);
  S.status = computeStatus(S);
  return S;
}
