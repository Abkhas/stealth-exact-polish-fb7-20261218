// Scene compositor: background, header, board (static cache + dynamic layers), NEXT MOVE, rail, footer.
import { W, H, BOARD, TAU } from '../src/config.js';
import { PAL } from '../data/palette.js';
import { TUNE } from '../data/tuning.js';
import { getStaticLayer } from './staticLayer.js';
import { drawShade, drawWeatherFx } from './weatherFx.js';
import { drawDesk } from './desks.js';
import { drawLamp } from './lamps.js';
import { drawRings } from './rings.js';
import { drawGate } from './gate.js';
import { drawCones } from './cones.js';
import { drawWardens, drawPlayer, drawProjectiles, drawToasts } from './actors.js';
import { drawBoardLabels } from './boardLabels.js';
import { drawBoardFrame } from './walls.js';
import { drawHeader } from './header.js';
import { drawFooter } from './footer.js';
import { drawRail } from './rail.js';
import { drawNextMove } from './coverRail.js';
import { LABEL_COUNT } from './text.js';
import { gangwayCellsAt } from '../world/gangway.js';

function drawGangway(ctx, S) {
  const pl = S.plank;
  if (!pl) return;
  // +3s ghost: where the plank will be, dashed, with an arrow from the current centre.
  const pp = 0.5 - 0.5 * Math.cos((TAU * (S.time + 3 + pl.phase)) / TUNE.plankPeriod);
  const target = Math.round(pp * pl.steps);
  const gcells = gangwayCellsAt(pl, target);
  let gcx = 0, gcy = 0;
  for (const c of gcells) { gcx += c.x * 16 + 8; gcy += c.y * 16 + 8; }
  gcx /= gcells.length; gcy /= gcells.length;
  ctx.save();
  ctx.strokeStyle = 'rgba(110,231,160,0.85)';
  ctx.lineWidth = 1.8;
  ctx.setLineDash([5, 4]);
  for (const c of gcells) ctx.strokeRect(c.x * 16 + 1.5, c.y * 16 + 1.5, 13, 13);
  ctx.setLineDash([]);
  const ddx = gcx - pl.cx, ddy = gcy - pl.cy;
  const dist = Math.hypot(ddx, ddy);
  if (dist >= 4) {
    const ux = ddx / dist, uy = ddy / dist;
    const ex = gcx - ux * 10, ey = gcy - uy * 10;
    ctx.lineCap = 'round';
    for (const [lw, st] of [[6.5, 'rgba(4,10,18,0.8)'], [3, 'rgba(110,231,160,0.95)']]) {
      ctx.strokeStyle = st;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(pl.cx + ux * 10, pl.cy + uy * 10);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(110,231,160,0.95)';
    ctx.beginPath();
    ctx.moveTo(gcx - ux * 2, gcy - uy * 2);
    ctx.lineTo(ex - uy * 5.5, ey + ux * 5.5);
    ctx.lineTo(ex + uy * 5.5, ey - ux * 5.5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Track: dashed outlines of every stop.
  ctx.save();
  ctx.strokeStyle = 'rgba(246,220,156,0.22)';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([4, 4]);
  for (let s = 0; s <= pl.steps; s++) {
    const sx = Math.sign(pl.dx) * s, sy = Math.sign(pl.dy) * s;
    for (const c of pl.baseCells) {
      ctx.strokeRect((c.x + sx) * 16 + 1.5, (c.y + sy) * 16 + 1.5, 13, 13);
    }
  }
  ctx.setLineDash([]);
  // Lee circle.
  const lg = ctx.createRadialGradient(pl.cx, pl.cy, 4, pl.cx, pl.cy, pl.lee);
  lg.addColorStop(0, 'rgba(110,231,160,0.20)');
  lg.addColorStop(0.7, 'rgba(110,231,160,0.10)');
  lg.addColorStop(1, 'rgba(110,231,160,0.02)');
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.arc(pl.cx, pl.cy, pl.lee, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = pl.held ? 'rgba(255,176,60,0.85)' : 'rgba(110,231,160,0.6)';
  ctx.lineWidth = 1.8;
  ctx.setLineDash([7, 5]);
  ctx.lineDashOffset = -S.time * 12;
  ctx.beginPath();
  ctx.arc(pl.cx, pl.cy, pl.lee, 0, TAU);
  ctx.stroke();
  ctx.restore();

  // Plank body over its two cells.
  let minx = 99, miny = 99, maxx = -1, maxy = -1;
  for (const c of pl.cells) {
    minx = Math.min(minx, c.x); miny = Math.min(miny, c.y);
    maxx = Math.max(maxx, c.x); maxy = Math.max(maxy, c.y);
  }
  const x = minx * 16 + 1, y = miny * 16 + 1, w = (maxx - minx + 1) * 16 - 2, h = (maxy - miny + 1) * 16 - 2;
  ctx.fillStyle = 'rgba(2,5,12,0.5)';
  ctx.fillRect(x + 3, y + 4, w, h);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#9a6c3a');
  g.addColorStop(1, '#5a3a1c');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = pl.held ? PAL.amber : '#e2c27a';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(x + 0.9, y + 0.9, w - 1.8, h - 1.8);
  // Top light edge so the plank lifts off the floor.
  ctx.fillStyle = 'rgba(255,236,190,0.34)';
  ctx.fillRect(x + 2, y + 1.6, w - 4, 2);
  // Rope coils at both ends.
  ctx.fillStyle = '#d9b06a';
  ctx.strokeStyle = 'rgba(40,22,8,0.85)';
  ctx.lineWidth = 1.1;
  const rp = pl.horiz ? [[x + 8, y + h / 2], [x + w - 8, y + h / 2]] : [[x + w / 2, y + 8], [x + w / 2, y + h - 8]];
  for (const [rx, ry] of rp) {
    ctx.beginPath(); ctx.arc(rx, ry, 2.8, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(rx, ry, 1.1, 0, TAU); ctx.stroke();
  }
  // Plank seams + iron bands.
  ctx.strokeStyle = 'rgba(40,22,8,0.55)';
  ctx.lineWidth = 1;
  if (pl.horiz) {
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + 4, y + i * (h / 4)); ctx.lineTo(x + w - 4, y + i * (h / 4)); ctx.stroke(); }
    ctx.fillStyle = '#2a3346';
    ctx.fillRect(x + 3, y + 2, 4, h - 4);
    ctx.fillRect(x + w - 7, y + 2, 4, h - 4);
  } else {
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + i * (w / 4), y + 4); ctx.lineTo(x + i * (w / 4), y + h - 4); ctx.stroke(); }
    ctx.fillStyle = '#2a3346';
    ctx.fillRect(x + 2, y + 3, w - 4, 4);
    ctx.fillRect(x + 2, y + h - 7, w - 4, 4);
  }
}

export function renderGame(ctx, S, opts = {}) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // Page background.
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0b1c2c');
  bg.addColorStop(1, '#040b13');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  drawHeader(ctx, S, opts);

  ctx.save();
  ctx.translate(BOARD.x, BOARD.y);
  ctx.beginPath();
  ctx.rect(0, 0, BOARD.w, BOARD.h);
  ctx.clip();

  LABEL_COUNT.on = true;
  LABEL_COUNT.n = 0;
  ctx.drawImage(getStaticLayer(S), 0, 0);
  drawShade(ctx, S);
  drawGangway(ctx, S);
  for (const d of S.desks) drawDesk(ctx, S, d);
  for (const l of S.lamps) drawLamp(ctx, S, l);
  drawRings(ctx, S);
  drawCones(ctx, S);
  drawGate(ctx, S);
  drawProjectiles(ctx, S);
  drawWardens(ctx, S);
  drawPlayer(ctx, S);
  drawToasts(ctx, S);
  drawWeatherFx(ctx, S);
  if (S.alarm >= 60 || S.paletteState === 'alarm') {
    ctx.fillStyle = 'rgba(128,14,30,0.17)';
    ctx.fillRect(0, 0, BOARD.w, BOARD.h);
    ctx.strokeStyle = 'rgba(255,70,90,0.75)';
    ctx.lineWidth = 7;
    ctx.strokeRect(3.5, 3.5, BOARD.w - 7, BOARD.h - 7);
  }
  drawBoardLabels(ctx, S);
  LABEL_COUNT.on = false;
  if (opts.labels) console.log('BOARD_LABELS ' + LABEL_COUNT.n);
  ctx.restore();

  drawBoardFrame(ctx);
  drawNextMove(ctx, S);
  drawRail(ctx, S);
  drawFooter(ctx, S);
  ctx.restore();
}
