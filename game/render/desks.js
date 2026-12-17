// Ledger desks: 26x14 wood desk with brass edge, padlock when locked, glowing ledger when stocked.
import { TAU } from '../src/config.js';
import { PAL } from '../data/palette.js';
import { drawLedger, drawLock } from './icons.js';
import { txt } from './text.js';

export function drawDesk(ctx, S, d) {
  const w = 26, h = 14, x = d.x - w / 2, y = d.y - h / 2;
  // Shadow.
  ctx.fillStyle = 'rgba(2,5,12,0.5)';
  ctx.fillRect(x + 2, y + 3, w, h);
  // Body.
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#7c5630');
  g.addColorStop(1, '#4e3319');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#c9a45a';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(x + 0.7, y + 0.7, w - 1.4, h - 1.4);
  // Drawer line + brass pull.
  ctx.fillStyle = 'rgba(30,18,8,0.55)';
  ctx.fillRect(x + 3, y + h - 5, w - 6, 1.2);
  ctx.fillStyle = PAL.goldBright;
  ctx.fillRect(d.x - 2.5, y + h - 4.2, 5, 1.8);

  if (d.locked) {
    ctx.fillStyle = 'rgba(8,12,22,0.55)';
    ctx.fillRect(x + 3, y + 2, w - 6, h - 8);
    drawLock(ctx, d.x, d.y - 1.5, 6.2, PAL.goldBright, false);
  } else if (d.hasLedger) {
    drawLedger(ctx, d.x, d.y - 1.5, 6.4, PAL.cyan, true);
  } else {
    // Empty slot: dashed dark outline showing the ledger is gone.
    ctx.strokeStyle = 'rgba(160,210,220,0.45)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([2.5, 2]);
    ctx.strokeRect(d.x - 6, d.y - 5.5, 12, 8);
    ctx.setLineDash([]);
  }

  if (d.prize) {
    // Gold prize marker above the desk.
    const my = y - 8;
    ctx.fillStyle = 'rgba(8,13,24,0.92)';
    ctx.beginPath();
    ctx.moveTo(d.x, my - 5.5);
    ctx.lineTo(d.x + 6, my);
    ctx.lineTo(d.x, my + 5.5);
    ctx.lineTo(d.x - 6, my);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = d.hasLedger ? PAL.goldBright : 'rgba(201,164,90,0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = d.hasLedger ? PAL.goldBright : 'rgba(201,164,90,0.5)';
    ctx.beginPath();
    ctx.arc(d.x, my, 2, 0, TAU);
    ctx.fill();
    txt(ctx, 'PRIZE', d.x, my - 8, {
      size: 10.5, weight: '800', color: d.hasLedger ? PAL.goldBright : 'rgba(201,164,90,0.75)',
      align: 'center', shadow: true,
    });
  }
}
