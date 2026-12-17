// Round 9 — The Signal Deck. Layout A + Signal Vault. A brass eye watches from the Semaphore Room.
export default {
  layout: 'A',
  center: true,
  names: { TL: 'Flag Loft', TC: 'Signal Deck', TR: 'Semaphore Room', H: 'The Long Hall', BL: 'Spare Store', BC: 'Watch Floor', BR: 'Gate Landing', C: 'Signal Vault' },
  desks: [
    { token: 'R1@0,2', name: 'Signal Desk' },
    { token: 'R4@3,3', name: 'Spare Desk' },
  ],
  lamps: [{ token: 'R6@2,2' }, { token: 'R1@-3,2' }],
  eye: { token: 'R1@-5,-3', base: 0.55 },
  wardens: [
    { name: 'BRINE', route: 'TL' },
    { name: 'CASS', route: 'C' },
    { name: 'DACE', route: 'TC' },
    { name: 'EDDY', route: 'BR', lampLighter: true },
  ],
};
