// Round 10 — The Smugglers' Stair. Layout B + Hidden Vault + Cask Store. A sliding gangplank crosses the Harbour Store.
export default {
  layout: 'B',
  center: true,
  side: 'left',
  names: { TL: 'Stair Head', TC: 'Hidden Loft', TR: 'False Wall Room', H: 'The Long Hall', BL: 'Harbour Store', BC: 'Cellar Floor', BR: 'Gate Landing', C: 'Hidden Vault', S: 'Cask Store' },
  desks: [
    { token: 'R0@3,-2', name: 'Stair Desk' },
    { token: 'R7@-3,0', name: 'Cask Desk' },
    { token: 'R6@-2,0', name: 'Hidden Vault Desk', locked: true, prize: true },
  ],
  lamps: [{ token: 'R6@2,2' }, { token: 'R7@3,2' }],
  plank: { token: 'A3,30', dx: 6, dy: 0 },
  wardens: [
    { name: 'FLO', route: 'TL' },
    { name: 'GRIT', route: 'TC' },
    { name: 'HOLLIS', route: 'C' },
    { name: 'IVY', route: 'BR' },
  ],
};
