// Round 4 — The Net Loft. Layout A + Net Store. A sliding gangway crosses the Harbour Store.
export default {
  layout: 'A',
  side: 'left',
  names: { TL: 'Twine Loft', TC: 'Net Loft', TR: 'Net Mending', H: 'The Long Hall', BL: 'Harbour Store', BC: 'Sail Room', BR: 'Gate Landing', S: 'Net Store' },
  desks: [
    { token: 'R7@-3,0', name: 'Net Desk' },
    { token: 'R4@0,3', name: 'Harbour Desk' },
  ],
  lamps: [{ token: 'R4@0,-3' }, { token: 'R2@-3,2' }],
  plank: { token: 'A3,30', dx: 6, dy: 0 },
  wardens: [
    { name: 'LORCAN', route: 'TL', kind: 'auditor' },
    { name: 'MARROW', route: 'TC', kind: 'auditor' },
    { name: 'NESSA', route: 'S', kind: 'auditor' },
  ],
};
