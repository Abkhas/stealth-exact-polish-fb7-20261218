// Footer strip: priced tool chips (active tool highlighted), hands/controls, and campaign counts.
import { FOOTER } from '../src/config.js';
import { PAL } from '../data/palette.js';
import { TUNE } from '../data/tuning.js';
import { TOTAL_LEVELS, TOTAL_MEDALS } from '../data/rounds.js';
import { COVER_KINDS } from '../data/coverKinds.js';
import { panel, txt, fillRR, fitSize } from './text.js';
import { drawToolIcon } from './icons.js';
import { TOOL_ORDER, TOOL_NAMES } from '../systems/tools.js';

const TOOL_SUB = { cork: 'decoy', lint: 'snuffer', pick: 'lockpick' };

export function drawFooter(ctx, S) {
  const { x, y, w, h } = FOOTER;
  panel(ctx, x, y, w, h, { r: 7 });
  ctx.save();
  ctx.translate(x, y);

  // Separators.
  ctx.strokeStyle = 'rgba(201,164,90,0.28)';
  ctx.lineWidth = 1;
  for (const dx of [408, 630]) {
    ctx.beginPath();
    ctx.moveTo(dx + 0.5, 7);
    ctx.lineTo(dx + 0.5, h - 7);
    ctx.stroke();
  }

  // ---- priced tool chips ----
  TOOL_ORDER.forEach((tool, i) => {
    const cx = 12 + i * 132, cy = 5, cw = 128, ch = 30;
    const active = S.tools.active === tool;
    const count = S.tools[tool];
    fillRR(ctx, cx, cy, cw, ch, 5,
      active ? 'rgba(58,44,16,0.95)' : 'rgba(7,12,24,0.9)',
      active ? PAL.goldBright : 'rgba(201,164,90,0.4)',
      active ? 2 : 1);
    drawToolIcon(ctx, tool, cx + 17, cy + ch / 2, 12, active ? PAL.goldBright : PAL.cream);
    const label = `[${i + 1}] ${TOOL_NAMES[tool]} ×${count}`;
    txt(ctx, label, cx + 32, cy + 13, { size: 12.5, weight: '800', color: active ? PAL.goldBright : PAL.cream, maxWidth: 62 });
    txt(ctx, `$${TUNE.prices[tool]}`, cx + cw - 7, cy + 13, { size: 11.5, weight: '800', color: PAL.gold, align: 'right' });
    const sub = active ? (count > 0 ? `ACTIVE · ${TOOL_SUB[tool]}` : `PRESS ${i + 1} TO BUY`) : TOOL_SUB[tool];
    txt(ctx, sub, cx + 32, cy + 25, { size: 10, weight: '800', color: active ? PAL.gold : PAL.muted, maxWidth: 90 });
  });

  // ---- controls ----
  txt(ctx, 'WASD move · SHIFT sneak', 418, 17, { size: 12, weight: '800', color: PAL.cream });
  txt(ctx, 'E interact · CLICK throw', 418, 32, { size: 12, weight: '800', color: PAL.cream });

  // ---- counts ----
  const l1 = `${TOTAL_LEVELS} charts · ${TOTAL_MEDALS.toLocaleString('en-US')} medals`;
  const l2 = `${COVER_KINDS.length} kinds · 8 systems`;
  txt(ctx, l1, 640, 17, { size: fitSize(ctx, l1, 140, 11.5, 9.5, '800'), weight: '800', color: PAL.gold });
  txt(ctx, l2, 640, 32, { size: fitSize(ctx, l2, 140, 11.5, 9.5, '800'), weight: '800', color: PAL.muted });

  ctx.restore();
}
