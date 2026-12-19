// Round 5 — The Compass Room. Layout A + Chart Vault. The watch lens sweeps the Sounding Office.
export default {
  layout: 'A',
  center: true,
  names: { TL: 'Compass Nook', TC: 'Compass Room', TR: 'Sounding Office', H: 'The Long Hall', BL: 'Pilot Store', BC: 'Drafting Floor', BR: 'Gate Landing', C: 'Chart Vault' },
  desks: [
    { token: 'R0@3,2', name: 'Compass Desk' },
    { token: 'R4@-3,3', name: 'Pilot Desk' },
  ],
  lamps: [{ token: 'R6@2,2' }, { token: 'R0@-3,-2' }],
  eye: { token: 'R2@-4,-2', base: 0.5 },
  wardens: [
    { name: 'ORVILLE', route: 'TL', kind: 'auditor' },
    { name: 'PERRIN', route: 'C', kind: 'watchman' },
    { name: 'QUENBY', route: 'BR', kind: 'lampLighter', lampLighter: true },
  ],
};
