// Tide-lamps: warm glow when lit; dark globe with countdown arc and seconds when pinched.
import { TAU } from '../src/config.js';
import { PAL } from '../data/palette.js';
import { TUNE } from '../data/tuning.js';
import { txt } from './text.js';

export function drawLamp(ctx, S, l) {
  const x = l.x, y = l.y;
  if (l.lit) {
    const flick = 1 - l.flick * 0.35;
    const r = 52 * flick;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(255,214,130,0.42)');
    g.addColorStop(0.45, 'rgba(255,190,90,0.16)');
    g.addColorStop(1, 'rgba(255,180,70,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
  // Brass base + stem.
  ctx.fillStyle = '#3a2c18';
  ctx.beginPath();
  ctx.arc(x, y + 4.5, 4.4, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#c9a45a';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#b08a48';
  ctx.fillRect(x - 1.6, y - 3, 3.2, 7.5);

  if (l.lit) {
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.arc(x, y - 2.5, 4.6, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fff6dc';
    ctx.beginPath();
    ctx.arc(x - 1, y - 3.6, 1.8, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,60,20,0.8)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(x, y - 2.5, 4.6, 0, TAU);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#232a3a';
    ctx.beginPath();
    ctx.arc(x, y - 2.5, 4.6, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#6d7a92';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // Countdown arc.
    const frac = Math.max(0, Math.min(1, l.snuffT / TUNE.lampSnuffTime));
    ctx.strokeStyle = 'rgba(10,14,24,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y - 2.5, 9.5, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = PAL.amber;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(x, y - 2.5, 9.5, -Math.PI / 2, -Math.PI / 2 + TAU * frac);
    ctx.stroke();
    txt(ctx, `${Math.ceil(l.snuffT)}s`, x, y + 19, {
      size: 11, weight: '800', color: PAL.amber, align: 'center', shadow: true,
    });
  }
}
