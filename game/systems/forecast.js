// Warden forecast: runs the real warden mind, sight and movement forward on a cloned state
// (player standing still, no input) so chips, the recovery plate and NEXT MOVE show real values.
import { TUNE } from '../data/tuning.js';
import { clamp, norm } from '../src/math.js';
import { weatherAt } from './weather.js';
import { inShadeEllipse } from './shade.js';
import { canSee } from './vision.js';
import { updateWarden } from '../actors/warden.js';
import { gangwayCellsAt } from '../world/gangway.js';

const DT = 1 / 30;
export const FORECAST_HORIZON = 8;

export function compass(a) {
  a = norm(a);
  const q = Math.PI / 4;
  if (Math.abs(a) < q) return 'east';
  if (Math.abs(a) > 3 * q) return 'west';
  return a > 0 ? 'south' : 'north';
}

function makeGangwaySim(S) {
  const pl = S.plank;
  if (!pl) return null;
  return { pl, step: pl.step, cx: pl.cx, cy: pl.cy, held: pl.held };
}

// Analytic copy of updateGangway: same cosine target, same hold rule, no grid mutation.
function stepGangway(sim, S, p2, w2, t2) {
  const pl = sim.pl;
  const u = (t2 + pl.phase) / TUNE.plankPeriod;
  const pp = 0.5 - 0.5 * Math.cos(Math.PI * 2 * u);
  const target = Math.round(pp * pl.steps);
  if (target === sim.step) { sim.held = false; return; }
  const ncells = gangwayCellsAt(pl, target);
  let blocked = ncells.some((c) => c.x === p2.cx && c.y === p2.cy);
  if (!blocked) blocked = S.wardens.some((o) => o.id !== w2.id && ncells.some((c) => c.x === o.cx && c.y === o.cy));
  if (!blocked) blocked = ncells.some((c) => c.x === w2.cx && c.y === w2.cy);
  if (blocked) { sim.held = true; return; }
  sim.held = false;
  sim.step = target;
  let sx = 0, sy = 0;
  for (const c of ncells) { sx += c.x * 16 + 8; sy += c.y * 16 + 8; }
  sim.cx = sx / ncells.length;
  sim.cy = sy / ncells.length;
}

