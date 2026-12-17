// The 12 rounds of the campaign: name, mode, par time and warden count (48 wardens total).
export const ROUNDS_META = [
  { id: 1, name: 'The Ink Quay', mode: 'stealth', par: 70, wardens: 3, blurb: 'Learn the floor. Lift the first ledger.' },
  { id: 2, name: 'The Manifest Hall', mode: 'stealth', par: 85, wardens: 4, blurb: 'Long hall, two doors, one bell.' },
  { id: 3, name: 'The Weighloft', mode: 'HEIST', par: 110, wardens: 4, blurb: 'The Strongroom desk is locked. Bring a pick.' },
  { id: 4, name: 'The Rope Walk', mode: 'stealth', par: 95, wardens: 4, blurb: 'A sliding gangplank makes a moving lee.' },
  { id: 5, name: 'The Chart Room', mode: 'stealth', par: 100, wardens: 4, blurb: 'The brass eye sweeps the Compass Nook.' },
  { id: 6, name: 'The Ledger Stacks', mode: 'HEIST', par: 115, wardens: 5, blurb: 'BANK $180 or CARRY $360. Choose at the desk.' },
  { id: 7, name: 'The Lamp Loft', mode: 'stealth', par: 105, wardens: 4, blurb: 'Pinch the lamps. Ride the cloud shade.' },
  { id: 8, name: 'The Customs Vault', mode: 'HEIST', par: 125, wardens: 5, blurb: 'Five wardens, one locked Strongroom.' },
  { id: 9, name: 'The Signal Deck', mode: 'stealth', par: 110, wardens: 4, blurb: 'A lamp-lighter walks the round with you.' },
  { id: 10, name: "The Smugglers' Stair", mode: 'HEIST', par: 120, wardens: 4, blurb: 'Hidden Vault, Cask Store, sliding cover.' },
  { id: 11, name: 'The Tide Clock', mode: 'HEIST', par: 130, wardens: 4, blurb: 'The clock vault, the oil store, the bell.' },
  { id: 12, name: 'The Tide Gate', mode: 'HEIST', par: 140, wardens: 3, blurb: 'The last sluice. The last ledger. The gate.' },
];

export const ROUND_BY_ID = Object.fromEntries(ROUNDS_META.map((r) => [r.id, r]));
export const VARIANTS_PER_ROUND = 32;
export const TOTAL_LEVELS = ROUNDS_META.length * VARIANTS_PER_ROUND;
export const TOTAL_MEDALS = TOTAL_LEVELS * 3;
