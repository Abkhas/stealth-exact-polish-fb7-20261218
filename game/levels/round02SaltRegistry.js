// Round 2 — The Salt Registry. Layout C. Three wardens, three charter desks.
export default {
  layout: 'C',
  names: { TL: "Clerks' Nook", TC: 'Salt Registry', TR: 'Seal Room', H: 'Registry Hall', BL: 'Parcel Store', BC: 'Weighing Floor', BR: 'Gate Landing' },
  desks: [
    { token: 'R0@-3,2', name: 'Clerks Desk' },
    { token: 'R2@3,2', name: 'Seal Desk' },
    { token: 'R4@-3,4', name: 'Parcel Desk' },
  ],
  lamps: [{ token: 'R1@-3,2' }, { token: 'R4@3,-4' }],
  wardens: [
    { name: 'CORVIN', route: 'TL', kind: 'auditor' },
    { name: 'ELSPETH', route: 'TC', kind: 'auditor' },
    { name: 'GRIMSBY', route: 'BC', kind: 'auditor' },
  ],
};
