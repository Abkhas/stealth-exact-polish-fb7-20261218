// Round 8 — The Night Vault. Layout E + Strongroom + Night Store. Three wardens, one locked prize desk.
export default {
  layout: 'E',
  center: true,
  side: 'right',
  names: { TL: 'Bond Room', TC: 'Charter Hall', TR: 'Duty Office', H: 'The Long Hall', BL: 'Cargo Store', BC: 'Appraisal Floor', BR: 'Gate Landing', C: 'Strongroom', S: 'Night Store' },
  desks: [
    { token: 'R0@3,2', name: 'Bond Desk' },
    { token: 'R6@-2,0', name: 'Strongroom Desk', locked: true, prize: true },
    { token: 'R7@-3,0', name: 'Night Desk' },
  ],
  lamps: [{ token: 'R6@2,2' }, { token: 'R7@3,2' }],
  wardens: [
    { name: 'XANTHO', route: 'TC', kind: 'auditor' },
    { name: 'YSEULT', route: 'C', kind: 'watchman' },
    { name: 'ZORAN', route: 'BR', kind: 'auditor' },
  ],
};
