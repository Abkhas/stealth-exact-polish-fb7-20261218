// Header strip: objective left, centred alarm meter with stir tick, time + par and catch-risk loot right.
import { HEADER } from '../src/config.js';
import { PAL } from '../data/palette.js';
import { TUNE } from '../data/tuning.js';
import { ROUNDS_META } from '../data/rounds.js';
import { fmtMoney, fmtTime, fmtClock } from '../src/math.js';
import { panel, txt, fillRR, fitSize, measureTxt } from './text.js';

export function drawHeader(ctx, S, opts = {}) {
  const { x, y, w, h } = HEADER;
  panel(ctx, x, y, w, h, { r: 7 });
  const meta = S.meta;

  // ---- left: objective (round, mode, room name) ----
  const mode = meta.mode === 'HEIST' ? 'HEIST' : 'stealth';
  txt(ctx, `ROUND ${meta.id} / ${ROUNDS_META.length} · ${mode}`, 18, y + 11, { size: 11.5, weight: '800', color: PAL.gold });
  const ns = fitSize(ctx, meta.name, 280, 14.5, 10, '800');
  txt(ctx, meta.name, 18, y + 27, { size: ns, weight: '800', color: PAL.cream });

  // ---- centre: ALARM NN% + bar 240x12, gold stir tick at 60% ----
  const alarm = Math.max(0, Math.min(100, S.alarm));
  txt(ctx, `ALARM ${Math.round(alarm)}%`, 512, y + 11, {
    size: 12.5, weight: '800', color: alarm >= 60 ? '#ff9aa4' : PAL.cream, align: 'center',
  });
  const bx = 392, by = y + 15, bw = 240, bh = 12;
  fillRR(ctx, bx, by, bw, bh, 4, 'rgba(4,8,16,0.9)', 'rgba(224,181,106,0.5)', 1);
  if (alarm > 0) {
    const g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    g.addColorStop(0, '#3fbf8f');
    g.addColorStop(0.55, PAL.amber);
    g.addColorStop(1, PAL.red);
    fillRR(ctx, bx + 1.5, by + 1.5, Math.max(3, (bw - 3) * alarm / 100), bh - 3, 2.5, g);
  }
  const tx = bx + bw * (TUNE.alarmStir / 100);
  ctx.strokeStyle = PAL.goldBright;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tx, by - 3);
  ctx.lineTo(tx, by + bh + 3);
  ctx.stroke();

  // ---- right: timer, par, catch risk and live loot ----
  txt(ctx, `TIME ${fmtTime(S.time)}`, 900, y + 13, { size: 13.5, weight: '800', color: PAL.cream, align: 'right' });
  txt(ctx, `PAR ${fmtClock(meta.par)}`, 1004, y + 13, {
    size: 11.5, weight: '800', color: S.time <= meta.par ? PAL.green : PAL.coral, align: 'right',
  });
  const total = S.banked + (S.player ? S.player.carrying : 0) * TUNE.carryValue;
  const lootTxt = `LOOT ${fmtMoney(total)}`;
  const lootW = measureTxt(ctx, lootTxt, 19, '800');
  txt(ctx, `CATCH LOSES ${fmtMoney(TUNE.carryValue)}`, Math.min(900, 1004 - lootW - 8), y + 28, {
    size: 11.5, weight: '800', color: PAL.coral, align: 'right',
  });
  txt(ctx, lootTxt, 1004, y + 28, { size: 19, weight: '800', color: PAL.goldBright, align: 'right' });
  void opts; void w; void h; void x;
}
