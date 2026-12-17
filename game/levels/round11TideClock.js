// Round 11 — The Tide Clock. Layout C + Clock Vault + Oil Store. Brass eye in the Pendulum Room.
export default {
  layout: 'C',
  center: true,
  side: 'left',
  names: { TL: 'Escapement Room', TC: 'Tide Clock', TR: 'Pendulum Room', H: 'The Long Hall', BL: 'Harbour Store', BC: 'Gear Floor', BR: 'Gate Landing', C: 'Clock Vault', S: 'Oil Store' },
  desks: [
    { token: 'R1@0,2', name: 'Tide Clock Desk' },
    { token: 'R4@0,3', name: 'Harbour Desk' },
    { token: 'R6@-3,0', name: 'Clock Vault Desk', locked: true, prize: true },
  ],
  lamps: [{ token: 'R6@2,2' }, { token: 'R7@3,2' }],
  eye: { token: 'R2@-4,-2', base: 0.6 },
  wardens: [
    { name: 'JOSS', route: 'TL' },
    { name: 'KELP', route: 'C' },
    { name: 'LARK', route: 'TC' },
    { name: 'MOSS', route: 'BR', lampLighter: true },
  ],
};
