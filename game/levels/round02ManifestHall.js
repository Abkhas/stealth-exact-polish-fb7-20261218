// Round 2 — The Manifest Hall. Layout C. Four wardens, three ledger desks.
export default {
  layout: 'C',
  names: { TL: "Clerks' Nook", TC: 'Registry', TR: 'Seal Room', H: 'Manifest Hall', BL: 'Parcel Store', BC: 'Weighing Floor', BR: 'Gate Landing' },
  desks: [
    { token: 'R0@-3,2', name: 'Clerks Desk' },
    { token: 'R2@3,2', name: 'Seal Desk' },
    { token: 'R4@-3,4', name: 'Parcel Desk' },
  ],
  lamps: [{ token: 'R1@-3,2' }, { token: 'R4@3,-4' }],
  wardens: [
    { name: 'LUNE', route: 'TL' },
    { name: 'CORL', route: 'TC' },
    { name: 'VANE', route: 'TR' },
    { name: 'SABLE', route: 'BC' },
  ],
};
