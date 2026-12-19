// Alarm pricing: what the meter means, what a near miss costs, and when wardens are stirred.
import { TUNE } from '../data/tuning.js';

export function alarmConsequence(S) {
  const alarm = Math.max(0, Math.min(100, S.alarm));
  const stirred = alarm >= TUNE.alarmStir;
  return {
    alarm,
    stirred,
    sightMultiplier: stirred ? TUNE.coneRangeAlarm : 1,
    label: stirred ? 'STIRRED' : 'CALM',
    detail: stirred
      ? `sight +${Math.round((TUNE.coneRangeAlarm - 1) * 100)}% · bell checks last-seen room`
      : `stirs at ${TUNE.alarmStir}%`,
    catchLoss: TUNE.carryValue,
  };
}

export function nearMissAlarmBump(alarm, peak) {
  return peak >= 55 ? Math.min(100, alarm + TUNE.nearMissAlarm) : alarm;
}

export function alarmDecayPerSecond() {
  return TUNE.alarmDecay;
}