export function forecastWarden(S, w, horizon = FORECAST_HORIZON) {
  const steps = Math.round(horizon / DT);
  const p2 = { ...S.player, carrying: 0, carriedFrom: [], grace: 0 };
  const w2 = {
    ...w,
    investigate: w.investigate ? { ...w.investigate } : null,
    lastSeen: w.lastSeen ? { ...w.lastSeen } : null,
    path: null, pathKey: null, pathI: 1, speech: null, speechT: 0, sees: false,
  };
  const lamps2 = S.lamps.map((l) => ({ ...l }));
  const S2 = {
    grid: S.grid, variant: S.variant, weather: S.weather, alarm: S.alarm,
    player: p2, wardens: [w2], desks: S.desks, lamps: lamps2, eye: null,
    start: S.start, meta: S.meta, plank: null, projectiles: [], rings: [], toasts: [],
    badges: {}, flags: {}, speechSeq: 0, seenCount: 0, caughtCount: 0,
    bankedCount: S.bankedCount, banked: S.banked, flash: null, gateFlash: 0, bellFlash: 0,
    eyeFlash: 0, pickHold: 0, gateOpen: S.gateOpen, gate: S.gate, prompt: null,
    statusOverride: null, finished: null,
  };
  const otherRate = S.wardens.reduce((a, o) => {
    if (o === w) return a;
    if (o.state === 'SEEN') return a + TUNE.seenAlarmRate;
    if (o.state === 'WARY' || o.state === 'SEARCHING') return a + TUNE.waryAlarmRate;
    return a;
  }, 0);
  const seesNow = canSee(S, w, S.player).sees;
  const state0 = w.state;
  const out = {
    seesNow, turnSecs: null, turnDir: null, lookAwaySecs: null, seenSecs: null, seenPct: null,
    stateEndSecs: null, endSusp: null, nextState: null, caughtSecs: null, horizon,
  };
  const plank = makeGangwaySim(S);
  let prevVis = seesNow;
  let turnFound = false, pendingStateTurn = false, stateTurnAngle = w2.angle;
  let prevX = w2.x, prevY = w2.y;
  const a0 = w2.angle;

  for (let k = 1; k <= steps; k++) {
    const t2 = S.time + k * DT;
    S2.time = t2;
    S2.weather = weatherAt(S, t2);
    if (plank) stepGangway(plank, S, p2, w2, t2);
    for (const l of lamps2) {
      if (!l.lit && l.snuffT > 0) {
        l.snuffT -= DT;
        if (l.snuffT <= 0) { l.snuffT = 0; l.lit = true; }
      }
    }
    p2.inShade = inShadeEllipse(S2.weather.shadeEllipse, p2.x, p2.y);
    p2.inLee = plank ? Math.hypot(p2.x - plank.cx, p2.y - plank.cy) <= TUNE.plankLee : false;
    let lampLit = false;
    for (const l of lamps2) {
      if (l.lit && Math.hypot(l.x - p2.x, l.y - p2.y) <= TUNE.lampRadius) { lampLit = true; break; }
    }
    p2.lit = lampLit && !p2.inShade;
    p2.hidden = p2.inShade || p2.inLee;

    prevX = w2.x; prevY = w2.y;
    const prevAngle = w2.angle;
    updateWarden(S2, w2, DT);
    const rate = otherRate + (w2.state === 'SEEN' ? TUNE.seenAlarmRate
      : (w2.state === 'WARY' || w2.state === 'SEARCHING') ? TUNE.waryAlarmRate : 0);
    S2.alarm = clamp(S2.alarm + (rate - TUNE.alarmDecay) * DT, 0, 100);

    const t = k * DT;
    if (out.stateEndSecs == null && w2.state !== state0) {
      out.stateEndSecs = t;
      out.endSusp = w2.susp;
      out.nextState = w2.state;
    }
    const moved = Math.hypot(w2.x - prevX, w2.y - prevY);
    const moving = moved > 5 * DT;
    const turned = Math.abs(norm(w2.angle - prevAngle)) > 0.04;
    if (!turnFound) {
      if (w2.state !== state0) {
        turnFound = true;
        out.turnSecs = t;
        stateTurnAngle = w2.angle;
        if (moving) out.turnDir = compass(Math.atan2(w2.y - prevY, w2.x - prevX));
        else pendingStateTurn = true;
      } else if ((moving || turned) && Math.abs(norm(w2.angle - a0)) >= Math.PI / 4) {
        turnFound = true;
        out.turnSecs = t;
        out.turnDir = compass(w2.angle);
      }
    } else if (pendingStateTurn && moving) {
      out.turnDir = compass(Math.atan2(w2.y - prevY, w2.x - prevX));
      pendingStateTurn = false;
    }

    if (S2.caughtCount > 0) {
      out.caughtSecs = t;
      break;
    }
    const visNow = canSee(S2, w2, p2).sees;
    if (seesNow) {
      if (out.lookAwaySecs == null && prevVis && !visNow) out.lookAwaySecs = t;
      if (out.lookAwaySecs != null && out.seenSecs == null && !prevVis && visNow) {
        out.seenSecs = t;
        out.seenPct = Math.round(w2.susp);
      }
    } else if (out.seenSecs == null && !prevVis && visNow) {
      out.seenSecs = t;
      out.seenPct = Math.round(w2.susp);
    }
    prevVis = visNow;
  }
  if (pendingStateTurn) out.turnDir = compass(stateTurnAngle);
  return out;
}

// Cache keyed on S.time: every renderer at the same tick shares one simulation per warden.
export function getForecast(S, w, horizon = FORECAST_HORIZON) {
  if (!S._fc || S._fc.t !== S.time) S._fc = { t: S.time, map: {} };
  const key = `${w.id}:${horizon}`;
  let f = S._fc.map[key];
  if (!f) { f = forecastWarden(S, w, horizon); S._fc.map[key] = f; }
  return f;
}
