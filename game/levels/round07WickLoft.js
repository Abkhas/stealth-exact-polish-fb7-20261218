// Round 7 — The Wick Loft. Layout D + Lamp Vault. A lamp-lighter warden (WICKHAM) relights pinched lamps.
export default {
  layout: 'D',
  center: true,
  names: { TL: 'Wick Room', TC: 'Wick Loft', TR: 'Oil Room', H: 'The Long Hall', BL: 'Tinder Store', BC: 'Glass Floor', BR: 'Gate Landing', C: 'Lamp Vault' },
  desks: [
    { token: 'R0@3,2', name: 'Wick Desk' },
    { token: 'R4@-3,3', name: 'Tinder Desk' },
    { token: 'R6@-2,0', name: 'Lamp Vault Desk', locked: true, prize: true },
  ],
  lamps: [{ token: 'R6@2,2' }, { token: 'BR@-3,3' }],
  plank: { token: 'A4,30', dx: 5, dy: 0 },
  wardens: [
    { name: 'ULRIC', route: 'BL', kind: 'auditor' },
    { name: 'VESPER', route: 'C', kind: 'auditor' },
    { name: 'WICKHAM', route: 'BR', kind: 'lampLighter', lampLighter: true },
  ],
};
