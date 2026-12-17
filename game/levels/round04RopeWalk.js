// Round 4 — The Rope Walk. Layout A + Net Store. A sliding gangplank crosses the Harbour Store.
export default {
  layout: 'A',
  side: 'left',
  names: { TL: 'Twine Loft', TC: 'Rope Walk', TR: 'Net Mending', H: 'The Long Hall', BL: 'Harbour Store', BC: 'Sail Room', BR: 'Gate Landing', S: 'Net Store' },
  desks: [
    { token: 'R7@-3,0', name: 'Net Desk' },
    { token: 'R4@0,3', name: 'Harbour Desk' },
  ],
  lamps: [{ token: 'R4@0,-3' }, { token: 'R2@-3,2' }],
  plank: { token: 'A3,30', dx: 6, dy: 0 },
  wardens: [
    { name: 'HALVARD', route: 'TL' },
    { name: 'INES', route: 'TC' },
    { name: 'KESTREL', route: 'S' },
    { name: 'LINNET', route: 'BR' },
  ],
};
