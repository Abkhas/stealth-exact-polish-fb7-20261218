// Layout constants for THE EMBERWHARF LEDGER (1024x640 canvas).
export const W = 1024;
export const H = 640;
export const TAU = Math.PI * 2;

// Header strip: objective, alarm, timer, par and loot.
export const HEADER = { x: 8, y: 4, w: 1008, h: 32 };

// One contiguous Emberwharf charter-house floor plan: 49 x 33 cells of 16 px.
export const BOARD = { x: 48, y: 40, w: 784, h: 528, cols: 49, rows: 33, cell: 16 };

// NEXT MOVE strip under the board.
export const NEXTMOVE = { x: 48, y: 572, w: 784, h: 24 };

// Right rail: 132 px wide, legend only.
export const RAIL = { x: 840, y: 40, w: 132, h: 556 };

// Footer strip under the board and rail: priced tools, controls, scale counts.
export const FOOTER = { x: 48, y: 600, w: 924, h: 36 };

export const CELL = 16;

export const FONT_SERIF = 'Georgia, "Times New Roman", serif';
export const FONT_SANS = '"Segoe UI", "Trebuchet MS", Tahoma, sans-serif';

export const TITLE = 'THE EMBERWHARF LEDGER';
export const TAGLINE = 'Bank $180 safe or carry $360 — a catch loses all $360.';
