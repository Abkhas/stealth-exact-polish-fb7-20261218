// Round 6 — The Ledger Stacks. Layout C + Ledger Stacks vault. HEIST: the Stacks Desk is locked.
export default {
  layout: 'C',
  center: true,
  names: { TL: 'Index Room', TC: 'Stacks', TR: 'Binding Room', H: 'The Long Hall', BL: 'Paper Store', BC: 'Reading Floor', BR: 'Gate Landing', C: 'Ledger Stacks' },
  desks: [
    { token: 'R0@3,2', name: 'Index Desk' },
    { token: 'R6@-3,0', name: 'Stacks Desk', locked: true, prize: true },
    { token: 'R6@3,0', name: 'Binding Desk' },
  ],
  lamps: [{ token: 'R6@2,2' }, { token: 'R5@-3,-3' }],
  wardens: [
    { name: 'BRAM', route: 'C' },
    { name: 'QUINN', route: 'TL' },
    { name: 'RUSK', route: 'TC' },
    { name: 'SORREL', route: 'TR' },
    { name: 'TORVIN', route: 'BR' },
  ],
};
