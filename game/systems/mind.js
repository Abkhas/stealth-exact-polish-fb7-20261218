// Warden minds: ON_ROUNDS -> WARY -> SEEN -> SEARCHING -> ON_ROUNDS, with suspicion and near misses.
import { TUNE } from '../data/tuning.js';
import { clamp } from '../src/math.js';
import { CELL } from '../world/grid.js';
import { pickSpeech } from './speech.js';
import { setBadge } from './badges.js';
import { addRing } from './rings.js';
import { addToast } from './fx.js';
import { PAL } from '../data/palette.js';

export function enterWary(S, w, x, y, scanT, roomId) {
  w.state = 'WARY';
  w.investigate = { x, y };
  w.pathKey = null;
  w.path = null;
  w.pathI = 1;
  w.scanT = scanT * (w.kindSpec?.memory ?? 1);
  w.chaseT = 0;
  w.scanDir = w.id % 2 === 0 ? 1 : -1;
  if (roomId !== undefined && roomId >= 0) w.lastSeenRoom = roomId;
  if (w.speechT <= 0) {
    w.speech = pickSpeech('WARY', S.speechSeq++);
    w.speechT = 2.2;
  }
}

export function enterSeen(S, w) {
  w.state = 'SEEN';
  w.alertSeen = true;
  w.lostT = 0;
  w.susp = 100;
  w.maxSusp = 100;
  w.investigate = null;
  w.pathKey = null;
  w.path = null;
  w.speech = pickSpeech('SEEN', S.speechSeq++);
  w.speechT = 2.2;
  S.flags.everSeen = true;
  S.seenCount++;
  setBadge(S, 'seen', 2.4);
  addRing(S, w.x, w.y, 46, 'red', 0.45);
}

export function enterSearching(S, w) {
  w.state = 'SEARCHING';
  w.chaseT = TUNE.chaseTime;
  w.scanT = TUNE.chaseTime;
  w.investigate = w.lastSeen ? { x: w.lastSeen.x, y: w.lastSeen.y } : null;
  w.pathKey = null;
  w.path = null;
  if (w.speechT <= 0) {
    w.speech = pickSpeech('SEARCHING', S.speechSeq++);
    w.speechT = 2.2;
  }
}

export function enterOnRounds(S, w, quiet) {
  if (!quiet && w.state === 'WARY' && w.maxSusp >= 55 && !w.alertSeen) {
    setBadge(S, 'nearMiss', 3.0);
    S.flags.everNearMiss = true;
    S.nearMiss = { name: w.name, peak: Math.round(w.maxSusp), t: S.time };
    S.alarm = clamp(S.alarm + TUNE.nearMissAlarm, 0, 100);
    addToast(S, `NEAR MISS — ${w.name} almost had you. Alarm +${TUNE.nearMissAlarm}`, PAL.amber, 2.2);
    for (const o of S.wardens) {
      if (o === w || o.state === 'SEEN') continue;
      if (Math.hypot(o.x - w.x, o.y - w.y) <= 120) addSuspicion(S, o, TUNE.nearMissSus, w.x, w.y, 2.2, w.lastSeenRoom);
    }
  }
  w.state = 'ON_ROUNDS';
  w.investigate = null;
  w.pathKey = null;
  w.path = null;
  w.maxSusp = 0;
  w.alertSeen = false;
  w.scanT = 0;
  w.chaseT = 0;
  let best = 0, bd = Infinity;
  for (let i = 0; i < w.route.length; i++) {
    const c = w.route[i];
    const d = Math.hypot(w.x - (c.x * CELL + CELL / 2), w.y - (c.y * CELL + CELL / 2));
    if (d < bd) { bd = d; best = i; }
  }
  w.routeIdx = best;
}

export function addSuspicion(S, w, amount, x, y, scanT = 2.6, roomId) {
  if (w.state === 'SEEN') return;
  amount *= w.kindSpec?.memory ?? 1;
  w.susp = Math.min(100, w.susp + amount);
  if (w.susp > w.maxSusp) w.maxSusp = w.susp;
  if (w.state === 'ON_ROUNDS') {
    if (w.susp >= 30) enterWary(S, w, x, y, scanT, roomId);
  } else if (w.state === 'WARY') {
    if (x !== undefined) { w.investigate = { x, y }; w.pathKey = null; }
    w.scanT = Math.max(w.scanT, scanT);
    if (w.susp >= 100) enterSeen(S, w);
  } else if (w.state === 'SEARCHING') {
    if (x !== undefined) { w.investigate = { x, y }; w.pathKey = null; }
    w.scanT = Math.max(w.scanT, scanT);
  }
}

export function updateMind(S, w, vis, dt) {
  if (vis.sees) {
    const p = S.player;
    const rise = TUNE.susRiseBase
      * (w.kindSpec?.memory ?? 1)
      * (p.lit ? TUNE.susRiseLit : TUNE.susRiseDark)
      * (p.sneak ? TUNE.susRiseSneak : 1)
      * (S.weather.rain.active ? TUNE.susRiseRain : 1)
      * (vis.dist < vis.range * 0.45 ? TUNE.susRiseClose : 1);
    w.susp = Math.min(100, w.susp + rise * dt);
    if (w.susp > w.maxSusp) w.maxSusp = w.susp;
    if (w.state === 'SEEN') return;
    if (w.state === 'SEARCHING') { enterSeen(S, w); return; }
    if (w.susp >= 100) { enterSeen(S, w); return; }
    if (w.state === 'ON_ROUNDS' && w.susp >= 30) enterWary(S, w, p.x, p.y, 2.6, w.lastSeenRoom);
  } else if (w.state === 'SEEN') {
    w.susp = Math.max(0, w.susp - TUNE.seenDecay * dt);
  } else {
    w.susp = Math.max(0, w.susp - TUNE.susDecay * dt);
  }
}
