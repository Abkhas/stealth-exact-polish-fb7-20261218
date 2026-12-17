// Token resolver: turns round-file tokens into validated floor cells.
// R0..R7 = TL, TC, TR, H, BL, BC, C, S. Named keys (BR, TL, ...) also work. H2 = right corridor.
// A{x},{y} = absolute cell. Offsets are @dx,dy from the room centre.
import { T, inGrid, idx, cellCenter } from './grid.js';

const ALIAS = { R0: 'TL', R1: 'TC', R2: 'TR', R3: 'H', R4: 'BL', R5: 'BC', R6: 'C', R7: 'S' };

export function resolveToken(level, token) {
  if (typeof token !== 'string') throw new Error('token must be a string');
  const abs = /^A(-?\d+),(-?\d+)$/.exec(token);
  const at = token.indexOf('@');
  const head = abs ? 'A' : at >= 0 ? token.slice(0, at) : token;
  const off = abs ? `${abs[1]},${abs[2]}` : at >= 0 ? token.slice(at + 1) : '';
  const key = ALIAS[head] || head;
  const g = level.grid;
  const m = level.meta2;

  let bx = 0, by = 0;
  let kind = key;
  if (key === 'A') { kind = 'A'; }
  else if (key === 'H2') { bx = m.corr2cx; by = m.hallCy; }
  else {
    const room = level.rooms.find((r) => r.key === key);
    if (!room || !room.present) throw new Error(`token ${token}: room ${key} not present`);
    bx = room.cx; by = room.cy;
  }
  let dx = 0, dy = 0;
  if (off) {
    const parts = off.split(',').map(Number);
    if (parts.length !== 2 || parts.some((n) => !Number.isFinite(n))) throw new Error(`token ${token}: bad offset`);
    dx = parts[0]; dy = parts[1];
  }
  const x = bx + dx, y = by + dy;
  if (!inGrid(g, x, y)) throw new Error(`token ${token}: out of grid (${x},${y})`);
  const i = idx(g, x, y);
  const t = g.tiles[i];
  if (t !== T.ROOM && t !== T.HALL) throw new Error(`token ${token}: (${x},${y}) is not floor (tile ${t})`);
  if (kind === 'H2') {
    if (x < m.c2a || x > m.c2b || y < 2 || y > 30) throw new Error(`token ${token}: outside corridor 2`);
  } else if (kind !== 'A') {
    const room = level.rooms.find((r) => r.key === kind);
    if (g.roomOf[i] !== room.id) throw new Error(`token ${token}: (${x},${y}) is in room ${g.roomOf[i]}, not ${kind}(${room.id})`);
  }
  const c = cellCenter(x, y);
  return { x: c.x, y: c.y, cx: x, cy: y };
}
