// Wide-passage connectivity: a 17 px actor needs a 2-cell-wide gap, so every move
// must have a free neighbour cell on the side. Used by dressing, validation and the bot.
import { isFloorCell, isSolidCell, inGrid } from './grid.js';

export function isFree(g, x, y) {
  return inGrid(g, x, y) && isFloorCell(g, x, y) && !isSolidCell(g, x, y);
}

export function wideCanMove(g, cx, cy, nx, ny) {
  const dx = nx - cx, dy = ny - cy;
  if (!isFree(g, nx, ny)) return false;
  if (dx !== 0 && dy !== 0) {
    return isFree(g, cx + dx, cy) && isFree(g, cx, cy + dy);
  }
  if (dx !== 0) {
    return (isFree(g, cx, cy - 1) && isFree(g, nx, cy - 1)) || (isFree(g, cx, cy + 1) && isFree(g, nx, cy + 1));
  }
  if (dy !== 0) {
    return (isFree(g, cx - 1, cy) && isFree(g, cx - 1, ny)) || (isFree(g, cx + 1, cy) && isFree(g, cx + 1, ny));
  }
  return false;
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// BFS from (sx,sy) over wide moves. Returns the visited set and the list of missed targets.
export function wideReach(g, sx, sy, targets = []) {
  const cols = g.cols, rows = g.rows;
  const seen = new Uint8Array(cols * rows);
  if (!isFree(g, sx, sy)) return { ok: false, missed: targets, seen };
  const q = [sx + sy * cols];
  seen[sx + sy * cols] = 1;
  for (let h = 0; h < q.length; h++) {
    const cur = q[h];
    const cx = cur % cols, cy = (cur / cols) | 0;
    for (const [dx, dy] of DIRS) {
      const nx = cx + dx, ny = cy + dy;
      if (!inGrid(g, nx, ny)) continue;
      const ni = nx + ny * cols;
      if (seen[ni]) continue;
      if (!wideCanMove(g, cx, cy, nx, ny)) continue;
      seen[ni] = 1;
      q.push(ni);
    }
  }
  const missed = [];
  for (const t of targets) {
    if (!inGrid(g, t.x, t.y) || !seen[t.x + t.y * cols]) missed.push(t);
  }
  return { ok: missed.length === 0, missed, seen };
}

export function reachable(seen, g, x, y) {
  return inGrid(g, x, y) && seen[x + y * g.cols] === 1;
}
