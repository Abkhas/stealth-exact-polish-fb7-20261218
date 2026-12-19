// Builds one contiguous customs house: 6 main rooms, a long hall, two corridors,
// an optional walled vault in the hall band and an optional walled store in a bottom corner.
import { T, makeGrid, setTile } from './grid.js';
import { getLayout } from './layouts.js';

export function buildFloorplan(layoutKey, opts = {}) {
  const L = getLayout(layoutKey);
  const { topH, hallH, botH, colW } = L;
  if (topH + hallH + botH !== 27) throw new Error('layout rows must sum to 27');
  if (colW[0] + colW[1] + colW[2] !== 37) throw new Error('layout cols must sum to 37');
  const g = makeGrid(49, 33);
  const [w0, w1, w2] = colW;

  const xL0 = 2, wallL = 2 + w0, c1a = 2 + w0 + 1, c1b = 2 + w0 + 2, wallC1 = 2 + w0 + 3;
  const xC0 = 2 + w0 + 4, wallC2 = xC0 + w1, c2a = wallC2 + 1, c2b = wallC2 + 2, wallR = wallC2 + 3;
  const xR0 = wallR + 1, xR1 = 46;
  const yT0 = 2, wallT = 2 + topH, yH0 = 3 + topH, yH1 = 3 + topH + hallH - 1, wallB = 3 + topH + hallH;
  const yB0 = 4 + topH + hallH, yB1 = 30;

  const fill = (x0, y0, x1, y1, tile, room) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) setTile(g, x, y, tile, room);
  };

  // Top rooms.
  fill(xL0, yT0, xL0 + w0 - 1, wallT - 1, T.ROOM, 0);
  fill(xC0, yT0, xC0 + w1 - 1, wallT - 1, T.ROOM, 1);
  fill(xR0, yT0, xR1, wallT - 1, T.ROOM, 2);
  // Long hall band and the two corridors that cross it.
  fill(2, yH0, 46, yH1, T.HALL, 3);
  fill(c1a, 2, c1b, 30, T.HALL, 3);
  fill(c2a, 2, c2b, 30, T.HALL, 3);
  // Bottom rooms.
  fill(xL0, yB0, xL0 + w0 - 1, yB1, T.ROOM, 4);
  fill(xC0, yB0, xC0 + w1 - 1, yB1, T.ROOM, 5);
  fill(xR0, yB0, xR1, yB1, T.ROOM, 6);

  const cyC = yH0 + Math.floor((hallH - 1) / 2); // 13 for every template

  let vault = null;
  if (opts.center) {
    const vw = w1 - 4, vx = xC0 + 2;
    for (let y = yH0 - 1; y <= yH1 + 1; y++) {
      setTile(g, vx - 1, y, T.WALL, -1);
      setTile(g, vx + vw, y, T.WALL, -1);
    }
    fill(vx, yH0, vx + vw - 1, yH1, T.ROOM, 7);
    vault = { x: vx, y: yH0, w: vw, h: hallH };
  }

  let side = null;
  if (opts.side === 'left') {
    for (let y = yB0 - 1; y <= yB0 + 10; y++) setTile(g, 10, y, T.WALL, -1);
    for (let x = 2; x <= 10; x++) setTile(g, x, yB0 + 10, T.WALL, -1);
    fill(2, yB0, 9, yB0 + 9, T.ROOM, 8);
    side = { x: 2, y: yB0, w: 8, h: 10 };
  } else if (opts.side === 'right') {
    for (let y = yB0 - 1; y <= yB0 + 10; y++) setTile(g, 38, y, T.WALL, -1);
    for (let x = 38; x <= 46; x++) setTile(g, x, yB0 + 10, T.WALL, -1);
    fill(39, yB0, 46, yB0 + 9, T.ROOM, 8);
    side = { x: 39, y: yB0, w: 8, h: 10 };
  }

  // Doors: every doorway is 2 cells wide so the player always fits.
  const door = (x, y, room) => {
    setTile(g, x, y, T.DOOR, room);
    g.doorCells.push({ x, y });
  };
  const rT = yT0 + Math.floor((topH - 2) / 2);
  const rB = yB0 + Math.floor((botH - 2) / 2);
  const cL = xL0 + Math.floor((w0 - 2) / 2);
  const cC = xC0 + Math.floor((w1 - 2) / 2);
  const cR = xR0 + Math.floor((w2 - 2) / 2);

  door(wallL, rT, 0); door(wallL, rT + 1, 0);
  door(cL, wallT, 0); door(cL + 1, wallT, 0);
  door(wallC1, rT, 1); door(wallC1, rT + 1, 1);
  door(wallC2, rT, 1); door(wallC2, rT + 1, 1);
  if (!vault) { door(cC, wallT, 1); door(cC + 1, wallT, 1); }
  door(wallR, rT, 2); door(wallR, rT + 1, 2);
  door(cR, wallT, 2); door(cR + 1, wallT, 2);

  const leftTopRoom = opts.side === 'left' ? 8 : 4;
  const rightTopRoom = opts.side === 'right' ? 8 : 6;
  door(cL, wallB, leftTopRoom); door(cL + 1, wallB, leftTopRoom);
  door(wallL, rB, 4); door(wallL, rB + 1, 4);
  if (!vault) { door(cC, wallB, 5); door(cC + 1, wallB, 5); }
  door(wallC1, rB, 5); door(wallC1, rB + 1, 5);
  door(wallC2, rB, 5); door(wallC2, rB + 1, 5);
  door(cR, wallB, rightTopRoom); door(cR + 1, wallB, rightTopRoom);
  door(wallR, rB, 6); door(wallR, rB + 1, 6);

  if (vault) { door(vault.x - 1, cyC, 7); door(vault.x - 1, cyC + 1, 7); }
  if (side) {
    const sx = opts.side === 'left' ? 10 : 38;
    door(sx, yB0 + 3, 8); door(sx, yB0 + 4, 8);
  }
  // Night-gate opening in the bottom wall of the gate landing (under the 72x132 gate tower).
  door(44, 31, 6); door(45, 31, 6);

  const rooms = [
    { id: 0, key: 'TL', x: xL0, y: yT0, w: w0, h: topH, present: true },
    { id: 1, key: 'TC', x: xC0, y: yT0, w: w1, h: topH, present: true },
    { id: 2, key: 'TR', x: xR0, y: yT0, w: w2, h: topH, present: true },
    { id: 3, key: 'H', x: 2, y: yH0, w: 45, h: hallH, present: true },
    { id: 4, key: 'BL', x: xL0, y: yB0, w: w0, h: botH, present: true },
    { id: 5, key: 'BC', x: xC0, y: yB0, w: w1, h: botH, present: true },
    { id: 6, key: 'BR', x: xR0, y: yB0, w: w2, h: botH, present: true },
    { id: 7, key: 'C', x: vault ? vault.x : 0, y: vault ? vault.y : 0, w: vault ? vault.w : 0, h: vault ? vault.h : 0, present: !!vault },
    { id: 8, key: 'S', x: side ? side.x : 0, y: side ? side.y : 0, w: side ? side.w : 0, h: side ? side.h : 0, present: !!side },
  ];
  for (const r of rooms) {
    if (r.key === 'H') {
      r.cx = 2 + Math.floor((w0 - 1) / 2);
      r.cy = yH0 + Math.floor((hallH - 1) / 2);
    } else if (r.key === 'C') {
      r.cx = r.x + Math.floor((r.w - 1) / 2);
      r.cy = cyC;
    } else if (r.key === 'S') {
      r.cx = r.x + 3;
      r.cy = r.y + 4;
    } else {
      r.cx = r.x + Math.floor((r.w - 1) / 2);
      r.cy = r.y + Math.floor((r.h - 1) / 2);
    }
  }
  // When a side store is walled off, the host room keeps its free strip as its centre.
  if (opts.side === 'left') { rooms[4].cx = 2 + w0 - 2; rooms[4].cy = yB0 + 6; rooms[4].host = true; }
  if (opts.side === 'right') { rooms[6].cx = xR0 + 1; rooms[6].cy = yB0 + 6; rooms[6].host = true; }

  const meta = {
    xL0, wallL, c1a, c1b, wallC1, xC0, wallC2, c2a, c2b, wallR, xR0, xR1,
    yT0, wallT, yH0, yH1, wallB, yB0, yB1, cyC, vault, side, w0, w1, w2, topH, hallH, botH,
    cL, cC, cR, rT, rB, hallCy: cyC, corr1cx: c1a, corr2cx: c2a,
  };
  return { grid: g, rooms, meta };
}
