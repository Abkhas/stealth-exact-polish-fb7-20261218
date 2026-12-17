// Header strip: round plate, brand, alarm meter with stir tick, timer + par, live loot total.
import { HEADER, FONT_SERIF, TITLE } from '../src/config.js';
import { PAL } from '../data/palette.js';
import { TUNE } from '../data/tuning.js';
import { fmtMoney, fmtTime } from '../src/math.js';
import { panel, txt, fillRR, fitSize, rr } from './text.js';

export function drawHeader(ctx, S, opts = {}) {
  const { x, y, w, h } = HEADER;
  panel(ctx, x, y, w, h, { r: 7 });
  const cover = !!opts.cover;
  const cy = y + h / 2;

  // Dividers.
  ctx.strokeStyle = 'rgba(201,164,90,0.28)';
  ctx.lineWidth = 1;
  for (const dx of [192, 398, 562, 718]) {
    ctx.beginPath();
    ctx.moveTo(dx + 0.5, y + 8);
    ctx.lineTo(dx + 0.5, y + h - 8);
    ctx.stroke();
  }

  // ---- plate: round + mode + name ----
  const meta = S.meta;
  const modeTxt = meta.mode === 'HEIST' ? 'HEIST' : 'STEALTH';
  const modeCol = meta.mode === 'HEIST' ? PAL.cyan : PAL.green;
  txt(ctx, `ROUND ${meta.id} / 12`, 16, y + 17, { size: 12, weight: '800', color: PAL.gold });
  const rw = ctx.measureText(`ROUND ${meta.id} / 12`).width;
  fillRR(ctx, 16 + rw + 6, y + 5, 58, 15, 4, 'rgba(8,13,24,0.9)', modeCol, 1.2);
  txt(ctx, modeTxt, 16 + rw + 6 + 29, y + 13, { size: 10.5, weight: '800', color: modeCol, align: 'center', baseline: 'middle' });
  const ns = fitSize(ctx, meta.name, 170, 17, 12, '800');
  txt(ctx, meta.name, 16, y + 38, { size: ns, weight: '800', color: PAL.cream });

  // ---- brand ----
  const bs = fitSize(ctx, TITLE, 188, 16, 11, '700', FONT_SERIF);
  txt(ctx, TITLE, 295, y + 21, { size: bs, weight: '700', family: FONT_SERIF, color: PAL.goldBright, align: 'center' });
  txt(ctx, 'TIDEWATCH CUSTOMS HOUSE', 295, y + 37, { size: 10.5, weight: '800', color: PAL.muted, align: 'center' });

  // ---- alarm ----
  const alarm = Math.max(0, Math.min(100, S.alarm));
  txt(ctx, 'ALARM', 410, y + 17, { size: 11, weight: '800', color: PAL.muted });
  txt(ctx, `${Math.round(alarm)}%`, 552, y + 17, { size: 13, weight: '800', color: alarm >= 60 ? '#ff9aa4' : PAL.cream, align: 'right' });
  const bx = 410, by = y + 26, bw = 142, bh = 11;
  fillRR(ctx, bx, by, bw, bh, 4, 'rgba(4,8,16,0.9)', 'rgba(201,164,90,0.45)', 1);
  if (alarm > 0) {
    const g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    g.addColorStop(0, '#3fbf8f');
    g.addColorStop(0.55, PAL.amber);
    g.addColorStop(1, PAL.red);
    fillRR(ctx, bx + 1.5, by + 1.5, Math.max(3, (bw - 3) * alarm / 100), bh - 3, 2.5, g);
  }
  // Stir tick at 60%.
  const tx = bx + bw * (TUNE.alarmStir / 100);
  ctx.strokeStyle = PAL.goldBright;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tx, by - 3);
  ctx.lineTo(tx, by + bh + 3);
  ctx.stroke();
  txt(ctx, 'STIR', tx, y + 47, { size: 9.5, weight: '800', color: PAL.gold, align: 'center' });

  // ---- timer ----
  txt(ctx, 'TIME', 572, y + 15, { size: 11, weight: '800', color: PAL.muted });
  txt(ctx, fmtTime(S.time), 572, y + 39, { size: cover ? 24 : 21, weight: '800', color: PAL.cream });
  txt(ctx, `PAR ${fmtTime(meta.par).slice(0, 4)}`, 710, y + 26, { size: 12, weight: '800', color: S.time <= meta.par ? PAL.green : PAL.coral, align: 'right' });
  txt(ctx, S.time <= meta.par ? 'SWIFT' : 'OVER', 710, y + 40, { size: 10.5, weight: '800', color: S.time <= meta.par ? PAL.green : PAL.coral, align: 'right' });

  // ---- loot ----
  const carryValue = S.player.carrying * TUNE.carryValue;
  const total = S.banked + carryValue;
  txt(ctx, 'LOOT', 728, y + 15, { size: 11, weight: '800', color: PAL.muted });
  txt(ctx, fmtMoney(total), 794, y + 37, { size: cover ? 27 : 23, weight: '800', color: PAL.goldBright, align: 'right' });
  void cy; void rr;
}
