// Round 3 — The Weighing Loft. Layout A + Strongroom vault. HEIST: the Strongroom desk is locked.
export default {
  layout: 'A',
  center: true,
  names: { TL: 'Scale Room', TC: 'Weighing Loft', TR: 'Brass Room', H: 'The Long Hall', BL: 'Sack Store', BC: 'Tare Room', BR: 'Gate Landing', C: 'Strongroom' },
  desks: [
    { token: 'R0@2,-2', name: 'Scale Desk' },
    { token: 'R6@-3,0', name: 'Strongroom Desk', locked: true, prize: true },
  ],
  lamps: [{ token: 'R6@2,2' }, { token: 'R0@-2,0' }],
  wardens: [
    { name: 'ISOLDE', route: 'TL', kind: 'auditor' },
    { name: 'JARL', route: 'C', kind: 'auditor' },
    { name: 'KETTLE', route: 'BR', kind: 'watchman' },
  ],
};
