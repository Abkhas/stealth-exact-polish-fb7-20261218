// Round 3 — The Weighloft. Layout A + Strongroom vault. HEIST: the Strongroom desk is locked.
export default {
  layout: 'A',
  center: true,
  names: { TL: 'Scale Room', TC: 'Weighloft', TR: 'Brass Room', H: 'The Long Hall', BL: 'Sack Store', BC: 'Tare Room', BR: 'Gate Landing', C: 'Strongroom' },
  desks: [
    { token: 'R0@2,-2', name: 'Scale Desk' },
    { token: 'R6@-3,0', name: 'Strongroom Desk', locked: true, prize: true },
  ],
  lamps: [{ token: 'R6@2,2' }, { token: 'R0@-2,0' }],
  wardens: [
    { name: 'PIKE', route: 'TL' },
    { name: 'ROWAN', route: 'TC' },
    { name: 'FENWICK', route: 'C' },
    { name: 'GALT', route: 'BR' },
  ],
};
