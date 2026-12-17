// Round 1 — The Ink Quay. Layout A. Three wardens, two ledger desks, two tide-lamps.
export default {
  layout: 'A',
  names: { TL: 'Ink Cellar', TC: 'Quay Office', TR: 'Tally Room', H: 'The Long Hall', BL: 'Rope Store', BC: 'Copy Room', BR: 'Gate Landing' },
  desks: [
    { token: 'R0@-3,2', name: 'Tally Desk' },
    { token: 'R4@3,3', name: 'Copy Desk' },
  ],
  lamps: [{ token: 'R1@-2,2' }, { token: 'R5@-3,3' }],
  wardens: [
    { name: 'MERRICK', route: 'TL' },
    { name: 'TAM', route: 'BC' },
    { name: 'ORIN', route: 'BR' },
  ],
};
