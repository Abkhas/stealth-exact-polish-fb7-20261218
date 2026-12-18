// Right rail: legend only. Ten rows, dot + label + muted sub.
import { RAIL } from '../src/config.js';
import { PAL } from '../data/palette.js';
import { panel, txt } from './text.js';

const X = RAIL.x, W = RAIL.w;
const PAD = 10;

const ROWS = [
  ['ON ROUNDS', 'patrol', '#8fc0ff'],
  ['WARY', '30%+ · scanning', '#ffd27a'],
  ['SEEN', '100% · chase', '#ff9aa4'],
  ['SEARCHING', 'sweep', '#d2b4ff'],
  ['IN THE HUSH', 'shade · lee', '#8ff2ff'],
  ['YOU', 'thief', '#6ee7a0', 'you'],
  ['EXIT', 'tide gate', '#3fe0f0'],
  ['CONE', 'sight', '#ffb03c'],
  ['LOOT', 'bank · carry', '#f6dc9c'],
  ['TIDE BELL', 'masks steps', '#ffd27a'],
];

export function drawRail(ctx, S) {
  panel(ctx, X, RAIL.y, W, RAIL.h);
  txt(ctx, 'LEGEND', X + PAD, 62, { size: 12, weight: '800', color: PAL.gold });
  ROWS.forEach(([label, sub, col, kind], i) => {
    const y = 86 + i * 52;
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
    txt(ctx, sub, X + 28, y + 15, { size: 11.5, weight: '700', color: PAL.muted, maxWidth: 98 });
  });
  void S;
}
