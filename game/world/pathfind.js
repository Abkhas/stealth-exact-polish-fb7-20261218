// A* pathfinding on floor cells with 8-neighbour moves and no corner cutting.
import { inGrid, idx, isSolidCell } from './grid.js';

class Heap {
  constructor() { this.a = []; }
  push(f, v) {
    const a = this.a;
    a.push([f, v]);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p][0] <= a[i][0]) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop() {
    const a = this.a;
    const top = a[0];
    const last = a.pop();
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1, r = l + 1;
        let m = i;
        if (l < a.length && a[l][0] < a[m][0]) m = l;
        if (r < a.length && a[r][0] < a[m][0]) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top;
  }
  get size() { return this.a.length; }
}

export function nearestPassable(g, cx, cy, maxR = 10) {
  if (inGrid(g, cx, cy) && !isSolidCell(g, cx, cy)) return { x: cx, y: cy };
  for (let r = 1; r <= maxR; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = cx + dx, y = cy + dy;
        if (inGrid(g, x, y) && !isSolidCell(g, x, y)) return { x, y };
      }
    }
  }
  return null;
}

export function findPath(g, sx, sy, tx, ty, costFn, canMove) {
  const cols = g.cols, rows = g.rows;
  if (!inGrid(g, sx, sy) || !inGrid(g, tx, ty)) return null;
  if (isSolidCell(g, sx, sy)) { const p = nearestPassable(g, sx, sy); if (!p) return null; sx = p.x; sy = p.y; }
  if (isSolidCell(g, tx, ty)) { const p = nearestPassable(g, tx, ty); if (!p) return null; tx = p.x; ty = p.y; }
  const n = cols * rows;
  const gScore = new Float32Array(n).fill(Infinity);
  const came = new Int32Array(n).fill(-1);
  const closed = new Uint8Array(n);
  const start = sy * cols + sx, goal = ty * cols + tx;
  const h = (x, y) => {
    const dx = Math.abs(x - tx), dy = Math.abs(y - ty);
    return (dx + dy) + (Math.SQRT2 - 2) * Math.min(dx, dy);
  };
  const open = new Heap();
  gScore[start] = 0;
  open.push(h(sx, sy), start);
  const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
  while (open.size) {
    const [, cur] = open.pop();
    if (closed[cur]) continue;
    closed[cur] = 1;
    if (cur === goal) break;
    const cx = cur % cols, cy = (cur / cols) | 0;
    for (const [dx, dy, base] of DIRS) {
      const nx = cx + dx, ny = cy + dy;
      if (!inGrid(g, nx, ny) || isSolidCell(g, nx, ny)) continue;
      if (dx !== 0 && dy !== 0) {
        if (isSolidCell(g, cx + dx, cy) || isSolidCell(g, cx, cy + dy)) continue;
      }
      const ni = ny * cols + nx;
      if (closed[ni]) continue;
      if (canMove && !canMove(g, cx, cy, nx, ny)) continue;
      let mult = 1;
      if (costFn) { mult = costFn(nx, ny); if (!(mult > 0)) continue; }
      const step = base * mult;
      const ng = gScore[cur] + step;
      if (ng < gScore[ni]) {
        gScore[ni] = ng;
        came[ni] = cur;
        open.push(ng + h(nx, ny), ni);
      }
    }
  }
  if (came[goal] < 0 && goal !== start) return null;
  const path = [];
  let cur = goal;
  while (cur >= 0) {
    path.push({ x: cur % cols, y: (cur / cols) | 0 });
    if (cur === start) break;
    cur = came[cur];
  }
  path.reverse();
  return path;
}
