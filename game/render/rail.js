// Right rail: compact legend plus the live weather forecast. No label wallpaper.
import { RAIL } from '../src/config.js';
import { PAL } from '../data/palette.js';
import { panel, txt } from './text.js';
import { forecastRows } from '../systems/weather.js';

const X = RAIL.x, W = RAIL.w;
const PAD = 10;

const ROWS = [
  ['ON ROUNDS', 'patrol', '#9fc8ff'],
  ['WARY', '30%+ scan', '#ffd27a'],
  ['SEEN', '100% chase', '#ff9aa4'],
  ['SEARCHING', 'sweep', '#d2b4ff'],
  ['IN COVER', 'fog · lee', '#5ff2d0'],
  ['YOU', 'the Quill', '#5ff2d0', 'you'],
  ['EXIT', 'night gate', '#4fe6f2'],
  ['LOOT', 'bank · carry', '#ffe3a8'],
];

export function drawRail(ctx, S) {
  panel(ctx, X, RAIL.y, W, RAIL.h);
  txt(ctx, 'LEGEND', X + PAD, 62, { size: 13, weight: '800', color: PAL.gold });
  ROWS.forEach(([label, sub, col, kind], i) => {
    const y = 86 + i * 43;
    const dx = X + 16, dy = y - 4;
    if (kind === 'you') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(dx, dy, 6.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(dx, dy, 3.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(dx, dy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    txt(ctx, label, X + 28, y, { size: 15, weight: '800', color: PAL.cream, maxWidth: 98 });
    txt(ctx, sub, X + 28, y + 15, { size: 12, weight: '700', color: PAL.muted, maxWidth: 98 });
  });

  // Live forecast: the three masking systems that change a decision.
  ctx.strokeStyle = 'rgba(224,181,106,0.32)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(X + 10, 432.5);
  ctx.lineTo(X + W - 10, 432.5);
  ctx.stroke();
  txt(ctx, 'FORECAST', X + PAD, 450, { size: 12.5, weight: '800', color: PAL.gold });
  const rows = forecastRows(S.weather);
  const cols = ['#cfe2ff', '#d8ceff', '#ffe2b0'];
  const short = ['SQUALL', 'FOG BANK', 'BELL'];
  rows.forEach((r, i) => {
    const y = 470 + i * 19;
    txt(ctx, short[i], X + 10, y, { size: 11.5, weight: '800', color: cols[i], maxWidth: 70 });
    txt(ctx, r.text, X + W - 10, y, { size: 12, weight: '800', color: r.active ? PAL.goldBright : PAL.cream, align: 'right', maxWidth: 48 });
  });
}
