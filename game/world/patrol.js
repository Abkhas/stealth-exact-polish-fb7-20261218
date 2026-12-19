// Patrol rings inside each room. Routes stay on floor cells of the room they belong to.
import { T, idx, inGrid } from './grid.js';

function ringOf(x0, y0, x1, y1) {
  const cells = [];
  if (x1 < x0 || y1 < y0) return cells;
  for (let x = x0; x <= x1; x++) cells.push({ x, y: y0 });
  for (let y = y0 + 1; y <= y1; y++) cells.push({ x: x1, y });
  if (y1 > y0) for (let x = x1 - 1; x >= x0; x--) cells.push({ x, y: y1 });
  if (x1 > x0) for (let y = y1 - 1; y > y0; y--) cells.push({ x: x0, y });
  return cells;
}

export function routeForRoom(level, key) {
  const room = level.rooms.find((r) => r.key === key);
  if (!room || !room.present) throw new Error(`route room ${key} not present`);
  const g = level.grid;
  const isRoomFloor = (c) => {
    if (!inGrid(g, c.x, c.y)) return false;
    const i = idx(g, c.x, c.y);
    return g.tiles[i] === T.ROOM && g.roomOf[i] === room.id;
  };
  let cells;
  if (room.host) {
    // L-shaped host room: the side store is walled off, so patrol the bottom strip.
    const m = level.meta2;
    const y0 = m.yB0 + m.botH - 3, y1 = m.yB0 + m.botH - 2;
    cells = ringOf(room.x + 2, y0, room.x + room.w - 3, y1).filter(isRoomFloor);
  } else if (room.key === 'BR') {
    // The 72x132 night-gate tower occupies the right edge of the gate landing; keep the ring clear of it.
    const inset = 2;
    cells = ringOf(room.x + inset, room.y + inset, room.x + room.w - 6, room.y + room.h - 1 - inset).filter(isRoomFloor);
  } else {
    const inset = room.w >= 8 && room.h >= 7 ? 2 : 1;
    cells = ringOf(room.x + inset, room.y + inset, room.x + room.w - 1 - inset, room.y + room.h - 1 - inset).filter(isRoomFloor);
  }
  if (cells.length < 4) throw new Error(`route for ${key} too short (${cells.length})`);
  return cells;
}
