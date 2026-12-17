// Walls: dark wall mass with a lit face band and a brass trim line wherever a wall meets the floor.
import { T, idx, inGrid, isFloorCell } from '../world/grid.js';
import { BOARD } from '../src/config.js';
import { PAL } from '../data/palette.js';

const CELL = 16;

export function drawBoardBg(ctx) {
  ctx.fillStyle = PAL.wall;
  ctx.fillRect(0, 0, BOARD.w, BOARD.h);
}

export function drawWalls(ctx, S) {
  const g = S.grid;
  for (let y = 0; y < g.rows; y++) {
    for (let x = 0; x < g.cols; x++) {
      if (g.tiles[idx(g, x, y)] !== T.WALL) continue;
      const px = x * CELL, py = y * CELL;
      const up = inGrid(g, x, y - 1) && isFloorCell(g, x, y - 1);
      const dn = inGrid(g, x, y + 1) && isFloorCell(g, x, y + 1);
      const lf = inGrid(g, x - 1, y) && isFloorCell(g, x - 1, y);
      const rt = inGrid(g, x + 1, y) && isFloorCell(g, x + 1, y);
      if (!up && !dn && !lf && !rt) continue;
      if (dn) {
        ctx.fillStyle = PAL.wallFace;
        ctx.fillRect(px, py + CELL - 6, CELL, 6);
        ctx.fillStyle = PAL.wallEdge;
        ctx.fillRect(px, py + CELL - 2, CELL, 2);
      }
      if (up) {
        ctx.fillStyle = PAL.wallFace;
        ctx.fillRect(px, py, CELL, 4);
        ctx.fillStyle = 'rgba(143,116,64,0.55)';
        ctx.fillRect(px, py, CELL, 1.5);
      }
      if (rt) {
        ctx.fillStyle = PAL.wallFace;
        ctx.fillRect(px + CELL - 4, py, 4, CELL);
        ctx.fillStyle = 'rgba(143,116,64,0.7)';
        ctx.fillRect(px + CELL - 1.5, py, 1.5, CELL);
      }
      if (lf) {
        ctx.fillStyle = PAL.wallFace;
        ctx.fillRect(px, py, 4, CELL);
        ctx.fillStyle = 'rgba(143,116,64,0.7)';
        ctx.fillRect(px, py, 1.5, CELL);
      }
    }
  }
}

export function drawBoardFrame(ctx) {
  const x = BOARD.x, y = BOARD.y, w = BOARD.w, h = BOARD.h;
  ctx.save();
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 1, y - 1, w + 2, h + 2);
  ctx.strokeStyle = PAL.wallEdge;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x - 2.5, y - 2.5, w + 5, h + 5);
  // Corner rivets.
  ctx.fillStyle = PAL.gold;
  for (const [cx, cy] of [[x - 2.5, y - 2.5], [x + w + 2.5, y - 2.5], [x - 2.5, y + h + 2.5], [x + w + 2.5, y + h + 2.5]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
