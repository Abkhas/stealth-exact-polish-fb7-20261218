// Round 8 — The Customs Vault. Layout E + Strongroom + Night Store. Five wardens, one locked prize desk.
export default {
  layout: 'E',
  center: true,
  side: 'right',
  names: { TL: 'Bond Room', TC: 'Customs Hall', TR: 'Duty Office', H: 'The Long Hall', BL: 'Cargo Store', BC: 'Appraisal Floor', BR: 'Gate Landing', C: 'Strongroom', S: 'Night Store' },
  desks: [
    { token: 'R0@3,2', name: 'Bond Desk' },
    { token: 'R6@-2,0', name: 'Strongroom Desk', locked: true, prize: true },
    { token: 'R7@-3,0', name: 'Night Desk' },
  ],
  lamps: [{ token: 'R6@2,2' }, { token: 'R7@3,2' }],
  wardens: [
    { name: 'DORAN', route: 'TC' },
    { name: 'HESK', route: 'TL' },
    { name: 'YARROW', route: 'C' },
    { name: 'ZEPH', route: 'S' },
    { name: 'ALDER', route: 'BR' },
  ],
};
