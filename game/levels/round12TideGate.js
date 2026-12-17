// Round 12 — The Tide Gate. Layout A + Sluice Vault. The last ledger, the last sluice, the sliding gangplank.
export default {
  layout: 'A',
  center: true,
  names: { TL: 'Sluice Office', TC: 'Sluice Head', TR: 'Chain Room', H: 'The Long Hall', BL: 'Harbour Store', BC: 'Sluice Floor', BR: 'Gate Landing', C: 'Sluice Vault' },
  desks: [
    { token: 'R1@0,2', name: 'Sluice Head Desk' },
    { token: 'R4@3,3', name: 'Harbour Desk' },
    { token: 'R6@-3,0', name: 'Sluice Vault Desk', locked: true, prize: true },
  ],
  lamps: [{ token: 'R6@2,2' }, { token: 'R1@3,2' }],
  plank: { token: 'A3,30', dx: 5, dy: 0 },
  wardens: [
    { name: 'NIX', route: 'TC' },
    { name: 'ONDINE', route: 'C' },
    { name: 'PELL', route: 'BR' },
  ],
};
