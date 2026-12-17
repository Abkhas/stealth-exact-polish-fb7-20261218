// Circle-vs-grid collision, sight lines and ray casting. All coordinates are board-local pixels.
import { CELL, isSolidCell } from './grid.js';

export function circleHitsGrid(g, x, y, r) {
  const x0 = Math.floor((x - r) / CELL), x1 = Math.floor((x + r) / CELL);
  const y0 = Math.floor((y - r) / CELL), y1 = Math.floor((y + r) / CELL);
  for (let cy = y0; cy <= y1; cy++) {
    for (let cx = x0; cx <= x1; cx++) {
      if (cx < 0 || cy < 0 || cx >= g.cols || cy >= g.rows) return true;
      if (!isSolidCell(g, cx, cy)) continue;
      const rx = cx * CELL, ry = cy * CELL;
      const nx = Math.max(rx, Math.min(x, rx + CELL));
      const ny = Math.max(ry, Math.min(y, ry + CELL));
      const dx = x - nx, dy = y - ny;
      if (dx * dx + dy * dy < r * r - 1e-6) return true;
    }
  }
  return false;
}

// Axis-separated movement with sub-steps so fast bodies never tunnel.
export function moveCircle(g, x, y, r, dx, dy) {
  const total = Math.abs(dx) + Math.abs(dy);
  const steps = Math.max(1, Math.ceil(total / 4));
  let nx = x, ny = y;
  const sx = dx / steps, sy = dy / steps;
  for (let i = 0; i < steps; i++) {
    if (sx !== 0 && !circleHitsGrid(g, nx + sx, ny, r)) nx += sx;
    if (sy !== 0 && !circleHitsGrid(g, nx, ny + sy, r)) ny += sy;
  }
  return { x: nx, y: ny };
}

export function hasLOS(g, ax, ay, bx, by) {
  const d = Math.hypot(bx - ax, by - ay);
  if (d < 1) return true;
  const steps = Math.ceil(d / 3);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const cx = Math.floor((ax + (bx - ax) * t) / CELL);
    const cy = Math.floor((ay + (by - ay) * t) / CELL);
    if (isSolidCell(g, cx, cy)) return false;
  }
  return true;
}

// Distance from (x,y) along angle until a solid cell or maxDist.
export function raycast(g, x, y, angle, maxDist) {
  const step = 3;
  const ca = Math.cos(angle), sa = Math.sin(angle);
  let d = 0;
  while (d < maxDist) {
    d += step;
    const px = x + ca * d, py = y + sa * d;
    if (isSolidCell(g, Math.floor(px / CELL), Math.floor(py / CELL))) return Math.max(0, d - step);
  }
  return maxDist;
}
