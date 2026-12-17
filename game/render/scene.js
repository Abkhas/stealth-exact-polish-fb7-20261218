// Scene compositor: background, header, board (static cache + dynamic layers), rail, footer.
import { W, H, BOARD, TAU } from '../src/config.js';
import { PAL } from '../data/palette.js';
import { getStaticLayer } from './staticLayer.js';
import { drawShade, drawWeatherFx } from './weatherFx.js';
import { drawDesk } from './desks.js';
import { drawLamp } from './lamps.js';
import { drawRings } from './rings.js';
import { drawGate } from './gate.js';
import { drawCones } from './cones.js';
import { drawWardens, drawPlayer, drawProjectiles, drawToasts, drawBadges } from './actors.js';
import { drawBoardFrame } from './walls.js';
import { drawHeader } from './header.js';
import { drawFooter } from './footer.js';
import { drawRail } from './rail.js';
import { drawCoverRail } from './coverRail.js';
import { fillRR, txt } from './text.js';

function drawPlank(ctx, S) {
  const pl = S.plank;
  if (!pl) return;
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
  if (pl.held) {
    fillRR(ctx, pl.cx - 20, pl.cy - pl.lee - 18, 40, 17, 4, 'rgba(8,13,24,0.92)', PAL.amber, 1.4);
    txt(ctx, 'HELD', pl.cx, pl.cy - pl.lee - 9, { size: 11, weight: '800', color: PAL.amber, align: 'center', baseline: 'middle' });
  }
  // Name chip so the moving cover reads at a glance.
  const BW = BOARD.w;
  const lw = 96, lh = 17;
  const lx = Math.max(4, Math.min(BW - 4 - lw, pl.cx - lw / 2));
  const ly = Math.max(2, pl.cy - pl.lee - 20);
  fillRR(ctx, lx, ly, lw, lh, 4, 'rgba(8,13,24,0.92)', 'rgba(110,231,160,0.85)', 1.4);
  txt(ctx, 'GANGPLANK', lx + lw / 2, ly + lh / 2 + 1, { size: 10.5, weight: '800', color: '#b8f5d0', align: 'center', baseline: 'middle' });
}

export function renderGame(ctx, S, opts = {}) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // Page background.
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0a1226');
  bg.addColorStop(1, '#04070e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  drawHeader(ctx, S, opts);

  ctx.save();
  ctx.translate(BOARD.x, BOARD.y);
  ctx.beginPath();
  ctx.rect(0, 0, BOARD.w, BOARD.h);
  ctx.clip();

  ctx.drawImage(getStaticLayer(S), 0, 0);
  drawShade(ctx, S);
  drawPlank(ctx, S);
  for (const d of S.desks) drawDesk(ctx, S, d);
  for (const l of S.lamps) drawLamp(ctx, S, l);
  drawRings(ctx, S);
  drawCones(ctx, S);
  drawGate(ctx, S);
  drawProjectiles(ctx, S);
  drawWardens(ctx, S);
  drawPlayer(ctx, S);
  drawToasts(ctx, S);
  drawBadges(ctx, S);
  drawWeatherFx(ctx, S);
  ctx.restore();

  drawBoardFrame(ctx);
  if (opts.cover) drawCoverRail(ctx, S);
  else drawRail(ctx, S);
  drawFooter(ctx, S);
  ctx.restore();
}
