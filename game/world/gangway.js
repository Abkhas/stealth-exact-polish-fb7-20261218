// Sliding gangway: a solid 2-cell stage that eases along a track and holds if an actor stands in its way.
// Standing inside its lee (36 px) hides the Quill from wardens farther than 22 px.
import { CELL, setExtra } from './grid.js';
import { TUNE } from '../data/tuning.js';
import { TAU } from '../src/config.js';

export const GANGWAY_EXTRA = 30000;

export function gangwayCellsAt(pl, step) {
  const sx = Math.sign(pl.dx) * step, sy = Math.sign(pl.dy) * step;
  return pl.baseCells.map((c) => ({ x: c.x + sx, y: c.y + sy }));
}

function placeCells(level, pl) {
  for (const c of pl.cells) setExtra(level.grid, c.x, c.y, -1);
  pl.cells = gangwayCellsAt(pl, pl.step);
  for (const c of pl.cells) setExtra(level.grid, c.x, c.y, GANGWAY_EXTRA);
  let sx = 0, sy = 0;
  for (const c of pl.cells) { sx += c.x * CELL + CELL / 2; sy += c.y * CELL + CELL / 2; }
  pl.cx = sx / pl.cells.length;
  pl.cy = sy / pl.cells.length;
}

export function makeGangway(level, base, dx, dy, phase = 0) {
  const horiz = dx !== 0;
  const baseCells = horiz
    ? [{ x: base.cx, y: base.cy }, { x: base.cx + 1, y: base.cy }]
    : [{ x: base.cx, y: base.cy }, { x: base.cx, y: base.cy + 1 }];
  const pl = {
    id: 0, x0: base.cx, y0: base.cy, dx, dy, steps: Math.abs(dx) + Math.abs(dy), horiz, phase,
    step: 0, pp: 0, held: false, baseCells, cells: baseCells.map((c) => ({ ...c })),
    cx: 0, cy: 0, lee: TUNE.plankLee, name: 'Sliding gangway',
  };
  placeCells(level, pl);
  return pl;
}

export function updateGangway(level) {
  const pl = level.plank;
  if (!pl) return;
  const u = (level.time + pl.phase) / TUNE.plankPeriod;
  pl.pp = 0.5 - 0.5 * Math.cos(TAU * u);
  const target = Math.round(pl.pp * pl.steps);
  if (target === pl.step) { pl.held = false; return; }
  const ncells = gangwayCellsAt(pl, target);
  const p = level.player;
  let blocked = ncells.some((c) => c.x === p.cx && c.y === p.cy);
  if (!blocked) blocked = level.wardens.some((w) => ncells.some((c) => c.x === w.cx && c.y === w.cy));
  if (blocked) { pl.held = true; return; }
  pl.held = false;
  pl.step = target;
  placeCells(level, pl);
}

export function inGangwayLee(pl, x, y) {
  if (!pl) return false;
  return Math.hypot(x - pl.cx, y - pl.cy) <= pl.lee;
}
