// Every number that shapes the Emberwharf systems and the BANK-or-CARRY decision.
export const TUNE = {
  // Player: the Quill
  playerRadius: 7,
  walkSpeed: 104,
  sneakSpeed: 56,

  // Wardens
  wardenRadius: 7,
  wardenSpeed: 44,
  wardenChaseSpeed: 62,
  wardenTurn: 3.6,
  coneRange: 160,
  coneHalf: 0.36,
  coneRangeLit: 1.12,
  coneRangeRain: 0.88,
  coneRangeAlarm: 1.08,
  catchDist: 19,
  catchGrace: 1.4,

  // Suspicion and recovery
  susRiseBase: 34,
  susRiseLit: 1.45,
  susRiseDark: 0.82,
  susRiseSneak: 0.72,
  susRiseRain: 0.86,
  susRiseClose: 1.5,
  susDecay: 16,
  seenDecay: 11,
  seenHold: 0.75,
  chaseTime: 3.6,
  nearMissBand: 0.17,
  nearMissAlarm: 5,
  nearMissSus: 10,
  waryAlarmRate: 1.6,
  seenAlarmRate: 12,
  alarmDecay: 1.5,
  alarmStir: 60,

  // Footfall and noise
  footWalk: 132,
  footSneak: 62,
  footCarry: 1.32,
  footRug: 0.55,
  footRain: 0.45,
  stepWalk: 0.34,
  stepSneak: 0.52,
  stepSus: 15,
  corkNoise: 150,
  corkLure: 2.6,
  corkSus: 34,
  deskBellNoise: 190,
  deskBellSus: 15,
  deskBellAlarm: 6,

  // Signal lamps
  lampRadius: 52,
  lampPinchRange: 26,
  lampSnuffTime: 12,
  lampLighterRange: 26,

  // Squall
  rainFirst: 18,
  rainPeriod: 30,
  rainDuration: 5,

  // Fog bank
  shadeFirst: 9,
  shadePeriod: 24,
  shadeDuration: 8,
  shadeDrift: 7,
  shadeRx: 92,
  shadeRy: 68,

  // Harbor bell
  bellFirst: 30,
  bellPeriod: 52,
  bellRing: 2.5,
  bellMask: 0.5,

  // Sliding gangway
  plankPeriod: 8,
  plankLee: 36,

  // Watch lens
  eyeRange: 150,
  eyeHalf: 0.42,
  eyeSweep: 0.95,
  eyePeriod: 9,
  eyeRate: 0.9,
  eyeDecay: 0.35,
  eyeAlarm: 9,
  eyeSus: 34,
  eyeCooldown: 3,

  // Priced tools
  prices: { cork: 25, lint: 150, pick: 75 },
  startTools: { cork: 2, lint: 0, pick: 1 },
  corkRange: 210,
  corkSpeed: 330,
  lintRange: 190,
  lintSpeed: 300,
  lintSnuff: 11,
  lintRadius: 46,
  pickTime: 1.15,

  // Charters and the night gate
  bankValue: 180,
  carryValue: 360,
  bellRaise: 15,
  carryCap: 2,
  gateRadius: 16,
  deskRange: 30,
};
