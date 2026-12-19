// Round 1 — The Drowned Stair. Layout A. Three wardens, two charter desks, two signal lamps.
export default {
  layout: 'A',
  names: { TL: 'Drowned Stair', TC: 'Quay Office', TR: 'Tally Room', H: 'The Long Hall', BL: 'Net Store', BC: 'Copy Room', BR: 'Gate Landing' },
  desks: [
    { token: 'R0@-3,2', name: 'Tally Desk' },
    { token: 'R4@3,3', name: 'Copy Desk' },
  ],
  lamps: [{ token: 'R1@-2,2' }, { token: 'R5@-3,3' }],
  wardens: [
    { name: 'HALDANE', route: 'TL', kind: 'auditor' },
    { name: 'MIRK', route: 'BC', kind: 'auditor' },
    { name: 'TALLOW', route: 'BR', kind: 'auditor' },
  ],
};
