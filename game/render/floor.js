// Floors: checker rooms, plank halls, warm thresholds, purple runner rugs, start anchor and gate landing tint.
import { T, idx } from '../world/grid.js';
import { PAL } from '../data/palette.js';
import { TAU } from '../src/config.js';
import { drawAnchor } from './icons.js';

const CELL = 16;

function drawRug(ctx, rug) {
  const x = rug.x * CELL, y = rug.y * CELL, w = rug.w * CELL, h = rug.h * CELL;
  ctx.fillStyle = PAL.rug;
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.strokeStyle = PAL.rugEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
  ctx.strokeStyle = PAL.rugHi;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 8, y + 8, w - 16, h - 16);
  // Centre diamond.
  const cx = x + w / 2, cy = y + h / 2;
  ctx.fillStyle = PAL.rugHi;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 9);
  ctx.lineTo(cx + 18, cy);
  ctx.lineTo(cx, cy + 9);
  ctx.lineTo(cx - 18, cy);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PAL.gold;
  ctx.beginPath();
  ctx.arc(cx, cy, 2.6, 0, TAU);
  ctx.fill();
  // Fringe on the short ends.
  ctx.strokeStyle = 'rgba(201,164,90,0.75)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 6; i++) {
    const fy = y + 6 + i * ((h - 12) / 5);
    ctx.beginPath();
    ctx.moveTo(x, fy); ctx.lineTo(x + 4, fy);
    ctx.moveTo(x + w - 4, fy); ctx.lineTo(x + w, fy);
    ctx.stroke();
  }
}

export function drawFloor(ctx, S) {
  const g = S.grid;
  for (let y = 0; y < g.rows; y++) {
    for (let x = 0; x < g.cols; x++) {
      const t = g.tiles[idx(g, x, y)];
      if (t === T.WALL) continue;
      const px = x * CELL, py = y * CELL;
      if (t === T.ROOM) {
        ctx.fillStyle = (x + y) % 2 === 0 ? PAL.floorA : PAL.floorB;
        ctx.fillRect(px, py, CELL, CELL);
        ctx.fillStyle = 'rgba(8,14,28,0.22)';
        ctx.fillRect(px, py + CELL - 1, CELL, 1);
        ctx.fillRect(px + CELL - 1, py, 1, CELL);
        // Small brass inlay dot on every fourth tile to break the checker.
        if ((x + y) % 4 === 0) {
          ctx.fillStyle = 'rgba(201,164,90,0.16)';
          ctx.fillRect(px + 7, py + 7, 2, 2);
        }
      } else if (t === T.HALL) {
        ctx.fillStyle = y % 2 === 0 ? PAL.hallA : PAL.hallB;
        ctx.fillRect(px, py, CELL, CELL);
        ctx.fillStyle = 'rgba(4,8,18,0.35)';
        ctx.fillRect(px, py + CELL - 1, CELL, 1);
        const seam = (x + (y % 2) * 2) % 4 === 0;
        if (seam) {
          ctx.fillStyle = 'rgba(4,8,18,0.3)';
          ctx.fillRect(px, py, 1, CELL);
        }
      } else if (t === T.DOOR) {
        ctx.fillStyle = PAL.threshold;
        ctx.fillRect(px, py, CELL, CELL);
        ctx.fillStyle = 'rgba(40,28,10,0.4)';
        ctx.fillRect(px, py + 5, CELL, 1.5);
        ctx.fillRect(px, py + 10, CELL, 1.5);
        ctx.fillStyle = 'rgba(246,220,156,0.35)';
        ctx.fillRect(px, py, CELL, 1.5);
      }
    }
  }

  // Cyan-tinted landing around the night gate tower.
  const gx = 41 * CELL, gy = 24 * CELL, gw = 6 * CELL, gh = 7 * CELL;
  const grad = ctx.createLinearGradient(gx, gy, gx + gw, gy + gh);
  grad.addColorStop(0, 'rgba(79,230,242,0)');
  grad.addColorStop(1, 'rgba(79,230,242,0.24)');
  ctx.fillStyle = grad;
  ctx.fillRect(gx, gy, gw, gh);
  // Only tint floor cells; re-cover wall cells inside the rectangle.
  for (let y = 24; y <= 31; y++) {
    for (let x = 41; x <= 46; x++) {
      if (g.tiles[idx(g, x, y)] === T.WALL) {
        ctx.fillStyle = PAL.wall;
        ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
      }
    }
  }
  // Gate door cells: glowing cyan strip.
  for (const c of S.gate.cells) {
    ctx.fillStyle = 'rgba(79,230,242,0.34)';
    ctx.fillRect(c.x * CELL, c.y * CELL, CELL, CELL);
  }

  for (const rug of S.rugs) drawRug(ctx, rug);

  // Start marker: gold ring with an anchor.
  const sx = S.start.cx * CELL + CELL / 2, sy = S.start.cy * CELL + CELL / 2;
  ctx.save();
  ctx.strokeStyle = 'rgba(240,201,122,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sx, sy, 10, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = 'rgba(10,18,34,0.55)';
  ctx.beginPath();
  ctx.arc(sx, sy, 8.5, 0, TAU);
  ctx.fill();
  drawAnchor(ctx, sx, sy, 5.5, PAL.goldBright);
  ctx.restore();
}
