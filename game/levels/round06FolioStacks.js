// Round 6 — The Folio Stacks. Layout C + Folio Stacks vault. HEIST: the Stacks Desk is locked.
export default {
  layout: 'C',
  center: true,
  names: { TL: 'Index Room', TC: 'Stacks', TR: 'Binding Room', H: 'The Long Hall', BL: 'Paper Store', BC: 'Reading Floor', BR: 'Gate Landing', C: 'Folio Stacks' },
  desks: [
    { token: 'R0@3,2', name: 'Index Desk' },
    { token: 'R6@-3,0', name: 'Stacks Desk', locked: true, prize: true },
    { token: 'R6@3,0', name: 'Binding Desk' },
  ],
  lamps: [{ token: 'R6@2,2' }, { token: 'R5@-3,-3' }],
  wardens: [
    { name: 'ROSLIN', route: 'C', kind: 'auditor' },
    { name: 'STEN', route: 'TL', kind: 'auditor' },
    { name: 'THISTLE', route: 'TC', kind: 'watchman' },
  ],
};
