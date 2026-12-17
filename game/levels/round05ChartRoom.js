// Round 5 — The Chart Room. Layout A + Chart Vault. The brass eye sweeps the Sounding Office.
export default {
  layout: 'A',
  center: true,
  names: { TL: 'Compass Nook', TC: 'Chart Room', TR: 'Sounding Office', H: 'The Long Hall', BL: 'Pilot Store', BC: 'Drafting Floor', BR: 'Gate Landing', C: 'Chart Vault' },
  desks: [
    { token: 'R0@3,2', name: 'Compass Desk' },
    { token: 'R4@-3,3', name: 'Pilot Desk' },
  ],
  lamps: [{ token: 'R6@2,2' }, { token: 'R0@-3,-2' }],
  eye: { token: 'R2@-4,-2', base: 0.5 },
  wardens: [
    { name: 'MABEL', route: 'TL' },
    { name: 'NEVIS', route: 'TC' },
    { name: 'OSRIC', route: 'C' },
    { name: 'PRUE', route: 'BR', lampLighter: true },
  ],
};
