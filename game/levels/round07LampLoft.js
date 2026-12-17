// Round 7 — The Lamp Loft. Layout D + Lamp Vault. A lamp-lighter warden (WREN) relights pinched lamps.
export default {
  layout: 'D',
  center: true,
  names: { TL: 'Wick Room', TC: 'Lamp Loft', TR: 'Oil Room', H: 'The Long Hall', BL: 'Tinder Store', BC: 'Glass Floor', BR: 'Gate Landing', C: 'Lamp Vault' },
  desks: [
    { token: 'R0@3,2', name: 'Wick Desk' },
    { token: 'R4@-3,3', name: 'Tinder Desk' },
    { token: 'R6@-2,0', name: 'Lamp Vault Desk', locked: true, prize: true },
  ],
  lamps: [{ token: 'R6@2,2' }, { token: 'BR@-3,3' }],
  plank: { token: 'A4,30', dx: 5, dy: 0 },
  wardens: [
    { name: 'JORY', route: 'BL' },
    { name: 'ULLA', route: 'TC' },
    { name: 'VERITY', route: 'C' },
    { name: 'WREN', route: 'BR', lampLighter: true },
  ],
};
