// Layout constants for THE TIDEWATCH LEDGER (1024x640 canvas).
export const W = 1024;
export const H = 640;
export const TAU = Math.PI * 2;

// Header strip: round plate, brand, alarm, timer + loot.
export const HEADER = { x: 8, y: 6, w: 1008, h: 48 };

// One contiguous customs-house floor plan: 49 x 33 cells of 16 px.
export const BOARD = { x: 8, y: 60, w: 784, h: 528, cols: 49, rows: 33, cell: 16 };

// Right rail: 216 px wide, full height.
export const RAIL = { x: 800, y: 6, w: 216, h: 628 };

// Footer strip under the board: priced tools, hands, active tool.
export const FOOTER = { x: 8, y: 594, w: 784, h: 40 };

export const CELL = 16;

export const FONT_SERIF = 'Georgia, "Times New Roman", serif';
export const FONT_SANS = '"Segoe UI", "Trebuchet MS", Tahoma, sans-serif';

export const TITLE = 'THE TIDEWATCH LEDGER';
export const TAGLINE = 'Bank the ledger. Carry the risk. Mind the tide bell.';
