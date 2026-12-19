// 24 named Emberwharf wardens, listed in round order: each name belongs to exactly one round.
export const WARDEN_NAMES = [
  'HALDANE', 'MIRK', 'TALLOW',
  'CORVIN', 'ELSPETH', 'GRIMSBY',
  'ISOLDE', 'JARL', 'KETTLE',
  'LORCAN', 'MARROW', 'NESSA',
  'ORVILLE', 'PERRIN', 'QUENBY',
  'ROSLIN', 'STEN', 'THISTLE',
  'ULRIC', 'VESPER', 'WICKHAM',
  'XANTHO', 'YSEULT', 'ZORAN',
];

export const WARDEN_KINDS = {
  auditor: { label: 'Auditor', coneRange: 1.0, coneHalf: 1.0, turn: 1.0, memory: 1.0, speed: 1.0 },
  watchman: { label: 'Watchman', coneRange: 1.12, coneHalf: 0.86, turn: 0.82, memory: 1.15, speed: 0.94 },
  lampLighter: { label: 'Lamp-lighter', coneRange: 0.86, coneHalf: 1.1, turn: 1.14, memory: 0.9, speed: 1.08 },
};

export const STATE_LABELS = {
  ON_ROUNDS: 'ON ROUNDS',
  WARY: 'WARY',
  SEEN: 'SEEN',
  SEARCHING: 'SEARCHING',
};
