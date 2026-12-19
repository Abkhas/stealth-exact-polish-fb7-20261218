// Decision brief: the named prices and forecasts the NEXT MOVE strip, warden chips and title read.
import { TUNE } from '../data/tuning.js';
import { alarmConsequence, nearMissAlarmBump } from './alarm.js';
import { footfallMaskedByRain } from './footfall.js';
import { lureBeliefPercent } from './throwables.js';

export { alarmConsequence, nearMissAlarmBump, footfallMaskedByRain, lureBeliefPercent };

export function bankVersusCarryPrice(S) {
  const carrying = S.player ? S.player.carrying : 0;
  return {
    bank: TUNE.bankValue,
    carry: TUNE.carryValue,
    lossOnCatch: TUNE.carryValue,
    bellRaise: TUNE.bellRaise,
    bellAlarm: TUNE.deskBellAlarm,
    carrying,
    safeValue: S.banked || 0,
    atRisk: carrying * TUNE.carryValue,
    choice: carrying > 0 ? 'BANK or CARRY' : 'CARRY',
  };
}

export function coolsToPercent(w, forecast) {
  if (!w || !forecast) return Math.round(w ? w.susp : 0);
  if (forecast.endSusp != null) return Math.round(forecast.endSusp);
  return Math.round(w.susp);
}

export function forecastNextFacing(w, forecast) {
  if (!forecast) return 'holds';
  if (forecast.turnDir) return forecast.turnDir;
  if (forecast.nextState) return forecast.nextState.toLowerCase();
  return 'holds';
}

export function patrolWindowSeconds(w, forecast) {
  if (!forecast) return null;
  if (forecast.turnSecs != null) return forecast.turnSecs;
  if (forecast.lookAwaySecs != null) return forecast.lookAwaySecs;
  if (forecast.stateEndSecs != null) return forecast.stateEndSecs;
  return null;
}

export function priceLine(S) {
  const p = bankVersusCarryPrice(S);
  return p.carrying > 0
    ? `BANK $${p.bank} safe · bell +${p.bellRaise}% · CARRY $${p.carry} · catch loses $${p.lossOnCatch}`
    : `CARRY $${p.carry} · catch loses $${p.lossOnCatch} · BANK $${p.bank} safe`;
}
