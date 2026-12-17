// Grid primitives for the customs-house floor plan.
export const T = { WALL: 0, ROOM: 1, HALL: 2, DOOR: 3 };
export const CELL = 16;

export function makeGrid(cols, rows) {
  const n = cols * rows;
  return {
    cols,
    rows,
    tiles: new Uint8Array(n), // default WALL
    roomOf: new Int8Array(n).fill(-1),
    extra: new Int16Array(n).fill(-1), // tall cover index
    rug: new Uint8Array(n),
    doorCells: [],
  };
}

export const idx = (g, x, y) => y * g.cols + x;
export const inGrid = (g, x, y) => x >= 0 && y >= 0 && x < g.cols && y < g.rows;

export function tileAt(g, x, y) {
  return inGrid(g, x, y) ? g.tiles[idx(g, x, y)] : T.WALL;
}

export function setTile(g, x, y, t, room) {
  if (!inGrid(g, x, y)) return;
  const i = idx(g, x, y);
  g.tiles[i] = t;
  if (room !== undefined) g.roomOf[i] = room;
}

export function isSolidCell(g, x, y) {
  if (!inGrid(g, x, y)) return true;
  const i = idx(g, x, y);
  return g.tiles[i] === T.WALL || g.extra[i] >= 0;
}

export function isFloorCell(g, x, y) {
  if (!inGrid(g, x, y)) return false;
  const t = g.tiles[idx(g, x, y)];
  return t === T.ROOM || t === T.HALL || t === T.DOOR;
}

export const cellCenter = (cx, cy) => ({ x: cx * CELL + CELL / 2, y: cy * CELL + CELL / 2 });
export const pxToCell = (x, y) => ({ x: Math.floor(x / CELL), y: Math.floor(y / CELL) });

export function roomIndexAt(g, x, y) {
  return inGrid(g, x, y) ? g.roomOf[idx(g, x, y)] : -1;
}

export function setExtra(g, cx, cy, v) {
  if (inGrid(g, cx, cy)) g.extra[idx(g, cx, cy)] = v;
}
