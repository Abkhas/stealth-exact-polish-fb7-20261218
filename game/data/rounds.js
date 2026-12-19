// The eight rounds of THE EMBERWHARF LEDGER: name, mode, par time and warden count (24 wardens total).
export const ROUNDS_META = [
  { id: 1, name: 'The Drowned Stair', mode: 'stealth', par: 70, wardens: 3, blurb: 'Learn the floor. Lift the first charter.' },
  { id: 2, name: 'The Salt Registry', mode: 'stealth', par: 85, wardens: 3, blurb: 'Long hall, two doors, one bell.' },
  { id: 3, name: 'The Weighing Loft', mode: 'HEIST', par: 110, wardens: 3, blurb: 'The strongroom desk is locked. Bring a lockpick.' },
  { id: 4, name: 'The Net Loft', mode: 'stealth', par: 95, wardens: 3, blurb: 'A sliding gangway makes a moving lee.' },
  { id: 5, name: 'The Compass Room', mode: 'stealth', par: 100, wardens: 3, blurb: 'The watch lens sweeps the sounding office.' },
  { id: 6, name: 'The Folio Stacks', mode: 'HEIST', par: 115, wardens: 3, blurb: 'BANK $180 or CARRY $360. Choose at the desk.' },
  { id: 7, name: 'The Wick Loft', mode: 'stealth', par: 105, wardens: 3, blurb: 'Snuff the lamps. Ride the fog bank.' },
  { id: 8, name: 'The Night Vault', mode: 'HEIST', par: 125, wardens: 3, blurb: 'Three wardens, one locked strongroom, one night gate.' },
];

export const ROUND_BY_ID = Object.fromEntries(ROUNDS_META.map((r) => [r.id, r]));
export const VARIANTS_PER_ROUND = 8;
export const TOTAL_LEVELS = ROUNDS_META.length * VARIANTS_PER_ROUND;
export const TOTAL_MEDALS = TOTAL_LEVELS * 3;
